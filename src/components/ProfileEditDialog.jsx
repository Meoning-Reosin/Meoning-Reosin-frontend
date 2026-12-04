import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { deleteProfileImage, updateMe, uploadProfileImage } from '../api/auth.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { isHeicFile } from '../lib/capture.js'
import notify from '../lib/notify.js'
import ProfileAvatar from './ProfileAvatar.jsx'

const MAX_MB = 5
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
// 아이폰 HEIC도 받는다 (백엔드가 JPEG로 바꿔 저장)
const ACCEPT = [...IMAGE_TYPES, 'image/heic', 'image/heif', '.heic', '.heif'].join(',')

export default function ProfileEditDialog({ onClose }) {
  const { t } = useLanguage()
  const { user, setUser } = useAuth()
  const dialogRef = useRef(null)
  const fileRef = useRef(null)
  const [name, setName] = useState(user.nickname)
  const [photo, setPhoto] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const preview = photo ? photo.preview : user.profile_image_url

  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal()
  }, [])

  const selectedFile = photo?.file
  const previewType = photo?.type
  useEffect(() => {
    if (!selectedFile) return

    const reader = new FileReader()
    reader.onload = () => {
      setPhoto((current) => current?.file === selectedFile
        ? { ...current, preview: reader.result }
        : current)
    }
    reader.onerror = () => {
      setError(t('사진 미리보기를 불러오지 못했어요.', 'Could not load the photo preview.'))
    }
    // Use a validated image media type even when the file came with a different type.
    reader.readAsDataURL(new Blob([selectedFile], { type: previewType }))

    return () => {
      reader.onload = null
      reader.onerror = null
      if (reader.readyState === FileReader.LOADING) reader.abort()
    }
  }, [selectedFile, previewType, t])

  function choosePhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    let type = file.type
    if (!IMAGE_TYPES.includes(type)) {
      if (!isHeicFile(file)) {
        setError(t('JPG, PNG, WebP 또는 HEIC 사진을 골라 주세요.', 'Choose a JPG, PNG, WebP, or HEIC photo.'))
        return
      }
      type = type.startsWith('image/heif') || /\.heif$/i.test(file.name) ? 'image/heif' : 'image/heic'
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(t(`사진은 ${MAX_MB}MB 이하만 올릴 수 있어요.`, `Photos must be ${MAX_MB}MB or smaller.`))
      return
    }
    setPhoto({ file, type, preview: null })
    setError('')
  }

  async function save(event) {
    event.preventDefault()
    if (busy) return
    const nickname = name.trim()
    if (nickname.length < 2 || nickname.length > 20) {
      setError(t('닉네임은 2~20자로 입력해 주세요.', 'Enter a nickname of 2 to 20 characters.'))
      return
    }
    setError('')
    setBusy(true)
    try {
      if (nickname !== user.nickname) setUser(await updateMe({ nickname }))
      if (photo?.file) setUser(await uploadProfileImage(photo.file))
      else if (photo && user.profile_image_url) setUser(await deleteProfileImage())
      notify(t('프로필을 저장했어요.', 'Profile saved.'))
      onClose()
    } catch (failure) {
      setError(failure.message || t('프로필을 저장하지 못했어요.', 'Could not save your profile.'))
      setBusy(false)
    }
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className="walk-dialog sw-photo-dialog profile-edit-dialog"
      aria-labelledby="profileEditTitle"
      onClose={onClose}
      onCancel={(event) => busy && event.preventDefault()}
    >
      <form onSubmit={save}>
        <h2 id="profileEditTitle">{t('프로필 편집', 'Edit profile')}</h2>
        <div className="profile-photo-field">
          <ProfileAvatar src={preview} alt={t('프로필 사진 미리보기', 'Profile photo preview')} />
          <div>
            <input ref={fileRef} type="file" accept={ACCEPT} hidden onChange={choosePhoto} disabled={busy} />
            <div className="profile-photo-actions">
              <button type="button" disabled={busy} onClick={() => fileRef.current.click()}>
                {t('사진 변경', 'Change photo')}
              </button>
              {(preview || selectedFile) && (
                <button type="button" disabled={busy} onClick={() => { setPhoto({ file: null, preview: null }); setError('') }}>
                  {t('사진 삭제', 'Remove photo')}
                </button>
              )}
            </div>
            <p className="small">{t('JPG, PNG, WebP · 5MB까지', 'JPG, PNG or WebP · up to 5MB')}</p>
          </div>
        </div>
        <label htmlFor="profileNickname">{t('닉네임', 'Nickname')}</label>
        <input
          id="profileNickname"
          value={name}
          maxLength={20}
          autoComplete="nickname"
          disabled={busy}
          onChange={(event) => setName(event.target.value)}
        />
        {error && <p className="profile-edit-error" role="alert">{error}</p>}
        <div className="profile-edit-actions">
          <button type="button" className="outline" disabled={busy} onClick={onClose}>{t('취소', 'Cancel')}</button>
          <button type="submit" className="primary" disabled={busy}>{t('저장', 'Save')}</button>
        </div>
      </form>
    </dialog>,
    document.body,
  )
}
