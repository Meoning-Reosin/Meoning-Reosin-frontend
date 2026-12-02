/** S07-A 카테고리 메뉴. 헤더에서는 패널로 열고, /menu 주소로도 접근할 수 있다. */
import { useEffect, useRef } from 'react'
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'

const GROUPS = [
  {
    title: 'Language',
    icon: 'globe',
    items: [
      { title: ['언어 선택', 'Language selection'], to: '/language' },
    ],
  },
  {
    title: 'My Page',
    icon: 'person',
    items: [
      { title: ['내 여행 일정', 'My walks'], to: '/itineraries' },
      { title: ['내 찜 목록', 'My favorites'], to: '/favorites' },
      { title: ['내 재생목록', 'My playlist'], to: '/playlist' },
    ],
  },
  {
    title: 'Explore',
    icon: 'map',
    items: [
      { title: ['인기 여행 코스', 'Popular routes'], to: '/courses' },
      { title: ['이용자 추천 코스', 'Community walks'], to: '/community' },
      { title: ['축제 행사', 'Festivals and events'], to: '/events' },
    ],
  },
  {
    title: 'Customer Support',
    icon: 'headset',
    items: [
      { title: ['공지사항', 'Announcements'], to: '/announcements' },
      { title: ['1:1 문의', '1:1 inquiry'], to: '/support/inquiry' },
      { title: ['챗봇문의', 'Chat support'] },
      { title: ['이메일문의', 'Email support'], to: '/support/email' },
    ],
  },
  {
    title: 'Settings',
    icon: 'settings',
    items: [
      { title: ['서비스 설정', 'Service settings'], to: '/settings' },
    ],
  },
]

function CategoryRow({ label, detail, onClick }) {
  return (
    <button type="button" className="sw-category-row" onClick={onClick}>
      <span>{label}</span>
      {detail && <small>{detail}</small>}
      <Icon name="chevron" />
    </button>
  )
}

function CategoryList({ onOpenChat, onClose }) {
  const { t } = useLanguage()
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  function selectItem(item) {
    if (!item.to) {
      onOpenChat()
    } else if (item.to === pathname && onClose) {
      onClose()
    } else {
      navigate(item.to, { state: item.to === '/language' ? { fromMenu: true } : undefined })
    }
  }

  async function signOut() {
    let message
    try {
      await logout()
      message = t('로그아웃했어요.', 'Signed out.')
    } catch {
      message = t('로그아웃을 완료하지 못했어요.', 'Could not sign out.')
    }
    onClose?.()
    notify(message)
  }

  return (
    <nav className="sw-category-list" aria-label={t('카테고리', 'Categories')}>
      {GROUPS.map(({ title, icon, items }) => (
        <section key={title} className="sw-category-group">
          <h2 lang="en">
            <Icon name={icon} />
            {title}
          </h2>
          {items.map((item) => (
            <CategoryRow
              key={item.title[0]}
              label={t(...item.title)}
              detail={item.to === '/language' ? t('한국어', 'English') : undefined}
              onClick={() => selectItem(item)}
            />
          ))}
        </section>
      ))}
      {user && (
        <div className="sw-category-account">
          <CategoryRow label={t('로그아웃', 'Sign out')} onClick={signOut} />
        </div>
      )}
    </nav>
  )
}

export function CategoryPanel({ onOpenChat }) {
  const dialogRef = useRef(null)
  const { t } = useLanguage()
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  function close() {
    const dialog = dialogRef.current
    if (!dialog?.open) return
    dialog.close()

    if (state?.categoryOpenedHere) {
      navigate(-1)
    } else {
      navigate({ pathname, search }, { replace: true, state })
    }
  }

  function openChat() {
    dialogRef.current.close()
    onOpenChat()
  }

  function closeFromBackdrop(event) {
    if (event.target !== event.currentTarget) return
    const bounds = event.currentTarget.getBoundingClientRect()
    if (event.clientX < bounds.left || event.clientX > bounds.right) close()
  }

  return (
    <dialog
      ref={dialogRef}
      className="sw-category-panel"
      aria-labelledby="category-title"
      onClick={closeFromBackdrop}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <header className="sw-category-bar">
        <h1 id="category-title">{t('카테고리', 'Categories')}</h1>
        <button type="button" onClick={close} aria-label={t('카테고리 닫기', 'Close categories')}>
          <Icon name="close" />
        </button>
      </header>
      <CategoryList onOpenChat={openChat} onClose={close} />
    </dialog>
  )
}

export default function Menu() {
  const { t } = useLanguage()
  const openChat = useOutletContext()

  return (
    <div className="sw-category-page">
      <Header title={t('카테고리', 'Categories')} logo={false} home />
      <CategoryList onOpenChat={openChat} />
    </div>
  )
}
