import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { listItineraries } from '../api/itineraries.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import ItineraryCalendar from '../components/ItineraryCalendar.jsx'
import ItineraryCreateDialog from '../components/ItineraryCreateDialog.jsx'
import LoginGate from '../components/LoginGate.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { migrateItineraryEndDate } from '../lib/itineraryDates.js'
import notify from '../lib/notify.js'
import useRemoveItinerary from '../lib/useRemoveItinerary.jsx'
import { SavedFavorites } from './Favorites.jsx'

function WalkRow({ walk, number, startDate, endDate, removing, onRemove }) {
  const { t } = useLanguage()
  const isOwner = walk.my_role === 'owner'
  const dates = startDate && endDate ? `${startDate} ~ ${endDate}` : startDate || endDate
  const context = [
    isOwner ? t('내 일정', 'My walk') : t('초대받은 일정', 'Invited walk'),
    walk.member_count > 1 && t(`함께 ${walk.member_count}명`, `${walk.member_count} people`),
    walk.is_public && t('공개 중', 'Public'),
  ].filter(Boolean).join(' · ')

  return (
    <li>
      <Link className={walk.thumbnail_url ? 'sw-plan-item itinerary-list-cover' : 'sw-plan-item'} to={`/itineraries/${walk.itinerary_id}`}>
        <span className="itinerary-list-number">{number}</span>
        {walk.thumbnail_url && <Photo src={walk.thumbnail_url} className="itinerary-list-photo" />}
        <span className="itinerary-walk-text">
          <strong>{walk.title}</strong>
          <span className="small">{context}</span>
          <span className="small">
            {dates && `${dates} · `}{t(`${walk.item_count}곳`, `${walk.item_count} stops`)} <span aria-hidden="true">›</span>
          </span>
        </span>
      </Link>
      <button
        className="itinerary-remove-button icon"
        type="button"
        title={isOwner ? t('일정 삭제', 'Delete walk') : t('일정 나가기', 'Leave walk')}
        aria-label={isOwner
          ? t(`${walk.title} 삭제`, `Delete ${walk.title}`)
          : t(`${walk.title} 나가기`, `Leave ${walk.title}`)}
        disabled={removing}
        onClick={() => onRemove(walk)}
      >
        <Icon name="close" />
      </button>
    </li>
  )
}

function WalkList() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [state, setState] = useState({ key: null, items: [], error: null })
  const [creating, setCreating] = useState(false)
  const [removeWalk, removeDialog] = useRemoveItinerary()
  const [removing, setRemoving] = useState(false)
  const key = String(user.id)

  useEffect(() => {
    let cancelled = false
    listItineraries({ size: 100 })
      .then(({ items = [] }) => cancelled ? items : Promise.all(items.map((walk) => migrateItineraryEndDate(user.id, walk))))
      .then((items) => !cancelled && setState({ key, items, error: null }))
      .catch((error) => !cancelled && setState({ key, items: [], error }))
    return () => {
      cancelled = true
    }
  }, [key, user.id])

  function openCreatedWalk(created) {
    setCreating(false)
    navigate(`/itineraries/${created.itinerary_id}`)
  }

  async function removeFromList(walk) {
    if (removing) return
    setRemoving(true)
    try {
      if (await removeWalk(walk)) {
        setState((current) => ({
          ...current,
          items: current.items.filter((item) => item.itinerary_id !== walk.itinerary_id),
        }))
      }
    } catch (error) {
      notify(error.message)
    } finally {
      setRemoving(false)
    }
  }

  if (state.key !== key) return <p className="small">{t('불러오는 중…', 'Loading…')}</p>

  const walks = state.items.map((walk, index) => ({
    walk,
    number: index + 1,
    startDate: walk.travel_date,
    endDate: walk.end_date,
  }))
  const periods = walks.filter(({ startDate, endDate }) => startDate || endDate).map(({ walk, number, startDate, endDate }) => ({
    number,
    id: walk.itinerary_id,
    title: walk.title,
    start: startDate || endDate,
    end: endDate || startDate,
  }))

  return (
    <>
      {!state.error && <ItineraryCalendar periods={periods} />}
      <section className="itinerary-group" aria-labelledby="saved-walks-title">
        <div className="itinerary-list-heading">
          <h2 id="saved-walks-title">{t('일정 목록', 'Itinerary list')}</h2>
          <button type="button" onClick={() => setCreating(true)}>{t('일정 추가', 'Add itinerary')}</button>
        </div>
        {state.error ? (
          <p role="status">{t('일정을 불러오지 못했어요.', 'Could not load your walks.')}</p>
        ) : state.items.length ? (
          <ul className="itinerary-walk-list">
            {walks.map(({ walk, number, startDate, endDate }) => (
              <WalkRow key={walk.itinerary_id} walk={walk} number={number} startDate={startDate} endDate={endDate} removing={removing} onRemove={removeFromList} />
            ))}
          </ul>
        ) : (
          <p className="small">{t('아직 저장한 일정이 없어요.', 'You have no saved walks yet.')}</p>
        )}
      </section>
      {creating && <ItineraryCreateDialog onCreated={openCreatedWalk} onClose={() => setCreating(false)} />}
      {removeDialog}
    </>
  )
}

export default function Itineraries() {
  const { t } = useLanguage()
  const [params, setParams] = useSearchParams()
  const favorites = params.get('tab') === 'favorites'

  return (
    <>
      <Header title={t('내 일정', 'My walks')} menu />
      <main className="pad bottomspace itinerary-list-page" aria-label={t('내 일정', 'My walks')}>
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
        {favorites ? <SavedFavorites returnTo="/itineraries?tab=favorites" /> : (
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
