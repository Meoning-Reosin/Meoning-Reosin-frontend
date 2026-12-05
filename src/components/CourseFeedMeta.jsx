import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export function CourseFeedLink({ course, className, children }) {
  const base = course.type === 'public' ? '/community' : '/courses'
  return <Link to={`${base}/${course.course_id}`} className={className}>{children}</Link>
}

export default function CourseFeedMeta({ course, showPlaces = false }) {
  const { t } = useLanguage()
  const { author, total_minutes, total_walk_minutes, total_distance_m } = course
  const badge = author.is_official ? t('공식', 'Official') : t('공개 코스', 'Public walk')

  return (
    <>
      <p className="course-feed-author">{badge} · {author.name}</p>
      <p className="course-feed-metrics">
        {t(`총 ${total_minutes}분 · 도보 ${total_walk_minutes}분`, `${total_minutes} min total · ${total_walk_minutes} min walk`)}
        {' · '}{total_distance_m}m
      </p>
      {Number.isSafeInteger(course.itinerary_count) && course.itinerary_count >= 0 && (
        <p>{t(`${course.itinerary_count}명이 담았어요`, `${course.itinerary_count} people added this walk`)}</p>
      )}
      {showPlaces && course.place_count > 0 && (
        <p className="course-feed-stops">
          {t(`${course.place_count}곳`, `${course.place_count} stops`)}
          {course.place_names?.length > 0 && ` · ${course.place_names.join(', ')}`}
        </p>
      )}
    </>
  )
}
