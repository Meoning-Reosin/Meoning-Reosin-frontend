import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function CompanionDialog({ companions, loading, error, busy, onInvite, onClose }) {
  const { t } = useLanguage()
  const dialog = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const current = dialog.current
    if (!current.open) current.showModal()
  }, [])

  return createPortal(
    <dialog ref={dialog} className="walk-dialog itinerary-companion-dialog" aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId}>{t('동행자', 'Companions')}</h2>
      {loading && <p className="small" role="status">{t('동행자를 불러오는 중…', 'Loading companions…')}</p>}
      {error && <p className="small" role="status">{t('동행자 목록을 불러오지 못했어요.', 'Could not load the companion list.')}</p>}
      {companions.length > 0 && (
        <ul className="itinerary-companion-list">
          {companions.map((member) => <li key={member.user_id}>{member.nickname}</li>)}
        </ul>
      )}
      {!loading && !error && companions.length === 0 && (
        <p className="small">{t('아직 동행자가 없어요.', 'There are no companions yet.')}</p>
      )}
      <button type="button" className="primary" disabled={busy} onClick={onInvite}>
        {t('동행자 초대', 'Invite companions')}
      </button>
      <button type="button" className="outline" onClick={onClose}>
        {t('닫기', 'Close')}
      </button>
    </dialog>,
    document.body,
  )
}
