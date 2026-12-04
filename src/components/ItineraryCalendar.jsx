import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const WEEKDAYS = [['일', 'Sun'], ['월', 'Mon'], ['화', 'Tue'], ['수', 'Wed'], ['목', 'Thu'], ['금', 'Fri'], ['토', 'Sat']]
const pad = (number) => String(number).padStart(2, '0')

export default function ItineraryCalendar({ periods }) {
  const { lang, t } = useLanguage()
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const offset = month.getDay()
  const dayCount = new Date(year, monthIndex + 1, 0).getDate()
  const rowCount = Math.ceil((offset + dayCount) / 7)
  const locale = lang === 'en' ? 'en-US' : 'ko-KR'
  const monthLabel = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(month)

  function moveMonth(offset) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1))
  }

  return (
    <section className="itinerary-calendar" aria-label={t('일정 달력', 'Itinerary calendar')}>
      <div className="itinerary-calendar-header">
        <button type="button" onClick={() => moveMonth(-1)} aria-label={t('이전 달', 'Previous month')}>‹</button>
        <h2 aria-live="polite">{monthLabel}</h2>
        <button type="button" onClick={() => moveMonth(1)} aria-label={t('다음 달', 'Next month')}>›</button>
      </div>
      <div className="itinerary-calendar-weekdays" aria-hidden="true">
        {WEEKDAYS.map(([ko, en]) => <span key={en}>{t(ko, en)}</span>)}
      </div>
      {Array.from({ length: rowCount }, (_, week) => {
        const firstDay = week * 7 - offset + 1
        const dates = WEEKDAYS.map((_, column) => {
          const day = firstDay + column
          return day >= 1 && day <= dayCount ? `${year}-${pad(monthIndex + 1)}-${pad(day)}` : null
        })
        const laneEnds = []
        const segments = periods.flatMap((period) => {
          const columns = dates.map((date, index) => date && date >= period.start && date <= period.end ? index : -1)
            .filter((index) => index >= 0)
          return columns.length ? [{ ...period, first: columns[0], last: columns.at(-1) }] : []
        }).sort((a, b) => a.first - b.first || b.last - a.last)
        return (
          <div className="itinerary-calendar-week" key={week}>
            {dates.map((date, column) => (
              <span className="itinerary-calendar-day" key={column}>{date && <time dateTime={date}>{firstDay + column}</time>}</span>
            ))}
            {segments.map(({ id, number, title, first, last }) => {
              const available = laneEnds.findIndex((end) => end < first)
              const lane = available === -1 ? laneEnds.length : available
              laneEnds[lane] = last
              return (
                <Link
                  className="itinerary-calendar-event"
                  key={id}
                  to={`/itineraries/${id}`}
                  title={title}
                  style={{ gridColumn: `${first + 1} / ${last + 2}`, gridRow: lane + 2 }}
                >
                  <span className="itinerary-number">{number}</span>
                  <span className="itinerary-calendar-event-title">{title}</span>
                </Link>
              )
            })}
          </div>
        )
      })}
    </section>
  )
}
