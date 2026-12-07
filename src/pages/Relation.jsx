/**
 * S15 두 장소의 연결 설명. 주소: /places/3/related/5 (3 → 5 로 이어지는 이유)
 * 데이터: GET /places/{id}/relations/{target} (API 19)
 *   지금은 백엔드가 공통 카테고리와 장소 소개로 만든 설명이다. RAG가 붙어도 응답 모양은 같다.
 *   is_fallback 이면 설명을 만들지 못해 다음 장소 대본의 첫 문장을 보낸 것이다.
 *   S14에서 칩을 고른 채 들어오면 주소 뒤에 ?chip_axis=…&chip_tag=… 가 붙고, 그대로 API 19에 넘긴다.
 */
import { placeName } from '../lib/placeEnglish.js'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getRelation } from '../api/recommendations.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import ItineraryPicker from '../components/ItineraryPicker.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { crowdLabel } from '../lib/crowd.js'

export default function Relation() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const { requireLogin } = useAuth()
  const { placeId, targetId } = useParams()
  const [searchParams] = useSearchParams()
  const chipAxis = searchParams.get('chip_axis') || undefined
  const chipTag = searchParams.get('chip_tag') || undefined
  const [state, setState] = useState({ key: null, data: null, error: null })
  const [picking, setPicking] = useState(false)
  const key = `${placeId}|${targetId}|${lang}|${chipAxis}|${chipTag}`

  useEffect(() => {
    let cancelled = false
    getRelation(placeId, targetId, { chip_axis: chipAxis, chip_tag: chipTag })
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((error) => !cancelled && setState({ key, data: null, error }))
    return () => {
      cancelled = true
    }
  }, [placeId, targetId, chipAxis, chipTag, key])

  const ready = state.key === key
  const data = ready ? state.data : null
  const name = (p) => placeName(p, t)

  return (
    <>
      <Header title={t('장소 연결 이야기', 'Stories between places')} />
      <div className="pad">
        {!ready && <p className="small">{t('불러오는 중…', 'Loading…')}</p>}
        {ready && state.error && <p>{t('정보를 불러오지 못했어요.', 'Could not load the information.')}</p>}
        {data && (
          <>
            <div className="eyebrow">{t('두 장소의 역사적 연결', 'A historical connection')}</div>
            <h1>
              {name(data.from_place)}
              <br />→ {name(data.to_place)}
            </h1>
            <div className="tiles">
              <Photo src={data.from_place.thumbnail_url} label={name(data.from_place)} />
              <Photo src={data.to_place.thumbnail_url} label={name(data.to_place)} />
            </div>
            <h2 style={{ marginTop: 25 }}>{t('왜 이 장소를 추천할까요?', 'Why this place?')}</h2>
            <div className="plain-tags">
              <span>#{data.topic}</span>
            </div>
            <p className="quote" style={{ whiteSpace: 'pre-line' }}>
              {data.explanation}
            </p>
            <p className="small">
              {t(`걸어서 약 ${data.visit_info.walk_minutes}분`, `About ${data.visit_info.walk_minutes} min walk`)} ·{' '}
              {data.visit_info.is_open_now ? t('지금 관람 가능', 'Open now') : t('지금은 닫힘', 'Closed now')}
              {data.visit_info.congestion && ` · ${t('혼잡', 'Crowd')} ${crowdLabel(data.visit_info.congestion, t)}`}
            </p>
            {data.references.length > 0 && (
              <div className="small">
                {t('근거', 'Sources')}: {data.references.map((r) => `${r.title} (${r.source})`).join(', ')}
              </div>
            )}
            <div className="notice" style={{ marginTop: 14 }}>
              {data.is_fallback
                ? t('두 장소를 잇는 설명을 찾지 못해 해설 대본의 첫 문장을 보여 드려요.', 'We couldn’t find a direct link, so here’s the opening of the audio guide.')
                : t('카테고리와 장소 소개로 만든 설명이에요. AI 설명(RAG)은 준비 중이에요.', 'Based on shared categories and place descriptions. AI-written explanations are coming soon.')}
            </div>
            <button className="outline" onClick={() => navigate(`/places?focus=${data.to_place.place_id}`)}>
              {t('지도에서 보기', 'View on map')}
            </button>
            <button className="outline itinerary-add-action" onClick={() => requireLogin(pathname + search, 'itinerary') && setPicking(true)}>
              <Icon name="calendarPlus" />
              {t('일정에 담기', 'Add to walk')}
            </button>
            <button className="primary" onClick={() => navigate(`/places/${data.to_place.place_id}`)}>
              {t('자세히 보기', 'Details')}
            </button>
          </>
        )}
      </div>
      {picking && data && <ItineraryPicker placeId={data.to_place.place_id} onClose={() => setPicking(false)} />}
    </>
  )
}
