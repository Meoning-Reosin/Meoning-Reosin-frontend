/** 모든 화면에 공통인 앱 틀과 오버레이. */
import { Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { useTrackHome } from '../lib/appNavigation.js'
import { CategoryPanel } from '../pages/Menu.jsx'
import BottomNav from './BottomNav.jsx'
import Haechi from './Haechi.jsx'

export function AppScreen({ showTabs = false }) {
  const { pathname } = useLocation()
  const openChat = useOutletContext()

  return (
    <>
      {/* 경로가 바뀌면 페이지 상태를 초기화하고, 공통 탭은 그대로 둔다. */}
      <div id="screen" key={pathname}>
        <Outlet context={openChat} />
      </div>
      {showTabs && <BottomNav />}
    </>
  )
}

export default function AppShell() {
  useTrackHome()
  const { pathname, search, hash, state } = useLocation()
  const navigate = useNavigate()

  function openChat() {
    const fromCategory = hash === '#menu'
    navigate({ pathname, search, hash: '#chat' }, {
      replace: fromCategory,
      state: {
        ...state,
        haechiOpenedHere: !fromCategory || Boolean(state?.categoryOpenedHere),
      },
    })
  }

  function closeChat() {
    if (state?.haechiOpenedHere) {
      navigate(-1)
    } else {
      navigate({ pathname, search }, { replace: true, state })
    }
  }

  return (
    <main id="app">
      <Outlet context={openChat} />
      <Haechi open={hash === '#chat'} onOpen={openChat} onClose={closeChat} />
      {hash === '#menu' && pathname !== '/menu' && <CategoryPanel onOpenChat={openChat} />}
    </main>
  )
}
