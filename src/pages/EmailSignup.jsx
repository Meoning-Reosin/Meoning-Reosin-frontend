/**
 * 이메일 가입. 주소: /signup/email
 * 1단계: 이메일 → POST /auth/email/signup/code (6자리 코드 메일, 60초에 한 번)
 *        이미 Google·카카오·네이버로 가입된 이메일이면 그 방법을 알려 준다.
 * 2단계: 코드 + 비밀번호(8~64자, 영문·숫자) + 닉네임 + 약관 동의 → POST /auth/email/signup → 바로 로그인
 * (로컬 개발은 백엔드 MAIL_MODE=console 이라 메일 대신 백엔드 터미널에 코드가 찍힌다)
 */
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { emailSignup, sendSignupCode } from '../api/auth.js'
import { saveLoginNext, takeLoginNext, useAuth } from '../auth/AuthContext.jsx'
import ConsentChecks, { consentBody, initialConsents } from '../components/ConsentChecks.jsx'
import Header from '../components/Header.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { authErrorMessage, isValidPassword, PASSWORD_RULE } from '../lib/authText.js'
import notify from '../lib/notify.js'
import useCodeCooldown from '../lib/useCodeCooldown.js'

export default function EmailSignup() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const { setUser } = useAuth()
  const [step, setStep] = useState('email') // 'email' | 'form'
  const [email, setEmail] = useState('')
  const [form, setForm] = useState(() => ({ ...initialConsents(), code: '', password: '', confirm: '', nickname: '' }))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [cooldown, setCooldown] = useCodeCooldown()
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }))

  const nickname = form.nickname.trim()
  const passwordOk = isValidPassword(form.password)
  const confirmOk = form.password === form.confirm
  const canSubmit =
    /^\d{6}$/.test(form.code) && passwordOk && confirmOk && nickname.length >= 2 && form.terms && form.privacy && !busy

  async function sendCode(event) {
    event?.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      await sendSignupCode(email.trim())
      setStep('form')
      setCooldown(60)
      notify(t('인증 코드를 보냈어요. 메일함을 확인해 주세요.', 'We sent a code. Check your inbox.'))
    } catch (error) {
      if (error.code === 'EMAIL_CODE_TOO_SOON') {
        setStep('form')
        setCooldown(error.detail?.retry_after ?? 60)
      }
      setMessage(authErrorMessage(error, t))
    } finally {
      setBusy(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const user = await emailSignup({
        email: email.trim(),
        code: form.code,
        password: form.password,
        nickname,
        language: lang,
        ...consentBody(form),
      })
      setUser(user)
      saveLoginNext(location.state?.next)
      notify(t('가입을 마쳤어요. 환영해요!', 'You’re all set. Welcome!'))
      navigate(takeLoginNext(), { replace: true })
    } catch (error) {
      setBusy(false)
      setMessage(authErrorMessage(error, t))
    }
  }

  return (
    <>
      <Header />
      <main className="pad bottomspace">
        <h1>{t('이메일로 가입하기', 'Sign up with email')}</h1>

        {message && (
          <p className="auth-message" role="alert">
            {message}
          </p>
        )}

        {step === 'email' ? (
          <form className="auth-form" onSubmit={sendCode}>
            <p>{t('가입할 이메일로 6자리 인증 코드를 보내 드려요.', 'We’ll send a 6-digit code to your email.')}</p>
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
            <button className="primary" type="submit" disabled={busy || !email.trim()}>
              {busy ? t('보내는 중…', 'Sending…') : t('인증 코드 받기', 'Send code')}
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            <p>
              {t(`${email.trim()}(으)로 보낸 코드를 넣어 주세요. 10분 동안 쓸 수 있어요.`, `Enter the code sent to ${email.trim()}. It’s valid for 10 minutes.`)}
            </p>
            <div className="auth-code-row">
              <button type="button" className="linkbtn inline" disabled={busy || cooldown > 0} onClick={() => sendCode()}>
                {cooldown > 0 ? t(`다시 받기 (${cooldown}초)`, `Resend (${cooldown}s)`) : t('코드 다시 받기', 'Resend code')}
              </button>
              <button type="button" className="linkbtn inline" onClick={() => setStep('email')}>
                {t('이메일 바꾸기', 'Change email')}
              </button>
            </div>

            <label className="sw-field">
              <span className="small">{t('인증 코드 (6자리)', 'Code (6 digits)')}</span>
              <input
                type="text"
                className="search"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={form.code}
                onChange={(event) => set('code')(event.target.value.replace(/\D/g, ''))}
              />
            </label>
            <label className="sw-field">
              <span className="small">{t('비밀번호', 'Password')} · {PASSWORD_RULE(t)}</span>
              <input
                type="password"
                className="search"
                autoComplete="new-password"
                maxLength={64}
                value={form.password}
                onChange={(event) => set('password')(event.target.value)}
              />
            </label>
            {form.password && !passwordOk && <p className="small auth-hint">{PASSWORD_RULE(t)}</p>}
            <label className="sw-field">
              <span className="small">{t('비밀번호 확인', 'Confirm password')}</span>
              <input
                type="password"
                className="search"
                autoComplete="new-password"
                maxLength={64}
                value={form.confirm}
                onChange={(event) => set('confirm')(event.target.value)}
              />
            </label>
            {form.confirm && !confirmOk && (
              <p className="small auth-hint">{t('비밀번호가 서로 달라요.', 'Passwords don’t match.')}</p>
            )}
            <label className="sw-field">
              <span className="small">{t('닉네임 (2~20자)', 'Nickname (2–20 chars)')}</span>
              <input
                type="text"
                className="search"
                maxLength={20}
                value={form.nickname}
                onChange={(event) => set('nickname')(event.target.value)}
              />
            </label>

            <ConsentChecks form={form} set={set} />

            <button className="primary" type="submit" disabled={!canSubmit}>
              {busy ? t('가입하는 중…', 'Joining…') : t('동의하고 가입하기', 'Agree and sign up')}
            </button>
          </form>
        )}

        <div className="auth-links">
          <Link to="/login" state={location.state}>
            {t('로그인 화면으로', 'Back to sign in')}
          </Link>
        </div>
      </main>
    </>
  )
}
