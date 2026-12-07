/**
 * S19-A 일정 상세. 주소: /itineraries/3
 *   제목·편집 → 날짜와 동행자 → 공개 설정·지도 → 예상 시간과 장소 순서
 *   일정 소유자가 제목, 기간, 대표 사진을 변경한다.
 * 백엔드: GET/PATCH /itineraries/{id}, PATCH/DELETE /itineraries/{id}/items/{itemId},
 *         POST /itineraries/{id}/invites, GET /itineraries/{id}/members
 */
import { placeName } from '../lib/placeEnglish.js'
import { useEffect, useState } from 'react'
import { useHref, useNavigate, useParams } from 'react-router-dom'
import { updateItinerary } from '../api/itineraries.js'
import { createInvite, getInvite, leaveItinerary, listMembers } from '../api/invites.js'
import { publishItinerary, unpublishItinerary } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import CompanionDialog from '../components/CompanionDialog.jsx'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import InviteShareDialog from '../components/InviteShareDialog.jsx'
import ItineraryDateField from '../components/ItineraryDateField.jsx'
import ItineraryMap from '../components/ItineraryMap.jsx'
import LoginGate from '../components/LoginGate.jsx'
import Photo from '../components/Photo.jsx'
import RouteStops from '../components/RouteStops.jsx'
import { CourseVisitTime } from '../components/CourseVisitSummary.jsx'
import ShareDialog from '../components/ShareDialog.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { itineraryEndDateKey, readLegacyEndDate } from '../lib/itineraryDates.js'
import { forgetMemberInvite, invitePath, readMemberInvite } from '../lib/memberInvite.js'
import notify from '../lib/notify.js'
import { local } from '../lib/storage.js'
import useConfirm from '../lib/useConfirm.jsx'
import useTextPrompt from '../lib/useTextPrompt.jsx'
import useItinerary from '../lib/useItinerary.js'
import useItineraryEdits from '../lib/useItineraryEdits.js'

const titleSegmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null

