import { useEffect, useRef, useState } from 'react'

interface TopBarProps {
  pathname: string
  navigate: (to: string) => void
  onAdd: () => void
  onReset: () => void
  onOpenApiKeys: () => void
  apiKeyReady: boolean
  count: number
}

export function TopBar({ pathname, navigate, onAdd, onReset, onOpenApiKeys, apiKeyReady, count }: TopBarProps) {
  const [confirming, setConfirming] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    if (!confirming) return
    timerRef.current = window.setTimeout(() => setConfirming(false), 6000)
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [confirming])

  useEffect(() => {
    setConfirming(false)
  }, [pathname])

  const isMap = pathname === '/map'

  return (
    <header className="topbar">
      <div className="topbar-row">
        <button
          type="button"
          className="brand"
          onClick={() => navigate('/')}
          aria-label="코코플레이스 홈으로 이동"
        >
          <span className="brand-title">📍 코코플레이스</span>
          <span className="brand-count" aria-label={`장소 ${count}곳`}>
            {count}
          </span>
        </button>

        <nav className="nav-tabs" aria-label="화면 전환">
          <button
            type="button"
            className={`nav-tab${!isMap ? ' active' : ''}`}
            onClick={() => navigate('/')}
            aria-current={!isMap ? 'page' : undefined}
          >
            수집 보드
          </button>
          <button
            type="button"
            className={`nav-tab${isMap ? ' active' : ''}`}
            onClick={() => navigate('/map')}
            aria-current={isMap ? 'page' : undefined}
          >
            폴라로이드 지도
          </button>
        </nav>

        <div className="topbar-actions">
          {confirming ? (
            <span className="inline-confirm" role="group" aria-label="샘플 초기화 확인">
              <span className="inline-confirm-text">샘플로 되돌릴까요?</span>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  setConfirming(false)
                  onReset()
                }}
              >
                초기화
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)}>
                취소
              </button>
            </span>
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(true)}>
              샘플 초기화
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm api-key-btn"
            onClick={onOpenApiKeys}
            title="Vision AI 캡처 추출용 API 키 설정"
          >
            <span className={`key-dot${apiKeyReady ? ' on' : ''}`} aria-hidden="true" />
            API 키 설정
          </button>
          <button type="button" className="btn btn-key btn-sm" onClick={onAdd}>
            + 장소 추가
          </button>
        </div>
      </div>
    </header>
  )
}
