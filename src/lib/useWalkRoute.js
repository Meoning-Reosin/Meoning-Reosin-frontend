/**
 * 장소 순서대로 실제 걷는 길 받기 (API 63).
 *
 *   const walk = useWalkRoute(items.map((item) => item.place.place_id))
 *   walk: null(받는 중·실패·장소 1곳 이하) | {legs, total_distance_m, total_walk_minutes, source}
 *
 * 못 받으면 null이다. 지도는 직선으로 방문 순서를 표시하고, 시간은 상세 응답을 쓴다.
 */
import { useEffect, useState } from 'react'
import { getWalkRoute } from '../api/directions.js'

const MAX_STOPS_PER_REQUEST = 15

async function loadWalkRoute(placeIds) {
  if (placeIds.length <= MAX_STOPS_PER_REQUEST) return getWalkRoute(placeIds)

  const segments = []
  // 앞 요청의 마지막 장소를 다음 요청의 첫 장소로 이어 준다.
  for (let start = 0; start < placeIds.length - 1; start += MAX_STOPS_PER_REQUEST - 1) {
    segments.push(placeIds.slice(start, start + MAX_STOPS_PER_REQUEST))
  }
  const routes = await Promise.all(segments.map(getWalkRoute))
  return {
    legs: routes.flatMap((route) => route.legs),
    total_distance_m: routes.reduce((sum, route) => sum + route.total_distance_m, 0),
    total_walk_minutes: routes.reduce((sum, route) => sum + route.total_walk_minutes, 0),
    source: routes.every((route) => route.source === 'tmap') ? 'tmap' : 'estimate',
  }
}

export default function useWalkRoute(placeIds) {
  const key = placeIds.join(',')
  const [state, setState] = useState({ key: null, data: null })

  useEffect(() => {
    if (placeIds.length < 2 || state.key === key) return
    let cancelled = false
    loadWalkRoute(placeIds)
      .then((data) => !cancelled && setState({ key, data }))
      .catch(() => !cancelled && setState({ key, data: null }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return state.key === key ? state.data : null
}
