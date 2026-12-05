// 길 찾기 API (명세 14, 63). 로그인 없이 부를 수 있다.
// 응답의 source 가 'tmap' 이면 실제 걷는 길, 'estimate' 면 직선거리로 어림한 값(TMAP을 못 받았을 때).
import { request } from './client.js'

/** 현재 위치 → 장소. {distance_m, walk_minutes, path: [[lat, lng], ...], source, map_links: {naver_app, naver_transit_app, naver, google}} */
export const getDirections = (placeId, { lat, lng }) => request(`/places/${placeId}/directions`, { query: { lat, lng } })

/** 장소 여러 곳을 순서대로. {legs: [{from_place_id, to_place_id, distance_m, walk_minutes, path, source}], total_distance_m, total_walk_minutes, source} */
export const getWalkRoute = (placeIds) => request('/routes/walk', { query: { place_ids: placeIds.join(',') } })
