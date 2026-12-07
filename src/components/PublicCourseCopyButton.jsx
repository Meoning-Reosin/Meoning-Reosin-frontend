import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { copyCourse, unbookmarkCourse } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'
import Icon from './icons.jsx'

export default function PublicCourseCopyButton({
  course, next, className, iconOnly = false, copyLabel, disabled, onBusyChange, onRemovedFromSaved,
}) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { requireLogin } = useAuth()
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const text = course.is_mine
    ? t('내 일정에서 고치기', 'Edit in my walks')
    : copied
      ? t('찜 해제 다시 시도', 'Retry removing from saves')
      : (copyLabel ?? t('내 일정에 복사', 'Copy to my walks'))

  function notifySaved(message) {
    notify(message, { label: t('내 코스 바로가기 →', 'Go to my courses →'), onClick: () => navigate('/itineraries') })
  }

  async function copyFromSaved() {
    if (!copied) {
      await copyCourse(course.course_id)
      setCopied(true)
    }

    try {
      await unbookmarkCourse(course.course_id)
    } catch {
      notifySaved(t('내 코스에 담았어요. 찜 해제를 다시 시도해 주세요.', 'Added to my courses. Please retry removing it from your saves.'))
      return
    }
    onRemovedFromSaved(course.course_id)
    notifySaved(t('내 코스에 담았어요.', 'Added to my courses.'))
  }

  async function openWalk() {
    if (busy || disabled || !requireLogin(next, 'itinerary')) return
    if (course.is_mine) {
      navigate(`/itineraries/${course.course_id}`)
      return
    }
    setBusy(true)
    onBusyChange?.(true)
    try {
      if (onRemovedFromSaved) {
        await copyFromSaved()
        return
      }
      const result = await copyCourse(course.course_id)
      notify(t('내 일정으로 복사했어요.', 'Added to your walks.'))
      navigate(`/itineraries/${result.itinerary_id}`)
    } catch (error) {
      notify(error.message || t('코스를 복사하지 못했어요.', 'Could not copy the course.'))
    } finally {
      setBusy(false)
      onBusyChange?.(false)
    }
  }

  return (
    <button
      type="button"
      className={className}
      disabled={busy || disabled}
      aria-label={iconOnly ? `${course.title} · ${text}` : undefined}
      onClick={openWalk}
    >
      {iconOnly ? <Icon name={course.is_mine ? 'calendar' : 'calendarPlus'} /> : text}
    </button>
  )
}
