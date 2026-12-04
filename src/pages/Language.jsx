/**
 * S02 언어 선택.
 * - 첫 진입이면: 계속하기 → 위치 동의(S06) (항상 허용이면 건너뜀)
 * - 설정 또는 메뉴에서 왔으면(state.fromMenu): 계속하기 → 상위 화면으로
 * 언어 목록은 GET /languages (API 2). 아직 준비 안 된 언어(중국어)는 '준비 중'으로 보이고 고를 수 없다.
 * 서버에 못 닿으면 한국어·영어만 보여 준다.
 */
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { listLanguages } from '../api/languages.js'
import Header, { useGoBack } from '../components/Header.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { nextAfterLanguage } from '../lib/entryFlow.js'

const FALLBACK = [
  { code: 'ko', name: '한국어', available: true },
  { code: 'en', name: 'English', available: true },
]

export default function Language() {
  const { lang, setLang, t } = useLanguage()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const fromMenu = useLocation().state?.fromMenu
  const [options, setOptions] = useState(FALLBACK)

  useEffect(() => {
    let cancelled = false
    listLanguages()
      .then((data) => !cancelled && data.items?.length && setOptions(data.items))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  function next() {
    if (fromMenu) goBack()
    else navigate(nextAfterLanguage(), { replace: true, state: { entry: true, appParent: '/language' } })
  }

  return (
    <>
      <Header title={t('언어 선택', 'Language')} bell={false} />
      <main className="intro sw-language">
        <div>
          <h1>{t('이용 언어를 선택하세요.', 'Choose your language.')}</h1>
          {options.map(({ code, name, available }) => (
            <button
              key={code}
              className={`listbutton language-option ${lang === code ? 'selected' : ''}`}
              aria-pressed={lang === code}
              disabled={!available}
              onClick={() => setLang(code)}
            >
              <span lang={code}>{name}</span>
              <span className={available ? undefined : 'small'}>
                {available ? (lang === code ? '●' : '○') : t('준비 중', 'Coming soon')}
              </span>
            </button>
          ))}
        </div>
        <div>
          <button className="primary" onClick={next}>
            {t('계속하기', 'Continue')}
          </button>
        </div>
      </main>
    </>
  )
}
