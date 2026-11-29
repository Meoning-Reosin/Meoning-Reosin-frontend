/**
 * 마이페이지. 주소: /profile
 * - S17-A 로그아웃 상태: 해치 기본 사진, '마이페이지', 로그인 버튼
 * - S23 로그인 상태: 프로필 사진(연필로 바꾸기·지우기 S23-P, API 41·42), 닉네임(연필로 고치기, API 10), 찜·일정 개수
 * 아래 메뉴: 내 계정 관리 · 내 여행 일정 · 찜한 장소 · 설정
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { updateMe } from '../api/auth.js'
import { listBookmarks } from '../api/bookmarks.js'
import { listItineraries } from '../api/itineraries.js'
import { useAuth } from '../auth/AuthContext.jsx'
import BottomNav from '../components/BottomNav.jsx'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import MenuRow from '../components/MenuRow.jsx'
import ProfilePhotoDialog from '../components/ProfilePhotoDialog.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'
import useTextPrompt from '../lib/useTextPrompt.jsx'

const HAECHI = '/assets/haechi.png'

export default function Profile() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { user, setUser } = useAuth()
  const [counts, setCounts] = useState({ walks: '', places: '' })
  const [askText, textDialog] = useTextPrompt()
  const [editingPhoto, setEditingPhoto] = useState(false)

  // 로그인했으면 일정·찜 개수를 받아 온다.
  useEffect(() => {
    if (!user) return
    let cancelled = false
    Promise.all([listItineraries({ size: 1 }), listBookmarks({ size: 1 })])
      .then(([walks, places]) => !cancelled && setCounts({ walks: String(walks.total), places: String(places.total) }))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [user])

  async function editNickname() {
    const nickname = await askText({
      title: t('닉네임 바꾸기', 'Change nickname'),
      label: t('닉네임 (2~20자)', 'Nickname (2–20 characters)'),
      value: user.nickname,
      min: 2,
      max: 20,
      confirmText: t('저장', 'Save'),
    })
    if (nickname === null || nickname === user.nickname) return
    try {
      setUser(await updateMe({ nickname }))
      notify(t('닉네임을 바꿨어요.', 'Nickname updated.'))
    } catch (error) {
      notify(error.message)
    }
  }

  const goLogin = () => navigate('/login', { state: { next: '/profile' } })

  return (
    <>
      <Header menu />
      <main className="bottomspace">
        <div className="profile-cover">
          <div className="profile-photo-wrap">
            {user?.profile_image_url ? (
              <img className="avatar" src={user.profile_image_url} alt={t('프로필 사진', 'Profile photo')} />
            ) : (
              <img className="avatar sw-profile-fallback" src={HAECHI} alt={t('해치 기본 프로필', 'Default Haechi profile')} />
            )}
            {user && (
              <button
                type="button"
                className="profile-edit-pencil"
                aria-label={t('프로필 사진 편집', 'Edit profile photo')}
                title={t('프로필 사진 편집', 'Edit profile photo')}
                onClick={() => setEditingPhoto(true)}
              >
                <Icon name="pencil" />
              </button>
            )}
          </div>
          <div className="profile-nickname-row">
            <h1>{user ? user.nickname : t('마이페이지', 'My page')}</h1>
            {user && (
              <button
                type="button"
                className="profile-edit-pencil"
                aria-label={t('닉네임 편집', 'Edit nickname')}
                title={t('닉네임 편집', 'Edit nickname')}
                onClick={editNickname}
              >
                <Icon name="pencil" />
              </button>
            )}
          </div>
          {!user && (
            <button className="profile-login" onClick={goLogin}>
              {t('로그인', 'Sign in')}
            </button>
          )}
        </div>
        <div className="pad">
          <MenuRow label={t('내 계정 관리', 'Manage my account')} onClick={() => navigate('/account')} />
          <MenuRow label={t('내 여행 일정', 'My walks')} sub={user ? counts.walks : ''} onClick={() => navigate('/itineraries')} />
          <MenuRow label={t('찜한 장소', 'Saved places')} sub={user ? counts.places : ''} onClick={() => navigate('/favorites')} />
          <MenuRow label={t('설정', 'Settings')} onClick={() => navigate('/settings')} />
        </div>
      </main>
      {textDialog}
      {editingPhoto && <ProfilePhotoDialog onClose={() => setEditingPhoto(false)} />}
      <BottomNav />
    </>
  )
}
