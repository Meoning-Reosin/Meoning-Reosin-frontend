/**
 * 공개 코스 상세 받기 (S22-A 상세, 공개 코스 동선 지도).
 *
 *   const { course, route, error, loading } = usePublicCourse(courseId)
 *   route: 일정 화면 부품(RouteSummary, RouteStops, RouteMap)에 그대로 넣을 수 있게 바꾼 모양
 *          {items: [{item_id, place, walk_minutes_from_previous, distance_m_from_previous}], total_*_minutes}
 * 로그인·로그아웃하면 찜 여부(is_bookmarked)를 다시 받는다.
 */
import { useEffect, useState } from 'react'
import { getPublicCourse } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export function toRoute(course) {
  return {
    items: course.places.map((p) => ({
      item_id: p.place_id,
      place: p,
      walk_minutes_from_previous: p.walk_minutes_from_previous,
      distance_m_from_previous: p.distance_m_from_previous,
    })),
    total_walk_minutes: course.total_walk_minutes,
    total_visit_minutes: course.total_visit_minutes,
    total_minutes: course.total_minutes,
  }
}

export default function usePublicCourse(courseId) {
  const { lang } = useLanguage()
  const { user } = useAuth()
  const [state, setState] = useState({ key: null, course: null, error: null })
  const key = `${courseId}|${lang}|${user?.id}`

  useEffect(() => {
    let cancelled = false
    getPublicCourse(courseId)
      .then((course) => !cancelled && setState({ key, course, error: null }))
      .catch((error) => !cancelled && setState({ key, course: null, error }))
    return () => {
      cancelled = true
    }
  }, [courseId, key])

  const ready = state.key === key
  const course = ready ? state.course : null
  return { course, route: course ? toRoute(course) : null, error: ready ? state.error : null, loading: !ready }
}
