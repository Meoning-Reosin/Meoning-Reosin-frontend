import { useLanguage } from '../i18n/LanguageContext.jsx'
import Icon from './icons.jsx'

function openCalendar(event) {
  try {
    event.currentTarget.showPicker?.()
  } catch {
    // 기본 날짜 입력의 탭 동작을 그대로 사용한다.
  }
}

export default function ItineraryDateField({ label, value, min, max, onChange, disabled, browserOnly }) {
  const { t } = useLanguage()
  const date = value ? <time dateTime={value}>{value}</time> : t('미정', 'Not set')

  if (!onChange) return <div className="itinerary-date-field"><strong>{label}</strong>{date}</div>

  return (
    <label className="itinerary-date-field itinerary-date-edit">
      <strong>{label}</strong>
      {date}
      <Icon name="calendar" />
      <input
        type="date"
        aria-label={browserOnly ? t('종료일 (이 브라우저)', 'End date (this browser)') : label}
        title={browserOnly ? t('종료일은 이 브라우저에 저장돼요.', 'The end date is saved in this browser.') : label}
        value={value || ''}
        min={min || undefined}
        max={max || undefined}
        disabled={disabled}
        onClick={openCalendar}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
