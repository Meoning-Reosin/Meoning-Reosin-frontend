import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export function CourseFeedLink({ course, className, children, state }) {
  const base = course.type === 'public' ? '/community' : '/courses'
  return <Link to={`${base}/${course.course_id}`} className={className} state={state}>{children}</Link>
}

export default function CourseFeedMeta({ course, showPlaces = false, showTravelMetrics = true }) {
  const { t } = useLanguage()
  const { author, total_minutes, total_walk_minutes, total_distance_m, total_visit_minutes } = course
  const badge = author.is_official ? t('공식', 'Official') : t('공개 코스', 'Public walk')
  const count = course.itinerary_count
  const visitTime = Number.isFinite(total_visit_minutes) && total_visit_minutes >= 0
    ? t(`관람시간 ${total_visit_minutes}분`, `Visit time ${total_visit_minutes} min`)
    : ''
  const duration = showTravelMetrics
    ? t(
      `총 ${total_minutes}분 · 도보 ${total_walk_minutes}분 · ${total_distance_m}m`,
      `${total_minutes} min total · ${total_walk_minutes} min walk · ${total_distance_m}m`,
    )
    : visitTime
  const added = Number.isSafeInteger(count) && count >= 0
    ? t(`${count}명이 담았어요`, `${count} ${count === 1 ? 'person' : 'people'} added this walk`)
    : ''
  const metrics = [duration, added].filter(Boolean).join(' · ')

  return (
    <>
      <p className="course-feed-author">{badge} · {author.name}</p>
      {metrics && <p className="course-feed-metrics">{metrics}</p>}
      {showPlaces && course.place_count > 0 && (
        <p className="course-feed-stops">
          {t(`${course.place_count}곳`, `${course.place_count} stops`)}
          {course.place_names?.length > 0 && ` · ${course.place_names.join(', ')}`}
        </p>
      )}
    </>
  )
}
