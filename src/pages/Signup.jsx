/**
 * S18 체험 시작 · 동의 (가입 완료). 주소: /signup
 * 소셜 로그인(Google·카카오·네이버)을 처음 한 사람이 오는 곳. 백엔드가 10분짜리 가입 쿠키(wcc_signup)를 심어 둔 상태다.
 *   필수: 이용약관, 개인정보 / 선택: 위치, 카메라·사진, 사진 학습 / 닉네임(비우면 추천 닉네임)
 *   → POST /auth/oauth/signup (API 6) → 로그인 완료
 * 이메일 가입은 /signup/email (EmailSignup.jsx).
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signup } from '../api/auth.js'
import { takeLoginNext, useAuth } from '../auth/AuthContext.jsx'
import ConsentChecks, { consentBody, initialConsents } from '../components/ConsentChecks.jsx'
import AuthPage from '../components/AuthPage.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { authErrorMessage, suggestNickname } from '../lib/authText.js'
import notify from '../lib/notify.js'

export default function Signup() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const [form, setForm] = useState(() => ({ ...initialConsents(), nickname: '' }))
  const [suggestion] = useState(suggestNickname)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }))
  const suggestedNickname = t(...suggestion)
  const nickname = form.nickname.trim() || suggestedNickname
  const nicknameOk = nickname.length >= 2 && nickname.length <= 20
  const canSubmit = form.terms && form.privacy && nicknameOk && !busy

  async function submit() {
    if (!canSubmit) return
    setBusy(true)
    setMessage('')
    try {
      const user = await signup({
        ...consentBody(form),
        nickname,
        language: lang,
      })
      setUser(user)
      notify(t('가입을 마쳤어요. 환영해요!', 'You’re all set. Welcome!'))
      navigate(takeLoginNext(), { replace: true })
    } catch (error) {
      setBusy(false)
      if (error.code === 'SIGNUP_TOKEN_INVALID') {
        notify(t('가입 시간이 지났어요. 다시 로그인해 주세요.', 'Sign-up timed out. Please sign in again.'))
        navigate('/login', { replace: true })
        return
      }
      setMessage(authErrorMessage(error, t))
    }
  }

  return (
    <AuthPage title={t('가입 완료', 'Finish signing up')}>
      <div className="s25-auth-form">
        <label className="s25-auth-field">
          <span>{t('닉네임', 'Nickname')}</span>
          <input
            type="text"
            autoComplete="nickname"
            placeholder={suggestedNickname}
            aria-describedby="social-signup-nickname-hint"
            maxLength={20}
            value={form.nickname}
            onChange={(event) => set('nickname')(event.target.value)}
          />
          <small id="social-signup-nickname-hint">{t('2~20자', '2–20 characters')}</small>
        </label>
        <div className="s25-auth-consents">
          <ConsentChecks form={form} set={set} />
        </div>
        {message && <p className="s25-auth-error" role="alert">{message}</p>}
        <button className="primary" type="button" disabled={!canSubmit} onClick={submit}>
          {busy ? t('가입하는 중…', 'Joining…') : t('동의하고 시작하기', 'Agree and start')}
        </button>
      </div>
    </AuthPage>
  )
}
