/**
 * 안 읽은 알림 수 (API 65). 위쪽 막대의 종 모양 숫자에 쓴다.
 *
 *   const count = useUnreadCount()       // 로그인 안 했으면 0
 *   refreshUnreadCount()                 // 알림을 읽은 뒤 바로 숫자를 맞출 때
 *
 * - 화면이 보이는 동안 30초마다, 다시 화면으로 돌아왔을 때 한 번 확인한다.
 * - 화면을 옮겨도 숫자가 깜빡이지 않게 마지막 값을 모듈에 기억한다.
 */
import { useEffect, useState } from 'react'
import { getUnreadCount } from '../api/notifications.js'
import { useAuth } from '../auth/AuthContext.jsx'

const POLL_MS = 30_000
const EVENT = 'wcc:unread-count'
let last = 0

export function refreshUnreadCount() {
  window.dispatchEvent(new Event(EVENT))
}

/** 이미 아는 값으로 바로 바꾼다 (읽음 API 응답의 unread_count). */
export function setUnreadCount(value) {
  last = value
  window.dispatchEvent(new CustomEvent(EVENT, { detail: value }))
}

export default function useUnreadCount() {
  const { user } = useAuth()
  const [count, setCount] = useState(last)

  useEffect(() => {
    if (!user) {
      last = 0
      return
    }
    let cancelled = false
    const load = () => {
      if (document.visibilityState === 'hidden') return
      getUnreadCount()
        .then((data) => {
          last = data.unread_count
          if (!cancelled) setCount(last)
        })
        .catch(() => {})
    }
    const onEvent = (event) => {
      if (typeof event.detail === 'number') setCount(event.detail)
      else load()
    }
    load()
    const timer = setInterval(load, POLL_MS)
    document.addEventListener('visibilitychange', load)
    window.addEventListener(EVENT, onEvent)
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
      window.removeEventListener(EVENT, onEvent)
    }
  }, [user])

  return user ? count : 0
}
