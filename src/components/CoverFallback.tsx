import { buildFallbackCoverSvg } from '../lib/imageFallback'

interface CoverFallbackProps {
  category: string
  title: string
  className?: string
}

/** 이미지가 없거나 로드에 실패했을 때 보여 주는 인라인 SVG 표지 */
export function CoverFallback({ category, title, className }: CoverFallbackProps) {
  const svg = buildFallbackCoverSvg(category, title)
  return (
    <div
      className={className ?? 'cover-fallback'}
      role="img"
      aria-label={`${title || '장소'} 대표 이미지 없음`}
      // 인라인 SVG 를 그대로 그려 데이터 URL 인코딩 비용을 줄임
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
