/**
 * 로그인 화면들이 함께 쓰는 문구와 규칙.
 * t 는 useLanguage().t 를 그대로 넘긴다.
 */

/** 가입 경로 이름 */
export function providerName(provider, t) {
  return (
    {
      google: 'Google',
      kakao: t('카카오', 'Kakao'),
      naver: t('네이버', 'NAVER'),
      email: t('이메일', 'email'),
    }[provider] ?? provider
  )
}

/** 비밀번호 규칙 (백엔드와 같음): 8~64자, 영문과 숫자 모두 */
export const isValidPassword = (password) =>
  password.length >= 8 && password.length <= 64 && /[A-Za-z]/.test(password) && /[0-9]/.test(password)

const NICKNAME_ADJECTIVES = [
  ['부지런한', 'Diligent'],
  ['다정한', 'Kind'],
  ['씩씩한', 'Brave'],
  ['호기심 많은', 'Curious'],
]

const NICKNAME_NOUNS = [
  ['까치', 'Magpie'],
  ['수달', 'Otter'],
  ['다람쥐', 'Squirrel'],
  ['참새', 'Sparrow'],
  ['고양이', 'Cat'],
]

export function suggestNickname() {
  const adjective = NICKNAME_ADJECTIVES[Math.floor(Math.random() * NICKNAME_ADJECTIVES.length)]
  const noun = NICKNAME_NOUNS[Math.floor(Math.random() * NICKNAME_NOUNS.length)]
  return [`${adjective[0]} ${noun[0]}`, `${adjective[1]} ${noun[1]}`]
}

export const PASSWORD_RULE = (t) => t('8~64자, 영문과 숫자를 모두 넣어 주세요.', '8–64 characters with letters and numbers.')

/** 같은 이메일이 다른 방법으로 이미 가입돼 있을 때 */
export const emailUsedMessage = (provider, t) =>
  provider === 'email'
    ? t('이미 이메일로 가입된 주소예요. 이메일로 로그인해 주세요.', 'This email is already registered. Sign in with email.')
    : t(
        `이미 ${providerName(provider, t)}(으)로 가입된 이메일이에요. ${providerName(provider, t)}(으)로 로그인해 주세요.`,
        `This email is already registered with ${providerName(provider, t)}. Please sign in with ${providerName(provider, t)}.`,
      )

/** 소셜 로그인 콜백이 ?login_error=코드(&provider=) 로 돌려보냈을 때 보여 줄 말 */
export function loginErrorMessage(code, provider, t) {
  if (code === 'email_already_used') return emailUsedMessage(provider, t)
  if (code === 'access_denied' || code === '1') return t('로그인을 취소했어요.', 'Sign-in was cancelled.')
  if (code === 'oauth_not_configured' || code === 'google_not_configured')
    return t('이 로그인 방법은 아직 준비 중이에요.', 'This sign-in method isn’t ready yet.')
  return t('로그인하지 못했어요. 다시 시도해 주세요.', 'Could not sign in. Please try again.')
}

/** API 오류 → 화면 문구 (EMAIL_ALREADY_USED, 429 남은 시간 등을 친절하게) */
export function authErrorMessage(error, t) {
  if (error.code === 'EMAIL_ALREADY_USED') return emailUsedMessage(error.detail?.provider, t)
  if (error.code === 'EMAIL_CODE_TOO_SOON' && error.detail?.retry_after)
    return t(
      `${error.detail.retry_after}초 뒤에 다시 받을 수 있어요.`,
      `You can request a new code in ${error.detail.retry_after}s.`,
    )
  if (error.code === 'INAPPROPRIATE_TEXT' && error.detail?.field === 'nickname')
    return t('닉네임에 사용할 수 없는 표현이 들어 있어요.', 'Some words in this nickname aren’t allowed.')
  if (error.code === 'VALIDATION_ERROR') return t('입력한 내용을 다시 확인해 주세요.', 'Please check what you entered.')
  return error.message
}
