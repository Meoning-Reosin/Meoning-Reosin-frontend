import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getCongestion, getOperatingInfo, getPlace, getScript } from '../api/places.js'
import { useAuth } from '../auth/AuthContext.jsx'
import GuideLine from '../components/GuideLine.jsx'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import PlaceDirections from '../components/PlaceDirections.jsx'
import Icon from '../components/icons.jsx'
import ItineraryPicker from '../components/ItineraryPicker.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'
import useBookmark from '../lib/useBookmark.js'

const CROWD_SOURCE = 'https://data.seoul.go.kr/SeoulRtd/map'
const ODII_HOME = 'https://www.odii.kr/smarttour_web/home/main'
const GYEONGHOERU_POND_ID = 12

/** 탭을 열 때 한 번 불러오는 데이터 */
function useLazy(load, enabled, deps) {
  const [state, setState] = useState({ key: null, data: null, error: null })
  const key = deps.join('|')
  useEffect(() => {
    if (!enabled || state.key === key) return
    let cancelled = false
    load()
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((error) => !cancelled && setState({ key, data: null, error }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key])
  return state.key === key ? state : { data: null, error: null }
}

function PlaceAddress({ address }) {
  const { t } = useLanguage()
  const addressText = useRef(null)
  const copyLabel = t('주소 복사', 'Copy address')

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address)
      notify(t('주소를 복사했어요.', 'Address copied.'))
    } catch {
      const text = addressText.current
      const selection = window.getSelection()
      if (text && selection) {
        const range = document.createRange()
        range.selectNodeContents(text)
        selection.removeAllRanges()
        selection.addRange(range)
      }
      notify(t('주소를 직접 복사해 주세요.', 'Copy the address manually.'))
    }
  }

  return (
    <p className="place-address">
      <span ref={addressText}>{address}</span>
      <button type="button" onClick={copyAddress} aria-label={copyLabel} title={copyLabel}>
        <Icon name="copy" />
      </button>
    </p>
  )
}

