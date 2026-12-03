/**
 * 여행 예상 시간 요약 (프로토타입 routeSummary): 도보 이동 · 관람 · 총 예상 시간.
 * walk(useWalkRoute 결과)가 있으면 도보 이동은 실제 걷는 길(TMAP) 값으로 바꾼다.
 * 일정 상세에서 travel을 넘기면 사용자가 고른 구간별 이동수단과 교통비를 합산해 보여 준다.
 * 두 값이 모두 없으면 백엔드 일정 상세의 도보 시간과 거리를 쓴다.
 */
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { formatMeters, formatMinutes } from '../lib/format.js'
import { formatFare } from '../lib/itineraryTravel.js'

export default function RouteSummary({ detail, walk = null, travel = null }) {
  const { t } = useLanguage()
  const real = walk?.source === 'tmap'
  const distance = travel?.meters ?? walk?.total_distance_m
    ?? detail.items.reduce((sum, item) => sum + (item.distance_m_from_previous || 0), 0)
  const travelMinutes = travel?.minutes ?? walk?.total_walk_minutes ?? detail.total_walk_minutes
  const total = travel || walk ? detail.total_visit_minutes + travelMinutes : detail.total_minutes
  const fares = travel && [
    travel.transitFare > 0 && t('대중교통 1인 ', 'Transit per person ') + formatFare(travel.transitFare, t),
    travel.taxiFare > 0 && t('택시 차량당 ', 'Taxi per vehicle ') + formatFare(travel.taxiFare, t),
  ].filter(Boolean).join(' · ')

  return (
    <>
      <dl className="sw-route-summary" aria-label={t('여행 예상 시간', 'Estimated trip time')}>
        <div>
          <dt>{travel ? t('이동', 'Travel') : t('도보 이동', 'Walking')}</dt>
          <dd>{formatMinutes(travelMinutes, t)}</dd>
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
      {travel ? (
        travel.legs.some(Boolean) && (
          <p className="small itinerary-route-fare">
            <strong>{t('예상 교통비', 'Estimated fares')}</strong> · {fares || formatFare(0, t)}
          </p>
        )
      ) : (
        <p className="small route-estimate-note">
          {real
            ? t('도보 이동은 실제 걷는 길(TMAP) 기준이에요.', 'Walking time follows actual walking paths (TMAP).')
            : t('이동거리와 시간은 장소 간 직선거리를 바탕으로 추정했어요.', 'Walking distance and time are estimated from straight-line distances between stops.')}
        </p>
      )}
    </>
  )
}
