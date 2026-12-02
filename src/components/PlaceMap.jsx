/**
 * 관광지 지도 (프로토타입 mountPlacesMap). 네이버 지도 + 장소 핀 + 내 위치 점.
 *
 *   <PlaceMap places={[...]} selectedId={3} coords={{lat, lng}} onSelect={(id) => ...} />
 *
 * - 핀을 누르면 onSelect(place_id)
 * - selectedId 가 바뀌면 그 장소로 지도를 옮기고 핀을 강조한다 (이름표를 함께 보여 줌).
 */
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { escapeHtml } from '../lib/format.js'
import NaverMap from './NaverMap.jsx'

const SEOUL_CENTER = [37.5744, 126.9827]

const PIN_SVG =
  '<svg viewBox="0 0 26 30" aria-hidden="true"><path fill="currentColor" stroke="#F9F7F2" stroke-width="1.6" d="M13 28C11 25 4 18 4 11a9 9 0 1 1 18 0c0 7-7 14-9 17Z"/><circle cx="13" cy="11" r="3" fill="#F9F7F2"/></svg>'

const pinHtml = (selected, label) =>
  `<div class="heritage-pin${selected ? ' selected' : ''}">${PIN_SVG}${selected ? `<span class="pin-label">${escapeHtml(label)}</span>` : ''}</div>`

export default function PlaceMap({ places, selectedId, coords, onSelect }) {
  const { t } = useLanguage()
  const selected = places.find((place) => place.place_id === selectedId)

  // 고른 장소가 있으면 그 장소로, 없으면 내 위치로, 둘 다 없으면 서울 도심
  const view = selected
    ? { center: [selected.lat, selected.lng], zoom: 16 }
    : coords
      ? { center: [coords.lat, coords.lng], zoom: 15 }
      : { center: SEOUL_CENTER, zoom: 13 }
  const viewKey = selected ? `place:${selected.place_id}` : coords ? `me:${coords.lat.toFixed(4)},${coords.lng.toFixed(4)}` : 'seoul'

  const markers = places.map((place) => {
    const name = t(place.name, place.name_en)
    const isSelected = place.place_id === selectedId
    return {
      key: place.place_id,
      position: [place.lat, place.lng],
      html: pinHtml(isSelected, name),
      size: [26, 30],
      anchor: [13, 28],
      title: name,
      zIndex: isSelected ? 300 : 100,
      onClick: () => onSelect(place.place_id),
    }
  })
  if (coords) {
    markers.push({
      key: 'me',
      position: [coords.lat, coords.lng],
      html: '<div class="map-current" style="width:15px;height:15px"></div>',
      size: [15, 15],
      anchor: [7, 7],
      title: t('현재 위치', 'You are here'),
      zIndex: 200,
    })
  }

  const fallbackLink = 'https://map.naver.com/p/search/' + encodeURIComponent(selected ? selected.name : '서울')

  return (
    <NaverMap
      id="liveMap"
      ariaLabel={t('관광지 지도', 'Map of places')}
      view={view}
      viewKey={viewKey}
      markers={markers}
      fallbackLink={fallbackLink}
    />
  )
}
