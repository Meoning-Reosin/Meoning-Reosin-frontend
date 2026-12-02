/**
 * S12-1~4 장소 상세. 주소: /places/3?tab=0
 *   사진 → 해설 재생 줄 → 이름·지역·카테고리 → 탭 4개 → '관련 이야기 계속보기'(S14)
 *   탭: 0 장소 소개(S12-1) · 1 운영 정보(S12-2) · 2 혼잡도(S12-3) · 3 해설 대본(S12-4)
 *
 * 백엔드: GET /places/{id}, /places/{id}/operating-info, /places/{id}/congestion, /places/{id}/script
 * - 운영 정보: TourAPI 값이 오면 출처·기준 시각을 함께, 아니면 '임시 정보' 안내
 * - 혼잡도: 서울시 실시간 도시데이터 (지역 단위). 못 받으면 '지금은 받아 오지 못했어요'
 * - 해설: 오디 대본·음원이 오면 재생 줄이 오디 음원을 틀고, 아니면 기기 음성으로 소개를 읽는다
 * 찜(♥): 로그인 안 했으면 로그인 안내 창. 로그인 상태가 바뀌면 상세를 다시 받아 찜 여부를 맞춘다.
 * 일정에 담기(책갈피 버튼): 로그인 안 했으면 로그인 안내 창, 했으면 '어느 일정에 담을까요?' 창.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getCongestion, getOperatingInfo, getPlace, getScript } from '../api/places.js'
import { useAuth } from '../auth/AuthContext.jsx'
import BottomNav from '../components/BottomNav.jsx'
import GuideLine from '../components/GuideLine.jsx'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import PlaceDirections from '../components/PlaceDirections.jsx'
import ShareDialog from '../components/ShareDialog.jsx'
import Icon from '../components/icons.jsx'
import ItineraryPicker from '../components/ItineraryPicker.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import useBookmark from '../lib/useBookmark.js'

const CROWD_SOURCE = 'https://data.seoul.go.kr/SeoulRtd/map'
const ODII_HOME = 'https://www.odii.kr/smarttour_web/home/main'

const ShareIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 14V3m-4 4 4-4 4 4M7 10H5v10h14V10h-2" />
  </svg>
)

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

function Overview({ place }) {
  const { t } = useLanguage()
  const summary = place.introduction.summary
  return (
    <>
      <p className="quote">{summary}</p>
      <h3>{t('관람 포인트', 'What to look for')}</h3>
      <ul className="sw-visit-points">
        {place.introduction.highlights.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <PlaceDirections place={place} />
    </>
  )
}

function OperatingInfo({ info }) {
  const { t } = useLanguage()
  const rows = [
    [t('지금', 'Now'), info.is_open_now ? t('운영 중', 'Open') : t('운영 종료', 'Closed')],
    [t('운영 시간', 'Opening hours'), info.opening_hours],
    [t('입장 마감', 'Last admission'), info.last_admission],
    [t('휴무일', 'Closed'), info.closed_days],
    [t('관람료', 'Admission'), info.admission_fee],
    [t('예약', 'Reservation'), info.reservation],
    [t('예상 관람 시간', 'Typical visit'), `${info.expected_visit_minutes}${t('분', ' min')}`],
  ].filter(([, value]) => value)

  return (
    <>
      {rows.map(([label, value]) => (
        <div key={label} className="listbutton">
          {label}
          <span className="small">{value}</span>
        </div>
      ))}
      <p className="small">
        {info.source
          ? `${t('출처', 'Source')}: ${info.source}${info.updated_at ? ` · ${formatDate(info.updated_at)} ${t('기준', '')}` : ''}`
          : t('임시 정보예요. 방문 전 공식 안내를 확인해 주세요.', 'Sample information. Check official sources before visiting.')}
      </p>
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
  return (
    <>
      <div className="crowd-report" aria-live="polite" data-level={crowd.level || undefined}>
        {label ? (
          <>
            <h3>
              {t('지금', 'Now')} <span className="crowd-level">{t(...label)}</span>
            </h3>
            {crowd.message && <p>{crowd.message}</p>}
            <p className="small">
              {t(`${crowd.area_name} 지역 기준`, `Area: ${crowd.area_name}`)}
              {crowd.updated_at && ` · ${formatTime(crowd.updated_at)} ${t('측정', '')}`}
            </p>
          </>
        ) : (
          <p>{t('지금은 혼잡도를 받아 오지 못했어요. 잠시 뒤 다시 확인해 주세요.', 'Crowd data is unavailable right now. Please check again later.')}</p>
        )}
        <p className="small">
          {t(
            '서울시 데이터는 장소가 아니라 주변 지역 단위예요.',
            'Seoul’s data covers the surrounding area, not just this place.',
          )}
        </p>
      </div>
      <a className="crowd-source" href={CROWD_SOURCE} target="_blank" rel="noopener noreferrer">
        {t('서울시 실시간 도시데이터에서 보기', 'View Seoul real-time city data')}
      </a>
    </>
  )
}

function Script({ script }) {
  const { t } = useLanguage()
  return (
    <>
      {script.title && <h3>{script.title}</h3>}
      <p className="quote" style={{ whiteSpace: 'pre-line' }}>
        {script.content}
      </p>
      {script.source === 'sample' && (
        <p className="small">{t('오디 대본을 받아 오기 전 임시 대본이에요.', 'Sample transcript — the Odii guide isn’t available yet.')}</p>
      )}
      <a className="odii-link" href={ODII_HOME} target="_blank" rel="noopener noreferrer">
        {t('한국관광공사 오디 · 출처', 'Korea Tourism Organization · Odii')}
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
  const { placeId } = useParams()
  const [params, setParams] = useSearchParams()
  const index = Number(params.get('tab'))
  const tab = Number.isInteger(index) && index >= 0 && index < 4 ? index : 0

  function changeTab(next) {
    setParams(next ? { tab: String(next) } : {}, { replace: true })
  }

  return (
    <>
      <Header />
      <PlaceDetailContent placeId={placeId} tab={tab} onTabChange={changeTab} />
      <BottomNav />
    </>
  )
}

export function PlaceDetailContent({ placeId, tab, onTabChange, onShowMap, onBookmarkChange }) {
  const { t, lang } = useLanguage()
  const navigate = useNavigate()
  const [sharing, setSharing] = useState(false)
  const [picking, setPicking] = useState(false)
  const inMap = Boolean(onShowMap)
  const returnTo = inMap ? '/places?focus=' + placeId : '/places/' + placeId

  const { user, requireLogin } = useAuth()
  // user?.id 를 넣어서 로그인·로그아웃하면 찜 여부(is_bookmarked)를 다시 받는다.
  const detail = useLazy(() => getPlace(placeId), true, [placeId, lang, user?.id ?? 'guest'])
  const bookmark = useBookmark(detail.data, { next: returnTo, onChange: onBookmarkChange })
  const operating = useLazy(() => getOperatingInfo(placeId), tab === 1, [placeId, lang])
  // 해설 대본은 소개 탭의 재생 줄(오디 음원)에도 쓰므로 0번 탭에서도 받는다.
  const script = useLazy(() => getScript(placeId), tab === 0 || tab === 3, [placeId, lang])
  const crowd = useLazy(() => getCongestion(placeId), tab === 2, [placeId, lang])

  const tabs = [t('장소 소개', 'Overview'), t('운영 정보', 'Visiting')]
  if (!inMap) tabs.push(t('혼잡도', 'Crowd level'), t('해설 대본', 'Transcript'))
  const place = detail.data
  const failed = t('정보를 불러오지 못했어요.', 'Could not load the information.')
  const loading = <p className="small">{t('불러오는 중…', 'Loading…')}</p>

  if (detail.error) {
    const Heading = inMap ? 'h2' : 'h1'
    return (
      <div className="pad" role="status">
        <Heading>{detail.error.status === 404 ? t('장소를 찾을 수 없어요.', 'Place not found.') : failed}</Heading>
        {!inMap && (
          <button className="outline" onClick={() => navigate('/places')}>
            {t('관광지 목록으로', 'Back to places')}
          </button>
        )}
      </div>
    )
  }

  if (!place) return <div className="pad" role="status">{loading}</div>

  const name = t(place.name, place.name_en)
  const otherName = lang === 'en' ? place.name : place.name_en
  const image = place.images[0]
  function addToWalk() {
    if (requireLogin(returnTo)) setPicking(true)
  }

  let panel
  if (tab === 0) panel = <Overview place={place} />
  else if (tab === 1) panel = operating.error ? <p>{failed}</p> : operating.data ? <OperatingInfo info={operating.data} /> : loading
  else if (tab === 2) panel = crowd.error ? <p>{failed}</p> : crowd.data ? <Crowd crowd={crowd.data} /> : loading
  else panel = script.error ? <p>{failed}</p> : script.data ? <Script script={script.data} /> : loading

  const shareUrl = inMap
    ? 'https://map.naver.com/p/search/' + encodeURIComponent(place.name)
    : window.location.origin + '/places/' + place.place_id
  const dialogs = (
    <>
      {picking && <ItineraryPicker placeId={place.place_id} onClose={() => setPicking(false)} />}
      {sharing && <ShareDialog title={name} url={shareUrl} onClose={() => setSharing(false)} />}
    </>
  )

  if (inMap) {
    return (
      <>
        <div className="places-detail">
          <div className="places-detail-heading">
            <h2>{name}</h2>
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
          <p className="places-detail-area">{place.area}</p>
          <div className="places-detail-actions">
            <button type="button" onClick={onShowMap}>
              <Icon name="pin" />
              {t('지도 보기', 'See map')}
            </button>
            <button type="button" onClick={addToWalk}>{t('일정 추가', 'Add to walk')}</button>
            <button type="button" onClick={() => setSharing(true)}>{t('공유', 'Share')}</button>
          </div>
          <Photo src={image?.url} label={name} className="wide" />
          <div className="places-detail-tabs" role="tablist" aria-label={t('장소 상세 메뉴', 'Place details')}>
            {tabs.map((label, index) => (
              <button key={label} type="button" role="tab"
                aria-selected={tab === index} onClick={() => onTabChange(index)}>
                {label}
              </button>
            ))}
          </div>
          <section className="places-detail-panel" role="tabpanel">
            <h3>{tabs[tab]}</h3>
            {tab === 0 ? (
              <>
                <p>{place.introduction.summary}</p>
                <div className="places-detail-tags">
                  {place.categories.map((category) => (
                    <span key={category.category_id}>#{category.name}</span>
                  ))}
                </div>
                <GuideLine
                  compact
                  audioUrl={place.audio?.url || script.data?.audio_url}
                  text={place.introduction.summary}
                />
              </>
            ) : panel}
          </section>
        </div>
        {dialogs}
      </>
    )
  }

  return (
    <>
      <div className="bottomspace">
        <Photo src={image?.url} label={name} className="wide" />
        <GuideLine audioUrl={place.audio?.url || script.data?.audio_url} text={place.introduction.summary} />

        <div className="pad detail-summary">
          <div className="eyebrow">{place.area}</div>
          <div className="row detail-heading">
            <h1 style={{ margin: '6px 0' }}>{name}</h1>
            <div className="detail-actions">
              <button className="icon" aria-label={t('장소 공유', 'Share place')} onClick={() => setSharing(true)}>
                <ShareIcon />
              </button>
              <button
                className="icon"
                aria-label={bookmark.saved ? t('찜 해제', 'Remove from saves') : t('찜하기', 'Save place')}
                aria-pressed={bookmark.saved}
                disabled={bookmark.busy}
                onClick={bookmark.toggle}
                style={{ color: bookmark.saved ? '#9b604d' : 'inherit' }}
              >
                {bookmark.saved ? '♥' : <Icon name="heart" />}
              </button>
              <button
                className="icon bookmark"
                aria-label={t('내 일정에 추가', 'Add to walk')}
                title={t('내 일정에 추가', 'Add to walk')}
                onClick={addToWalk}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 3h12v18l-6-4-6 4z" />
                  <path d="M9 10h6m-3-3v6" />
                </svg>
              </button>
            </div>
          </div>
          <div className="small">
            {otherName} · {t('찜', 'Saves')} {bookmark.count}
          </div>
          <div className="plain-tags">
            {place.categories.map((category) => (
              <span key={category.category_id}>#{category.name}</span>
            ))}
          </div>
        </div>

        <div className="tabs" role="tablist">
          {tabs.map((label, index) => (
            <button
              key={label}
              role="tab"
              aria-selected={tab === index}
              className={tab === index ? 'active' : undefined}
              onClick={() => onTabChange(index)}
            >
              {label}
            </button>
          ))}
        </div>

        <section className="pad">
          <h2>{tabs[tab]}</h2>
          {panel}
          <button className="primary" onClick={() => navigate(`/places/${place.place_id}/related`)}>
            {t('관련 이야기 계속보기', 'Continue the story')}
          </button>
        </section>
      </div>
      {dialogs}
    </>
  )
}
