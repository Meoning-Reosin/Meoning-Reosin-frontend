import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import AccountSections from '../components/AccountSections.jsx'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import MenuRow from '../components/MenuRow.jsx'
import ProfileEditDialog from '../components/ProfileEditDialog.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function Profile() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  const [params, setParams] = useSearchParams()
  const editing = params.get('edit') === '1'

  function setEditing(open) {
    const next = new URLSearchParams(params)
    if (open) next.set('edit', '1')
    else next.delete('edit')
    setParams(next, { replace: true })
  }

  return (
    <>
      <Header title={t('마이페이지', 'My page')} menu />
      <main className="bottomspace profile-page">
        <section className="profile-cover" aria-labelledby="profile-name">
          {user?.profile_image_url ? (
            <img className="profile-avatar" src={user.profile_image_url} alt={t('프로필 사진', 'Profile photo')} />
          ) : (
            <span className="profile-avatar" aria-hidden="true"><Icon name="person" /></span>
          )}
          <h1 id="profile-name">{user ? user.nickname : t('나의 여행', 'My travels')}</h1>
          {user ? (
            <button type="button" className="profile-edit" onClick={() => setEditing(true)}>
              {t('프로필 편집', 'Edit profile')}
            </button>
          ) : (
            <button
              type="button"
              className="profile-login"
              disabled={loading}
              onClick={() => navigate('/login', { state: { next: '/profile' } })}
            >
              {t('로그인', 'Sign in')}
            </button>
          )}
        </section>
        <div className="pad profile-account">
          <AccountSections />
          <MenuRow label={t('설정', 'Settings')} onClick={() => navigate('/settings')} />
        </div>
      </main>
      {editing && user && <ProfileEditDialog key={user.id} onClose={() => setEditing(false)} />}
    </>
  )
}
