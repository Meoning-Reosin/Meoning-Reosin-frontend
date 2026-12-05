import NaverMapLink from './NaverMapLink.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function RouteLeg({ to }) {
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
      {to.transit_recommended && (
        <div className="itinerary-leg">
          <p>{t('걷기엔 멀어요. 대중교통을 추천해요', 'It’s a long walk. Consider public transit.')}</p>
          <NaverMapLink
            className="itinerary-leg-map"
            appUrl={to.transit_links?.naver_app}
            webUrl={to.transit_links?.naver}
          >
            {t('네이버지도 대중교통 길찾기 ↗', 'Public transit in NAVER Map ↗')}
          </NaverMapLink>
        </div>
      )}
    </>
  )
}
