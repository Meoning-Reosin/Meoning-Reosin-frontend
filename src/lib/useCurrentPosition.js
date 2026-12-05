/**
 * 현재 위치를 읽는다. 처음 열릴 때는 앱에서 위치 이용에 동의한 경우에만 요청한다.
 * refresh를 사용자 클릭에서 호출하면 브라우저의 실제 위치 권한 요청을 시작한다.
 * 받은 좌표는 같은 탭에서 1분 동안 다시 쓴다.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { locationAllowed, locationChoice, setLocationChoice } from './entryFlow.js'

const MAX_AGE_MS = 60_000
const NO_POSITION = { coords: null, checkedAt: 0, failure: null }
let cache = null

function canLocate() {
  return window.isSecureContext && typeof navigator.geolocation?.getCurrentPosition === 'function'
}

function initialState() {
  if (!locationAllowed()) {
    return { ...NO_POSITION, status: locationChoice() === 'denied' ? 'denied' : 'idle' }
  }
  if (cache && Date.now() - cache.at < MAX_AGE_MS) {
    return { ...NO_POSITION, coords: cache.coords, status: 'good', checkedAt: cache.at }
  }
  return { ...NO_POSITION, status: canLocate() ? 'pending' : 'idle' }
}

/** 설정에서 위치 이용을 끌 때 저장해 둔 좌표를 버린다. */
export function clearPositionCache() {
  cache = null
}

export default function useCurrentPosition() {
  const [state, setState] = useState(initialState)
  const locateOnMount = useRef(state.status === 'pending')
  const requestId = useRef(0)

  const refresh = useCallback(({ allowOnce = false } = {}) => {
    const id = ++requestId.current
    cache = null
    if (!canLocate()) {
      setState({ ...NO_POSITION, status: 'denied', failure: 'unsupported' })
      return
    }

    setState((prev) => ({ ...prev, status: 'pending', failure: null }))
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (id !== requestId.current) return
        const coords = { lat: position.coords.latitude, lng: position.coords.longitude }
        const at = position.timestamp || Date.now()
        if (allowOnce && !locationAllowed()) setLocationChoice('once')
        cache = { coords, at }
        setState({ coords, status: 'good', checkedAt: at, failure: null })
      },
      (error) => {
        if (id !== requestId.current) return
        const failure = error.code === 1 ? 'permission' : 'unavailable'
        setState({ ...NO_POSITION, status: 'denied', failure })
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: MAX_AGE_MS },
    )
  }, [])

  useEffect(() => {
    if (locateOnMount.current) refresh()
    return () => {
      requestId.current += 1
    }
  }, [refresh])

  return { ...state, refresh }
}
