import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { useGoBack } from '../lib/appNavigation.js'
import useUnreadCount from '../lib/useUnreadCount.js'
import Icon from './icons.jsx'

export const BRAND_LOGO = '/assets/brand-logo.png'

// eslint-disable-next-line react/only-export-components
export { useGoBack }

function NotificationBell() {
  const { requireLogin } = useAuth()
  const navigate = useNavigate()
  const { t } = useLanguage()
  const unreadCount = useUnreadCount()
  const label = unreadCount
    ? t(`알림, 안 읽은 알림 ${unreadCount}개`, `Notifications, ${unreadCount} unread`)
    : t('알림', 'Notifications')

  function openNotifications() {
    if (requireLogin('/notifications', 'notifications')) navigate('/notifications')
  }

  return (
    <button type="button" className="icon sw-bell" onClick={openNotifications} aria-label={label}>
      <span className="sw-bell-icon">
        <Icon name="bell" />
        {unreadCount > 0 && <span className="sw-bell-badge" aria-hidden="true" />}
      </span>
    </button>
  )
}

function MenuButton() {
  const { pathname, search, state } = useLocation()
  const { t } = useLanguage()

  return (
    <Link
      to={{ pathname, search, hash: '#menu' }}
      state={{ ...state, categoryOpenedHere: true }}
      className="icon"
      aria-label={t('전체 메뉴', 'Menu')}
      aria-haspopup="dialog"
    >
      <Icon name="menu" />
    </Link>
  )
}

export default function Header({
  title,
  brand,
  actions,
  menu = false,
  home = false,
  bell,
  onBack,
}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const { t } = useLanguage()
  const showBell = bell ?? Boolean(user)

  return (
    <header className={brand ? 'bar bar--home' : 'bar'}>
      {brand ?? (
        <>
          <button className="icon" aria-label={t('뒤로', 'Back')} onClick={onBack ?? goBack}>
            <Icon name="back" />
          </button>
          <span className="header-title">{title}</span>
        </>
      )}

      <div className="header-right">
        {actions}
        {showBell && <NotificationBell />}
        {menu && <MenuButton />}
        {!menu && home && (
          <button className="icon" onClick={() => navigate('/')} aria-label={t('홈', 'Home')}>
            <Icon name="home" />
          </button>
        )}
      </div>
    </header>
  )
}
