import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { naverMapScriptUrl } from './src/lib/naverMapScriptUrl.js'

function preloadNaverMaps() {
  let url
  return {
    name: 'preload-naver-maps',
    configResolved({ env }) {
      url = naverMapScriptUrl(env.VITE_NAVER_MAP_KEY_ID)
    },
    transformIndexHtml() {
      if (!url) return []
      return [{ tag: 'link', attrs: { rel: 'preload', as: 'script', href: url }, injectTo: 'head-prepend' }]
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), preloadNaverMaps()],
  server: {
    // localhost 가 아니라 127.0.0.1 로 연다. 백엔드 Google 로그인 주소가 127.0.0.1 이라서
    // 로그인 쿠키도 127.0.0.1 에 붙는다. localhost 로 열면 브라우저가 다른 주소로 보고 쿠키를 안 보낸다.
    host: '127.0.0.1',
    port: 5173,
    // 개발 중에는 /api 로 시작하는 요청을 백엔드(FastAPI, 8000번)로 넘긴다.
    // 브라우저는 주소가 하나(5173)라고 느끼므로 CORS 설정 없이 쿠키 로그인이 된다.
    // ws: true 는 일정 대화 실시간 연결(WebSocket, /api/v1/itineraries/{id}/messages/ws)도 함께 넘기게 한다.
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', ws: true },
    },
  },
})
