import { useEffect, useState } from 'react'

/** 남은 초를 실제 종료 시각으로 계산해 다른 탭을 보고 돌아와도 시간을 맞춘다. */
export default function useCodeCooldown() {
  const [timer, setTimer] = useState({ endAt: 0, left: 0 })

  const { endAt } = timer
  const active = timer.left > 0

  useEffect(() => {
    if (!active) return
    const update = () => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
      setTimer((current) => current.endAt === endAt ? { ...current, left } : current)
    }
    const id = setInterval(update, 1000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [endAt, active])

  function start(seconds) {
    setTimer({ endAt: Date.now() + seconds * 1000, left: seconds })
  }

  return [timer.left, start]
}
