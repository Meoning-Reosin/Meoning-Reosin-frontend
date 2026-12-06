// 공개 코스 API (명세 44, 45, 53~58). 목록·상세는 로그인 없이도 볼 수 있다.
// 공개 코스 번호(course_id)는 원래 여행 일정 번호와 같다 (일정에 '공개' 표시를 한 것).
import { request, requestPublic } from './client.js'

/** 44. 내 일정을 전체 공개 코스에 올린다. 공개 코스 상세를 돌려준다. */
export const publishItinerary = (itineraryId) => request(`/itineraries/${itineraryId}/publication`, { method: 'PUT' })

/** 45. 비공개로 바꾼다 (204). */
export const unpublishItinerary = (itineraryId) => request(`/itineraries/${itineraryId}/publication`, { method: 'DELETE' })

/** 53. 찜 수가 많은 순, 같으면 최근에 공개한 순. */
export const listPublicCourses = ({ page, size, period } = {}) => requestPublic('/public-courses', { query: { page, size, period } })

/** 54 */
export const getPublicCourse = (courseId) => request(`/public-courses/${courseId}`)

/** 55. {course_id, bookmark_count, is_bookmarked} */
export const bookmarkCourse = (courseId) => request(`/public-courses/${courseId}/bookmark`, { method: 'PUT' })

/** 56 (204) */
export const unbookmarkCourse = (courseId) => request(`/public-courses/${courseId}/bookmark`, { method: 'DELETE' })

/** 57. 최근에 찜한 것부터. */
export const listBookmarkedCourses = ({ page, size } = {}, { signal } = {}) =>
  request('/bookmarks/courses', { query: { page, size }, signal })

/** 58. 내 새 일정으로 복사. {itinerary_id, added_count} */
export const copyCourse = (courseId) => request(`/public-courses/${courseId}/copy`, { method: 'POST' })
