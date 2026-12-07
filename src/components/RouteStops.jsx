/**
 * 일정의 장소 순서 목록 (프로토타입 routeList). 번호 · 장소 줄 · 다음 장소까지 도보 시간.
 *   <RouteStops items={detail.items} actions={(item, index) => <button>...</button>} />
 * edit는 순서 변경과 삭제를, actions는 화면별 버튼을 표시한다.
 */
import { placeName } from '../lib/placeEnglish.js'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import Photo from './Photo.jsx'
import RouteLeg from './RouteLeg.jsx'

function StopEditButtons({ edit, item, first, last }) {
  const { t } = useLanguage()
  return (
    <div className="sw-route-actions">
      <button type="button" aria-label={t('위로', 'Move up')} disabled={edit.busy || first} onClick={() => edit.move(item, -1)}>
        ↑
      </button>
      <button type="button" aria-label={t('아래로', 'Move down')} disabled={edit.busy || last} onClick={() => edit.move(item, 1)}>
        ↓
      </button>
      <button type="button" className="small" disabled={edit.busy} onClick={() => edit.remove(item)}>
        {t('삭제', 'Remove')}
      </button>
    </div>
  )
}

export default function RouteStops({ items, actions, edit }) {
  const { t } = useLanguage()
  const navigate = useNavigate()

  return (
    <ol className="sw-route">
      {items.map((item, index) => {
        const place = item.place
        const name = placeName(place, t)
        const next = items[index + 1]
        return (
          <li key={item.item_id}>
            <span className="sw-stop-number">{index + 1}</span>
            <div className="item">
              <Photo src={place.thumbnail_url} label={name} />
              <button className="text" onClick={() => navigate(`/places/${place.place_id}`)}>
                <h3>
                  {name}
                  {place.from_bookmarks === false && (
                    <span className="route-stop-recommendation">{t('추천', 'Suggested')}</span>
                  )}
                </h3>
                <div className="small">
                  {place.expected_visit_minutes}
                  {t('분 관람', ' min visit')}
                  {!edit && item.memo && ` · ${item.memo}`}
                </div>
              </button>
              {edit ? (
                <StopEditButtons edit={edit} item={item} first={index === 0} last={!next} />
              ) : actions ? actions(item, index) : <span>›</span>}
            </div>
            {next && <RouteLeg to={next} />}
          </li>
        )
      })}
    </ol>
  )
}
