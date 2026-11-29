// 관광지·카테고리·코스 API (명세 11~13, 15~17, 32, 33). 로그인 없이도 부를 수 있다.
import { request } from './client.js'

/** query: {q, category_id, group, sort: 'distance'|'bookmarks'|'name', lat, lng, page, size} */
export const listPlaces = (query) => request('/places', { query })

export const getPlace = (placeId) => request(`/places/${placeId}`)

export const getOperatingInfo = (placeId) => request(`/places/${placeId}/operating-info`)

/** 오디에서 받으면 source='odii'(음원 audio_url 포함), 못 받으면 source='sample'(임시 대본) */
export const getScript = (placeId) => request(`/places/${placeId}/script`)

/** 서울시 실시간 도시데이터. 못 받으면 level=null, is_available=false */
export const getCongestion = (placeId) => request(`/places/${placeId}/congestion`)

/** group: 'history' | 'sns' | 'content' | 'festival' */
export const listCategories = (group) => request('/categories', { query: { group } })

/** query: {category_id, group, page, size} */
export const listCourses = (query) => request('/courses', { query })

export const getCourse = (courseId) => request(`/courses/${courseId}`)
