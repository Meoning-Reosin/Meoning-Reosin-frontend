/**
 * 장소 상세 '가는 길' (API 14). 내 위치 → 이 장소 걷는 길을 작은 네이버 지도에 그리고 거리·시간, 지도 앱 링크를 보여 준다.
 *   <PlaceDirections place={place} />
 * 위치를 모르면 '내 위치 확인' 버튼만 보여 준다. 길은 TMAP 기준이고, 못 받으면 직선거리 어림값(점선)이다.
 */
import { useEffect, useState } from 'react'
import { getDirections } from '../api/directions.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { formatMeters, formatMinutes } from '../lib/format.js'
import useCurrentPosition from '../lib/useCurrentPosition.js'
import NaverMap from './NaverMap.jsx'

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

  return (
    <section className="sw-directions" aria-labelledby="directionsTitle">
      <h3 id="directionsTitle">{t('가는 길', 'Getting there')}</h3>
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
            <strong>{t('걸어서', 'On foot')} {formatMinutes(data.walk_minutes, t)}</strong> · {formatMeters(data.distance_m)}
            {data.source !== 'tmap' && <span className="small"> ({t('직선거리 어림값', 'straight-line estimate')})</span>}
          </p>
          <div className="sw-map-wrap">
            <NaverMap
              className="sw-directions-map"
              ariaLabel={t('내 위치에서 이 장소까지 걷는 길', 'Walking route from you to this place')}
              scrollWheel={false}
              view={{ fit: data.path, padding: 22, maxZoom: 17 }}
              viewKey={JSON.stringify([data.path[0], data.path[data.path.length - 1]])}
              lines={[
                { path: data.path, color: '#fff9ee', weight: 8, opacity: 0.85 },
                { path: data.path, color: '#962d25', weight: 4, dashed: data.source !== 'tmap' },
              ]}
              markers={[
                {
                  key: 'me',
                  position: data.path[0],
                  html: '<div class="map-current" style="width:14px;height:14px"></div>',
                  size: [14, 14],
                  anchor: [7, 7],
                  title: t('내 위치', 'You'),
                  zIndex: 200,
                },
                {
                  key: 'place',
                  position: [place.lat, place.lng],
                  html: '<div class="route-map-pin" style="width:24px;height:24px">●</div>',
                  size: [24, 24],
                  anchor: [12, 12],
                  title: t(place.name, place.name_en),
                },
              ]}
              fallbackLink={data.map_links.naver}
            />
          </div>
        </>
      )}
      {data && (
        <div className="sw-directions-links">
          {/* 한국어: 네이버 지도가 먼저, 영어: Google 지도가 먼저 (외국인은 Google 지도를 더 많이 씀) */}
          <a className="outline" href={lang === 'en' ? data.map_links.google : data.map_links.naver} target="_blank" rel="noreferrer">
            {lang === 'en' ? 'Open in Google Maps' : '네이버 지도에서 보기'}
          </a>
          <a className="linkbtn" href={lang === 'en' ? data.map_links.naver : data.map_links.google} target="_blank" rel="noreferrer">
            {lang === 'en' ? 'NAVER Map' : 'Google 지도'}
          </a>
        </div>
      )}
    </section>
  )
}
