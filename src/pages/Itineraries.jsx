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
import { itineraryMonthKey, migrateItineraryEndDate } from '../lib/itineraryDates.js'
import notify from '../lib/notify.js'
import useRemoveItinerary from '../lib/useRemoveItinerary.jsx'
import { SavedFavorites } from './Favorites.jsx'

function WalkRow({ walk, number, removing, onRemove }) {
  const { t } = useLanguage()
  const { travel_date: startDate, end_date: endDate } = walk
  const isOwner = walk.my_role === 'owner'
  const dates = startDate && endDate ? `${startDate} ~ ${endDate}` : startDate || endDate
  const thumbnailUrl = walk.item_count === 0 ? '/assets/haechi.png' : walk.thumbnail_url
  const context = [
    isOwner ? t('내 일정', 'My walk') : t('초대받은 일정', 'Invited walk'),
    walk.member_count > 1 && t(`함께 ${walk.member_count}명`, `${walk.member_count} people`),
    walk.is_public && t('공개 중', 'Public'),
  ].filter(Boolean).join(' · ')

  return (
    <li>
      <Link className="sw-plan-item" to={`/itineraries/${walk.itinerary_id}`}>
        <span className="itinerary-list-number">{number}</span>
        {thumbnailUrl && <Photo src={thumbnailUrl} className="itinerary-list-cover" />}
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

async function loadItineraries(month) {
  const params = { month, size: 100 }
  const first = await listItineraries(params)
  const items = [...first.items]
  for (let page = 2; (page - 1) * first.size < first.total; page++) {
    const next = await listItineraries({ ...params, page })
    items.push(...next.items)
  }
  return items
}

function WalkList() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [state, setState] = useState({ key: null, items: [], error: null })
  const [month, setMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const [monthly, setMonthly] = useState({ key: null, items: [], error: false })
  const [removedIds, setRemovedIds] = useState([])
  const monthKey = itineraryMonthKey(month)
  const monthRequestKey = `${user.id}|${monthKey}`
  const [creating, setCreating] = useState(false)
  const [removeWalk, removeDialog] = useRemoveItinerary()
  const [removing, setRemoving] = useState(false)
  const userId = user.id
  const listReady = state.key === userId

  useEffect(() => {
    let cancelled = false
    loadItineraries()
      .then((items) => cancelled ? items : Promise.all(items.map((walk) => migrateItineraryEndDate(userId, walk))))
      .then((items) => !cancelled && setState({ key: userId, items, error: null }))
      .catch((error) => !cancelled && setState({ key: userId, items: [], error }))
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    // 먼저 브라우저 종료일을 이관해야 월을 넘기는 일정도 서버의 월별 조회에 포함된다.
    if (!listReady) return
    let cancelled = false
    loadItineraries(monthKey)
      .then((items) => !cancelled && setMonthly({ key: monthRequestKey, items, error: false }))
      .catch(() => !cancelled && setMonthly({ key: monthRequestKey, items: [], error: true }))
    return () => {
      cancelled = true
    }
  }, [listReady, monthKey, monthRequestKey])

  function openCreatedWalk(created) {
    setCreating(false)
    navigate(`/itineraries/${created.itinerary_id}`)
  }

  async function removeFromList(walk) {
    if (removing) return
    setRemoving(true)
    try {
      if (await removeWalk(walk)) {
        setRemovedIds((ids) => [...ids, walk.itinerary_id])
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

  if (!listReady) return <p className="small">{t('불러오는 중…', 'Loading…')}</p>

  const walks = state.items.map((walk, index) => ({ walk, number: index + 1 }))
  const numbers = new Map(walks.map(({ walk, number }) => [walk.itinerary_id, number]))
  const monthReady = monthly.key === monthRequestKey
  const monthWalks = monthReady ? monthly.items : []
  const periods = monthWalks
    .filter((walk) => walk.travel_date && !removedIds.includes(walk.itinerary_id))
    .map((walk, index) => ({
      number: numbers.get(walk.itinerary_id) ?? walks.length + index + 1,
      id: walk.itinerary_id,
      title: walk.title,
      start: walk.travel_date,
      end: walk.end_date || walk.travel_date,
    }))

  return (
    <>
      <ItineraryCalendar periods={periods} month={month} onMonthChange={setMonth} />
      {!monthReady && <p className="small" role="status">{t('달력 일정을 불러오는 중…', 'Loading calendar entries…')}</p>}
      {monthReady && monthly.error && <p className="small" role="status">{t('달력 일정을 불러오지 못했어요.', 'Could not load calendar entries.')}</p>}
      <section className="itinerary-group" aria-labelledby="saved-walks-title">
        <div className="itinerary-list-heading">
          <h2 id="saved-walks-title">{t('일정 목록', 'Itinerary list')}</h2>
          <button type="button" onClick={() => setCreating(true)}>{t('일정 추가', 'Add itinerary')}</button>
        </div>
        {state.error ? (
          <p role="status">{t('일정을 불러오지 못했어요.', 'Could not load your walks.')}</p>
        ) : state.items.length ? (
          <ul className="itinerary-walk-list">
            {walks.map(({ walk, number }) => (
              <WalkRow key={walk.itinerary_id} walk={walk} number={number} removing={removing} onRemove={removeFromList} />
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
        <div className="sw-segments sw-segments--filled" role="group" aria-label={t('일정 보기 전환', 'Itinerary views')}>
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
        {favorites ? <SavedFavorites returnTo="/itineraries?tab=favorites" defaultSection="courses" /> : (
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
