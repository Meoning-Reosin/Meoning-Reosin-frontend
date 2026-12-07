/**
 * S14 다음 장소 추천. 주소: /places/3/related
 *   기준 장소 카드 → 카테고리 칩 · 남은 시간 → 추천 장소 카드들
 * 데이터: GET /places/{id}/recommendations (API 18)
 *   - 칩: 백엔드가 주는 filters (AI 태그 칩 → 지역 칩). 누르면 axis·tag를 chip_axis·chip_tag로 보낸다.
 *     시대·건물·종교 칩은 연관도 순, 지역 칩은 가까운 순 (백엔드가 정렬)
 *   - 남은 시간: 도보 + 관람 시간이 그 안에 드는 장소만
 * 카드에서 찜, 일정 담기, 추천 이유를 확인한다.
 */
import { placeName, placeArea } from '../lib/placeEnglish.js'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getPlace } from '../api/places.js'
import { getRecommendations, getRelation } from '../api/recommendations.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import ItineraryPicker from '../components/ItineraryPicker.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import useBookmark from '../lib/useBookmark.js'

const TIME_OPTIONS = [30, 60, 90, 120, 180] // 남은 여행 시간(분). '' = 상관없음

// 칩 하나를 구별하는 값. 지역 칩은 tag가 없으므로 이름으로 구별한다.
const chipKey = (chip) => (chip ? `${chip.axis}|${chip.tag ?? chip.name}` : '')

// API 18·19에 보낼 칩 쿼리. 지역 칩은 tag 없이 axis만 보낸다.
const chipQuery = (chip) => (chip ? { chip_axis: chip.axis, chip_tag: chip.tag ?? undefined } : {})

