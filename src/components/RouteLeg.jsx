import { useEffect, useState } from 'react'
import { getPlace } from '../api/places.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'

function hasCoordinates(place) {
  return Number.isFinite(place.lat) && Number.isFinite(place.lng)
}

function TransitRecommendation({ from, to }) {
  const { t } = useLanguage()
  const [loaded, setLoaded] = useState(null)
  const hasEndpoints = hasCoordinates(from) && hasCoordinates(to)
  const key = `${from.place_id},${to.place_id}`

  useEffect(() => {
    if (hasEndpoints) return
    // 추천 코스 상세의 장소에는 좌표가 없어서 대중교통을 추천하는 구간만 보완한다.
    let cancelled = false
    const load = (place) => hasCoordinates(place) ? place : getPlace(place.place_id)
    Promise.all([load(from), load(to)])
      .then((places) => !cancelled && setLoaded({ key, places }))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [from, to, key, hasEndpoints])

  const places = hasEndpoints ? [from, to] : loaded?.key === key ? loaded.places : null
  const endpoints = places?.every(hasCoordinates) && places.map((place) => (
    `${encodeURIComponent(t(place.name, place.name_en))},${place.lat},${place.lng}`
  ))

  return (
    <div className="itinerary-leg">
      <p>{t('걷기엔 멀어요. 대중교통을 추천해요', 'It’s a long walk. Consider public transit.')}</p>
      {endpoints && (
        <a className="itinerary-leg-map" href={`https://map.kakao.com/link/by/traffic/${endpoints.join('/')}`} target="_blank" rel="noopener noreferrer">
          {t('카카오맵 대중교통 길찾기 ↗', 'Public transit in KakaoMap ↗')}
        </a>
      )}
    </div>
  )
}

export default function RouteLeg({ from, to }) {
  const { t } = useLanguage()
  const minutes = to.walk_minutes_from_previous
  if (minutes == null) return null

  return (
    <>
      <p className="sw-eta">
        {t(`도보 ${minutes}분`, `Walk ${minutes} min`)}
        {to.distance_m_from_previous != null && ` · ${to.distance_m_from_previous}m`}
        {to.walk_source_from_previous === 'estimate' && ` · ${t('추정', 'estimate')}`}
      </p>
      {to.transit_recommended && <TransitRecommendation from={from.place} to={to.place} />}
    </>
  )
}
