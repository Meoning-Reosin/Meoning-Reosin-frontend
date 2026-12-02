/**
 * 비밀번호 바꾸기 (이메일 회원, 로그인한 상태). 주소: /account/password
 * 지금 비밀번호 + 새 비밀번호(8~64자, 영문·숫자) → PUT /users/me/password
 * 바꾸면 다른 기기의 로그인은 끊기고, 이 기기는 그대로 로그인돼 있다.
 * 소셜 로그인 회원은 비밀번호가 없어서 계정 화면에 이 메뉴가 보이지 않는다.
 */
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { changePassword } from '../api/auth.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { authErrorMessage, isValidPassword, PASSWORD_RULE } from '../lib/authText.js'
import notify from '../lib/notify.js'

export default function ChangePassword() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  if (loading) return null
  if (!user) return <Navigate to="/login" replace state={{ next: '/account/password' }} />
  if (user.provider !== 'email') return <Navigate to="/account" replace />

  const passwordOk = isValidPassword(password)
  const canSubmit = current && passwordOk && password === confirm && password !== current && !busy

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      await changePassword(current, password)
      notify(t('비밀번호를 바꿨어요. 다른 기기에서는 다시 로그인해야 해요.', 'Password changed. Other devices need to sign in again.'))
      navigate('/account', { replace: true })
    } catch (error) {
      setBusy(false)
      setMessage(authErrorMessage(error, t))
    }
  }

  return (
    <>
      <Header title={t('비밀번호 바꾸기', 'Change password')} />
      <main className="pad bottomspace">
        <h1>{t('비밀번호 바꾸기', 'Change password')}</h1>
        <p>{t('바꾸면 이 기기 말고 다른 기기에서는 로그아웃돼요.', 'Other devices will be signed out after the change.')}</p>

        {message && (
          <p className="auth-message" role="alert">
            {message}
          </p>
        )}

        <form className="auth-form" onSubmit={submit}>
          <label className="sw-field">
            <span className="small">{t('지금 비밀번호', 'Current password')}</span>
            <input
              type="password"
              className="search"
              autoComplete="current-password"
              maxLength={64}
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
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
          {password && current && password === current && (
            <p className="small auth-hint">{t('지금 비밀번호와 다르게 정해 주세요.', 'Choose a different password.')}</p>
          )}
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

        <div className="auth-links">
          <Link to="/account">{t('계정 화면으로', 'Back to account')}</Link>
          <Link to="/login/reset">{t('지금 비밀번호를 잊었어요', 'Forgot current password?')}</Link>
        </div>
      </main>
    </>
  )
}
