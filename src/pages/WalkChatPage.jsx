/**
 * S19-D 일정 대화. 주소: /itineraries/3/chat
 * 일정 제목 · 함께하는 사람 → 대화 상자(WalkChat) → '일정 보기'
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { listMembers } from '../api/invites.js'
import BottomNav from '../components/BottomNav.jsx'
import Header from '../components/Header.jsx'
import LoginGate from '../components/LoginGate.jsx'
import WalkChat from '../components/WalkChat.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import useItinerary from '../lib/useItinerary.js'

function Chat({ itineraryId }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { detail, error, loading } = useItinerary(itineraryId)
  const [members, setMembers] = useState([])

  useEffect(() => {
    let cancelled = false
    listMembers(itineraryId)
      .then((data) => !cancelled && setMembers(data.items))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [itineraryId])

  if (loading) return <p className="small">{t('불러오는 중…', 'Loading…')}</p>
  if (error) return <p>{t('일정을 찾을 수 없어요.', 'Walk not found.')}</p>

  return (
    <>
      <h1>{detail.title}</h1>
      <p className="small">
        {members.length > 1 ? `${t('함께', 'With')} · ${members.map((m) => m.nickname).join(', ')}` : t('나의 일정', 'Personal walk')}
      </p>
      <WalkChat key={itineraryId} itineraryId={itineraryId} tall />
      <button className="outline" onClick={() => navigate(`/itineraries/${itineraryId}`)}>
        {t('일정 보기', 'View walk')}
      </button>
    </>
  )
}

export default function WalkChatPage() {
  const { itineraryId } = useParams()
  return (
    <>
      <Header />
      <main className="pad bottomspace">
        <LoginGate next={`/itineraries/${itineraryId}/chat`}>
          <Chat itineraryId={itineraryId} />
        </LoginGate>
      </main>
      <BottomNav />
    </>
  )
}
