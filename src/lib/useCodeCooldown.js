import { useEffect, useState } from 'react'

/**
 * 인증 코드 다시 받기까지 남은 초. start(초)로 시작하면 1초마다 줄어든다.
 * 백엔드는 같은 이메일로 60초에 한 번만 보낸다.
 */
export default function useCodeCooldown() {
  const [left, setLeft] = useState(0)
  useEffect(() => {
    if (left <= 0) return undefined
    const id = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [left])
  return [left, setLeft]
}
