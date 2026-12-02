/**
 * 모든 화면을 감싸는 틀.
 * 프로토타입의 <main id="app"><div id="screen">…</div></main> 구조를 그대로 써서
 * base.css / app.css 의 #app, #screen 스타일(가운데 480px 모바일 화면)이 적용되게 한다.
 * 해치와 카테고리 패널은 현재 화면 위에서 열리도록 #screen 밖에 둔다.
 */
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CategoryPanel } from '../pages/Menu.jsx'
import Haechi from './Haechi.jsx'

export default function AppShell() {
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
      {/* key 를 주소로 두면 화면이 바뀔 때마다 프로토타입의 fade 애니메이션이 다시 돈다. */}
      <div id="screen" key={pathname}>
        <Outlet context={openChat} />
      </div>
      <Haechi open={hash === '#chat'} onOpen={openChat} onClose={closeChat} />
      {hash === '#menu' && pathname !== '/menu' && <CategoryPanel onOpenChat={openChat} />}
    </main>
  )
}
