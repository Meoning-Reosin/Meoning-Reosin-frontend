/**
 * 서울 행사 소식 (홈 배너 S07, 행사 소식 S07-E).
 *
 *   const { events, live } = useEvents()
 *   events: [{key, ko, en, venue, venueEn, start, end, image, url}]  (EventMeta 가 쓰는 모양)
 *   live: 백엔드(서울시 문화행사 API)에서 받은 목록이면 true
 *
 * 백엔드에서 받으면 그 목록을, 키가 없거나 실패하면 앱에 넣어 둔 기본 행사(data/events.js)를 쓴다.
 * 행사 제목·장소는 서울시 데이터라 한국어만 있어서 영어 화면에도 한국어로 보인다.
 */
import { useEffect, useState } from 'react'
import { listEvents } from '../api/events.js'
import { currentEvents, eventLink } from '../data/events.js'

const FALLBACK_IMAGES = ['/assets/stone.jpg', '/assets/wall.jpg', '/assets/palace.jpg']

const fromLocal = () =>
  currentEvents().map((event) => ({ ...event, key: event.ko, url: eventLink(event) }))

let cache = null // 탭 안에서 한 번 받은 목록은 다시 쓴다

export default function useEvents() {
  const [state, setState] = useState(() => cache ?? { events: fromLocal(), live: false })

  useEffect(() => {
    if (cache) return
    let cancelled = false
    listEvents({ size: 10 })
      .then((data) => {
        if (!data.is_available || !data.items.length) return
        cache = {
          live: true,
          events: data.items.map((item, index) => ({
            key: `${item.title}|${item.start_date}`,
            ko: item.title,
            en: item.title,
            venue: item.place_name || item.district || '서울',
            venueEn: item.place_name || item.district || 'Seoul',
            start: item.start_date,
            end: item.end_date,
            image: item.image_url || FALLBACK_IMAGES[index % FALLBACK_IMAGES.length],
            url: item.link_url,
          })),
        }
        if (!cancelled) setState(cache)
      })
      .catch(() => {}) // 기본 행사를 그대로 보여 준다
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
