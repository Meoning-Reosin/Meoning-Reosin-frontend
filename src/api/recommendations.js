// 다음 장소 추천·연결 설명 API (명세 18, 19). 로그인 없이도 부를 수 있다 (로그인하면 찜 여부가 함께 온다).
import { request } from './client.js'

/** query: {chip_axis, chip_tag, remaining_minutes, lat, lng, size} — 칩은 응답 filters의 axis·tag를 그대로 */
export const getRecommendations = (placeId, query) => request(`/places/${placeId}/recommendations`, { query })

/** query: {chip_axis, chip_tag} — S14에서 고른 칩. 없으면 전체 */
export const getRelation = (placeId, targetPlaceId, query) =>
  request(`/places/${placeId}/relations/${targetPlaceId}`, { query })
