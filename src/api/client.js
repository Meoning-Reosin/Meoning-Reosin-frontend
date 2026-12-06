/**
 * 백엔드 호출 공통 처리.
 *
 * - 주소 앞부분(/api/v1)을 붙인다.
 * - 로그인은 쿠키(wcc_access, wcc_refresh)로 하므로 credentials: 'include' 로 쿠키를 함께 보낸다.
 * - 화면 언어를 Accept-Language 헤더로 보낸다 (백엔드가 ko/en 으로 답한다).
 * - 401(로그인 만료)이면 /auth/refresh 로 토큰을 한 번 새로 받고 다시 시도한다.
 *   여러 요청이 동시에 401을 받아도 갱신은 한 번만 하고, 모두 그 결과를 함께 기다린다 (refreshOnce).
 * - 실패하면 백엔드 오류 형식 {"detail": {"code", "message"}} 을 ApiError 로 던진다.
 */

const API_BASE = (import.meta.env.VITE_API_BASE ?? '/api/v1').replace(/\/$/, '')

let language = 'ko'

/** 화면 언어가 바뀌면 호출한다. 이후 요청은 이 언어로 답을 받는다. */
export function setApiLanguage(lang) {
  language = lang
}

export class ApiError extends Error {
  /** detail: 오류에 함께 온 값 (예: {provider: 'google'}, {retry_after: 42}) */
  constructor(status, code, message, detail = {}) {
    super(message)
    this.status = status
    this.code = code
    this.detail = detail
  }
}

function buildUrl(path, query) {
  const url = API_BASE + path
  if (!query) return url
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.append(key, value)
  }
  const text = params.toString()
  return text ? `${url}?${text}` : url
}

async function send(path, { method = 'GET', query, body, signal, credentials = 'include' } = {}) {
  const headers = { 'Accept-Language': language }
  let payload = body
  // FormData(사진 업로드)는 브라우저가 Content-Type 을 직접 정하게 둔다.
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  return fetch(buildUrl(path, query), { method, headers, body: payload, credentials, signal })
}

async function toError(response) {
  let code = 'UNKNOWN'
  let message = `요청에 실패했어요 (${response.status})`
  let detail = {}
  try {
    const data = await response.json()
    if (data?.detail?.code) {
      code = data.detail.code
      message = data.detail.message ?? message
      detail = data.detail
    } else if (Array.isArray(data?.detail)) {
      code = 'VALIDATION_ERROR' // 입력 형식 오류 (예: 이메일 형식이 아님)
    }
  } catch {
    // 본문이 JSON 이 아니면 기본 문구를 쓴다.
  }
  return new ApiError(response.status, code, message, detail)
}

// 진행 중인 토큰 갱신. 끝나면 null로 돌아간다.
let refreshing = null

/**
 * 토큰을 새로 받는다. 이미 갱신 중이면 새로 부르지 않고 그 결과를 같이 기다린다.
 *
 * 왜 필요한가: 백엔드는 리프레시 토큰을 한 번 쓰면 폐기하고 새 토큰을 준다.
 * 화면이 요청 여러 개를 동시에 보내 모두 401을 받았을 때 각자 갱신하면,
 * 두 번째 갱신은 이미 폐기된 토큰으로 시도해 실패하고, 백엔드가 그 실패 응답에서 로그인 쿠키를 지운다.
 * 그러면 첫 번째 갱신이 성공했는데도 로그아웃된다.
 * @returns {Promise<boolean>} 새 토큰을 받았는지
 */
function refreshOnce() {
  if (!refreshing) {
    refreshing = send('/auth/refresh', { method: 'POST' })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

/**
 * 백엔드를 부른다. 성공하면 JSON(204면 null)을 돌려준다.
 * @param {string} path  예: '/places'
 * @param {{method?: string, query?: object, body?: object|FormData, retry?: boolean, signal?: AbortSignal, credentials?: RequestCredentials}} options
 */
export async function request(path, options = {}) {
  let response = await send(path, options)

  const canRefresh = options.retry !== false && !path.startsWith('/auth/')
  if (response.status === 401 && canRefresh) {
    if (await refreshOnce()) response = await send(path, options)
  }

  if (!response.ok) throw await toError(response)
  if (response.status === 204) return null
  return response.json()
}

// 공개 목록은 사용자 조회나 토큰 갱신과 독립적으로 불러온다.
export const requestPublic = (path, options = {}) => request(path, { ...options, credentials: 'omit', retry: false })

/** 소셜 로그인 시작 주소. 이 주소로 페이지를 이동시키면 된다 (fetch 아님). */
export const LOGIN_URLS = {
  google: `${API_BASE}/auth/oauth/google/start`,
  kakao: `${API_BASE}/auth/oauth/kakao/start`,
  naver: `${API_BASE}/auth/oauth/naver/start`,
}
export const GOOGLE_LOGIN_URL = LOGIN_URLS.google
