import { useId, useState } from 'react'
import { PASSWORD_RULE, isValidPassword } from '../lib/authText.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export function AuthEmailField({ value, onChange, disabled }) {
  const { t } = useLanguage()
  return (
    <label className="s25-auth-field">
      <span>{t('이메일', 'Email')}</span>
      <input
        name="email"
        type="email"
        placeholder="name@example.com"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        disabled={disabled}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

export function AuthPasswordField({ label, value, onChange, autoComplete, maxLength, hint }) {
  const { t } = useLanguage()
  const inputId = useId()
  const [visible, setVisible] = useState(false)

  return (
    <div className="s25-auth-field">
      <label htmlFor={inputId}>{label}</label>
      <div className="s25-auth-secret">
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          placeholder={t('비밀번호를 입력하세요', 'Enter a password')}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={hint ? `${inputId}-hint` : undefined}
          required
          maxLength={maxLength}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="s25-auth-text"
          aria-controls={inputId}
          aria-label={visible ? t('비밀번호 숨기기', 'Hide password') : t('비밀번호 보기', 'Show password')}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? t('숨기기', 'Hide') : t('보기', 'Show')}
        </button>
      </div>
      {hint && <small id={`${inputId}-hint`}>{hint}</small>}
    </div>
  )
}

export function AuthNewPasswordFields({ password, confirmation, onPassword, onConfirmation, recovery = false }) {
  const { t } = useLanguage()
  const passwordsDiffer = Boolean(confirmation) && password !== confirmation

  return (
    <>
      <AuthPasswordField
        label={recovery ? t('새 비밀번호', 'New password') : t('비밀번호', 'Password')}
        autoComplete="new-password"
        maxLength={64}
        value={password}
        onChange={onPassword}
        hint={PASSWORD_RULE(t)}
      />
      <AuthPasswordField
        label={t('비밀번호 확인', 'Confirm password')}
        autoComplete="new-password"
        maxLength={64}
        value={confirmation}
        onChange={onConfirmation}
        hint={passwordsDiffer ? t('두 비밀번호가 일치하지 않아요.', 'The passwords do not match.') : undefined}
      />
      {password && !isValidPassword(password) && (
        <p className="s25-auth-hint">{t('비밀번호 규칙을 확인해 주세요.', 'Check the password requirements.')}</p>
      )}
    </>
  )
}

export function AuthCodeField({ email, code, onChange, remaining, cooldown, busy, onResend }) {
  const { t } = useLanguage()
  const countdown = remaining == null
    ? null
    : `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`

  return (
    <div className="s25-auth-code">
      <p className="s25-auth-code-address">
        {t('인증 이메일', 'Verification email')} <bdi>{email}</bdi>
      </p>
      <label className="s25-auth-field">
        <span>{t('이메일 인증번호', 'Email verification code')}</span>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder={t('숫자 6자리', 'Six digits')}
          required
          maxLength={6}
          value={code}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
        />
      </label>
      <div className="s25-auth-code-meta">
        {countdown != null && (
          <span>
            {remaining > 0
              ? t(`남은 시간 ${countdown}`, `Expires in ${countdown}`)
              : t('인증 시간이 만료됐어요.', 'The code has expired.')}
          </span>
        )}
        <button className="s25-auth-text" type="button" disabled={busy || cooldown > 0} onClick={onResend}>
          {cooldown > 0
            ? t(`재전송 (${cooldown}초)`, `Resend (${cooldown}s)`)
            : t('재전송', 'Resend')}
        </button>
      </div>
    </div>
  )
}
