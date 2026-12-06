import { useLayoutEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { session } from './storage.js'

const HOME_INDEX_KEY = 'home_history_index'
const HOME_SECTIONS = new Set([
  '/places', '/capture', '/itineraries', '/profile', '/menu', '/favorites',
  '/explore', '/courses', '/community', '/events', '/settings', '/announcements',
  '/support/inquiry', '/support/email', '/notifications',
])

// 메뉴와 하단 탭의 직전 기록을 홈으로 맞춰 기기의 뒤로가기도 같은 순서로 동작하게 한다.
let homeIndex = session.get(HOME_INDEX_KEY, null)
let pendingSection = null

function currentIndex() {
  return window.history.state?.idx ?? 0
}

function recordHome(index) {
  homeIndex = index
  session.set(HOME_INDEX_KEY, index)
}

function goHome(navigate) {
  const index = currentIndex()
  if (homeIndex != null && index > homeIndex) navigate(homeIndex - index)
  else navigate('/', { replace: true })
}

export function useTrackHome() {
  const { pathname, search, hash, key, state } = useLocation()
  const navigate = useNavigate()

  useLayoutEffect(() => {
    const index = currentIndex()
    if (homeIndex != null && index < homeIndex) {
      recordHome(null)
    }
    if (pathname !== '/' || hash) {
      if (homeIndex != null && index > homeIndex + 1 && HOME_SECTIONS.has(pathname) && !hash && !state?.appParent) {
        pendingSection = { to: pathname + search, state }
        navigate(homeIndex - index)
      } else {
        pendingSection = null
      }
      return
    }
    if (homeIndex != null && index > homeIndex) {
      navigate(homeIndex - index)
      return
    }

    recordHome(index)
    if (pendingSection) {
      const { to, state } = pendingSection
      pendingSection = null
      navigate(to, { state })
    }
  }, [hash, key, navigate, pathname, search, state])
}

export function useOpenHomeSection() {
  const { pathname, hash } = useLocation()
  const navigate = useNavigate()

  return (to, state) => {
    if (pathname === to && !hash) return
    if (to === '/') {
      goHome(navigate)
      return
    }

    const index = currentIndex()
    if (homeIndex === index - 1) {
      navigate(to, { replace: true, state })
    } else if (homeIndex != null && index > homeIndex) {
      if (!pendingSection) {
        pendingSection = { to, state }
        navigate(homeIndex - index)
      }
    } else {
      if (pathname !== '/' || hash) {
        recordHome(index)
        navigate('/', { replace: true })
      }
      navigate(to, { state })
    }
  }
}

function parentPath(pathname, state) {
  if (state?.appParent) return state.appParent
  if (pathname === '/language') return state?.fromMenu ? '/' : '/opening'
  if (pathname === '/location' && state?.entry) return '/language'
  if (pathname === '/privacy-consent' && state?.entry) return '/location'
  if (pathname === '/places/suwon') return '/'
  if (pathname === '/capture/failed') return '/capture'
  if (pathname === '/account') return '/settings'
  if (pathname === '/account/password') return '/account'
  if (HOME_SECTIONS.has(pathname)) return '/'

  const root = pathname.split('/')[1]
  if (['places', 'courses', 'community', 'itineraries'].includes(root)) {
    return pathname.slice(0, pathname.lastIndexOf('/'))
  }
  return null
}

export function useGoBack() {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()

  return () => {
    if (pathname === '/') {
      navigate(-1)
      return
    }

    const parent = parentPath(pathname, state)
    if (parent === '/') goHome(navigate)
    else if (parent) navigate(parent, { replace: true, state: state?.entry ? { entry: true } : undefined })
    else if (currentIndex() > 0) navigate(-1)
    else goHome(navigate)
  }
}
