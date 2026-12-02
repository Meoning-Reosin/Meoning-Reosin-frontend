/**
 * 로그인 후 돌아오는 화면 (화면 ID 없음). 주소: /login/done
 * 백엔드 콜백이 로그인 쿠키를 심고 여기로 보낸다. 내 정보를 확인한 뒤 원래 가려던 곳으로 보낸다.
 * 문제가 있으면 ?login_error=코드(&provider=) 가 붙어서 온다 (취소, 같은 이메일이 다른 방법으로 가입됨 등).
 * 그 값을 그대로 로그인 화면에 넘겨 알맞은 안내를 보여 준다.
 */
import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { takeLoginNext, useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'

export default function LoginDone() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { refreshUser } = useAuth()

  useEffect(() => {
    let cancelled = false
    async function finish() {
      if (params.get('login_error')) {
        const query = new URLSearchParams({ login_error: params.get('login_error') })
        if (params.get('provider')) query.set('provider', params.get('provider'))
        navigate(`/login?${query}`, { replace: true })
        return
      }
      const me = await refreshUser()
      if (cancelled) return
      if (me) {
        notify(t('로그인했어요.', 'Signed in.'))
        navigate(takeLoginNext(), { replace: true })
      } else {
        notify(t('로그인하지 못했어요. 다시 시도해 주세요.', 'Could not sign in. Please try again.'))
        navigate('/login', { replace: true })
      }
    }
    finish()
    return () => {
      cancelled = true
    }
    // 한 번만 실행
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <main className="pad">
      <p className="small">{t('로그인을 확인하고 있어요…', 'Checking your sign-in…')}</p>
    </main>
  )
}
