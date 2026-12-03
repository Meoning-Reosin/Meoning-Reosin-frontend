import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createItinerary, listItineraries } from '../api/itineraries.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import LoginGate from '../components/LoginGate.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'
import useTextPrompt from '../lib/useTextPrompt.jsx'
import { SavedPlaces } from './Favorites.jsx'

function WalkGroup({ title, empty, walks }) {
  const { t } = useLanguage()
  const navigate = useNavigate()

  return (
    <section className="itinerary-group">
      <h2>{title}</h2>
      {!walks.length && <p className="small">{empty}</p>}
      {walks.map((walk) => (
        <button
          key={walk.itinerary_id}
          type="button"
          className="sw-plan-item"
          onClick={() => navigate(`/itineraries/${walk.itinerary_id}`)}
        >
          <strong>{walk.title}</strong>
          <span className="small">
            {[
              walk.travel_date,
              t(`${walk.item_count}곳`, `${walk.item_count} stops`),
              walk.member_count > 1 && t(`함께 ${walk.member_count}명`, `${walk.member_count} people`),
              walk.is_public && t('공개 중', 'Public'),
            ].filter(Boolean).join(' · ')}
          </span>
        </button>
      ))}
    </section>
  )
}

function WalkList() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [state, setState] = useState({ key: null, items: [], error: null })
  const [askText, textDialog] = useTextPrompt()
  const key = String(user.id)

  useEffect(() => {
    let cancelled = false
    listItineraries({ size: 100 })
      .then((data) => !cancelled && setState({ key, items: data.items ?? [], error: null }))
      .catch((error) => !cancelled && setState({ key, items: [], error }))
    return () => {
      cancelled = true
    }
  }, [key])

  async function newWalk() {
    const title = await askText({
      title: t('새 일정 만들기', 'New walk'),
      label: t('일정 이름', 'Walk name'),
      value: t('서울 산책', 'Seoul walk'),
      max: 50,
      confirmText: t('만들기', 'Create'),
    })
    if (title === null) return
    try {
      const created = await createItinerary({ title })
      navigate(`/itineraries/${created.itinerary_id}`)
    } catch (error) {
      notify(error.message)
    }
  }

  if (state.key !== key) return <p className="small">{t('불러오는 중…', 'Loading…')}</p>

  return (
    <>
      <div className="itinerary-list-actions">
        <button type="button" className="primary" onClick={newWalk}>
          {t('일정 추가하기', 'Add itinerary')}
        </button>
        <button type="button" className="outline" onClick={() => navigate('/conversations')}>
          {t('대화 목록', 'Conversations')}
        </button>
      </div>
      {state.error ? <p>{t('일정을 불러오지 못했어요.', 'Could not load your walks.')}</p> : (
        <>
          <WalkGroup
            title={t('내가 만든 일정', 'My created walks')}
            empty={t('아직 만든 일정이 없어요.', 'You have not created a walk yet.')}
            walks={state.items.filter((walk) => walk.my_role === 'owner')}
          />
          <WalkGroup
            title={t('초대받은 일정', 'Invited walks')}
            empty={t('아직 초대받은 일정이 없어요.', 'You have no invited walks yet.')}
            walks={state.items.filter((walk) => walk.my_role === 'member')}
          />
        </>
      )}
      {textDialog}
    </>
  )
}

export default function Itineraries() {
  const { t } = useLanguage()
  const [params, setParams] = useSearchParams()
  const favorites = params.get('tab') === 'favorites'

  return (
    <>
      <Header title={t('내 여행 일정', 'My walks')} menu />
      <main className="pad bottomspace itinerary-list-page" aria-label={t('내 여행 일정', 'My walks')}>
        <div className="sw-segments" role="group" aria-label={t('일정 보기 전환', 'Itinerary views')}>
          <button
            type="button"
            className={favorites ? undefined : 'active'}
            aria-pressed={!favorites}
            onClick={() => setParams({}, { replace: true })}
          >
            {t('내 코스', 'My routes')}
          </button>
          <button
            type="button"
            className={favorites ? 'active' : undefined}
            aria-pressed={favorites}
            onClick={() => setParams({ tab: 'favorites' }, { replace: true })}
          >
            {t('내 찜 목록', 'My favorites')}
          </button>
        </div>
        {favorites ? <SavedPlaces returnTo="/itineraries?tab=favorites" /> : (
          <LoginGate
            next="/itineraries"
            message={t(
              '로그인하면 내가 만든 일정과 초대받은 일정을 볼 수 있어요.',
              'Sign in to see the walks you created and joined.',
            )}
          >
            <WalkList />
          </LoginGate>
        )}
      </main>
    </>
  )
}
