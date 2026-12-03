import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { copyCourse } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'
import Icon from './icons.jsx'

export default function PublicCourseCopyButton({ course, next, className, iconOnly = false, copyLabel }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { requireLogin } = useAuth()
  const [busy, setBusy] = useState(false)
  const text = course.is_mine
    ? t('내 일정에서 고치기', 'Edit in my walks')
    : (copyLabel ?? t('내 일정에 복사', 'Copy to my walks'))

  async function openWalk() {
    if (busy || !requireLogin(next)) return
    if (course.is_mine) {
      navigate(`/itineraries/${course.course_id}`)
      return
    }
    setBusy(true)
    try {
      const result = await copyCourse(course.course_id)
      notify(t('내 일정으로 복사했어요.', 'Added to your walks.'))
      navigate(`/itineraries/${result.itinerary_id}`)
    } catch (error) {
      notify(error.message)
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      aria-label={iconOnly ? `${course.title} · ${text}` : undefined}
      onClick={openWalk}
    >
      {iconOnly ? <Icon name="plan" /> : text}
    </button>
  )
}
