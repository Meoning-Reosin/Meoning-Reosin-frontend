/** 이메일 계정의 비밀번호 재설정. 코드 요청, 새 비밀번호, 완료 화면 순서로 표시한다. */
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { resetPassword, sendResetCode } from '../api/auth.js'
import { AuthCodeField, AuthEmailField, AuthNewPasswordFields } from '../components/AuthFields.jsx'
import AuthPage from '../components/AuthPage.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { authErrorMessage, isValidPassword } from '../lib/authText.js'
import useEmailCode from '../lib/useEmailCode.js'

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
  const { request, remaining, cooldown } = useEmailCode(email.trim(), sendResetCode)
  const verifying = step === 'verify'
  const canSubmit = /^\d{6}$/.test(code) && isValidPassword(password) && password === confirm && !busy
  const actionLabel = verifying ? t('비밀번호 변경', 'Change password') : t('이메일 인증번호 받기', 'Get email verification code')
  const pendingLabel = verifying ? t('바꾸는 중…', 'Saving…') : t('보내는 중…', 'Sending…')

  async function requestCode(event) {
    event?.preventDefault()
    if (busy || !email.trim()) return
    setBusy(true)
    setMessage('')
    try {
      const rateLimit = await request()
      if (rateLimit) setMessage(authErrorMessage(rateLimit, t))
      else setCode('')
      setStep('verify')
    } catch (error) {
      setMessage(authErrorMessage(error, t))
    } finally {
      setBusy(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (!canSubmit) return
    setBusy(true)
    setMessage('')
    try {
      await resetPassword(email.trim(), code, password)
      setCode('')
      setPassword('')
      setConfirm('')
      setStep('done')
    } catch (error) {
      setMessage(authErrorMessage(error, t))
    } finally {
      setBusy(false)
    }
  }

  function editEmail() {
    if (busy) return
    setCode('')
    setPassword('')
    setConfirm('')
    setMessage('')
    setStep('email')
  }

  function backToLogin() {
    navigate('/login', { replace: true, state: location.state })
  }

  if (step === 'done') {
    return (
      <AuthPage
        title={t('비밀번호를 변경했어요', 'Password changed')}
        description={t('새 비밀번호로 로그인해 주세요.', 'Sign in with your new password.')}
        recovery
        onBack={backToLogin}
      >
        <button className="primary" type="button" onClick={backToLogin}>
          {t('로그인으로 돌아가기', 'Back to sign in')}
        </button>
      </AuthPage>
    )
  }

  return (
    <AuthPage
      title={verifying ? t('새 비밀번호 설정', 'Set a new password') : t('비밀번호 찾기', 'Find password')}
      description={verifying
        ? t(
            `${email.trim()}(으)로 이메일 가입한 계정이 있으면 인증번호를 보냈어요.`,
            `If ${email.trim()} has an email account, we sent a verification code.`,
          )
        : t('이메일로 가입했다면, 가입한 이메일을 입력하세요.', 'If you signed up with email, enter that email address.')}
      recovery
      onBack={verifying ? editEmail : undefined}
    >
      <ol className="s25-auth-progress" aria-label={t('비밀번호 찾기 진행 단계', 'Password recovery progress')}>
        <li aria-current={verifying ? undefined : 'step'}>{t('이메일 입력', 'Email address')}</li>
        <li aria-current={verifying ? 'step' : undefined}>
          {t('인증 · 비밀번호 변경', 'Verify and change password')}
        </li>
      </ol>

      <form className="s25-auth-form" onSubmit={verifying ? submit : requestCode}>
        {verifying ? (
          <>
            <AuthCodeField
              code={code}
              onChange={setCode}
              remaining={remaining}
              cooldown={cooldown}
              busy={busy}
              onResend={requestCode}
            />
            <AuthNewPasswordFields
              password={password}
              confirmation={confirm}
              onPassword={setPassword}
              onConfirmation={setConfirm}
              recovery
            />
          </>
        ) : <AuthEmailField value={email} onChange={setEmail} disabled={busy} />}

        {message && <p className="s25-auth-error" role="alert">{message}</p>}
        <button className="primary" type="submit" disabled={verifying ? !canSubmit : busy || !email.trim()}>
          {busy ? pendingLabel : actionLabel}
        </button>
      </form>

      <div className="s25-auth-links">
        {verifying ? (
          <button className="s25-auth-text" type="button" disabled={busy} onClick={editEmail}>
            {t('이메일 다시 입력', 'Enter another email')}
          </button>
        ) : (
          <Link to="/login" state={location.state}>{t('로그인 화면으로', 'Back to sign in')}</Link>
        )}
      </div>
    </AuthPage>
  )
}
