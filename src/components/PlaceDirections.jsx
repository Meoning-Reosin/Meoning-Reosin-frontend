/**
 * 장소 상세 '가는 길' (API 14). 내 위치 → 이 장소의 도보 경로와 네이버 지도 길찾기를 보여 준다.
 *   <PlaceDirections place={place} />
 * 위치를 모르면 '내 위치 확인' 버튼만 보여 준다. 길은 TMAP 기준이고, 못 받으면 직선거리 어림값(점선)이다.
 */
import { useEffect, useState } from 'react'
import { getDirections } from '../api/directions.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { formatMeters, formatMinutes } from '../lib/format.js'
import { naverWebDirectionsUrl } from '../lib/mapLinks.js'
import { placeName } from '../lib/placeEnglish.js'
import useCurrentPosition from '../lib/useCurrentPosition.js'
import NaverMap from './NaverMap.jsx'
import NaverMapLink from './NaverMapLink.jsx'

const LONG_WALK_MINUTES = 20 // 기존 일정 구간의 대중교통 추천 기준과 같다.

export default function PlaceDirections({ place }) {
  const { t, lang } = useLanguage()
  const { coords, status, refresh } = useCurrentPosition()
  const [result, setResult] = useState({ key: null, data: null, error: false })
  // 10m 안쪽 움직임으로는 다시 부르지 않는다
  const key = coords ? `${place.place_id}|${coords.lat.toFixed(4)}|${coords.lng.toFixed(4)}|${lang}` : null

  useEffect(() => {
    if (!key || result.key === key) return
    let cancelled = false
    getDirections(place.place_id, coords)
      .then((data) => !cancelled && setResult({ key, data, error: false }))
      .catch(() => !cancelled && setResult({ key, data: null, error: true }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const data = result.key === key ? result.data : null
  const failed = result.key === key && result.error
  const path = data?.path ?? []
  const origin = coords && [coords.lat, coords.lng]
  const destination = [place.lat, place.lng]
  const destinationName = placeName(place, t)
  const recommendTransit = data?.walk_minutes >= LONG_WALK_MINUTES
  const webUrl = data && naverWebDirectionsUrl(
    { ...coords, name: t('내 위치', 'My location') },
    { lat: place.lat, lng: place.lng, name: destinationName },
    recommendTransit ? 'transit' : 'walk',
  )
  const appUrl = recommendTransit ? data?.map_links?.naver_transit_app : data?.map_links?.naver_app

  return (
    <section className="place-detail-section sw-directions" aria-labelledby="directionsTitle">
      <h2 id="directionsTitle">{t('가는 길', 'Getting there')}</h2>
      {!coords && (
        <>
          <p className="small">
            {status === 'pending'
              ? t('내 위치를 확인하는 중…', 'Checking your location…')
              : t('내 위치를 켜면 여기까지 걷는 길을 보여 드려요.', 'Turn on location to see the walking route from you.')}
          </p>
          {status !== 'pending' && (
            <button type="button" className="outline" onClick={refresh}>
              {t('내 위치 확인', 'Use my location')}
            </button>
          )}
        </>
      )}
      {coords && !data && !failed && <p className="small">{t('길을 찾는 중…', 'Finding the route…')}</p>}
      {failed && <p className="small">{t('길을 불러오지 못했어요.', 'Could not load the route.')}</p>}
      {data && (
        <>
          <p className="sw-directions-sum">
            {recommendTransit ? t('걷기엔 멀어요. 대중교통을 추천해요', 'It’s a long walk. Consider public transit.') : (
              <>
                <strong>{t('걸어서', 'On foot')} {formatMinutes(data.walk_minutes, t)}</strong> · {formatMeters(data.distance_m)}
                {data.source === 'estimate' && <span className="small"> · {t('추정', 'estimate')}</span>}
              </>
            )}
          </p>
          {path.length > 1 && (
            <div className="sw-map-wrap">
              <NaverMap
                className="sw-directions-map"
                ariaLabel={t('내 위치에서 이 장소까지 걷는 길', 'Walking route from you to this place')}
                scrollWheel={false}
                view={{ fit: [origin, ...path, destination], padding: 22, maxZoom: 17 }}
                viewKey={JSON.stringify([origin, path[0], path[path.length - 1], destination])}
                lines={[
                  { path, color: '#fff9ee', weight: 8, opacity: 0.85 },
                  { path, color: '#962d25', weight: 4, dashed: data.source === 'estimate' },
                ]}
                markers={[
                  {
                    key: 'me',
                    position: origin,
                    html: '<div class="map-current" style="width:14px;height:14px"></div>',
                    size: [14, 14],
                    anchor: [7, 7],
                    title: t('내 위치', 'You'),
                    zIndex: 200,
                  },
                  {
                    key: 'place',
                    position: destination,
                    html: '<div class="route-map-pin" style="width:24px;height:24px">●</div>',
                    size: [24, 24],
                    anchor: [12, 12],
                    title: destinationName,
                  },
                ]}
              />
            </div>
          )}
          {webUrl && (
            <NaverMapLink className="outline sw-directions-link" appUrl={appUrl} webUrl={webUrl}>
              {recommendTransit
                ? t('네이버 지도 대중교통 길찾기 ↗', 'Public transit in NAVER Map ↗')
                : t('네이버 지도 도보 길찾기 ↗', 'Walking directions in NAVER Map ↗')}
            </NaverMapLink>
          )}
        </>
      )}
    </section>
  )
}
