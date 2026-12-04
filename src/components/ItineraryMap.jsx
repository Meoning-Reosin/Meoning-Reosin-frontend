import { Link } from 'react-router-dom'
import RouteMap from './RouteMap.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import useWalkRoute from '../lib/useWalkRoute.js'

export default function ItineraryMap({ itineraryId, items }) {
  const { t } = useLanguage()
  const walk = useWalkRoute(items.map((item) => item.place.place_id))

  return (
    <div className="itinerary-map-section">
      <div className="sw-map-wrap">
        <RouteMap items={items} walk={walk} />
      </div>
      <div className="row itinerary-map-caption">
        <p className="small">
          {walk?.source === 'tmap'
            ? t('지도의 선은 실제 걷는 길이에요.', 'The line follows the actual walking path.')
            : t('연결선은 방문 순서를 보여줘요. 실제 도보 경로는 달라질 수 있어요.', 'The line shows stop order. Actual walking routes may differ.')}
        </p>
        <Link className="route-show-map inline" to={`/itineraries/${itineraryId}/journey`}>
          {t('여행 시작하기', 'Start walking')}
        </Link>
      </div>
    </div>
  )
}
