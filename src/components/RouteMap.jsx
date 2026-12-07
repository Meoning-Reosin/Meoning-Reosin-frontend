/**
 * 일정 동선 지도 (프로토타입 mountWalkRouteMap). 방문 순서대로 번호 핀을 찍고 선으로 잇는다. 배경은 네이버 지도.
 *   <RouteMap items={detail.items} walk={walk} />
 * walk(useWalkRoute 결과)가 있으면 구간마다 실제 걷는 길(TMAP)을 그린다. 없으면 장소끼리 직선(점선)으로 순서만 보여 준다.
 */
import { placeName } from '../lib/placeEnglish.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import NaverMap from './NaverMap.jsx'

export default function RouteMap({ items, walk = null }) {
  const { t } = useLanguage()
  const points = items.map((item) => [item.place.lat, item.place.lng])
  // 실제 길: 구간 길을 이어 붙인다. 받기 전·실패면 장소끼리 직선
  const line = walk?.legs?.length ? walk.legs.flatMap((leg, index) => (index ? leg.path.slice(1) : leg.path)) : points

  const lines =
    line.length > 1
      ? [
          { path: line, color: '#fff9ee', weight: 8, opacity: 0.85 },
          { path: line, color: '#962d25', weight: 4, opacity: 0.95, dashed: walk?.source !== 'tmap' },
        ]
      : []

  const markers = items.map((item, index) => {
    const name = placeName(item.place, t)
    return {
      key: item.item_id,
      position: points[index],
      html: `<div class="route-map-pin" style="width:24px;height:24px">${index + 1}</div>`,
      size: [24, 24],
      anchor: [12, 12],
      title: `${index + 1}. ${name}`,
      zIndex: 100 + index,
    }
  })

  return (
    <NaverMap
      id="walkRouteMap"
      ariaLabel={t('일정 순서 지도', 'Map of planned stops')}
      view={points.length > 1 ? { fit: points, padding: 32, maxZoom: 16 } : { center: points[0], zoom: 16 }}
      viewKey={JSON.stringify(points)} // 장소 좌표가 바뀔 때만 다시 맞춘다
      markers={markers}
      lines={lines}
    />
  )
}