function Plan({ itineraryId, initiallyOpen }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [mapOpen, setMapOpen] = useState(initiallyOpen)
  const publicCourseHref = useHref(`/community/${itineraryId}`)
  const { user } = useAuth()
  const itinerary = useItinerary(itineraryId)
  const { detail, error, loading, setDetail } = itinerary
  const edit = useItineraryEdits(itineraryId, itinerary)
  const { busy, run } = edit
  const [companionsOpen, setCompanionsOpen] = useState(false)
  const [askText, textDialog] = useTextPrompt()
  const [confirm, confirmDialog] = useConfirm()
  const [share, setShare] = useState(null)
  const [members, setMembers] = useState(null)
  const endDateKey = itineraryEndDateKey(user.id, itineraryId)
  const memberCount = detail?.member_count

  // 함께하는 사람 이름 (사람 수가 바뀌면 다시 받는다)
  useEffect(() => {
    if (!memberCount) return
    let cancelled = false
    listMembers(itineraryId)
      .then((data) => !cancelled && setMembers({ items: data.items, failed: false }))
      .catch(() => !cancelled && setMembers({ items: [], failed: true }))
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

  const changeStartDate = (value) =>
    run(async () => {
      if (value && endDate && value > endDate) {
        notify(t('시작일은 종료일보다 늦을 수 없어요.', 'The start date must be on or before the end date.'))
        return
      }
      const savedEndDate = !endDate && value ? readLegacyEndDate(user.id, itineraryId, value) : ''
      const dates = { travel_date: value || null }
      if (!value || savedEndDate) dates.end_date = savedEndDate || null
      setDetail(await updateItinerary(itineraryId, dates))
      if (Object.hasOwn(dates, 'end_date')) local.remove(endDateKey)
    })

  const changeEndDate = (value) => run(async () => {
    if (!startDate || (value && value < startDate)) {
      notify(t('종료일은 시작일보다 빠를 수 없어요.', 'The end date must be on or after the start date.'))
      return
    }
    setDetail(await updateItinerary(itineraryId, { end_date: value || null }))
    local.remove(endDateKey)
  })

  const changeThumbnail = (value) => run(async () => {
    setDetail(await updateItinerary(itineraryId, { thumbnail_place_id: value ? Number(value) : null }))
  })

  function shareInvite() {
    if (!canShareInvite) return
    return run(async () => {
      if (isOwner) {
        const created = await createInvite(itineraryId)
        setCompanionsOpen(false)
        setShare({
          kind: 'invite',
          url: created.url || new URL(created.path, window.location.href).href,
          expiresAt: created.expires_at,
        })
        return
      }

      const token = readMemberInvite(user.id, itineraryId)
      const requestLink = () => notify(t(
        '방장에게 유효한 초대 링크를 요청해 주세요.',
        'Ask the walk owner for a valid invite link.',
      ))
      if (!token) return requestLink()

      const preview = await getInvite(token).catch((error) => {
        if (error.status === 404 || error.status === 410) return null
        throw error
      })
      if (String(preview?.itinerary_id) !== itineraryId || preview.my_role !== 'member') {
        forgetMemberInvite(user.id, itineraryId)
        return requestLink()
      }
      setCompanionsOpen(false)
      setShare({
        kind: 'invite',
        url: new URL(invitePath(token), window.location.href).href,
        expiresAt: preview.expires_at,
      })
    })
  }

  function shareWalk() {
    if (!canSharePublicCourse) return shareInvite()
    setShare({
      kind: 'public',
      url: new URL(publicCourseHref, window.location.href).href,
    })
  }

  const toggleVisibility = () =>
    run(async () => {
      if (detail.is_public) {
        await unpublishItinerary(itineraryId)
        setDetail({ ...detail, is_public: false })
        notify(t('비공개로 바꿨어요.', 'The walk is now private.'))
        return
      }

      const agreed = await confirm({
        title: t('공개 코스에 올릴까요?', 'Publish this walk?'),
        message: t(
          '일정 이름, 장소 순서, 닉네임이 모두에게 보여요.',
          'Everyone can see the walk name, the order of stops, and your nickname.',
        ),
        confirmText: t('공개하기', 'Publish'),
      })
      if (!agreed) return

      await publishItinerary(itineraryId)
      setDetail({ ...detail, is_public: true })
      notify(t('공개 코스에 올렸어요.', 'The walk is now public.'))
    })

  function leave() {
    if (isOwner) {
      notify(t('현재 방장은 일정을 나갈 수 없어요.', 'The walk owner cannot leave yet.'))
      return
    }
    return run(async () => {
      const confirmed = await confirm({
        title: t('이 일정에서 나갈까요?', 'Leave this walk?'),
        message: t('다시 참여하려면 초대 링크가 필요해요.', 'You need an invite link to join again.'),
        confirmText: t('나가기', 'Leave'),
        danger: true,
      })
      if (!confirmed) return
      await leaveItinerary(itineraryId)
      forgetMemberInvite(user.id, itineraryId)
      notify(t('일정에서 나왔어요.', 'You left the walk.'))
      navigate('/itineraries', { replace: true })
    })
  }

  const hasItems = detail.items.length > 0
  const isOwner = detail.my_role === 'owner'
  const canShareInvite = isOwner || detail.my_role === 'member'
  const canSharePublicCourse = detail.is_public && hasItems
  const sharingInvite = share?.kind === 'invite'
  const ownerName = members?.items.find((member) => member.role === 'owner')?.nickname || (isOwner ? user.nickname : '')
  const companions = (members?.items ?? []).filter((member) => member.user_id !== user.id)
  const companionNames = companions.map((member) => member.nickname)
  const participantLabel = companionNames.join(', ') || (detail.member_count > 1
    ? t(`${detail.member_count - 1}명`, `${detail.member_count - 1} companions`)
    : t('없음', 'None'))
  const startDate = detail.travel_date
  const endDate = detail.end_date
  const thumbnail = detail.thumbnail_url ?? detail.items[0]?.place.thumbnail_url
  const companionLabel = t('동행자', 'Companions')
  const titleEnd = titleSegmenter
    ? Array.from(titleSegmenter.segment(detail.title)).at(-1)?.segment ?? ''
    : Array.from(detail.title).at(-1) ?? ''

  return (
    <>
      <h1 className="itinerary-title">
        {isOwner ? (
          <>
            {detail.title.slice(0, detail.title.length - titleEnd.length)}
            <span className="itinerary-title-end">
              {titleEnd}
              <button
                type="button"
                className="itinerary-edit-button icon"
                aria-label={t('일정 이름 편집', 'Edit walk name')}
                title={t('일정 이름 편집', 'Edit walk name')}
                disabled={busy}
                onClick={rename}
              >
                <Icon name="pencil" />
              </button>
            </span>
          </>
        ) : detail.title}
      </h1>
      <div className="itinerary-meta small">
        <div className="itinerary-meta-row">
          {ownerName && (
            <div className="itinerary-date-field itinerary-meta-text">
              <strong>{t('방장', 'Owner')}</strong>
              {ownerName}
            </div>
          )}
          {isOwner ? (
            <button
              type="button"
              className="itinerary-companion-trigger"
              aria-haspopup="dialog"
              disabled={busy}
              onClick={() => setCompanionsOpen(true)}
            >
              <strong>{companionLabel}</strong>
              <span>{participantLabel}</span>
              <Icon name="chevron" />
            </button>
          ) : (
            <div className="itinerary-date-field itinerary-meta-text">
              <strong>{companionLabel}</strong>
              {participantLabel}
            </div>
          )}
        </div>
        <div className="itinerary-meta-row">
          <ItineraryDateField
            label={t('시작일', 'Start date')}
            value={startDate}
            max={endDate}
            disabled={busy}
            onChange={isOwner ? changeStartDate : undefined}
          />
          <ItineraryDateField
            label={t('종료일', 'End date')}
            value={endDate}
            min={startDate}
            disabled={busy || !startDate}
            onChange={isOwner ? changeEndDate : undefined}
          />
        </div>
      </div>
      {(canShareInvite || hasItems) && (
        <div className="itinerary-summary-actions">
          {hasItems && <CourseVisitTime minutes={detail.total_visit_minutes} />}
          <div className="itinerary-action-buttons">
            {(canShareInvite || canSharePublicCourse) && (
              <button
                type="button"
                className="itinerary-share-button"
                aria-haspopup="dialog"
                disabled={busy}
                onClick={shareWalk}
              >
                {t('링크 공유', 'Share link')}
              </button>
            )}
            {!isOwner && canShareInvite && canSharePublicCourse && (
              <button type="button" className="itinerary-share-button" aria-haspopup="dialog" disabled={busy} onClick={shareInvite}>
                {t('초대 링크 공유', 'Share invite link')}
              </button>
            )}
            {isOwner && (
              <button
                type="button"
                className="itinerary-visibility-button"
                aria-label={t('코스 공개', 'Public walk')}
                aria-pressed={detail.is_public}
                disabled={busy || (!hasItems && !detail.is_public)}
                onClick={toggleVisibility}
              >
                {detail.is_public ? t('공개 중', 'Public') : t('비공개', 'Private')}
              </button>
            )}
            {hasItems && (
              <button
                className="route-show-map"
                type="button"
                aria-expanded={mapOpen}
                onClick={() => setMapOpen((open) => !open)}
              >
                {mapOpen ? t('지도 접기', 'Collapse map') : t('지도 펼치기', 'Expand map')}
              </button>
            )}
          </div>
        </div>
      )}
      {thumbnail && <Photo key={thumbnail} src={thumbnail} label={t('일정 대표 사진', 'Walk cover photo')} className="wide" />}
      {isOwner && hasItems && (
        <label className="itinerary-cover-picker">
          {t('대표 사진', 'Cover photo')}
          <select value={detail.thumbnail_place_id ?? ''} disabled={busy} onChange={(event) => changeThumbnail(event.target.value)}>
            <option value="">{t('첫 장소 사진', 'First stop photo')}</option>
            {detail.items.map(({ item_id, place }) => (
              <option key={item_id} value={place.place_id}>{placeName(place, t)}</option>
            ))}
          </select>
        </label>
      )}
      {mapOpen && hasItems && <ItineraryMap items={detail.items} />}

      {hasItems ? (
        <RouteStops items={detail.items} edit={edit} />
      ) : (
        <p>{t('아직 일정에 장소가 없어요.', 'This walk has no places yet.')}</p>
      )}

      <button type="button" className="outline itinerary-find-places" onClick={() => navigate('/search')}>
        {t('+ 장소 더 찾기', '+ Find more places')}
      </button>

      <button
        type="button"
        className="itinerary-leave-button"
        aria-disabled={isOwner || undefined}
        disabled={busy}
        onClick={leave}
      >
        {t('일정 나가기', 'Leave walk')}
      </button>

      {textDialog}
      {confirmDialog}
      {isOwner && companionsOpen && (
        <CompanionDialog
          companions={companions}
          loading={!members && memberCount > 1}
          error={members?.failed}
          busy={busy}
          onInvite={shareInvite}
          onClose={() => setCompanionsOpen(false)}
        />
      )}
      {sharingInvite && (
        <InviteShareDialog
          title={detail.title}
          url={share.url}
          expiresAt={share.expiresAt}
          onClose={() => setShare(null)}
        />
      )}
      {share?.kind === 'public' && (
        <ShareDialog
          title={detail.title}
          url={share.url}
          heading={t('공개 코스 공유', 'Share public walk')}
          note={t('링크를 받은 사람은 공개 코스를 볼 수 있어요.', 'Anyone with the link can view the public walk.')}
          copied={t('공개 코스 링크를 복사했어요.', 'Public walk link copied.')}
          copyOnly
          onClose={() => setShare(null)}
        />
      )}
    </>
  )
}

export default function ItineraryDetail({ initiallyOpen = false }) {
  const { t } = useLanguage()
  const { itineraryId } = useParams()
  const { user } = useAuth()
  const path = `/itineraries/${itineraryId}${initiallyOpen ? '/route' : ''}`
  return (
    <>
      <Header title={t('일정 상세', 'Walk details')} />
      <main className="pad bottomspace itinerary-detail-page">
        <LoginGate next={path}>
          <Plan key={`${user?.id}:${itineraryId}`} itineraryId={itineraryId} initiallyOpen={initiallyOpen} />
        </LoginGate>
      </main>
    </>
  )
}
