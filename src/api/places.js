// 관광지·카테고리·코스 API (명세 11~13, 15~17, 32, 33). 로그인 없이도 부를 수 있다.
import { request, requestPublic } from './client.js'

const PAGE_SIZE = 100

/** query: {q, category_id, group, sort: 'distance'|'bookmarks'|'name', lat, lng, page, size} */
export const listPlaces = (query, { signal } = {}) => requestPublic('/places', { query, signal })

export async function listAllPlaces(query = {}, { signal } = {}) {
  const filters = { ...query, size: PAGE_SIZE }
  const first = await listPlaces({ ...filters, page: 1 }, { signal })
  const pageCount = Math.ceil(first.total / (first.size || PAGE_SIZE))
  const remaining = await Promise.all(Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => (
    listPlaces({ ...filters, page: index + 2 }, { signal })
  )))
  const items = first.items.concat(remaining.flatMap((page) => page.items))
  return { ...first, items }
}

export const getPlace = (placeId, { signal, anonymous = false } = {}) =>
  (anonymous ? requestPublic : request)(`/places/${placeId}`, { signal })

export const getOperatingInfo = (placeId) => request(`/places/${placeId}/operating-info`)

/** 오디에서 받으면 source='odii'(음원 audio_url 포함), 못 받으면 source='sample'(임시 대본) */
export const getScript = (placeId) => request(`/places/${placeId}/script`)

/** 서울시 실시간 도시데이터. 못 받으면 level=null, is_available=false */
export const getCongestion = (placeId) => request(`/places/${placeId}/congestion`)

export const getCourse = (courseId) => request(`/courses/${courseId}`)
