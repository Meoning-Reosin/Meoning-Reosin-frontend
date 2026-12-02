import Header from './Header.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function AuthPage({ title, description, recovery = false, onBack, children }) {
  const { t } = useLanguage()

  return (
    <>
      <Header
        title={recovery ? t('비밀번호 찾기', 'Password recovery') : t('계정', 'Account')}
        logo={false}
        bell={false}
        onBack={onBack}
      />
      <main className="s25-auth-page">
        <div className="s25-auth-intro">
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {children}
      </main>
    </>
  )
}
