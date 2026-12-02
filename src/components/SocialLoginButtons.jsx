/**
 * 소셜 로그인 버튼 (카카오·네이버·Google). 각 회사의 로그인 버튼 디자인 규칙을 따른다.
 *   - 카카오: 배경 #FEE500, 말풍선 심볼 #000000, 글자 rgba(0,0,0,0.85), "카카오 로그인"
 *     https://developers.kakao.com/docs/latest/ko/kakaologin/design-guide
 *   - 네이버: 배경 #03C75A, 흰색 N 로고와 글자, "네이버 로그인"
 *     https://developers.naver.com/docs/login/bi/bi.md
 *   - Google: 흰 배경, 테두리 #747775, 글자 #1F1F1F, 네 가지 색 G 로고, "Google로 계속하기"
 *     https://developers.google.com/identity/branding-guidelines
 * 로고 모양·색은 바꾸지 않는다. 버튼 너비와 높이만 화면에 맞춘다.
 */
import { LOGIN_URLS } from '../api/auth.js'
import { saveLoginNext } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

function KakaoSymbol() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#000"
        d="M9 1.6C4.58 1.6 1 4.43 1 7.92c0 2.25 1.5 4.22 3.75 5.34l-.95 3.48c-.09.31.27.56.54.38l4.15-2.75c.17.01.34.02.51.02 4.42 0 8-2.83 8-6.47S13.42 1.6 9 1.6z"
      />
    </svg>
  )
}

function NaverLogo() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path fill="#fff" d="M10.85 8.56 4.92 0H0v16h5.15V7.44L11.08 16H16V0h-5.15z" />
    </svg>
  )
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

export default function SocialLoginButtons({ next, disabled = false }) {
  const { t } = useLanguage()

  function go(provider) {
    saveLoginNext(next)
    window.location.href = LOGIN_URLS[provider]
  }

  return (
    <div className="social-login">
      <button
        type="button"
        className="social-btn google"
        disabled={disabled}
        onClick={() => go('google')}
      >
        <GoogleLogo />
        <span>{t('Google로 계속하기', 'Continue with Google')}</span>
      </button>
      <button
        type="button"
        className="social-btn naver"
        disabled={disabled}
        onClick={() => go('naver')}
      >
        <NaverLogo />
        <span>{t('네이버 로그인', 'Log in with NAVER')}</span>
      </button>
      <button
        type="button"
        className="social-btn kakao"
        disabled={disabled}
        onClick={() => go('kakao')}
      >
        <KakaoSymbol />
        <span>{t('카카오 로그인', 'Login with Kakao')}</span>
      </button>
    </div>
  )
}
