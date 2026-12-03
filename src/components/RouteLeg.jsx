import { useLanguage } from '../i18n/LanguageContext.jsx'
import { formatMinutes } from '../lib/format.js'
import { formatFare } from '../lib/itineraryTravel.js'

function routeEndpoint(place) {
  return `${encodeURIComponent(place.name)},${place.lat},${place.lng}`
}

export default function RouteLeg({ leg, onSelect, initiallyOpen = false }) {
  const { t } = useLanguage()
  const { selected } = leg
  const mapUrl = `https://map.kakao.com/link/by/${leg.mapMode}/${routeEndpoint(leg.from)}/${routeEndpoint(leg.to)}`

  return (
    <details className="itinerary-leg" open={initiallyOpen}>
      <summary>
        {t('다음 구간 예상', 'Next leg estimate')} ·{' '}
        <strong>{t(...selected.label)} {formatMinutes(selected.minutes, t)} · {formatFare(selected.fare, t)}</strong>
      </summary>
      <div className="itinerary-leg-options" role="group" aria-label={t('이동수단', 'Travel mode')}>
        {leg.options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === selected.id}
            onClick={() => onSelect(leg.key, option.id)}
          >
            <strong>{t(...option.label)}</strong>
            <span>{formatMinutes(option.minutes, t)}</span>
            <small>{formatFare(option.fare, t)}</small>
          </button>
        ))}
      </div>
      <a className="itinerary-leg-map" href={mapUrl} target="_blank" rel="noopener noreferrer">
        {t('카카오맵에서 경로 확인 ↗', 'Check route in KakaoMap ↗')}
      </a>
    </details>
  )
}
