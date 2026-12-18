import type { Place } from '../types'

const CATEGORY_STYLE: Record<string, { bg1: string; bg2: string; emoji: string }> = {
  카페: { bg1: '#F3E8D8', bg2: '#E2C9A8', emoji: '☕' },
  맛집: { bg1: '#FBE3D6', bg2: '#F1B79B', emoji: '🍽️' },
  여행지: { bg1: '#DCEFE2', bg2: '#A9D3B5', emoji: '🌳' },
  숙소: { bg1: '#E3E8FA', bg2: '#B5C2EE', emoji: '🛏️' },
  '전시·문화': { bg1: '#EFE3F8', bg2: '#CDB2E6', emoji: '🖼️' },
  쇼핑: { bg1: '#FDEBC8', bg2: '#F2C97E', emoji: '🛍️' },
  체험: { bg1: '#D9F1F5', bg2: '#A4D8E3', emoji: '🎨' },
  기타: { bg1: '#E9ECF0', bg2: '#C6CDD6', emoji: '📍' },
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** 카테고리별 인라인 SVG 커버 (이미지 로드 실패 시 대체용) */
export function buildFallbackCoverSvg(category: string, title: string): string {
  const style = CATEGORY_STYLE[category] ?? CATEGORY_STYLE['기타']
  const label = escapeXml((title || '장소').slice(0, 14))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" role="img" aria-label="${label}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${style.bg1}"/>
      <stop offset="100%" stop-color="${style.bg2}"/>
    </linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#g)"/>
  <circle cx="330" cy="64" r="40" fill="#FFFFFF" opacity="0.28"/>
  <circle cx="60" cy="248" r="54" fill="#FFFFFF" opacity="0.2"/>
  <text x="200" y="146" text-anchor="middle" font-size="76">${style.emoji}</text>
  <text x="200" y="214" text-anchor="middle" font-size="24" font-weight="700" fill="#3A3F47" font-family="Pretendard, system-ui, sans-serif">${label}</text>
  <text x="200" y="244" text-anchor="middle" font-size="15" fill="#5C626C" font-family="Pretendard, system-ui, sans-serif">${escapeXml(category || '장소')}</text>
</svg>`
}

export function fallbackCoverDataUrl(category: string, title: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildFallbackCoverSvg(category, title))}`
}

/** Leaflet divIcon HTML 안의 onerror 대체용 (작은 썸네일) */
export function fallbackThumbDataUrl(category: string): string {
  const style = CATEGORY_STYLE[category] ?? CATEGORY_STYLE['기타']
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96"><rect width="120" height="96" fill="${style.bg1}"/><text x="60" y="62" text-anchor="middle" font-size="40">${style.emoji}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export function placeImageSrc(place: Pick<Place, 'image_url' | 'category' | 'title'>): string {
  const url = place.image_url?.trim()
  return url || fallbackCoverDataUrl(place.category, place.title)
}
