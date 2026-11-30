/**
 * S17 로그인 · 회원가입. 주소: /login
 * - 소셜 로그인(카카오·네이버·Google): 백엔드 로그인 시작 주소로 페이지를 옮긴다 (API 5, 리다이렉트 방식).
 *   → 그 서비스 화면 → 백엔드 콜백 → 기존 회원은 /login/done, 처음 온 사람은 /signup 으로 돌아온다.
 *   (백엔드 .env 의 FRONTEND_URL, FRONTEND_SIGNUP_URL 이 이 두 주소여야 한다)
 *   문제가 생기면 /login?login_error=코드(&provider=) 로 돌아온다 (예: 같은 이메일이 Google로 가입돼 있음).
 * - 이메일 로그인: 이 화면에서 바로. 가입은 /signup/email, 비밀번호 찾기는 /login/reset.
 * 로그인 후 돌아갈 곳은 state.next (없으면 마이페이지).
 */
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { emailLogin } from '../api/auth.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import SocialLoginButtons from '../components/SocialLoginButtons.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { authErrorMessage, loginErrorMessage } from '../lib/authText.js'
import notify from '../lib/notify.js'

export default function Login() {
  const { t } = useLanguage()
  const { user, setUser } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const next = location.state?.next
  const params = new URLSearchParams(location.search)
  const error = params.get('login_error')
  const errorProvider = params.get('provider')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  // 소셜 로그인 콜백이 ?login_error= 로 돌려보냈으면 그 안내로 시작한다
  const [message, setMessage] = useState(() => (error ? loginErrorMessage(error, errorProvider, t) : ''))

  if (user) return <Navigate to={next || '/profile'} replace />

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const me = await emailLogin(email.trim(), password)
      setUser(me)
      notify(t('로그인했어요.', 'Signed in.'))
      navigate(next || '/profile', { replace: true })
    } catch (err) {
      setBusy(false)
      setMessage(authErrorMessage(err, t))
    }
  }

  return (
    <>
      <Header />
      <main className="pad bottomspace">
        <h1>{t('로그인 · 회원가입', 'Sign in or sign up')}</h1>
        <p>{t('일정 저장과 프로필 편집은 로그인 후 이용할 수 있어요.', 'Sign in to save walks and edit your profile.')}</p>

        {message && (
          <p className="auth-message" role="alert">
            {message}
          </p>
        )}

        <section className="auth-panel">
          <SocialLoginButtons next={next} />
          <p className="small">
            {t('처음이면 약관 동의 후 가입이 끝나요.', 'First-time users agree to the terms to finish joining.')}
          </p>
        </section>

        <div className="auth-divider">
          <span>{t('또는 이메일로', 'or with email')}</span>
        </div>

        <form className="auth-form" onSubmit={submit}>
          <label className="sw-field">
            <span className="small">{t('이메일', 'Email')}</span>
            <input
              type="email"
              className="search"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="sw-field">
            <span className="small">{t('비밀번호', 'Password')}</span>
            <input
              type="password"
              className="search"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button className="primary" type="submit" disabled={busy || !email.trim() || !password}>
            {busy ? t('로그인하는 중…', 'Signing in…') : t('이메일로 로그인', 'Sign in with email')}
          </button>
        </form>

        <div className="auth-links">
          <Link to="/signup/email" state={{ next }}>
            {t('이메일로 가입하기', 'Sign up with email')}
          </Link>
          <Link to="/login/reset" state={{ next }}>
            {t('비밀번호 찾기', 'Forgot password?')}
          </Link>
        </div>
      </main>
    </>
  )
}
