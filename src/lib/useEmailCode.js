import { useState } from 'react'
import useCodeCooldown from './useCodeCooldown.js'

const CODE_VALID_SECONDS = 10 * 60
const RESEND_SECONDS = 60

/** 가입·재설정 화면의 인증번호 안내용 타이머. 코드 검증은 서버에서 한다. */
export default function useEmailCode(email, sendCode) {
  const [sentTo, setSentTo] = useState(null)
  const [limitedEmail, setLimitedEmail] = useState(null)
  const [remaining, startExpiry] = useCodeCooldown()
  const [cooldown, startCooldown] = useCodeCooldown()

  async function request() {
    try {
      await sendCode(email)
    } catch (error) {
      if (error.code !== 'EMAIL_CODE_TOO_SOON') throw error
      setLimitedEmail(email)
      startCooldown(error.detail?.retry_after ?? RESEND_SECONDS)
      return error
    }

    setSentTo(email)
    setLimitedEmail(email)
    startExpiry(CODE_VALID_SECONDS)
    startCooldown(RESEND_SECONDS)
    return null
  }

  return {
    request,
    remaining: sentTo === email ? remaining : null,
    cooldown: limitedEmail === email ? cooldown : 0,
  }
}
