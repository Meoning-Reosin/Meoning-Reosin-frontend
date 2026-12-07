/**
 * S14 다음 장소 추천. 주소: /places/3/related
 *   기준 장소 카드 → 카테고리 칩 · 남은 시간 → 추천 장소 카드들
 * 데이터: GET /places/{id}/recommendations (API 18)
 *   - 칩: 백엔드가 주는 filters (AI 태그 칩 → 지역 칩). 누르면 axis·tag를 chip_axis·chip_tag로 보낸다.
 *     시대·건물·종교 칩은 연관도 순, 지역 칩은 가까운 순 (백엔드가 정렬)
 *   - 남은 시간: 도보 + 관람 시간이 그 안에 드는 장소만
 * 카드에서 바로 ♥ 찜, 일정 담기 (11/27 프로토타입 피드백). 연관성 문구를 누르면 S15(/places/3/related/5).
 *   S15로 갈 때 고른 칩을 주소 뒤(?chip_axis=…&chip_tag=…)에 붙여, 그 칩 관점의 설명을 받게 한다.
 */
import { placeName, placeArea } from '../lib/placeEnglish.js'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getRecommendations } from '../api/recommendations.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import ItineraryPicker from '../components/ItineraryPicker.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { crowdLabel } from '../lib/crowd.js'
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
  const [picking, setPicking] = useState(null) // 일정에 담을 place_id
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
  const here = `/places/${placeId}/related`
  const relationSearch = filter ? `?${new URLSearchParams(Object.entries(chipQuery(filter)).filter(([, v]) => v))}` : ''

  return (
    <>
      <Header title={t('관련 장소', 'Related places')} />
      <div className="pad bottomspace">
        <div className="eyebrow">ONE STORY TO THE NEXT</div>
        {error && <p>{t('정보를 불러오지 못했어요.', 'Could not load the information.')}</p>}
        {!data && !error && <p className="small">{t('불러오는 중…', 'Loading…')}</p>}

        {base && (
          <>
            <h1>
              {t(`${base.name}에서`, 'Stories beyond')}
              <br />
              {t('이어지는 이야기', base.name_en)}
            </h1>
            <p>{t('같은 시대, 같은 건물, 같은 역사로 이어지는 장소를 만나보세요.', 'Explore places connected by history.')}</p>

            <div className="origin-card">
              <Photo src={base.thumbnail_url} label={placeName(base, t)} />
              <div>
                <span className="eyebrow">{t('기준 장소', 'Starting place')}</span>
                <h3>{placeName(base, t)}</h3>
                <div className="plain-tags">
                  {data.filters.map((c) => (
                    <span key={chipKey(c)}>#{c.name}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="chips relation-filters">
              <button className={`chip ${filter === null ? 'active' : ''}`} onClick={() => setFilter(null)}>
                {t('전체', 'All')}
              </button>
              {data.filters.map((c) => (
                <button
                  key={chipKey(c)}
                  className={`chip ${chipKey(filter) === chipKey(c) ? 'active' : ''}`}
                  aria-pressed={chipKey(filter) === chipKey(c)}
                  onClick={() => setFilter(c)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            <label className="row small">
              {t('남은 여행 시간', 'Remaining time')}
              <select className="chip" value={minutes} onChange={(e) => setMinutes(e.target.value)}>
                <option value="">{t('상관없음', 'Any')}</option>
                {TIME_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                    {t('분', ' min')}
                  </option>
                ))}
              </select>
            </label>
            <div className="covernote">
              {data.basis === 'distance'
                ? t('지역 칩은 가까운 순으로 보여 줘요.', 'Neighborhood filters are sorted by distance.')
                : t('카테고리 기반 추천 · 혼잡도는 서울시 실시간 도시데이터(지역 단위)', 'Based on shared categories · Crowd levels from Seoul real-time city data (by area)')}
            </div>

            {data.items.map((item) => (
              <RecommendationCard
                key={item.place_id}
                item={item}
                baseId={base.place_id}
                next={here}
                relationSearch={relationSearch}
                onPick={setPicking}
              />
            ))}
            {!data.items.length && (
              <p>{t('조건에 맞는 장소가 없습니다. 칩이나 남은 시간을 바꿔 주세요.', 'No matches. Try another filter or time.')}</p>
            )}
          </>
        )}
      </div>
      {picking && <ItineraryPicker placeId={picking} onClose={() => setPicking(null)} />}
    </>
  )
}

function RecommendationCard({ item, baseId, next, relationSearch, onPick }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { requireLogin } = useAuth()
  const bookmark = useBookmark(item, { next })
  const name = placeName(item, t)

  return (
    <article className="rec">
      <Photo src={item.thumbnail_url} label={name} className="wide" />
      <div className="pad">
        <div className="row">
          <div className="eyebrow">{placeArea(item, t)}</div>
          <button
            className="icon"
            aria-label={bookmark.saved ? t('찜 해제', 'Remove from saves') : t('찜하기', 'Save place')}
            aria-pressed={bookmark.saved}
            disabled={bookmark.busy}
            onClick={bookmark.toggle}
            style={{ color: bookmark.saved ? 'var(--bookmark-active)' : 'inherit' }}
          >
            {bookmark.saved ? '♥' : <Icon name="heart" />}
          </button>
        </div>
        <h2 style={{ marginTop: 0 }}>{name}</h2>
        <div className="small">
          {t(`도보 ${item.walk_minutes}분`, `${item.walk_minutes} min walk`)} ·{' '}
          {t(`관람 ${item.expected_visit_minutes}분`, `${item.expected_visit_minutes} min visit`)} ·{' '}
          {item.is_open_now ? t('지금 관람 가능', 'Open now') : t('지금은 닫힘', 'Closed now')}
          {item.congestion && ` · ${t('혼잡', 'Crowd')} ${crowdLabel(item.congestion, t)}`} · {t('찜', 'Saves')}{' '}
          {bookmark.count}
          {!item.within_radius && ` · ${t('조금 먼 곳', 'A bit farther')}`}
        </div>
        {item.matched_categories.length > 0 && (
          <div className="plain-tags">
            {item.matched_categories.map((c) => (
              <span key={c}>#{c}</span>
            ))}
          </div>
        )}
        <button
          style={{ padding: '14px 0', textAlign: 'left', width: '100%' }}
          onClick={() => navigate(`/places/${baseId}/related/${item.place_id}${relationSearch}`)}
        >
          <div className="relation-caption">{t('기준 장소와의 역사적 연관성', 'Historical connection')}</div>
          <div className="quote">{item.relation_summary}　›</div>
        </button>
        <div className="row">
          <button className="outline inline" onClick={() => navigate(`/places/${item.place_id}`)}>
            {t('자세히 보기', 'Details')}
          </button>
          <button className="primary inline itinerary-add-action" onClick={() => requireLogin(next) && onPick(item.place_id)}>
            <Icon name="calendarPlus" />
            {t('일정에 담기', 'Add to walk')}
          </button>
        </div>
      </div>
    </article>
  )
}
