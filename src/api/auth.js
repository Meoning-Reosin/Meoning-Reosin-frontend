// 회원 API (명세 5~10, 40~43, 이메일 가입·로그인).
// 소셜 로그인(Google·카카오·네이버)은 LOGIN_URLS[provider] 로 페이지를 이동시켜 시작한다.
import { request } from './client.js'

export { GOOGLE_LOGIN_URL, LOGIN_URLS } from './client.js'

/** 가입 마치기 (소셜 로그인 후 처음 온 사람). body: {agree_terms, agree_privacy, agree_location, ...} */
export const signup = (body) => request('/auth/oauth/signup', { method: 'POST', body })

export const logout = () => request('/auth/logout', { method: 'POST' })

/** 내 정보. 로그인 안 했으면 ApiError(401) */
export const getMe = () => request('/users/me')

/** body: {nickname?, language?} */
export const updateMe = (body) => request('/users/me', { method: 'PATCH', body })

export const deleteAccount = () => request('/users/me', { method: 'DELETE' })

export const getConsents = () => request('/users/me/consents')

export const updateConsents = (body) => request('/users/me/consents', { method: 'PATCH', body })

/** 41. 프로필 사진 바꾸기 (jpeg/png/webp, 5MB). 바뀐 내 정보를 돌려준다. */
export function uploadProfileImage(file) {
  const form = new FormData()
  form.append('image', file)
  return request('/users/me/profile-image', { method: 'PUT', body: form })
}

/** 42. 프로필 사진 지우기 (기본 해치 이미지로). 바뀐 내 정보를 돌려준다. */
export const deleteProfileImage = () => request('/users/me/profile-image', { method: 'DELETE' })

// --- 이메일 가입·로그인 ---

/** 가입 인증 코드 보내기. 이미 가입된 이메일이면 ApiError(EMAIL_ALREADY_USED, detail.provider) */
export const sendSignupCode = (email) => request('/auth/email/signup/code', { method: 'POST', body: { email } })

/** body: {email, code, password, nickname, agree_terms, agree_privacy, ...}. 가입 + 로그인, 내 정보를 돌려준다 */
export const emailSignup = (body) => request('/auth/email/signup', { method: 'POST', body })

/** 로그인. 내 정보를 돌려준다. 틀리면 INVALID_CREDENTIALS, 5번 틀리면 LOGIN_LOCKED */
export const emailLogin = (email, password) =>
  request('/auth/email/login', { method: 'POST', body: { email, password } })

/** 비밀번호 재설정 코드 보내기 (가입하지 않은 이메일이어도 성공으로 답함) */
export const sendResetCode = (email) => request('/auth/email/password-reset/code', { method: 'POST', body: { email } })

export const resetPassword = (email, code, newPassword) =>
  request('/auth/email/password-reset', { method: 'POST', body: { email, code, new_password: newPassword } })

/** 비밀번호 바꾸기 (이메일 회원). 다른 기기는 로그아웃되고 이 기기는 새 쿠키로 계속 로그인 */
export const changePassword = (currentPassword, newPassword) =>
  request('/users/me/password', { method: 'PUT', body: { current_password: currentPassword, new_password: newPassword } })
