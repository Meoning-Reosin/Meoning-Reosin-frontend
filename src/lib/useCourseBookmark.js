/**
 * 공개 코스 찜 켜고 끄기. 전체 공개 코스(S22), 공개 코스 상세(S22-A), 찜한 공개 코스(S21-A)에서 쓴다.
 *
 *   const { saved, count, toggle, busy } = useCourseBookmark(course, { next, onChange })
 *   course: 백엔드 공개 코스 카드·상세 (course_id, is_bookmarked, bookmark_count)
 *   next: 로그인 후 돌아올 주소
 *
 * 장소 찜(useBookmark)과 같은 방식: 누르는 즉시 화면을 바꾸고, 실패하면 되돌린다.
 *   찜: PUT /public-courses/{id}/bookmark (바뀐 찜 수가 옴) / 해제: DELETE (204)
 */
import { useState } from 'react'
import { bookmarkCourse, unbookmarkCourse } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from './notify.js'

export default function useCourseBookmark(course, { next, onChange } = {}) {
  const { t } = useLanguage()
  const { loading, requireLogin } = useAuth()
  const key = `${course?.course_id}|${course?.is_bookmarked}|${course?.bookmark_count}`
  const [state, setState] = useState({ key: null, saved: false, count: 0 })
  const [busy, setBusy] = useState(false)
  const current =
    state.key === key ? state : { key, saved: Boolean(course?.is_bookmarked), count: course?.bookmark_count ?? 0 }

  async function toggle() {
    if (!course || busy || loading) return
    if (!requireLogin(next ?? `/community/${course.course_id}`, 'bookmark')) return

    const before = current
    const after = { key, saved: !before.saved, count: Math.max(0, before.count + (before.saved ? -1 : 1)) }
    setState(after)
    setBusy(true)
    try {
      let count = after.count
      if (after.saved) {
        const result = await bookmarkCourse(course.course_id)
        count = result.bookmark_count
        setState({ key, saved: true, count })
      } else {
        await unbookmarkCourse(course.course_id)
      }
      notify(after.saved ? t('코스를 찜했어요.', 'Walk saved.') : t('찜을 해제했어요.', 'Removed.'))
      onChange?.(after.saved, course.course_id, count)
    } catch (error) {
      setState(before)
      notify(error.message || t('찜을 바꾸지 못했어요.', 'Could not update your saves.'))
    } finally {
      setBusy(false)
    }
  }

  return { saved: current.saved, count: current.count, toggle, busy: busy || loading }
}
