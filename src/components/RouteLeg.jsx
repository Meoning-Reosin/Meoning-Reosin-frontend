import { useLanguage } from '../i18n/LanguageContext.jsx'
import { isMobileMapDevice } from '../lib/mapLinks.js'

function TransitRecommendation({ links }) {
  const { t } = useLanguage()
  const app = isMobileMapDevice() && links?.naver_app
  const href = app || links?.naver

  return (
    <div className="itinerary-leg">
      <p>{t('걷기엔 멀어요. 대중교통을 추천해요', 'It’s a long walk. Consider public transit.')}</p>
      {href && (
        <a className="itinerary-leg-map" href={href} target={app ? undefined : '_blank'} rel="noopener noreferrer">
          {app ? t('네이버 지도 앱 대중교통 길찾기', 'Transit directions in NAVER Map')
            : t('네이버 지도에서 보기 ↗', 'Open in NAVER Map ↗')}
        </a>
      )}
      {app && links.naver && (
        <a className="itinerary-leg-map" href={links.naver} target="_blank" rel="noopener noreferrer">
          {t('웹으로 보기 ↗', 'Open web map ↗')}
        </a>
      )}
    </div>
  )
}

export default function RouteLeg({ to }) {
  const { t } = useLanguage()
  const minutes = to.walk_minutes_from_previous
  return (
    <>
      {minutes != null && (
        <p className="sw-eta">
          {t(`도보 ${minutes}분`, `Walk ${minutes} min`)}
          {to.distance_m_from_previous != null && ` · ${to.distance_m_from_previous}m`}
          {to.walk_source_from_previous === 'estimate' && ` · ${t('추정', 'estimate')}`}
        </p>
      )}
      {to.transit_recommended && <TransitRecommendation links={to.transit_links} />}
    </>
  )
}