function Overview({ introduction, preview = false }) {
  const { t } = useLanguage()
  const OverviewHeading = preview ? 'h3' : 'h2'
  const PointsHeading = preview ? 'h4' : 'h3'
  const { summary, highlights } = introduction

  return (
    <>
      <OverviewHeading className="place-overview-title">{t('장소 소개', 'Overview')}</OverviewHeading>
      <p className="quote">{summary}</p>
      {highlights.length > 0 && (
        <>
          <PointsHeading>{t('관람 포인트', 'What to look for')}</PointsHeading>
          <ul className="sw-visit-points">
            {highlights.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </>
      )}
    </>
  )
}

function OperatingInfo({ info }) {
  const { t } = useLanguage()
  const status = info.is_open_now == null
    ? t('운영 상태 미확인', 'Status unavailable')
    : info.is_open_now ? t('운영 중', 'Open') : t('운영 종료', 'Closed')
  const hours = info.opening_hours?.replaceAll(')[', ')\n[')
  const openingNotes = [
    [t('입장 마감', 'Last admission'), info.last_admission],
    [t('예약', 'Reservation'), info.reservation],
  ].filter(([, value]) => value)
  const unavailable = t('정보 없음', 'Unavailable')
  const rows = [
    [t('휴무일', 'Closed days'), info.closed_days],
    [t('관람료', 'Admission'), info.admission_fee],
    [t('예상 관람 시간', 'Typical visit'), info.expected_visit_minutes == null
      ? unavailable
      : `${info.expected_visit_minutes}${t('분', ' min')}`],
  ]

  return (
    <>
      <dl className="place-operating-list">
        <div className="place-operating-row">
          <dt className="place-operating-label">{t('운영 시간', 'Opening hours')}</dt>
          <dd className="place-operating-value">
            <strong className="place-operating-status">{status}</strong>
            {hours || unavailable}
            {openingNotes.map(([label, note]) => (
              <span key={label} className="place-operating-note">{label} · {note}</span>
            ))}
          </dd>
        </div>
        {rows.map(([label, value]) => (
          <div key={label} className="place-operating-row">
            <dt className="place-operating-label">{label}</dt>
            <dd className="place-operating-value">{value || unavailable}</dd>
          </div>
        ))}
      </dl>
      {info.source && (
        <p className="small">
          {t('출처', 'Source')}: {info.source}
          {info.updated_at && ` · ${formatDate(info.updated_at)} ${t('기준', '')}`}
        </p>
      )}
      {info.source_url && (
        <a className="outline" target="_blank" rel="noopener noreferrer" href={info.source_url}>
          {t('공식 안내', 'Official information')} ↗
        </a>
      )}
    </>
  )
}

const CROWD_LABELS = {
  relaxed: ['여유', 'Not busy'],
  normal: ['보통', 'Moderate'],
  slightly_crowded: ['약간 붐빔', 'A bit busy'],
  crowded: ['붐빔', 'Busy'],
}

function Crowd({ crowd }) {
  const { t } = useLanguage()
  const label = crowd.level_code && CROWD_LABELS[crowd.level_code]
  if (!crowd.is_available || !label) {
    return (
      <p className="crowd-report" role="status">
        {t('현재 혼잡도 정보가 없어요.', 'Crowd information is unavailable.')}
      </p>
    )
  }

  const area = crowd.area_name
    ? t(`${crowd.area_name} 일대 기준`, `Area: ${crowd.area_name}`)
    : t('주변 지역 기준', 'Surrounding area')

  return (
    <>
      <div className="crowd-report" aria-live="polite" data-level={crowd.level_code}>
        <div className="crowd-summary">
          <strong className="crowd-level">{t(...label)}</strong>
          <span className="small">
            {area}
            {crowd.updated_at && ` · ${formatTime(crowd.updated_at)} ${t('측정', '')}`}
          </span>
        </div>
        {crowd.message && <p className="small">{crowd.message}</p>}
      </div>
      <a className="crowd-source" href={CROWD_SOURCE} target="_blank" rel="noopener noreferrer">
        {t('서울시 실시간 혼잡도 보기', 'View Seoul live crowd data')} ↗
      </a>
    </>
  )
}

/** '2026-11-29T17:25:00' → '17:25' (서울시 기준 시각은 한국 시간이라 시간대 없이 옴) */
function formatTime(iso) {
  return iso.slice(11, 16)
}

/** ISO 시각 → '2026.11.29' */
function formatDate(iso) {
  return iso.slice(0, 10).replaceAll('-', '.')
}

export default function PlaceDetail() {
  const { t } = useLanguage()
  const { placeId } = useParams()
  const [params, setParams] = useSearchParams()
  const requestedTab = params.get('tab')
  const tab = requestedTab === '3' ? 'guide' : PLACE_TABS.find(({ id }) => id === requestedTab)?.id ?? 'info'

  function selectTab(selected) {
    const next = new URLSearchParams(params)
    if (selected === 'info') next.delete('tab')
    else next.set('tab', selected)
    setParams(next, { replace: true })
  }

  return (
    <>
      <Header title={t('장소 상세', 'Place details')} />
      <PlaceDetailContent placeId={placeId} tab={tab} onTabChange={selectTab} />
    </>
  )
}

const PLACE_TABS = [
  { id: 'info', label: ['정보', 'Info'] },
  { id: 'route', label: ['경로', 'Route'] },
  { id: 'guide', label: ['해설', 'Audio guide'] },
]

function DetailTabs({ tab, onTabChange }) {
  const { t } = useLanguage()

  function moveFocus(event) {
    const current = PLACE_TABS.findIndex(({ id }) => id === tab)
    const count = PLACE_TABS.length
    const target = {
      ArrowLeft: (current - 1 + count) % count,
      ArrowRight: (current + 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key]
    if (target === undefined) return

    event.preventDefault()
    onTabChange(PLACE_TABS[target].id)
    event.currentTarget.querySelectorAll('button')[target].focus()
  }

  return (
    <div className="places-detail-tabs" role="tablist" aria-label={t('명소 상세', 'Place details')} onKeyDown={moveFocus}>
      {PLACE_TABS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          role="tab"
          id={`place-${id}-tab`}
          aria-controls={`place-${id}`}
          aria-selected={tab === id}
          tabIndex={tab === id ? 0 : -1}
          onClick={() => onTabChange(id)}
        >
          {t(...label)}
        </button>
      ))}
    </div>
  )
}

