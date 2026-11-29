/**
 * S23-P 프로필 사진 편집 창 (프로토타입 openProfilePhotoEditor). 마이페이지 사진 옆 연필에서 연다.
 *   사진 변경(jpeg·png·webp, 5MB) → PUT /users/me/profile-image
 *   기존 사진 삭제(사진이 있을 때만) → DELETE /users/me/profile-image → 해치 기본 이미지
 * 지금 서버는 사진을 임시 폴더에 저장한다 (Blob 연결 전). 서버를 다시 켜면 사라질 수 있다.
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { deleteProfileImage, uploadProfileImage } from '../api/auth.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'

const MAX_MB = 5

export default function ProfilePhotoDialog({ onClose }) {
  const { t } = useLanguage()
  const { user, setUser } = useAuth()
  const dialogRef = useRef(null)
  const fileRef = useRef(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal()
  }, [])

  async function run(action, done) {
    setBusy(true)
    try {
      setUser(await action())
      notify(done)
      onClose()
    } catch (error) {
      notify(error.message)
      setBusy(false)
    }
  }

  function onPick(event) {
    const file = event.target.files?.[0]
    event.target.value = '' // 같은 파일을 다시 골라도 바뀌게
    if (!file) return
    if (file.size > MAX_MB * 1024 * 1024) {
      notify(t(`사진은 ${MAX_MB}MB 이하만 올릴 수 있어요.`, `Photos must be ${MAX_MB}MB or smaller.`))
      return
    }
    run(() => uploadProfileImage(file), t('프로필 사진을 바꿨어요.', 'Profile photo updated.'))
  }

  return createPortal(
    <dialog ref={dialogRef} className="walk-dialog sw-photo-dialog" aria-labelledby="profilePhotoTitle" onClose={onClose}>
      <h2 id="profilePhotoTitle">{t('프로필 사진', 'Profile photo')}</h2>
      <p className="small">{t('JPG, PNG, WebP · 5MB까지', 'JPG, PNG or WebP · up to 5MB')}</p>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPick} />
      <button type="button" className="primary" disabled={busy} onClick={() => fileRef.current.click()}>
        {t('사진 변경', 'Change photo')}
      </button>
      {user?.profile_image_url && (
        <button
          type="button"
          className="outline profile-remove"
          disabled={busy}
          onClick={() => run(deleteProfileImage, t('프로필 사진을 삭제했어요.', 'Profile photo removed.'))}
        >
          {t('기존 사진 삭제', 'Remove photo')}
        </button>
      )}
      <button type="button" className="outline" onClick={onClose}>
        {t('닫기', 'Close')}
      </button>
    </dialog>,
    document.body,
  )
}
