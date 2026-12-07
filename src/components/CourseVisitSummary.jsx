import { useEffect, useId, useState } from 'react'
import { getPlace } from '../api/places.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { courseWalkTime } from '../lib/courseRoute.js'
import useWalkRoute from '../lib/useWalkRoute.js'
import RouteMap from './RouteMap.jsx'

function hasCoordinates(place) {
  return Number.isFinite(place.lat) && Number.isFinite(place.lng)
}

function CourseMap({ items }) {
  const { t } = useLanguage()
  const [resolved, setResolved] = useState(null)
  const hasAllCoordinates = items.every(({ place }) => hasCoordinates(place))

  useEffect(() => {
    if (hasAllCoordinates) return
    let cancelled = false

    // 공식 코스 상세는 좌표를 제공하지 않으므로 지도에 필요한 장소만 조회한다.
    Promise.all(items.map(async (item) => {
      if (hasCoordinates(item.place)) return item
      const { lat, lng } = await getPlace(item.place.place_id)
      return { ...item, place: { ...item.place, lat, lng } }
    })).then((stops) => {
      if (!cancelled) setResolved(stops)
    }).catch(() => {
      if (!cancelled) setResolved([])
    })
    return () => { cancelled = true }
  }, [hasAllCoordinates, items])

  const stops = hasAllCoordinates ? items : resolved
  const ready = stops?.length > 0 && stops.every(({ place }) => hasCoordinates(place))
  const walk = useWalkRoute(ready ? stops.map(({ place }) => place.place_id) : [])

  if (!stops) return <p className="small" role="status">{t('지도를 불러오는 중…', 'Loading the map…')}</p>
  if (!ready) return <p className="small" role="status">{t('코스 지도를 불러오지 못했어요.', 'Could not load the course map.')}</p>
  return <div className="sw-map-wrap"><RouteMap items={stops} walk={walk} /></div>
}

export function CourseVisitTime({ minutes }) {
  const { t } = useLanguage()
  if (minutes == null) return null
  return <strong className="course-visit-time small">{t(`총 관람시간 ${minutes}분`, `Total visit time ${minutes} min`)}</strong>
}

export default function CourseVisitSummary({ route, initiallyOpen = false, showTravel = false }) {
  const { t } = useLanguage()
  const [expanded, setExpanded] = useState(initiallyOpen)
  const mapId = useId()
  const walkTime = showTravel ? courseWalkTime(route, t) : ''
  const hasTransitLeg = showTravel && route.items.some((item) => item.transit_recommended)

  return (
    <>
      <div className="course-visit-summary small">
        <div className="course-visit-metrics">
          <CourseVisitTime minutes={route.total_visit_minutes} />
          {walkTime && <span>{walkTime}</span>}
        </div>
        {route.items.length > 0 && (
          <button
            type="button"
            className="route-show-map"
            aria-expanded={expanded}
            aria-controls={mapId}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? t('지도 접기', 'Hide map') : t('지도 펼치기', 'Show map')}
          </button>
        )}
      </div>
      {hasTransitLeg && (
        <p className="course-transit-note small">{t(
          '대중교통을 추천하는 구간이 있어요.',
          'Public transit is recommended for part of this walk.',
        )}</p>
      )}
      <div id={mapId} hidden={!expanded}>
        {expanded && <CourseMap items={route.items} />}
      </div>
    </>
  )
}
