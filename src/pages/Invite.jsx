/**
 * S19-I 초대 미리보기·참여. 주소: /invites/{token} (초대 링크)
 *   일정 제목 · 초대한 사람 · 장소 순서 → '일정에 참여하기'
 * - 로그인 없이 볼 수 있다 (GET /invites/{token}). 끝났거나 없는 링크면 안내.
 * - 참여는 로그인 필요: 로그인 안 했으면 로그인 안내 창, 로그인 뒤 이 주소로 돌아온다.
 * - 이미 함께하는 중이면 바로 '일정 보기'.
 */
import { placeName } from '../lib/placeEnglish.js'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getInvite, joinInvite } from '../api/invites.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import InviteShareDialog from '../components/InviteShareDialog.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { useOpenHomeSection } from '../lib/appNavigation.js'
import { invitePath, rememberMemberInvite } from '../lib/memberInvite.js'
import notify from '../lib/notify.js'

export default function Invite() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const openHomeSection = useOpenHomeSection()
  const { token } = useParams()
  const { user, requireLogin } = useAuth()
  const [state, setState] = useState({ key: null, data: null, error: null })
  const [joining, setJoining] = useState(false)
  const [sharing, setSharing] = useState(false)
  const key = `${token}|${lang}|${user?.id}`

  useEffect(() => {
    let cancelled = false
    getInvite(token)
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((error) => !cancelled && setState({ key, data: null, error }))
    return () => {
      cancelled = true
    }
  }, [token, key])

  const ready = state.key === key
  const data = ready ? state.data : null
  const error = ready ? state.error : null
  const invalid = error?.status === 404 || error?.status === 410
  const here = invitePath(token)
  const heading = data ? t('일정에 초대받았어요', 'You’re invited')
    : invalid ? t('초대 링크를 열 수 없어요', 'This invite link is unavailable')
    : error ? t('초대 정보를 불러오지 못했어요', 'Could not load the invitation')
    : t('일정 초대', 'Walk invitation')

  function viewWalk(itineraryId, replace = false) {
    if (user && data?.my_role !== 'owner') rememberMemberInvite(user.id, itineraryId, token)
    navigate(`/itineraries/${itineraryId}`, { replace })
  }

  async function join() {
    if (!requireLogin(here)) return
    setJoining(true)
    try {
      const result = await joinInvite(token)
      notify(result.joined ? t('일정에 참여했어요.', 'You joined the walk.') : t('이미 함께하는 일정이에요.', 'You are already in this walk.'))
      viewWalk(result.itinerary_id, true)
    } catch (error) {
      notify(error.message)
      setJoining(false)
    }
  }

  return (
    <>
      <Header title={t('일정 초대', 'Walk invitation')} />
      <main className="pad bottomspace invite-page">
        <h1>{heading}</h1>
        {!ready && <p aria-live="polite">{t('초대 정보를 불러오고 있어요.', 'Loading the invitation.')}</p>}
        {error && (
          <p aria-live="polite">
            {invalid
              ? t('보낸 사람에게 새 링크를 요청해 주세요.', 'Ask the sender for a new link.')
              : t('연결 상태를 확인하고 다시 시도해 주세요.', 'Check your connection and try again.')}
          </p>
        )}
        {data && (
          <>
            <section className="invite-card">
              <h2>{data.title}</h2>
              <p className="small">
                {t('초대한 사람', 'Invited by')} · {data.host_nickname} · {t(`함께하는 사람 ${data.member_count}명`, `${data.member_count} people`)}
              </p>
              {data.places.length ? (
                <ol className="sw-route">
                  {data.places.map((p) => (
                    <li key={p.place_id}>
                      <span className="sw-stop-number">{p.order}</span>
                      <div className="item">
                        <Photo src={p.thumbnail_url} label={placeName(p, t)} />
                        <div className="text">
                          <h3>{placeName(p, t)}</h3>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p>{t('아직 방문 장소가 없는 일정이에요.', 'This walk has no stops yet.')}</p>
              )}
            </section>
            {data.my_role ? (
              <>
                <button className="primary" onClick={() => viewWalk(data.itinerary_id)}>
                  {t('이미 함께하는 일정이에요 · 일정 보기', 'You’re in this walk — view it')}
                </button>
                <button type="button" className="outline" aria-haspopup="dialog" onClick={() => setSharing(true)}>
                  {t('초대 링크 공유', 'Share invite link')}
                </button>
                {sharing && (
                  <InviteShareDialog
                    title={data.title}
                    url={new URL(here, window.location.href).href}
                    expiresAt={data.expires_at}
                    onClose={() => setSharing(false)}
                  />
                )}
              </>
            ) : data.is_full ? (
              <p>{t(`함께할 수 있는 인원(${data.max_members}명)이 다 찼어요.`, `This walk is full (${data.max_members} people).`)}</p>
            ) : (
              <>
                {!user && <p>{t('로그인하거나 가입하면 이 일정에 참여할 수 있어요.', 'Sign in or sign up to join this walk.')}</p>}
                <button className="primary" disabled={joining} onClick={join}>
                  {user ? t('일정에 참여하기', 'Join the walk') : t('로그인·가입하고 참여', 'Sign in to join')}
                </button>
              </>
            )}
          </>
        )}
        <button className="outline" onClick={() => openHomeSection('/')}>
          {t('홈으로', 'Home')}
        </button>
      </main>
    </>
  )
}
