import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import MenuRow from './MenuRow.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { providerName } from '../lib/authText.js'
import notify from '../lib/notify.js'

/** S23-D 계정 탈퇴 확인 창 */
function DeleteAccountDialog({ onDone, onClose }) {
  const { t } = useLanguage()
  const { deleteAccount } = useAuth()
  const ref = useRef(null)
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])

  async function confirm() {
    setBusy(true)
    try {
      await deleteAccount()
      onDone()
    } catch {
      setBusy(false)
      notify(t('계정을 삭제하지 못했어요. 다시 시도해 주세요.', 'Could not delete the account. Please try again.'))
    }
  }

  return createPortal(
    <dialog
      ref={ref}
      className="walk-dialog sw-account-dialog"
      aria-labelledby="accountDeleteTitle"
      onClose={onClose}
      onCancel={(event) => busy && event.preventDefault()}
    >
      <h2 id="accountDeleteTitle">{t('계정을 탈퇴할까요?', 'Delete your account?')}</h2>
      <p>
        {t(
          'ㅇㅋㅋ-Walk Creator Crew 계정과 프로필, 일정, 찜이 삭제돼요.',
          'Your ㅇㅋㅋ-Walk Creator Crew account, profile, walks, and favorites will be deleted.',
        )}
      </p>
      <label className="sw-check">
        <input type="checkbox" checked={agreed} disabled={busy} onChange={(event) => setAgreed(event.target.checked)} />
        <span>{t('삭제된 데이터를 되돌릴 수 없음을 확인했어요.', 'I understand that deleted data cannot be recovered.')}</span>
      </label>
      <button type="button" className="primary account-delete" disabled={!agreed || busy} onClick={confirm}>
        {t('탈퇴하기', 'Delete account')}
      </button>
      <button type="button" className="outline" disabled={busy} onClick={onClose}>
        {t('취소', 'Cancel')}
      </button>
    </dialog>,
    document.body,
  )
}

export default function AccountSections({ showProfileLink = false }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [deleting, setDeleting] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  async function signOut() {
    setSigningOut(true)
    try {
      await logout()
      notify(t('로그아웃했어요.', 'Signed out.'))
    } catch {
      notify(t('로그아웃을 완료하지 못했어요.', 'Could not sign out.'))
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <>
      <section className="account-section">
        <h2>{t('로그인 정보', 'Sign-in information')}</h2>
        <dl className="account-details">
          <div><dt>{t('이메일', 'Email')}</dt><dd>{user?.email || '—'}</dd></div>
          <div>
            <dt>{t('로그인 방식', 'Sign-in method')}</dt>
            <dd>{user ? providerName(user.provider, t) : t('로그인 전', 'Signed out')}</dd>
          </div>
        </dl>
        {showProfileLink && (
          <MenuRow label={t('프로필 편집', 'Edit profile')} onClick={() => navigate('/profile?edit=1')} />
        )}
      </section>
      <section className="account-section">
        <h2>{t('계정 관리', 'Account management')}</h2>
        <div className="account-details">
          {(!user || user.provider === 'email') && (
            <button type="button" className="listbutton" disabled={!user || signingOut} onClick={() => navigate('/account/password')}>
              <span>{t('비밀번호 변경', 'Change password')}</span><span aria-hidden="true">›</span>
            </button>
          )}
          <button type="button" className="listbutton" disabled={!user || signingOut} onClick={signOut}>
            <span>{t('로그아웃', 'Sign out')}</span><span aria-hidden="true">›</span>
          </button>
          <button type="button" className="listbutton account-danger" disabled={!user || signingOut} onClick={() => setDeleting(true)}>
            <span>{t('계정 탈퇴', 'Delete account')}</span><span aria-hidden="true">›</span>
          </button>
        </div>
      </section>
      {deleting && (
        <DeleteAccountDialog
          onClose={() => setDeleting(false)}
          onDone={() => {
            setDeleting(false)
            navigate('/profile', { replace: true })
            notify(t('계정 탈퇴를 완료했어요.', 'Account deleted.'))
          }}
        />
      )}
    </>
  )
}
