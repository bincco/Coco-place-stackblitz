/**
 * 코코플레이스 — Vercel 서버리스 함수
 *
 *   GET /api/kakao-place?query=<장소명 또는 장소명 지역>
 *
 * 카카오 로컬 키워드 검색(주소·좌표·전화·카카오맵 링크)과
 * 카카오(다음) 이미지 검색(대표 사진 후보)을 서버에서 호출해 한 번에 돌려줍니다.
 * 브라우저에는 KAKAO_REST_API_KEY 가 노출되지 않습니다.
 *
 * 필요한 환경변수 (Vercel → Project Settings → Environment Variables):
 *   KAKAO_REST_API_KEY = 카카오 개발자 센터 > 내 애플리케이션 > 앱 키 > REST API 키
 *
 * 응답(성공 200):
 *   {
 *     query: string,
 *     places: [{ id, name, address, roadAddress, phone, placeUrl, lat, lng, category, region }],
 *     images: [{ imageUrl, thumbnailUrl, displaySitename }],
 *     imageError?: { error, message }
 *   }
 * 응답(실패): { error, message }
 */

// @vercel/node·@types/node 패키지 없이도 tsc --noEmit 이 통과하도록
// Vercel Node 런타임이 넘겨주는 요청/응답의 최소 호환 타입만 직접 정의합니다.
interface ApiRequest {
  method?: string
  url?: string
}

interface ApiResponse {
  statusCode: number
  setHeader(name: string, value: string): unknown
  end(body?: string): unknown
}

interface KakaoLocalDocument {
  id?: string
  place_name?: string
  category_name?: string
  phone?: string
  address_name?: string
  road_address_name?: string
  x?: string
  y?: string
  place_url?: string
}

interface KakaoImageDocument {
  image_url?: string
  thumbnail_url?: string
  display_sitename?: string
}

interface KakaoPlaceResult {
  id: string
  name: string
  address: string
  roadAddress: string
  phone: string
  placeUrl: string
  lat: number
  lng: number
  category: string
  region: string
}

interface KakaoImageResult {
  imageUrl: string
  thumbnailUrl: string
  displaySitename: string
}

const LOCAL_KEYWORD_URL = 'https://dapi.kakao.com/v2/local/search/keyword.json'
const IMAGE_SEARCH_URL = 'https://dapi.kakao.com/v2/search/image'
const UPSTREAM_TIMEOUT_MS = 9000
const PLACE_RESULT_SIZE = 5
const IMAGE_RESULT_SIZE = 6

class KakaoUpstreamError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'KakaoUpstreamError'
    this.status = status
  }
}

function readEnv(name: string): string {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
  return (proc?.env?.[name] ?? '').trim()
}

function sendJson(res: ApiResponse, status: number, body: unknown): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

function clientStatusForUpstream(status: number): number {
  if (status === 400) return 400
  if (status === 429) return 429
  if (status === 504) return 504
  return 502
}

function errorCodeForUpstream(status: number): string {
  if (status === 400) return 'KAKAO_BAD_REQUEST'
  if (status === 401 || status === 403) return 'KAKAO_AUTH_FAILED'
  if (status === 429) return 'KAKAO_RATE_LIMITED'
  if (status === 504) return 'KAKAO_TIMEOUT'
  return 'KAKAO_UPSTREAM_ERROR'
}

function describeUpstreamError(status: number): string {
  if (status === 400) return '카카오 검색 요청이 올바르지 않아요. 검색어를 바꿔 다시 시도해 주세요.'
  if (status === 401 || status === 403)
    return '카카오 REST API 키가 올바르지 않거나 권한이 없어요. Vercel 환경변수 KAKAO_REST_API_KEY 를 확인해 주세요.'
  if (status === 429) return '카카오 API 호출 한도를 넘었어요. 잠시 뒤 다시 시도해 주세요.'
  if (status === 504) return '카카오 API 응답이 느려 시간이 초과됐어요. 잠시 뒤 다시 시도해 주세요.'
  return '카카오 검색 API 호출에 실패했어요. 잠시 뒤 다시 시도해 주세요.'
}

function extractDocuments<T>(payload: unknown): T[] {
  if (!payload || typeof payload !== 'object') return []
  const docs = (payload as { documents?: unknown }).documents
  return Array.isArray(docs) ? (docs as T[]) : []
}

function pickKakaoErrorMessage(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return ''
  const message = (payload as { message?: unknown }).message
  return typeof message === 'string' ? message.trim() : ''
}