export default function RelatedPlaces() {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const { placeId } = useParams()
  const [filter, setFilter] = useState(null) // null = 전체, 아니면 누른 칩 ({axis, tag, name})
  const [minutes, setMinutes] = useState('')
  const [state, setState] = useState({ key: null, data: null, error: null })
  // user?.id: 로그인·로그아웃하면 찜 여부를 다시 받는다.
  const key = `${placeId}|${lang}|${chipKey(filter)}|${minutes}|${user?.id}`

  useEffect(() => {
    let cancelled = false
    getRecommendations(placeId, { ...chipQuery(filter), remaining_minutes: minutes || undefined })
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((error) => !cancelled && setState({ key, data: null, error }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- filter는 key(chipKey)로 비교한다
  }, [placeId, minutes, key])

  const ready = state.key === key
  // 칩을 바꿔 다시 받는 동안에도 이전 화면(기준 장소·칩)은 그대로 둔다.
  const data = state.data
  const error = ready ? state.error : null
  const base = data?.base_place
  const baseId = base?.place_id
  const hasBaseArea = Boolean(base?.area)
  const [origin, setOrigin] = useState(null)

  useEffect(() => {
    if (!baseId || hasBaseArea) return
    const controller = new AbortController()
    getPlace(baseId, { signal: controller.signal, anonymous: true })
      .then((place) => {
        if (!controller.signal.aborted) setOrigin({ baseId, lang, place })
      })
      .catch(() => {})
    return () => controller.abort()
  }, [baseId, hasBaseArea, lang])

  const originPlace = origin?.baseId === baseId && origin?.lang === lang ? origin.place : base
  const originArea = originPlace && placeArea(originPlace, t)

  return (
    <>
      <Header title={t('관련 장소', 'Related places')} />
      <main className="pad bottomspace related-page">
        {error && <p>{t('정보를 불러오지 못했어요.', 'Could not load the information.')}</p>}
        {!data && !error && <p className="small">{t('불러오는 중…', 'Loading…')}</p>}

        {base && (
          <>
            <h1>{t(`${base.name}에서 이어지는 이야기`, `Stories beyond ${placeName(base, t)}`)}</h1>

            <div className="origin-card related-place-preview">
              <Photo src={base.thumbnail_url} label={placeName(base, t)} />
              <div>
                <span className="eyebrow">{t('기준 장소', 'Starting place')}</span>
                <h3>{placeName(base, t)}</h3>
                {originArea && <p className="small related-area">{originArea}</p>}
                {data.filters.length > 0 && (
                  <div className="plain-tags">
                    {data.filters.map((chip) => <span key={chipKey(chip)}>#{chip.name}</span>)}
                  </div>
                )}
              </div>
            </div>

            <div className="related-filters-panel">
              <section className="related-filter-step" aria-labelledby="related-tag-step">
                <h2 id="related-tag-step" className="related-step-heading">
                  <span>{t('1단계', 'Step 1')}</span>
                  {t('연관 해시태그', 'Related hashtags')}
                </h2>
                <RelationFilters labelId="related-tag-step">
                  <button type="button" aria-pressed={filter === null} onClick={() => setFilter(null)}>
                    {t('전체', 'All')}
                  </button>
                  {data.filters.map((c) => (
                    <button
                      key={chipKey(c)}
                      type="button"
                      aria-pressed={chipKey(filter) === chipKey(c)}
                      onClick={() => setFilter(c)}
                    >
                      #{c.name}
                    </button>
                  ))}
                </RelationFilters>
              </section>
              <section className="related-filter-step" aria-labelledby="related-time-step">
                <h2 id="related-time-step" className="related-step-heading">
                  <span>{t('2단계', 'Step 2')}</span>
                  {t('남은 여행 시간', 'Remaining time')}
                </h2>
                <RelationFilters labelId="related-time-step">
                  <button type="button" aria-pressed={minutes === ''} onClick={() => setMinutes('')}>
                    {t('상관없음', 'Any')}
                  </button>
                  {TIME_OPTIONS.map((m) => (
                    <button key={m} type="button" aria-pressed={minutes === m} onClick={() => setMinutes(m)}>
                      {t(`${m}분`, `${m} min`)}
                    </button>
                  ))}
                </RelationFilters>
              </section>
            </div>
            {ready && data.items.map((item) => (
              <RecommendationCard
                key={`${base.place_id}|${item.place_id}|${lang}|${chipKey(filter)}`}
                item={item}
                baseId={base.place_id}
                filter={filter}
              />
            ))}
            {!ready && <p className="small" role="status">{t('불러오는 중…', 'Loading…')}</p>}
            {ready && !data.items.length && (
              <p>{t('조건에 맞는 장소가 없습니다. 칩이나 남은 시간을 바꿔 주세요.', 'No matches. Try another filter or time.')}</p>
            )}
          </>
        )}
      </main>
    </>
  )
}

function RelationFilters({ labelId, children }) {
  const drag = useRef(null)

  function startDrag(event) {
    drag.current = null
    const strip = event.currentTarget
    if (event.pointerType !== 'mouse' || event.button !== 0 || strip.scrollWidth <= strip.clientWidth) return
    drag.current = { id: event.pointerId, x: event.clientX, left: strip.scrollLeft, moved: false }
  }

  function moveDrag(event) {
    const gesture = drag.current
    if (!gesture || gesture.id !== event.pointerId || !(event.buttons & 1)) return
    const distance = event.clientX - gesture.x
    if (!gesture.moved && Math.abs(distance) < 5) return
    const strip = event.currentTarget
    if (!gesture.moved) strip.setPointerCapture(event.pointerId)
    gesture.moved = true
    strip.scrollLeft = gesture.left - distance
    event.preventDefault()
  }

  function suppressDragClick(event) {
    if (!drag.current?.moved || event.detail === 0) return
    drag.current = null
    event.stopPropagation()
  }

  return (
    <div
      className="relation-filters"
      role="group"
      aria-labelledby={labelId}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerCancel={() => { drag.current = null }}
      onClickCapture={suppressDragClick}
    >
      {children}
    </div>
  )
}

function RecommendationCard({ item, baseId, filter }) {
  const { t } = useLanguage()
  const name = placeName(item, t)
  const { pathname, search } = useLocation()
  const { requireLogin } = useAuth()
  const next = pathname + search
  const bookmark = useBookmark(item, { next })
  const [picking, setPicking] = useState(false)
  const card = useRef(null)
  const [explanation, setExplanation] = useState('')
  const axis = filter?.axis
  const tag = filter?.tag

  useEffect(() => {
    let cancelled = false
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      getRelation(baseId, item.place_id, { chip_axis: axis, chip_tag: tag })
        .then((data) => { if (!cancelled) setExplanation(data.explanation) })
        .catch(() => {})
    }, { rootMargin: '150px' })
    observer.observe(card.current)
    return () => {
      cancelled = true
      observer.disconnect()
    }
  }, [baseId, item.place_id, axis, tag])

  return (
    <article className="rec related-card" ref={card}>
      <div className="related-place-preview">
        <Photo src={item.thumbnail_url} label={name} />
        <div className="related-place-info">
          <div className="related-heading">
            <h2>{name}</h2>
            <div className="place-quick-actions">
              <button
                type="button"
                className="icon"
                aria-label={name + ' ' + (bookmark.saved ? t('찜 해제', 'remove from saves') : t('찜하기', 'save'))}
                aria-pressed={bookmark.saved}
                disabled={bookmark.busy}
                onClick={bookmark.toggle}
              >
                <Icon name="heart" />
              </button>
            </div>
          </div>
          <p className="small related-area">{placeArea(item, t)}</p>
          <div className="small related-visit-meta">
            {t(`도보 ${item.walk_minutes}분`, `${item.walk_minutes} min walk`)} ·{' '}
            {t(`관람 ${item.expected_visit_minutes}분`, `${item.expected_visit_minutes} min visit`)}
            {typeof item.is_open_now === 'boolean' && ` · ${item.is_open_now ? t('운영중', 'Open') : t('운영종료', 'Closed')}`}
          </div>
          {item.matched_categories.length > 0 && (
            <div className="plain-tags">
              {item.matched_categories.map((c) => <span key={c}>#{c}</span>)}
            </div>
          )}
        </div>
      </div>
      <div className="related-connection">
        <h3>{t('기준 장소와의 역사적 연관성', 'Historical connection')}</h3>
        {explanation && <p>{explanation}</p>}
      </div>
      <div className="related-card-links">
        <Link className="outline" to={`/places/${item.place_id}`}>{t('자세히 보기', 'Details')}</Link>
        <button type="button" className="primary itinerary-add-action" onClick={() => requireLogin(next, 'itinerary') && setPicking(true)}>
          <Icon name="calendarPlus" />
          {t('코스에 추가하기', 'Add to a walk')}
        </button>
      </div>
      {picking && <ItineraryPicker placeId={item.place_id} onClose={() => setPicking(false)} />}
    </article>
  )
}
