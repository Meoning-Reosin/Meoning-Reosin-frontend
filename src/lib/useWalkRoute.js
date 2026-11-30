/**
 * 장소 순서대로 실제 걷는 길 받기 (API 63).
 *
 *   const walk = useWalkRoute(items.map((item) => item.place.place_id))
 *   walk: null(받는 중·실패·장소 1곳 이하) | {legs, total_distance_m, total_walk_minutes, source}
 *
 * 못 받으면 null 이라서, 화면은 지금처럼 직선과 일정 상세의 어림값을 보여 준다.
 */
import { useEffect, useState } from 'react'
import { getWalkRoute } from '../api/directions.js'

export default function useWalkRoute(placeIds) {
  const key = placeIds.join(',')
  const [state, setState] = useState({ key: null, data: null })

  useEffect(() => {
    if (placeIds.length < 2 || state.key === key) return
    let cancelled = false
    getWalkRoute(placeIds)
      .then((data) => !cancelled && setState({ key, data }))
      .catch(() => !cancelled && setState({ key, data: null }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return state.key === key ? state.data : null
}
