/**
 * S19-A 일정 상세. 주소: /itineraries/3
 *   제목 + '지도에서 보기'(S19-B) → 예상 시간 요약 → 함께하는 사람
 *   → 일정 대화(펼치기) · 이름 변경 · 초대 링크 공유(S19-E) · 일정 삭제 · 공개/비공개(S19-P) / 참여자는 '일정에서 나가기'
 *   → 여행 날짜(만든 사람, PATCH travel_date) → 장소 순서(↑↓ 순서 바꾸기, 메모, 삭제) → 장소 더 찾기 · 여행 시작하기(S19-J)
 * 백엔드: GET/PATCH/DELETE /itineraries/{id}, PATCH/DELETE /itineraries/{id}/items/{itemId},
 *         PUT/DELETE /itineraries/{id}/publication (공개하면 전체 공개 코스 /community 에 올라간다),
 *         POST /itineraries/{id}/invites, GET /itineraries/{id}/members, DELETE /itineraries/{id}/members/me
 * 권한 (Q-36): 참여자도 장소 담기·순서·빼기·방문 체크·대화를 한다. 이름 변경·삭제·공개·초대는 만든 사람만.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  deleteItinerary,
  getItinerary,
  removeItineraryItem,
  updateItinerary,
  updateItineraryItem,
} from '../api/itineraries.js'
import { createInvite, leaveItinerary, listMembers } from '../api/invites.js'
import { publishItinerary, unpublishItinerary } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import LoginGate from '../components/LoginGate.jsx'
import RouteStops from '../components/RouteStops.jsx'
import RouteSummary from '../components/RouteSummary.jsx'
import ShareDialog from '../components/ShareDialog.jsx'
import WalkChat from '../components/WalkChat.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'
import useConfirm from '../lib/useConfirm.jsx'
import useTextPrompt from '../lib/useTextPrompt.jsx'
import useItinerary from '../lib/useItinerary.js'

function Plan({ itineraryId }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { detail, error, loading, setDetail } = useItinerary(itineraryId)
  const [busy, setBusy] = useState(false)
  const [askText, textDialog] = useTextPrompt()
  const [confirm, confirmDialog] = useConfirm()
  const [chatOpen, setChatOpen] = useState(false)
  const [invite, setInvite] = useState(null) // {url, expires_at} 초대 링크 공유 창
  const [members, setMembers] = useState([])
  const memberCount = detail?.member_count

  // 함께하는 사람 이름 (사람 수가 바뀌면 다시 받는다)
  useEffect(() => {
    if (!memberCount) return
    let cancelled = false
    listMembers(itineraryId)
      .then((data) => !cancelled && setMembers(data.items))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [itineraryId, memberCount])

  if (loading) return <p className="small">{t('불러오는 중…', 'Loading…')}</p>
  if (error)
    return (
      <p>
        {error.status === 404 || error.status === 403
          ? t('일정을 찾을 수 없어요.', 'Walk not found.')
          : t('일정을 불러오지 못했어요.', 'Could not load the walk.')}
      </p>
    )

  async function run(action) {
    setBusy(true)
    try {
      await action()
    } catch (err) {
      notify(err.message)
    } finally {
      setBusy(false)
    }
  }

  const rename = () =>
    run(async () => {
      await askText({
        title: t('일정 이름 바꾸기', 'Rename walk'),
        label: t('일정 이름', 'Walk name'),
        value: detail.title,
        max: 50,
        confirmText: t('저장', 'Save'),
        save: async (title) => {
          if (title !== detail.title) setDetail(await updateItinerary(itineraryId, { title }))
        },
      })
    })

  const remove = () =>
    run(async () => {
      const ok = await confirm({
        title: t('이 일정을 삭제할까요?', 'Delete this walk?'),
        message: t('장소·메모·대화가 모두 지워지고 되돌릴 수 없어요.', 'Stops, notes and chat will be removed. This cannot be undone.'),
        confirmText: t('삭제', 'Delete'),
        danger: true,
      })
      if (!ok) return
      await deleteItinerary(itineraryId)
      notify(t('일정을 삭제했어요.', 'Walk deleted.'))
      navigate('/itineraries', { replace: true })
    })

  const move = (item, delta) =>
    run(async () => setDetail(await updateItineraryItem(itineraryId, item.item_id, { visit_order: item.visit_order + delta })))

  const changeDate = (value) =>
    run(async () => {
      setDetail(await updateItinerary(itineraryId, { travel_date: value || null }))
      notify(value ? t('여행 날짜를 정했어요.', 'Trip date saved.') : t('여행 날짜를 지웠어요.', 'Trip date cleared.'))
    })

  const editMemo = (item) =>
    run(async () => {
      await askText({
        title: t('메모', 'Note'),
        label: t(`${item.place.name} 메모 (200자까지, 비우면 삭제)`, `Note for ${item.place.name_en} (up to 200 characters, leave empty to delete)`),
        value: item.memo || '',
        min: 0,
        max: 200,
        confirmText: t('저장', 'Save'),
        save: async (memo) => {
          if (memo !== (item.memo || '')) {
            setDetail(await updateItineraryItem(itineraryId, item.item_id, { memo: memo || null }))
          }
        },
      })
    })

  const removeItem = (item) =>
    run(async () => {
      await removeItineraryItem(itineraryId, item.item_id)
      // 삭제는 204 라서, 순서·도보 시간이 다시 계산된 일정을 새로 받는다.
      setDetail(await getItinerary(itineraryId))
    })

  const togglePublic = () =>
    run(async () => {
      if (detail.is_public) {
        await unpublishItinerary(itineraryId)
        setDetail({ ...detail, is_public: false })
        notify(t('비공개로 바꿨어요.', 'The walk is now private.'))
        return
      }
      const ok = await confirm({
        title: t('전체 공개 코스에 올릴까요?', 'Publish to public walks?'),
        message: t(
          '일정 이름, 장소 순서, 닉네임이 모두에게 보여요. 메모와 방문 체크는 보이지 않아요. 언제든 비공개로 돌릴 수 있어요.',
          'The title, stops and your nickname will be visible to everyone. Notes and check-ins stay private. You can make it private again anytime.',
        ),
        confirmText: t('공개하기', 'Publish'),
      })
      if (!ok) return
      await publishItinerary(itineraryId)
      setDetail({ ...detail, is_public: true })
      notify(t('전체 공개 코스에 올렸어요.', 'Added to public walks.'))
    })

  const shareInvite = () =>
    run(async () => {
      const created = await createInvite(itineraryId)
      setInvite({ url: created.url || `${window.location.origin}${created.path}`, expires_at: created.expires_at })
    })

  const leave = () =>
    run(async () => {
      const ok = await confirm({
        title: t('이 일정에서 나갈까요?', 'Leave this walk?'),
        message: t('다시 들어오려면 새 초대 링크가 필요해요.', 'You’ll need a new invite to rejoin.'),
        confirmText: t('나가기', 'Leave'),
        danger: true,
      })
      if (!ok) return
      await leaveItinerary(itineraryId)
      notify(t('일정에서 나왔어요.', 'You left the walk.'))
      navigate('/itineraries', { replace: true })
    })

  const hasItems = detail.items.length > 0
  const isOwner = detail.my_role === 'owner'
  const others = members.filter((m) => m.user_id !== user?.id) // 나를 뺀 함께하는 사람

  return (
    <>
      <div className="sw-route-head">
        <div className="itinerary-heading">
          <h1>{detail.title}</h1>
          {isOwner && (
            <button className="icon" type="button" disabled={busy} onClick={rename} aria-label={t('이름 변경', 'Rename')}>
              <Icon name="pencil" />
            </button>
          )}
        </div>
        {hasItems && (
          <button className="route-show-map" type="button" onClick={() => navigate(`/itineraries/${itineraryId}/route`)}>
            {t('지도에서 보기', 'View on map')}
          </button>
        )}
      </div>
      {hasItems && <RouteSummary detail={detail} />}
      <p className="small">
        {detail.travel_date ? `${detail.travel_date} · ` : ''}
        {detail.item_count}
        {t('곳', ' stops')} · {t(`${detail.visited_count}곳 방문`, `${detail.visited_count} visited`)}
      </p>
      <p className="small">
        {!isOwner && `${t('초대받아 참여한 일정', 'Joined by invitation')} · `}
        {detail.member_count > 1
          ? `${t('동행자', 'With')} · ${others.map((m) => m.nickname).join(', ')}`
          : t('나의 일정', 'Personal walk')}
      </p>

      <div className="row sw-plan-buttons">
        <button className="chip" aria-expanded={chatOpen} onClick={() => setChatOpen((open) => !open)}>
          {t('일정 대화', 'Chat')}
        </button>
        {isOwner && (
          <button className="chip" disabled={busy} onClick={shareInvite}>
            {t('초대 링크 공유', 'Share invite')}
          </button>
        )}
        {isOwner && (
          <button
            className="chip walk-visibility"
            aria-pressed={detail.is_public}
            disabled={busy || (!hasItems && !detail.is_public)}
            onClick={togglePublic}
            title={
              detail.is_public
                ? t('공개 중. 누르면 비공개로 전환해요.', 'Public — tap to make private.')
                : t('비공개. 누르면 전체 공개 코스에 올려요.', 'Private — tap to share it publicly.')
            }
          >
            {detail.is_public ? t('비공개', 'Make private') : t('공개', 'Publish')}
          </button>
        )}
        <button className="chip itinerary-remove" disabled={busy} onClick={isOwner ? remove : leave}>
          {isOwner ? t('일정 삭제', 'Delete walk') : t('일정 나가기', 'Leave walk')}
        </button>
      </div>
      {chatOpen && <WalkChat key={itineraryId} itineraryId={itineraryId} />}
      <label className="row small sw-trip-date">
        <span>{t('여행 날짜', 'Trip date')}</span>
        <span className="row" style={{ gap: 6 }}>
          <input
            type="date"
            className="chip"
            value={detail.travel_date || ''}
            disabled={busy || !isOwner}
            onChange={(event) => changeDate(event.target.value)}
            aria-label={t('여행 날짜', 'Trip date')}
          />
          {isOwner && detail.travel_date && (
            <button type="button" className="chip" disabled={busy} onClick={() => changeDate('')}>
              {t('지우기', 'Clear')}
            </button>
          )}
        </span>
      </label>
      {detail.is_public && (
        <p className="small">
          {t('전체 공개 중인 일정이에요. ', 'This walk is public. ')}
          <button className="linkbtn inline" style={{ minHeight: 0, padding: 0 }} onClick={() => navigate(`/community/${itineraryId}`)}>
            {t('공개 코스로 보기', 'View public page')}
          </button>
        </p>
      )}

      {hasItems ? (
        <RouteStops
          items={detail.items}
          actions={(item, index) => (
            <div className="sw-route-actions">
              <button aria-label={t('위로', 'Move up')} disabled={busy || index === 0} onClick={() => move(item, -1)}>
                ↑
              </button>
              <button
                aria-label={t('아래로', 'Move down')}
                disabled={busy || index + 1 === detail.items.length}
                onClick={() => move(item, 1)}
              >
                ↓
              </button>
              <button className="small" disabled={busy} onClick={() => editMemo(item)}>
                {item.memo ? t('메모 수정', 'Edit note') : t('메모', 'Add note')}
              </button>
              <button className="small" disabled={busy} onClick={() => removeItem(item)}>
                {t('삭제', 'Remove')}
              </button>
            </div>
          )}
        />
      ) : (
        <p>{t('아직 일정에 장소가 없어요.', 'This walk has no places yet.')}</p>
      )}

      <button className="outline" onClick={() => navigate('/search')}>
        {t('장소 더 찾기', 'Find more places')}
      </button>
      {hasItems && (
        <button className="primary" onClick={() => navigate(`/itineraries/${itineraryId}/journey`)}>
          {t('여행 시작하기', 'Start walking')}
        </button>
      )}
      {textDialog}
      {confirmDialog}
      {invite && (
        <ShareDialog
          title={detail.title}
          url={invite.url}
          heading={t('초대 링크 공유', 'Share invite')}
          note={t(
            `링크를 받은 사람은 로그인 후 이 일정에 함께할 수 있어요. ${invite.expires_at.slice(0, 10)}까지 쓸 수 있어요.`,
            `Anyone with this link can join after signing in. Valid until ${invite.expires_at.slice(0, 10)}.`,
          )}
          copied={t('초대 링크를 복사했어요.', 'Invite link copied.')}
          onClose={() => setInvite(null)}
        />
      )}
    </>
  )
}

export default function ItineraryDetail() {
  const { t } = useLanguage()
  const { itineraryId } = useParams()
  return (
    <>
      <Header title={t('일정 상세', 'Walk details')} />
      <main className="pad bottomspace">
        <LoginGate next={`/itineraries/${itineraryId}`}>
          <Plan itineraryId={itineraryId} />
        </LoginGate>
      </main>
    </>
  )
}
