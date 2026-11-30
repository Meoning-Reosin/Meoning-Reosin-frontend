/**
 * 장소 상세 '가는 길' (API 14). 내 위치 → 이 장소 걷는 길을 작은 지도에 그리고 거리·시간, 지도 앱 링크를 보여 준다.
 *   <PlaceDirections place={place} />
 * 위치를 모르면 '내 위치 확인' 버튼만 보여 준다. 길은 TMAP 기준이고, 못 받으면 직선거리 어림값(점선)이다.
 */
import L from 'leaflet'
import { useEffect, useState } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet'
import { getDirections } from '../api/directions.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { formatMeters, formatMinutes } from '../lib/format.js'
import useCurrentPosition from '../lib/useCurrentPosition.js'

const hereIcon = L.divIcon({ className: 'map-current', iconSize: [14, 14], iconAnchor: [7, 7] })
const placeIcon = L.divIcon({ className: 'route-map-pin', html: '●', iconSize: [24, 24], iconAnchor: [12, 12] })

function Fit({ path }) {
  const map = useMap()
  const key = JSON.stringify([path[0], path[path.length - 1]])
  useEffect(() => {
    map.fitBounds(L.latLngBounds(path), { padding: [22, 22], maxZoom: 17, animate: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key])
  return null
}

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
            <MapContainer
              className="sw-directions-map"
              center={data.path[0]}
              zoom={15}
              scrollWheelZoom={false}
              zoomAnimation={false}
              fadeAnimation={false}
              markerZoomAnimation={false}
              aria-label={t('내 위치에서 이 장소까지 걷는 길', 'Walking route from you to this place')}
            >
              <TileLayer
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={19}
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              <Polyline positions={data.path} pathOptions={{ color: '#fff9ee', weight: 8, opacity: 0.85, interactive: false }} />
              <Polyline
                positions={data.path}
                pathOptions={{ color: '#962d25', weight: 4, interactive: false, dashArray: data.source === 'tmap' ? undefined : '6 7' }}
              />
              <Marker position={data.path[0]} icon={hereIcon} title={t('내 위치', 'You')} alt={t('내 위치', 'You')} />
              <Marker position={[place.lat, place.lng]} icon={placeIcon} title={t(place.name, place.name_en)} alt={t(place.name, place.name_en)} />
              <Fit path={data.path} />
            </MapContainer>
          </div>
        </>
      )}
      {data && (
        <div className="sw-directions-links">
          <a className="outline" href={lang === 'en' ? data.map_links.google : data.map_links.kakao} target="_blank" rel="noreferrer">
            {lang === 'en' ? 'Open in Google Maps' : '카카오맵에서 길 찾기'}
          </a>
          <a className="linkbtn" href={lang === 'en' ? data.map_links.kakao : data.map_links.google} target="_blank" rel="noreferrer">
            {lang === 'en' ? 'Kakao Map' : 'Google 지도'}
          </a>
        </div>
      )}
    </section>
  )
}
