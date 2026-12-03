/** 이메일 가입. 가입 정보를 먼저 입력하고 6자리 코드와 약관 동의를 확인한다. */
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { emailSignup, sendSignupCode } from '../api/auth.js'
import { saveLoginNext, takeLoginNext, useAuth } from '../auth/AuthContext.jsx'
import { AuthCodeField, AuthEmailField, AuthNewPasswordFields } from '../components/AuthFields.jsx'
import AuthPage from '../components/AuthPage.jsx'
import ConsentChecks, { consentBody, initialConsents } from '../components/ConsentChecks.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { authErrorMessage, isValidPassword } from '../lib/authText.js'
import notify from '../lib/notify.js'
import useEmailCode from '../lib/useEmailCode.js'

export default function EmailSignup() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const { setUser } = useAuth()
  const [verifying, setVerifying] = useState(false)
  const [form, setForm] = useState(() => ({
    ...initialConsents(),
    email: '',
    code: '',
    password: '',
    confirm: '',
    nickname: '',
  }))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const set = (key) => (value) => setForm((previous) => ({ ...previous, [key]: value }))
  const email = form.email.trim()
  const nickname = form.nickname.trim()
  const { request, remaining, cooldown } = useEmailCode(email, sendSignupCode)

  const detailsValid = Boolean(email) && isValidPassword(form.password)
    && form.password === form.confirm && nickname.length >= 2 && nickname.length <= 20
  const canSubmit = detailsValid && /^\d{6}$/.test(form.code) && form.terms && form.privacy && !busy
  const actionLabel = verifying ? t('가입 완료', 'Finish signing up') : t('이메일 인증번호 받기', 'Get email verification code')
  const pendingLabel = verifying ? t('가입하는 중…', 'Joining…') : t('보내는 중…', 'Sending…')

  async function requestCode(event) {
    event?.preventDefault()
    if (busy || !detailsValid) return
    setBusy(true)
    setMessage('')
    try {
      const rateLimit = await request()
      if (rateLimit) setMessage(authErrorMessage(rateLimit, t))
      else set('code')('')
      setVerifying(true)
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
      const user = await emailSignup({
        email,
        code: form.code,
        password: form.password,
        nickname,
        language: lang,
        ...consentBody(form),
      })
      setUser(user)
      notify(t('가입을 마쳤어요. 환영해요!', 'You’re all set. Welcome!'))
      saveLoginNext(location.state?.next)
      navigate(takeLoginNext(), { replace: true })
    } catch (error) {
      setBusy(false)
      setMessage(authErrorMessage(error, t))
    }
  }

  function editDetails() {
    if (busy) return
    setVerifying(false)
    setMessage('')
    set('code')('')
  }

  return (
    <AuthPage
      title={verifying ? t('이메일 인증과 약관 동의', 'Email verification and agreements') : t('회원가입', 'Sign up')}
      onBack={verifying ? editDetails : undefined}
    >
      <form className="s25-auth-form" onSubmit={verifying ? submit : requestCode}>
        {verifying ? (
          <>
            <AuthCodeField
              email={email}
              code={form.code}
              onChange={set('code')}
              remaining={remaining}
              cooldown={cooldown}
              busy={busy}
              onResend={requestCode}
            />
            <div className="s25-auth-consents">
              <label className="sw-check s25-auth-consent-all">
                <input
                  type="checkbox"
                  checked={form.terms && form.privacy}
                  onChange={(event) => {
                    const agreed = event.target.checked
                    setForm((previous) => ({ ...previous, terms: agreed, privacy: agreed }))
                  }}
                />
                <span>{t('필수 약관 전체 동의', 'Agree to all required terms')}</span>
              </label>
              <ConsentChecks form={form} set={set} />
            </div>
          </>
        ) : (
          <>
            <AuthEmailField value={form.email} onChange={set('email')} disabled={busy} />
            <AuthNewPasswordFields
              password={form.password}
              confirmation={form.confirm}
              onPassword={set('password')}
              onConfirmation={set('confirm')}
            />
            <div className="s25-auth-field">
              <label htmlFor="signup-nickname">{t('닉네임', 'Nickname')}</label>
              <input
                id="signup-nickname"
                name="nickname"
                type="text"
                placeholder={t('부지런한 까치', 'Bright Sparrow')}
                aria-describedby="signup-nickname-hint"
                autoComplete="nickname"
                minLength={2}
                maxLength={20}
                required
                value={form.nickname}
                onChange={(event) => set('nickname')(event.target.value)}
              />
              <small id="signup-nickname-hint">{t('2~20자', '2–20 characters')}</small>
            </div>
          </>
        )}

        {message && <p className="s25-auth-error" role="alert">{message}</p>}
        <button className="primary" type="submit" disabled={verifying ? !canSubmit : busy || !detailsValid}>
          {busy ? pendingLabel : actionLabel}
        </button>
      </form>

      <div className="s25-auth-links">
        {verifying ? (
          <button className="s25-auth-text" type="button" disabled={busy} onClick={editDetails}>
            {t('가입 정보 수정', 'Edit sign-up details')}
          </button>
        ) : (
          <Link to="/login" state={location.state}>{t('로그인 화면으로', 'Back to sign in')}</Link>
        )}
      </div>
    </AuthPage>
  )
}
