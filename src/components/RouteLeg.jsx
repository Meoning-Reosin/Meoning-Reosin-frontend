import { useLanguage } from '../i18n/LanguageContext.jsx'
import { isMobileMapDevice } from '../lib/mapLinks.js'
import NaverMapLink from './NaverMapLink.jsx'

export default function RouteLeg({ to }) {
  const { t } = useLanguage()
  const minutes = to.walk_minutes_from_previous
  const links = to.transit_links

  return (
    <>
      {minutes != null && (
        <p className="sw-eta">
          {t(`도보 ${minutes}분`, `Walk ${minutes} min`)}
          {to.distance_m_from_previous != null && ` · ${to.distance_m_from_previous}m`}
          {to.walk_source_from_previous === 'estimate' && ` · ${t('추정', 'estimate')}`}
        </p>
      )}
      {to.transit_recommended && (
        <div className="itinerary-leg">
          <p>{t('걷기엔 멀어요. 대중교통을 추천해요', 'It’s a long walk. Consider public transit.')}</p>
          <div className="itinerary-leg-links">
            <NaverMapLink
              className="itinerary-leg-map"
              appUrl={links?.naver_app}
              webUrl={links?.naver}
            >
              {t('네이버지도 대중교통 길찾기 ↗', 'Public transit in NAVER Map ↗')}
            </NaverMapLink>
            {links?.naver_app && links.naver && isMobileMapDevice() && (
              <NaverMapLink className="itinerary-leg-map" webUrl={links.naver}>
                {t('웹으로 보기 ↗', 'Open web map ↗')}
              </NaverMapLink>
            )}
          </div>
        </div>
      )}
    </>
  )
}
