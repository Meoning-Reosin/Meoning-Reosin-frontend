import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { getKoreanPublicHoliday } from '../lib/koreanPublicHolidays.js'

const WEEKDAYS = [['일', 'Sun'], ['월', 'Mon'], ['화', 'Tue'], ['수', 'Wed'], ['목', 'Thu'], ['금', 'Fri'], ['토', 'Sat']]
const VISIBLE_EVENTS = 2
const HOLIDAY_COLORS = ['#f8e4e7', '#921f32']
const EVENT_COLORS = [
  ['#e1eaf9', '#244676'],
  ['#e0eee4', '#305c43'],
  ['#f8e6d8', '#774423'],
  ['#eee5f6', '#644281'],
  ['#f7e2e8', '#78394e'],
]
const pad = (number) => String(number).padStart(2, '0')

export default function ItineraryCalendar({ periods }) {
  const { lang, t } = useLanguage()
  const [today] = useState(() => new Date())
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [expandedDate, setExpandedDate] = useState(null)
  const orderedPeriods = [...periods].sort((a, b) => a.number - b.number)
  const topRowPeriods = []
  const lowerRowIds = new Set()
  for (const period of orderedPeriods) {
    const overlapsTopRow = topRowPeriods.some(({ start, end }) => period.start <= end && period.end >= start)
    if (overlapsTopRow) lowerRowIds.add(period.id)
    else topRowPeriods.push(period)
  }
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const offset = month.getDay()
  const dayCount = new Date(year, monthIndex + 1, 0).getDate()
  const rowCount = Math.ceil((offset + dayCount) / 7)
  const locale = lang === 'en' ? 'en-US' : 'ko-KR'
  const todayKey = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
  const monthLabel = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long' }).format(month)

  function eventsForDate(date) {
    if (!date) return []
    const events = orderedPeriods.filter(({ start, end }) => date >= start && date <= end)
    const holiday = getKoreanPublicHoliday(date)
    if (holiday) events.push({ id: `holiday-${date}`, title: holiday, holiday: true })
    return events
  }

  const selectedEvents = eventsForDate(expandedDate)
  const selectedLabel = expandedDate && new Intl.DateTimeFormat(locale, {
    month: 'long', day: 'numeric', weekday: 'long',
  }).format(new Date(`${expandedDate}T12:00:00`))

  function moveMonth(offset) {
    setExpandedDate(null)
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
        const dayEvents = dates.map(eventsForDate)
        const segments = Array.from({ length: VISIBLE_EVENTS }, (_, lane) => {
          const entries = []
          dayEvents.forEach((events, column) => {
            const singleLowerRow = events.length === 1 && lowerRowIds.has(events[0].id)
            const event = singleLowerRow
              ? (lane === 1 ? events[0] : undefined)
              : (events.length > VISIBLE_EVENTS && lane === 1 ? undefined : events[lane])
            if (!event) return
            const previous = entries.at(-1)
            if (previous?.id === event.id && previous.last === column - 1) previous.last = column
            else entries.push({ ...event, lane, first: column, last: column })
          })
          return entries
        }).flat()
        return (
          <div className="itinerary-calendar-week" key={week}>
            {dates.map((date, column) => {
              const holiday = getKoreanPublicHoliday(date)
              return (
                <span
                  className="itinerary-calendar-day"
                  key={column}
                  style={{ gridColumn: column + 1 }}
                  data-holiday={Boolean(holiday) || undefined}
                  data-selected={Boolean(date && expandedDate === date) || undefined}
                >
                  {date && (
                    <button
                      type="button"
                      aria-label={holiday ? `${date} ${holiday}` : date}
                      title={holiday}
                      aria-expanded={expandedDate === date}
                      onClick={() => setExpandedDate((previous) => previous === date ? null : date)}
                    >
                      <time dateTime={date} aria-current={date === todayKey ? 'date' : undefined}>{firstDay + column}</time>
                    </button>
                  )}
                </span>
              )
            })}
            {segments.map(({ id, number, title, holiday, lane, first, last }) => {
              const [backgroundColor, color] = holiday ? HOLIDAY_COLORS : EVENT_COLORS[(number - 1) % EVENT_COLORS.length]
              const style = { gridColumn: `${first + 1} / ${last + 2}`, gridRow: lane + 2, backgroundColor, color }
              if (holiday) {
                return (
                  <span key={id} className="itinerary-calendar-event" title={title} style={style}>
                    <span className="itinerary-calendar-event-title">{title}</span>
                  </span>
                )
              }
              return (
                <Link
                  className="itinerary-calendar-event"
                  key={`${id}-${lane}-${first}`}
                  to={`/itineraries/${id}`}
                  title={title}
                  style={style}
                >
                  <span className="itinerary-number">{number}</span>
                  <span className="itinerary-calendar-event-title">{title}</span>
                </Link>
              )
            })}
            {dayEvents.map((events, column) => {
              const extra = events.length > VISIBLE_EVENTS ? events.length - 1 : 0
              const date = dates[column]
              return extra > 0 && (
                <button
                  key={date}
                  type="button"
                  className="itinerary-calendar-more"
                  style={{ gridColumn: column + 1 }}
                  aria-label={t(`${date} 일정 ${extra}개 더 보기`, `${date}, ${extra} more events`)}
                  aria-expanded={expandedDate === date}
                  onClick={() => setExpandedDate((previous) => previous === date ? null : date)}
                >
                  +{extra}
                </button>
              )
            })}
          </div>
        )
      })}
      {expandedDate && (
        <section className="itinerary-calendar-day-view" aria-labelledby="itinerary-calendar-selected-date">
          <div className="itinerary-calendar-day-heading">
            <h3 id="itinerary-calendar-selected-date">{selectedLabel}</h3>
            <button type="button" onClick={() => setExpandedDate(null)}>{t('접기', 'Collapse')}</button>
          </div>
          {selectedEvents.length ? (
            <ul className="itinerary-calendar-extra">
              {selectedEvents.map(({ id, number, title, holiday }) => {
                if (holiday) return <li key={id}><span className="itinerary-calendar-holiday-card">{title}</span></li>
                const [tint, accent] = EVENT_COLORS[(number - 1) % EVENT_COLORS.length]
                return (
                  <li key={id}>
                    <Link to={`/itineraries/${id}`} style={{ '--itinerary-event-tint': tint, '--itinerary-event-accent': accent }}>
                      <span className="itinerary-number">{number}</span> {title}
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : <p className="small">{t('이날은 일정이 없어요.', 'No itineraries on this day.')}</p>}
        </section>
      )}
    </section>
  )
}