async function fetchKakao(url: string, apiKey: string): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `KakaoAK ${apiKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    })
    const text = await res.text()
    let payload: unknown = null
    try {
      payload = text ? JSON.parse(text) : null
    } catch {
      payload = null
    }
    if (!res.ok) {
      const detail = pickKakaoErrorMessage(payload)
      throw new KakaoUpstreamError(res.status, detail || `Kakao API ${res.status}`)
    }
    return payload
  } catch (err) {
    if (err instanceof KakaoUpstreamError) throw err
    if (err instanceof Error && err.name === 'AbortError') {
      throw new KakaoUpstreamError(504, 'timeout')
    }
    throw new KakaoUpstreamError(502, err instanceof Error ? err.message : 'network error')
  } finally {
    clearTimeout(timer)
  }
}

/** 주소에서 짧은 지역명을 추론합니다. 예) '경북 성주군 성주읍 …' → '성주', '대구광역시 수성구 …' → '대구 수성구' */
function inferRegionFromAddress(address: string): string {
  const tokens = address.trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return ''
  const first = tokens[0]
  const second = tokens[1] ?? ''
  const third = tokens[2] ?? ''
  if (/(특별시|광역시|특별자치시)$/.test(first) || /^(서울|부산|대구|인천|광주|대전|울산|세종)$/.test(first)) {
    const city = first.replace(/(특별시|광역시|특별자치시)$/, '')
    return /구$/.test(second) ? `${city} ${second}` : city
  }
  if (/(특별자치도|도)$/.test(first) || /^(경기|강원|충북|충남|전북|전남|경북|경남|제주)$/.test(first)) {
    if (/시$/.test(second) && /구$/.test(third)) return `${second.replace(/시$/, '')} ${third}`
    if (/(시|군)$/.test(second)) return second.replace(/(시|군)$/, '')
    return second || first.replace(/(특별자치도|도)$/, '')
  }
  if (/(시|군)$/.test(first)) return first.replace(/(시|군)$/, '')
  return first
}

function toPlaceResult(doc: KakaoLocalDocument): KakaoPlaceResult | null {
  const name = (doc.place_name ?? '').trim()
  const placeUrl = (doc.place_url ?? '').trim()
  const rawX = String(doc.x ?? '').trim()
  const rawY = String(doc.y ?? '').trim()
  const lat = Number(rawY)
  const lng = Number(rawX)
  if (!name || !rawX || !rawY || !Number.isFinite(lat) || !Number.isFinite(lng)) return null
  const address = (doc.address_name ?? '').trim()
  const roadAddress = (doc.road_address_name ?? '').trim()
  return {
    id: String(doc.id ?? '').trim() || placeUrl || `${name}-${lat}-${lng}`,
    name,
    address,
    roadAddress,
    phone: (doc.phone ?? '').trim(),
    placeUrl,
    lat,
    lng,
    category: (doc.category_name ?? '').trim(),
    region: inferRegionFromAddress(roadAddress || address),
  }
}

function preferHttps(url: string): string {
  return url.replace(/^http:\/\//i, 'https://')
}

function toImageResult(doc: KakaoImageDocument): KakaoImageResult | null {
  const rawImageUrl = (doc.image_url ?? '').trim()
  if (!rawImageUrl) return null
  const rawThumbnail = (doc.thumbnail_url ?? '').trim() || rawImageUrl
  return {
    imageUrl: preferHttps(rawImageUrl),
    thumbnailUrl: preferHttps(rawThumbnail),
    displaySitename: (doc.display_sitename ?? '').trim(),
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  const method = (req.method ?? 'GET').toUpperCase()
  if (method !== 'GET') {
    res.setHeader('Allow', 'GET')
    sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED', message: 'GET 요청만 지원해요.' })
    return
  }

  let query = ''
  try {
    const url = new URL(req.url ?? '/', 'http://localhost')
    query = (url.searchParams.get('query') ?? '').replace(/\s+/g, ' ').trim()
  } catch {
    query = ''
  }
  if (!query) {
    sendJson(res, 400, { error: 'QUERY_REQUIRED', message: '검색할 장소명(query)을 입력해 주세요.' })
    return
  }
  if (query.length > 120) query = query.slice(0, 120)

  const apiKey = readEnv('KAKAO_REST_API_KEY')
  if (!apiKey) {
    sendJson(res, 500, {
      error: 'KAKAO_REST_API_KEY_MISSING',
      message:
        '카카오 REST API 키가 Vercel 환경변수 KAKAO_REST_API_KEY 에 설정되어 있지 않아요. Vercel 프로젝트 Settings → Environment Variables 에 키를 추가하고 Redeploy 해 주세요.',
    })
    return
  }

  const localUrl = `${LOCAL_KEYWORD_URL}?query=${encodeURIComponent(query)}&size=${PLACE_RESULT_SIZE}`
  const imageUrl = `${IMAGE_SEARCH_URL}?query=${encodeURIComponent(query)}&size=${IMAGE_RESULT_SIZE}`

  const [localSettled, imageSettled] = await Promise.allSettled([
    fetchKakao(localUrl, apiKey),
    fetchKakao(imageUrl, apiKey),
  ])

  if (localSettled.status === 'rejected') {
    const reason = localSettled.reason
    const upstreamStatus = reason instanceof KakaoUpstreamError ? reason.status : 502
    sendJson(res, clientStatusForUpstream(upstreamStatus), {
      error: errorCodeForUpstream(upstreamStatus),
      message: describeUpstreamError(upstreamStatus),
    })
    return
  }

  const places = extractDocuments<KakaoLocalDocument>(localSettled.value)
    .map(toPlaceResult)
    .filter((place): place is KakaoPlaceResult => place !== null)

  let images: KakaoImageResult[] = []
  let imageError: { error: string; message: string } | undefined
  if (imageSettled.status === 'fulfilled') {
    images = extractDocuments<KakaoImageDocument>(imageSettled.value)
      .map(toImageResult)
      .filter((image): image is KakaoImageResult => image !== null)
  } else {
    const reason = imageSettled.reason
    const upstreamStatus = reason instanceof KakaoUpstreamError ? reason.status : 502
    imageError = {
      error: errorCodeForUpstream(upstreamStatus),
      message: describeUpstreamError(upstreamStatus),
    }
  }

  sendJson(res, 200, {
    query,
    places,
    images,
    ...(imageError ? { imageError } : {}),
  })
}
