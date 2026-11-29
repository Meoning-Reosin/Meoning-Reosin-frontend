/**
 * S19-C 대화 목록. 주소: /conversations
 * 내가 만들었거나 참여한 일정마다 마지막 메시지 (GET /conversations). 누르면 일정 대화(S19-D).
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listConversations } from '../api/messages.js'
import { useAuth } from '../auth/AuthContext.jsx'
import BottomNav from '../components/BottomNav.jsx'
import Header from '../components/Header.jsx'
import LoginGate from '../components/LoginGate.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

function List() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [state, setState] = useState({ key: null, items: [], error: null })
  const key = `${user?.id}|${lang}`

  useEffect(() => {
    let cancelled = false
    listConversations()
      .then((data) => !cancelled && setState({ key, items: data.items, error: null }))
      .catch((error) => !cancelled && setState({ key, items: [], error }))
    return () => {
      cancelled = true
    }
  }, [key])

  if (state.key !== key) return <p className="small">{t('불러오는 중…', 'Loading…')}</p>
  if (state.error) return <p>{t('대화 목록을 불러오지 못했어요.', 'Could not load conversations.')}</p>
  if (!state.items.length)
    return <p>{t('아직 일정이 없어요. 일정을 만들고 친구를 초대해 보세요.', 'No walks yet. Create one and invite friends.')}</p>

  return state.items.map((c) => (
    <button key={c.itinerary_id} className="sw-plan-item" onClick={() => navigate(`/itineraries/${c.itinerary_id}/chat`)}>
      <h2>{c.title}</h2>
      <p className="small">
        {c.member_count > 1 ? t(`함께 ${c.member_count}명`, `${c.member_count} people`) : t('나의 일정', 'Personal walk')}
        {c.my_role === 'member' && ` · ${t('참여 중', 'Joined')}`}
      </p>
      <p className="small">
        {c.last_message
          ? `${c.last_message.is_mine ? t('나', 'Me') : c.last_message.sender_nickname}: ${c.last_message.content}`
          : t('아직 대화가 없어요', 'No messages yet')}
      </p>
    </button>
  ))
}

export default function Conversations() {
  const { t } = useLanguage()
  return (
    <>
      <Header />
      <main className="pad bottomspace">
        <h1>{t('대화 목록', 'Conversations')}</h1>
        <LoginGate next="/conversations">
          <List />
        </LoginGate>
      </main>
      <BottomNav />
    </>
  )
}
