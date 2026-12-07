/** S17-P 저장 전 로그인 안내 창. 찜·일정처럼 로그인이 필요한 버튼을 눌렀을 때 뜬다. */
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const LOGIN_NOTICES = {
  notifications: ['알림을 확인하려면 로그인해 주세요.', 'Sign in to view your notifications.'],
  bookmark: ['찜하려면 로그인해 주세요.', 'Sign in to save this to your favorites.'],
  itinerary: ['일정에 담으려면 로그인해 주세요.', 'Sign in to add this to a walk.'],
  default: ['이 기능을 이용하려면 로그인해 주세요.', 'Sign in to use this feature.'],
}

export default function LoginRequiredDialog({ onLogin, onClose, purpose }) {
  const { t } = useLanguage()
  const ref = useRef(null)

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal()
  }, [])

  return createPortal(
    <dialog ref={ref} className="walk-dialog sw-login-dialog" aria-labelledby="loginRequiredTitle" onClose={onClose}>
      <h2 id="loginRequiredTitle">{t('로그인해 주세요', 'Please sign in')}</h2>
      <p>{t(...(LOGIN_NOTICES[purpose] ?? LOGIN_NOTICES.default))}</p>
      <button type="button" className="primary" onClick={onLogin}>
        {t('로그인', 'Sign in')}
      </button>
      <button type="button" className="outline" onClick={onClose}>
        {t('나중에', 'Not now')}
      </button>
    </dialog>,
    document.body,
  )
}
