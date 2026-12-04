/** 탭이 있는 화면에서 공통으로 유지되는 하단 메뉴. */
import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { useOpenHomeSection } from '../lib/appNavigation.js'
import Icon from './icons.jsx'

const ENTRIES = [
  { to: '/', icon: 'home', ko: '홈', en: 'Home' },
  { to: '/places', icon: 'map', ko: '관광지', en: 'Places' },
  { to: '/capture', icon: 'cam', ko: '촬영', en: 'Capture' },
  { to: '/itineraries', id: 'tab-plan', icon: 'calendar', ko: '내 일정', en: 'My walks' },
  { to: '/profile', icon: 'person', ko: '마이페이지', en: 'Profile' },
]

function isActive(to, pathname) {
  return to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(to + '/')
}

export default function BottomNav() {
  const { t } = useLanguage()
  const openSection = useOpenHomeSection()
  const { pathname } = useLocation()
  const ref = useRef(null)

  // 하단 메뉴 높이를 --tab-safe 로 알려 준다 (해치 버튼, 지도 높이 계산에 쓰임).
  useLayoutEffect(() => {
    const nav = ref.current
    const root = document.documentElement
    const update = () => root.style.setProperty('--tab-safe', Math.ceil(nav.getBoundingClientRect().height) + 'px')
    update()
    const observer = new ResizeObserver(update)
    observer.observe(nav)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--tab-safe')
    }
  }, [])

  return (
    <nav ref={ref} className="nav sw-tabs" aria-label={t('하단 메뉴', 'Main navigation')}>
      {ENTRIES.map((entry) => {
        const active = isActive(entry.to, pathname)
        return (
          <button
            key={entry.to}
            id={entry.id ?? `tab-${entry.icon}`}
            className={active ? 'active' : undefined}
            aria-current={active ? 'page' : undefined}
            onClick={() => openSection(entry.to)}
          >
            <span className={entry.icon === 'cam' ? 'cam-tab' : undefined}>
              <Icon name={entry.icon} />
            </span>
            {t(entry.ko, entry.en)}
          </button>
        )
      })}
    </nav>
  )
}
