import AccountSections from '../components/AccountSections.jsx'
import Header from '../components/Header.jsx'
import LoginGate from '../components/LoginGate.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function Account() {
  const { t } = useLanguage()

  return (
    <>
      <Header title={t('내 계정 관리', 'Manage my account')} />
      <main className="pad bottomspace account-page">
        <LoginGate
          next="/account"
          message={t('로그인하면 계정 정보를 관리할 수 있어요.', 'Sign in to manage your account.')}
        >
          <AccountSections showProfileLink />
        </LoginGate>
      </main>
    </>
  )
}
