/**
 * 비밀번호 찾기 (이메일 가입 회원). 주소: /login/reset
 * 1단계: 이메일 → POST /auth/email/password-reset/code
 *        가입하지 않은 이메일이어도 똑같이 "보냈어요"라고 답한다 (가입 여부를 알 수 없게).
 * 2단계: 코드 + 새 비밀번호 → POST /auth/email/password-reset → 모든 기기 로그아웃 → 로그인 화면으로
 */
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { resetPassword, sendResetCode } from '../api/auth.js'
import Header from '../components/Header.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { authErrorMessage, isValidPassword, PASSWORD_RULE } from '../lib/authText.js'
import notify from '../lib/notify.js'
import useCodeCooldown from '../lib/useCodeCooldown.js'

export default function PasswordReset() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [cooldown, setCooldown] = useCodeCooldown()

  const passwordOk = isValidPassword(password)
  const canSubmit = /^\d{6}$/.test(code) && passwordOk && password === confirm && !busy

  async function sendCode(event) {
    event?.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      await sendResetCode(email.trim())
      setStep('form')
      setCooldown(60)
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
      await resetPassword(email.trim(), code, password)
      notify(t('비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요.', 'Password changed. Sign in with your new password.'))
      navigate('/login', { replace: true, state: location.state })
    } catch (error) {
      setBusy(false)
      setMessage(authErrorMessage(error, t))
    }
  }

  return (
    <>
      <Header />
      <main className="pad bottomspace">
        <h1>{t('비밀번호 찾기', 'Reset password')}</h1>

        {message && (
          <p className="auth-message" role="alert">
            {message}
          </p>
        )}

        {step === 'email' ? (
          <form className="auth-form" onSubmit={sendCode}>
            <p>
              {t(
                '이메일로 가입했다면, 가입한 이메일로 재설정 코드를 보내 드려요.',
                'If you signed up with email, we’ll send a reset code to that address.',
              )}
            </p>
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
              {busy ? t('보내는 중…', 'Sending…') : t('재설정 코드 받기', 'Send reset code')}
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            <p>
              {t(
                `${email.trim()}(으)로 가입한 계정이 있으면 코드를 보냈어요. 메일이 안 오면 가입한 이메일이 맞는지, 소셜 로그인으로 가입하지 않았는지 확인해 주세요.`,
                `If ${email.trim()} has an email account, we sent a code. No email? Check the address, or whether you signed up with a social account.`,
              )}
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
              <span className="small">{t('재설정 코드 (6자리)', 'Reset code (6 digits)')}</span>
              <input
                type="text"
                className="search"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
              />
            </label>
            <label className="sw-field">
              <span className="small">{t('새 비밀번호', 'New password')} · {PASSWORD_RULE(t)}</span>
              <input
                type="password"
                className="search"
                autoComplete="new-password"
                maxLength={64}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {password && !passwordOk && <p className="small auth-hint">{PASSWORD_RULE(t)}</p>}
            <label className="sw-field">
              <span className="small">{t('새 비밀번호 확인', 'Confirm new password')}</span>
              <input
                type="password"
                className="search"
                autoComplete="new-password"
                maxLength={64}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </label>
            {confirm && password !== confirm && (
              <p className="small auth-hint">{t('비밀번호가 서로 달라요.', 'Passwords don’t match.')}</p>
            )}
            <button className="primary" type="submit" disabled={!canSubmit}>
              {busy ? t('바꾸는 중…', 'Saving…') : t('비밀번호 바꾸기', 'Change password')}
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
