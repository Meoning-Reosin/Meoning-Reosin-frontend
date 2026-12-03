/** 이메일 가입. 가입 정보를 먼저 입력하고 6자리 코드와 약관 동의를 확인한다. */
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { emailSignup, sendSignupCode } from '../api/auth.js'
import { takeLoginNext, useAuth } from '../auth/AuthContext.jsx'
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
  const [nicknameError, setNicknameError] = useState('')
  const set = (key) => (value) => setForm((previous) => ({ ...previous, [key]: value }))
  const email = form.email.trim()
  const suggestedNickname = t('부지런한 까치', 'Bright Sparrow')
  const nickname = form.nickname.trim() || suggestedNickname
  const { request, remaining, cooldown } = useEmailCode(email, sendSignupCode)
  // 이 이메일로 받은 인증번호가 아직 유효하면 가입 정보를 고친 뒤에도 다시 보내지 않고 그 번호를 쓴다.
  const hasValidCode = remaining > 0

  const detailsValid = Boolean(email) && isValidPassword(form.password)
    && form.password === form.confirm && nickname.length >= 2 && nickname.length <= 20
  const canSubmit = detailsValid && /^\d{6}$/.test(form.code) && form.terms && form.privacy && !busy
  const actionLabel = verifying
    ? t('가입 완료', 'Finish signing up')
    : hasValidCode ? t('다음', 'Next') : t('이메일 인증번호 받기', 'Get email verification code')
  const pendingLabel = verifying ? t('가입하는 중…', 'Joining…') : t('보내는 중…', 'Sending…')

  function goToVerification(event) {
    event.preventDefault()
    if (busy || !detailsValid) return
    if (hasValidCode) {
      setMessage('')
      setVerifying(true)
      return
    }
    requestCode()
  }

  async function requestCode() {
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
      navigate(takeLoginNext(location.state?.next), { replace: true })
    } catch (error) {
      setBusy(false)
      if (error.code === 'INAPPROPRIATE_TEXT' && error.detail?.field === 'nickname') {
        // 닉네임 칸이 있는 첫 단계로 돌아간다. 서버는 닉네임을 인증번호보다 먼저 검사하므로 번호는 그대로 쓸 수 있다.
        setMessage('')
        setNicknameError(authErrorMessage(error, t))
        setVerifying(false)
        return
      }
      setMessage(authErrorMessage(error, t))
    }
  }

  function editDetails() {
    if (busy) return
    setVerifying(false)
    setMessage('')
  }

  function changeEmail(value) {
    // 인증번호는 이메일마다 따로 나오므로, 이메일을 바꾸면 입력해 둔 번호를 비운다.
    setForm((previous) => ({ ...previous, email: value, code: '' }))
  }

  function changeNickname(value) {
    setNicknameError('')
    set('nickname')(value)
  }

  return (
    <AuthPage
      title={verifying ? t('이메일 인증과 약관 동의', 'Email verification and agreements') : t('회원가입', 'Sign up')}
      onBack={verifying ? editDetails : undefined}
    >
      <form className="s25-auth-form" onSubmit={verifying ? submit : goToVerification}>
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
            <AuthEmailField value={form.email} onChange={changeEmail} disabled={busy} />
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
                placeholder={suggestedNickname}
                aria-describedby="signup-nickname-hint"
                aria-invalid={nicknameError ? true : undefined}
                autoComplete="nickname"
                maxLength={20}
                value={form.nickname}
                onChange={(event) => changeNickname(event.target.value)}
              />
              {nicknameError ? (
                <small id="signup-nickname-hint" className="s25-auth-field-error" role="alert">{nicknameError}</small>
              ) : (
                <small id="signup-nickname-hint">{t('2~20자', '2–20 characters')}</small>
              )}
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
