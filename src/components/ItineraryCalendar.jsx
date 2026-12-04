import { useState } from 'react'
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
      <table aria-label={monthLabel}>
        <thead><tr>{WEEKDAYS.map(([ko, en]) => <th key={en} scope="col">{t(ko, en)}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: rowCount }, (_, week) => (
            <tr key={week}>
              {WEEKDAYS.map(([, en], column) => {
                const day = week * 7 + column - offset + 1
                if (day < 1 || day > dayCount) return <td key={en} />
                const date = `${year}-${pad(monthIndex + 1)}-${pad(day)}`
                const active = periods.filter(({ start, end }) => date >= start && date <= end)
                const titles = active.map(({ title }) => title)
                const joinsLeft = column > 0 && day > 1 && active.some(({ start }) => start < date)
                const joinsRight = column < 6 && day < dayCount && active.some(({ end }) => end > date)
                return (
                  <td key={en}>
                    <time
                      dateTime={date}
                      className={active.length ? 'has-walk' : undefined}
                      data-joins-left={joinsLeft || undefined}
                      data-joins-right={joinsRight || undefined}
                      title={titles.join(', ') || undefined}
                    >
                      {day}{titles.length > 0 && <span className="itinerary-calendar-a11y"> · {titles.join(', ')}</span>}
                    </time>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
