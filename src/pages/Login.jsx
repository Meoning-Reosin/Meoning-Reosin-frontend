/** S17 로그인. 이메일과 기존 소셜 인증을 한 화면에서 선택한다. */
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { emailLogin } from '../api/auth.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { AuthEmailField, AuthPasswordField } from '../components/AuthFields.jsx'
import AuthPage from '../components/AuthPage.jsx'
import { useGoBack } from '../components/Header.jsx'
import PolicyButton from '../components/PolicyButton.jsx'
import SocialLoginButtons from '../components/SocialLoginButtons.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { authErrorMessage, loginErrorMessage } from '../lib/authText.js'
import notify from '../lib/notify.js'

export default function Login() {
  const { t } = useLanguage()
  const { user, setUser } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const next = location.state?.next
  const params = new URLSearchParams(location.search)
  const error = params.get('login_error')
  const provider = params.get('provider')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(() => error ? loginErrorMessage(error, provider, t) : '')

  if (user) return <Navigate to={next || '/profile'} replace />

  async function submit(event) {
    event.preventDefault()
    if (busy || !email.trim() || !password) return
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
    <AuthPage
      title={t('로그인', 'Sign in')}
      description={t(
        '일정 저장과 프로필 편집은 로그인 후 이용할 수 있어요.',
        'Sign in to save walks and edit your profile.',
      )}
    >
      <form className="s25-auth-form" onSubmit={submit}>
        <AuthEmailField value={email} onChange={setEmail} disabled={busy} />
        <AuthPasswordField
          label={t('비밀번호', 'Password')}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          maxLength={128}
        />
        {message && <p className="s25-auth-error" role="alert">{message}</p>}
        <button className="primary" type="submit" disabled={busy || !email.trim() || !password}>
          {busy ? t('로그인하는 중…', 'Signing in…') : t('로그인', 'Sign in')}
        </button>
      </form>

      <div className="s25-auth-links s25-auth-shortcuts">
        <Link to="/login/reset" state={{ next }}>{t('비밀번호 찾기', 'Forgot password?')}</Link>
        <Link to="/signup/email" state={{ next }}>{t('회원가입', 'Sign up')}</Link>
      </div>

      <section className="s25-auth-social" aria-label={t('간편 로그인', 'Social sign-in')}>
        <div className="s25-auth-divider" aria-hidden="true">{t('간편 로그인', 'Social sign-in')}</div>
        <SocialLoginButtons next={next} disabled={busy} />
      </section>

      <div className="s25-auth-links s25-auth-footer">
        <button className="s25-auth-text" type="button" onClick={goBack}>{t('둘러보기', 'Keep browsing')}</button>
        <PolicyButton policy="terms" className="s25-auth-text" />
        <PolicyButton policy="privacy" className="s25-auth-text" />
      </div>
    </AuthPage>
  )
}
