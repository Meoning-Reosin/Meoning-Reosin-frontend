import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function RouteSummary({ detail }) {
  const { t } = useLanguage()
  const distance = detail.total_distance_m
    ?? detail.items.reduce((sum, item) => sum + (item.distance_m_from_previous ?? 0), 0)
  const minutes = (value) => t(`${value}분`, `${value} min`)

  return (
    <dl className="sw-route-summary" aria-label={t('여행 시간', 'Trip time')}>
      <div>
        <dt>{t('도보 이동', 'Walking')}</dt>
        <dd>{minutes(detail.total_walk_minutes)}</dd>
        <small>
          {distance}m
          {detail.route_source === 'estimate' && ` · ${t('추정', 'estimate')}`}
        </small>
      </div>
      <div>
        <dt>{t('관람', 'Visiting')}</dt>
        <dd>{minutes(detail.total_visit_minutes)}</dd>
      </div>
      <div>
        <dt>{t('총 예상 시간', 'Estimated total')}</dt>
        <dd>{minutes(detail.total_minutes)}</dd>
      </div>
    </dl>
  )
}
