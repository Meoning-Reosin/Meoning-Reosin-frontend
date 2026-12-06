/**
 * 안 읽은 알림 수 (API 65). 위쪽 막대의 종 옆 안 읽음 표시에 쓴다.
 *
 *   const count = useUnreadCount()       // 로그인 안 했으면 0
 *   refreshUnreadCount()                 // 알림을 읽은 뒤 바로 숫자를 맞출 때
 *
 * - 화면이 보이는 동안 30초마다, 다시 화면으로 돌아왔을 때 한 번 확인한다.
 * - 화면을 옮겨도 표시가 깜빡이지 않게 마지막 계정과 값을 기억한다.
 */
import { useEffect, useState } from 'react'
import { getUnreadCount } from '../api/notifications.js'
import { useAuth } from '../auth/AuthContext.jsx'

const POLL_MS = 30_000
const EVENT = 'wcc:unread-count'
let last = null

export function refreshUnreadCount() {
  window.dispatchEvent(new Event(EVENT))
}

/** 이미 아는 값으로 바로 바꾼다 (읽음 API 응답의 unread_count). */
export function setUnreadCount(userId, count) {
  last = { userId, count }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: last }))
}

export default function useUnreadCount() {
  const { user } = useAuth()
  const userId = user?.id
  const [snapshot, setSnapshot] = useState(last)

  useEffect(() => {
    if (userId == null) return
    let requestVersion = 0

    const load = () => {
      if (document.visibilityState === 'hidden') return
      const version = ++requestVersion
      getUnreadCount()
        .then((data) => {
          if (version === requestVersion) setUnreadCount(userId, data.unread_count)
        })
        .catch(() => {})
    }

    const onEvent = (event) => {
      if (!event.detail) load()
      else if (event.detail.userId === userId) {
        // 이전 조회 응답이 읽음 처리 직후의 값을 덮지 않도록 한다.
        requestVersion += 1
        setSnapshot(event.detail)
      }
    }

    window.addEventListener(EVENT, onEvent)
    load()
    const timer = setInterval(load, POLL_MS)
    document.addEventListener('visibilitychange', load)
    return () => {
      requestVersion += 1
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
      window.removeEventListener(EVENT, onEvent)
    }
  }, [userId])

  return snapshot && snapshot.userId === userId ? snapshot.count : 0
}
