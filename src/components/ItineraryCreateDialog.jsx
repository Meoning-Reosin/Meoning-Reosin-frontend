import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createItinerary } from '../api/itineraries.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { validEndDate } from '../lib/itineraryDates.js'
import ItineraryDateField from './ItineraryDateField.jsx'

export default function ItineraryCreateDialog({ confirmText, onCreated, onClose }) {
  const { t } = useLanguage()
  const id = useId()
  const dialog = useRef(null)
  const input = useRef(null)
  const [title, setTitle] = useState(() => t('서울 산책', 'Seoul walk'))
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
    input.current.select()
  }, [])

  function changeStartDate(value) {
    setStartDate(value)
    if (!validEndDate(value, endDate)) setEndDate('')
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const trimmed = title.trim()
    if (!trimmed) {
      setError(t('일정 이름을 입력해 주세요.', 'Enter a walk name.'))
      return
    }
    if (endDate && !validEndDate(startDate, endDate)) {
      setError(t('종료일은 시작일보다 빠를 수 없어요.', 'The end date must be on or after the start date.'))
      return
    }

    setError('')
    setSaving(true)
    try {
      const created = await createItinerary({
        title: trimmed,
        travel_date: startDate || null,
        end_date: endDate || null,
      })
      onCreated(created)
    } catch (reason) {
      setError(reason.message || t('일정을 만들지 못했어요.', 'Could not create the walk.'))
      setSaving(false)
    }
  }

  return createPortal(
    <dialog
      ref={dialog}
      className="walk-dialog sw-text-dialog"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) onClose()
      }}
    >
      <form onSubmit={submit} aria-busy={saving}>
        <h2 id={id}>{t('새 일정 만들기', 'New walk')}</h2>
        <label className="small" htmlFor={`${id}-name`}>{t('일정 이름', 'Walk name')}</label>
        <input
          ref={input}
          id={`${id}-name`}
          className="search"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={50}
          readOnly={saving}
        />
        <div className="itinerary-meta small">
          <ItineraryDateField label={t('시작일', 'Start date')} value={startDate} onChange={changeStartDate} disabled={saving} />
          <ItineraryDateField label={t('종료일', 'End date')} value={endDate} min={startDate} onChange={setEndDate} disabled={saving || !startDate} />
        </div>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={saving}>
          {saving ? t('저장 중…', 'Saving…') : confirmText || t('만들기', 'Create')}
        </button>
        <button type="button" className="outline" disabled={saving} onClick={onClose}>{t('취소', 'Cancel')}</button>
      </form>
    </dialog>,
    document.body,
  )
}
