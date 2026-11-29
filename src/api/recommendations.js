// 다음 장소 추천·연결 설명 API (명세 18, 19). 로그인 없이도 부를 수 있다 (로그인하면 찜 여부가 함께 온다).
import { request } from './client.js'

/** query: {category_id, remaining_minutes, lat, lng, size} */
export const getRecommendations = (placeId, query) => request(`/places/${placeId}/recommendations`, { query })

export const getRelation = (placeId, targetPlaceId) => request(`/places/${placeId}/relations/${targetPlaceId}`)