export function PlaceDetailContent({ placeId, tab = 'info', onTabChange, previewReturnTo, onBookmarkChange }) {
  const { t, lang } = useLanguage()
  const { user, requireLogin } = useAuth()
  const [picking, setPicking] = useState(false)
  const path = `/places/${placeId}`
  const returnTo = previewReturnTo ?? (tab === 'info' ? path : `${path}?tab=${tab}`)
  const fullDetail = !previewReturnTo

  const detail = useLazy(() => getPlace(placeId), true, [placeId, lang, user?.id ?? 'guest'])
  const bookmark = useBookmark(detail.data, { next: returnTo, onChange: onBookmarkChange })
  const operating = useLazy(() => getOperatingInfo(placeId), fullDetail && tab === 'info', [placeId, lang])
  const crowd = useLazy(() => getCongestion(placeId), fullDetail && tab === 'route', [placeId, lang])
  const script = useLazy(() => getScript(placeId), fullDetail, [placeId, lang])
  const place = detail.data
  const failed = t('정보를 불러오지 못했어요.', 'Could not load the information.')
  const loading = <p className="small" role="status">{t('불러오는 중…', 'Loading…')}</p>

  if (detail.error) {
    return (
      <div className="pad" role="status">
        <p>{detail.error.status === 404 ? t('장소를 찾을 수 없어요.', 'Place not found.') : failed}</p>
        {fullDetail && <Link className="outline" to="/places">{t('관광지 목록으로', 'Back to places')}</Link>}
      </div>
    )
  }
  if (!place) return <div className="pad">{loading}</div>

  const name = t(place.name, place.name_en)
  const address = place.address?.trim()
  const image = place.images[0]
  const areaParts = place.area?.split('·').map((part) => part.trim()) ?? []
  const detailSubtitle = [...new Set([...areaParts, place.categories[0]?.name?.trim()].filter(Boolean))].join(' · ')
  const Heading = fullDetail ? 'h1' : 'h2'
  const Container = fullDetail ? 'main' : 'article'
  const audioUrl = place.audio?.url || script.data?.audio_url
  const showTagsUnderTitle = fullDetail && place.place_id === GYEONGHOERU_POND_ID
  const categoryTags = place.categories.length > 0 && (
    <div className={showTagsUnderTitle ? 'plain-tags place-title-tags' : 'plain-tags'}>
      {place.categories.map((category) => <span key={category.category_id}>#{category.name}</span>)}
    </div>
  )

  return (
    <Container className={fullDetail ? 'pad bottomspace place-detail-page' : 'places-detail'}>
      <div className="place-detail-intro">
        <div className="places-detail-heading">
          <div>
            <Heading>{name}</Heading>
            {showTagsUnderTitle && categoryTags}
          </div>
          <button
            type="button"
            className="places-icon places-detail-heart"
            aria-label={bookmark.saved ? t('찜 해제', 'Remove from saves') : t('찜하기', 'Save place')}
            aria-pressed={bookmark.saved}
            disabled={bookmark.busy}
            onClick={bookmark.toggle}
          >
            <Icon name="heart" />
          </button>
        </div>
        {!showTagsUnderTitle && (
          <div className="place-detail-meta">
            <p className="places-detail-area">{detailSubtitle}</p>
            {!fullDetail && (
              <Link className="place-detail-link" to={path}>
                {t('상세 보기', 'View details')} <Icon name="arrow" />
              </Link>
            )}
          </div>
        )}
        {address && <PlaceAddress address={address} />}
        <div className="places-detail-actions">
          <button type="button" onClick={() => requireLogin(returnTo) && setPicking(true)}>
            {t('코스에 추가하기', 'Add to a walk')}
          </button>
        </div>
        <Photo src={image?.url} label={name} className="wide" />
        {!fullDetail && (
          <section className="place-detail-section">
            <Overview introduction={place.introduction} preview />
          </section>
        )}
        {fullDetail && (audioUrl || script.data || script.error) && (
          <GuideLine
            key={audioUrl || 'device-voice'}
            audioUrl={audioUrl}
            text={script.data?.content || place.introduction.summary}
          />
        )}
      </div>

      {fullDetail && (
        <>
          <Link className="primary place-related-link" to={`${path}/related`}>
            {t('관련 이야기 계속보기', 'Continue the story')}
          </Link>
          <DetailTabs tab={tab} onTabChange={onTabChange} />
          <div id="place-info" role="tabpanel" aria-labelledby="place-info-tab" tabIndex={0} hidden={tab !== 'info'}>
            {tab === 'info' && (
              <>
                <section className="place-detail-section">
                  <Overview introduction={place.introduction} />
                  {!showTagsUnderTitle && categoryTags}
                </section>
                <section className="place-detail-section">
                  <h2>{t('운영 정보', 'Visiting information')}</h2>
                  {operating.data ? <OperatingInfo info={operating.data} /> : operating.error ? <p>{failed}</p> : loading}
                </section>
              </>
            )}
          </div>
          <div id="place-guide" role="tabpanel" aria-labelledby="place-guide-tab" tabIndex={0} hidden={tab !== 'guide'}>
            {tab === 'guide' && (
              <section className="place-detail-section">
                {script.data?.content ? (
                  <p className="quote place-transcript">{script.data.content}</p>
                ) : script.error || script.data ? (
                  <a className="odii-link" href={ODII_HOME} target="_blank" rel="noopener noreferrer">
                    {t('한국관광공사 오디에서 보기', 'Find the guide on Odii')}
                  </a>
                ) : loading}
              </section>
            )}
          </div>
          <div id="place-route" role="tabpanel" aria-labelledby="place-route-tab" tabIndex={0} hidden={tab !== 'route'}>
            {tab === 'route' && (
              <>
                <PlaceDirections place={place} />
                <section className="place-detail-section">
                  <h2>{t('혼잡도', 'Crowd level')}</h2>
                  {crowd.data ? <Crowd crowd={crowd.data} /> : crowd.error ? <p>{failed}</p> : loading}
                </section>
              </>
            )}
          </div>
        </>
      )}

      {picking && <ItineraryPicker placeId={place.place_id} onClose={() => setPicking(false)} />}
    </Container>
  )
}
