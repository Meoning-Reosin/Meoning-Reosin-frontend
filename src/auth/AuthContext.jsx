/**
 * 로그인 상태를 앱 전체에서 쓴다.
 *
 *   const { user, loading, refreshUser, logout, requireLogin } = useAuth()
 *   user: 로그인했으면 백엔드 내 정보(GET /users/me), 아니면 null
 *   requireLogin(next, purpose): 로그인 안 했으면 '로그인해 주세요' 창(S17-P)을 띄우고 false.
 *                       로그인했으면 true. next 는 로그인 후 돌아올 주소.
 *
 * 로그인은 쿠키로 한다(백엔드가 wcc_access / wcc_refresh 를 심음). 그래서 앱을 열 때 /users/me 로 확인만 하면 된다.
 * 액세스 토큰이 만료되면 api/client.js 가 /auth/refresh 로 알아서 새로 받는다.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import * as authApi from '../api/auth.js'
import LoginRequiredDialog from '../components/LoginRequiredDialog.jsx'
import { session } from '../lib/storage.js'

const AuthContext = createContext(null)

function internalLoginDestination(next) {
  if (typeof next !== 'string' || !next.startsWith('/')) return null
  try {
    const url = new URL(next, window.location.origin)
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : null
  } catch {
    return null
  }
}

// 외부 로그인으로 페이지를 떠나거나 가입 중 새로고침해도 복귀 주소를 보존한다.
// eslint-disable-next-line react/only-export-components
export const saveLoginNext = (next) => session.set('login_next', internalLoginDestination(next) || '/profile')
// eslint-disable-next-line react/only-export-components
export function getLoginNext(next) {
  return internalLoginDestination(next) || internalLoginDestination(session.get('login_next', '')) || '/profile'
}
// eslint-disable-next-line react/only-export-components
export function takeLoginNext(next) {
  const destination = getLoginNext(next)
  session.set('login_next', '')
  return destination
}

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const { pathname, search, hash } = useLocation()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loginRequest, setLoginRequest] = useState(null)

  const refreshUser = useCallback(async () => {
    try {
      const me = await authApi.getMe()
      setUser(me)
      return me
    } catch {
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  // 앱을 열 때 한 번: 쿠키가 있으면 내 정보가 오고, 없으면(401) 비로그인으로 둔다.
  useEffect(() => {
    let cancelled = false
    authApi
      .getMe()
      .then((me) => !cancelled && setUser(me))
      .catch(() => !cancelled && setUser(null))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout()
    setUser(null)
  }, [])

  const deleteAccount = useCallback(async () => {
    await authApi.deleteAccount()
    setUser(null)
  }, [])

  const requireLogin = useCallback(
    (next, purpose) => {
      if (user) return true
      setLoginRequest({ next: internalLoginDestination(next) || pathname + search + hash, purpose })
      return false
    },
    [user, pathname, search, hash],
  )

  const value = useMemo(
    () => ({ user, setUser, loading, refreshUser, logout, deleteAccount, requireLogin }),
    [user, loading, refreshUser, logout, deleteAccount, requireLogin],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
      {loginRequest && (
        <LoginRequiredDialog
          purpose={loginRequest.purpose}
          onLogin={() => {
            const { next } = loginRequest
            saveLoginNext(next)
            setLoginRequest(null)
            navigate('/login', { state: { next } })
          }}
          onClose={() => setLoginRequest(null)}
        />
      )}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react/only-export-components
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth 는 AuthProvider 안에서만 쓸 수 있어요.')
  return value
}
