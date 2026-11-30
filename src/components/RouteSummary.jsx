/**
 * 여행 예상 시간 요약 (프로토타입 routeSummary): 도보 이동 · 관람 · 총 예상 시간.
 * walk(useWalkRoute 결과)가 있으면 도보 이동은 실제 걷는 길(TMAP) 값으로 바꾼다.
 * 없으면 백엔드 일정 상세의 total_walk_minutes(직선거리 어림값)를 그대로 쓴다.
 */
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { formatMeters, formatMinutes } from '../lib/format.js'

export default function RouteSummary({ detail, walk = null }) {
  const { t } = useLanguage()
  const real = walk?.source === 'tmap'
  const distance = walk ? walk.total_distance_m : detail.items.reduce((sum, item) => sum + (item.distance_m_from_previous || 0), 0)
  const walkMinutes = walk ? walk.total_walk_minutes : detail.total_walk_minutes
  const total = walk ? detail.total_visit_minutes + walk.total_walk_minutes : detail.total_minutes

  return (
    <>
      <dl className="sw-route-summary" aria-label={t('여행 예상 시간', 'Estimated trip time')}>
        <div>
          <dt>{t('도보 이동', 'Walking')}</dt>
          <dd>{formatMinutes(walkMinutes, t)}</dd>
          {distance > 0 && <small>{formatMeters(distance)}</small>}
        </div>
        <div>
          <dt>{t('관람', 'Visiting')}</dt>
          <dd>{formatMinutes(detail.total_visit_minutes, t)}</dd>
        </div>
        <div>
          <dt>{t('총 예상 시간', 'Estimated total')}</dt>
          <dd>{formatMinutes(total, t)}</dd>
        </div>
      </dl>
      <p className="small route-estimate-note">
        {real
          ? t('도보 이동은 실제 걷는 길(TMAP) 기준이에요.', 'Walking time follows actual walking paths (TMAP).')
          : t('이동거리와 시간은 장소 간 직선거리를 바탕으로 추정했어요.', 'Walking distance and time are estimated from straight-line distances between stops.')}
      </p>
    </>
  )
}
