/**
 * 네이버 지도 한 장. 관광지 지도(PlaceMap), 가는 길(PlaceDirections), 일정 동선(RouteMap)이 함께 쓴다.
 *
 *   <NaverMap
 *     id="liveMap"
 *     ariaLabel="관광지 지도"
 *     view={{ center: [lat, lng], zoom: 15 }}          // 또는 { fit: [[lat, lng], ...], padding: 30, maxZoom: 16 }
 *     viewKey="..."                                     // 이 값이 바뀔 때만 view를 다시 적용한다 (다시 그릴 때마다 지도가 튀지 않게)
 *     markers={[{ key, position: [lat, lng], html, size: [w, h], anchor: [x, y], title, zIndex, onClick }]}
 *     lines={[{ path: [[lat, lng], ...], color, weight, opacity, dashed }]}
 *     fallbackLink="https://..."                        // 지도를 못 불러오면 보여 줄 외부 지도 주소
 *     fallback={<IllustratedMap />}                     // 관광지 화면의 약도처럼 화면별 대체 콘텐츠
 *   />
 *
 * 핀 모양은 html(문자열)로 넘긴다. 기존 CSS 클래스(heritage-pin, route-map-pin, map-current)를 그대로 쓴다.
 */
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { loadNaverMaps } from '../lib/naverMaps.js'

export default function NaverMap({
  id,
  className = '',
  ariaLabel,
  view,
  viewKey,
  markers = [],
  lines = [],
  scrollWheel = true,
  zoomControl = true,
  resizeToContainer = false,
  fallbackLink,
  fallback,
}) {
  const { t } = useLanguage()
  const canvasRef = useRef(null)
  const mapRef = useRef(null)
  const mapsRef = useRef(null)
  const clickRef = useRef({})
  const applyViewRef = useRef(() => {}) // 지금 view를 지도에 적용하는 함수 (3번에서 늘 최신으로 바꿔 둔다)
  const [status, setStatus] = useState('loading') // loading / ready / failed

  // 핀을 누를 때 부를 함수는 늘 최신 것으로 (함수는 다시 그릴 때마다 새로 만들어지므로 비교 대상에서 뺀다)
  useEffect(() => {
    clickRef.current = Object.fromEntries(markers.filter((m) => m.onClick).map((m) => [m.key, m.onClick]))
  })

  // 1. 지도 만들기 (한 번)
  useEffect(() => {
    let cancelled = false
    let resize
    loadNaverMaps()
      .then((maps) => {
        if (cancelled || !canvasRef.current) return
        mapsRef.current = maps
        const first = view?.center ?? view?.fit?.[0] ?? [37.5744, 126.9827]
        mapRef.current = new maps.Map(canvasRef.current, {
          center: new maps.LatLng(first[0], first[1]),
          zoom: view?.zoom ?? 15,
          scrollWheel,
        zoomControl,
          zoomControlOptions: { position: maps.Position.TOP_RIGHT, style: maps.ZoomControlStyle.SMALL },
          scaleControl: false,
          mapDataControl: false,
          logoControlOptions: { position: maps.Position.BOTTOM_LEFT },
        })
        if (resizeToContainer) {
          const canvas = canvasRef.current
          resize = new ResizeObserver(() => {
            const { clientWidth, clientHeight } = canvas
            if (clientWidth && clientHeight) {
              mapRef.current?.setSize(new maps.Size(clientWidth, clientHeight))
            }
          })
          resize.observe(canvas)
        }
        setStatus('ready')
      })
      .catch(() => !cancelled && setStatus('failed'))
    // 상자 크기가 바뀌면(처음 그릴 때 크기가 늦게 정해지는 경우 포함) 지도 크기를 다시 알려 주고 보이는 범위를 다시 맞춘다.
    // 이것이 없으면 네이버 지도가 예전 크기로 가운데를 계산해서 고른 장소가 화면 밖에 놓인다.
    const observer = new ResizeObserver(([entry]) => {
      const map = mapRef.current
      const maps = mapsRef.current
      const { width, height } = entry.contentRect
      if (!map || !width || !height) return
      map.setSize(new maps.Size(width, height))
      applyViewRef.current()
    })
    if (canvasRef.current) observer.observe(canvasRef.current)
    return () => {
      cancelled = true
      resize?.disconnect()
      mapRef.current?.destroy()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 2. 핀·선 그리기 (내용이 바뀔 때만 다시)
  const overlayKey = JSON.stringify([
    markers.map(({ key, position, html, size, anchor, title, zIndex }) => [key, position, html, size, anchor, title, zIndex]),
    lines,
  ])
  useEffect(() => {
    const map = mapRef.current
    const maps = mapsRef.current
    if (status !== 'ready' || !map) return
    const latLng = ([lat, lng]) => new maps.LatLng(lat, lng)
    const drawn = [
      ...lines.map(
        (line) =>
          new maps.Polyline({
            map,
            path: line.path.map(latLng),
            strokeColor: line.color,
            strokeWeight: line.weight,
            strokeOpacity: line.opacity ?? 1,
            strokeStyle: line.dashed ? 'shortdash' : 'solid',
            strokeLineCap: 'round',
            strokeLineJoin: 'round',
            clickable: false,
          }),
      ),
      ...markers.map((m) => {
        const [w, h] = m.size
        const marker = new maps.Marker({
          map,
          position: latLng(m.position),
          title: m.title,
          zIndex: m.zIndex ?? 100,
          clickable: Boolean(m.onClick),
          icon: {
            content: `<div style="width:${w}px;height:${h}px">${m.html}</div>`,
            size: new maps.Size(w, h),
            anchor: new maps.Point(m.anchor[0], m.anchor[1]),
          },
        })
        if (m.onClick) maps.Event.addListener(marker, 'click', () => clickRef.current[m.key]?.())
        return marker
      }),
    ]
    return () => drawn.forEach((overlay) => overlay.setMap(null))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, overlayKey])

  // 3. 보이는 범위 맞추기 (viewKey가 바뀔 때, 그리고 상자 크기가 바뀔 때)
  useEffect(() => {
    applyViewRef.current = () => {
      const map = mapRef.current
      const maps = mapsRef.current
      if (!map || !view) return
      if (view.fit?.length > 1) {
        const bounds = new maps.LatLngBounds()
        view.fit.forEach(([lat, lng]) => bounds.extend(new maps.LatLng(lat, lng)))
        const p = view.padding ?? 30
        map.fitBounds(bounds, { top: p, right: p, bottom: p, left: p })
        if (view.maxZoom && map.getZoom() > view.maxZoom) map.setZoom(view.maxZoom, false)
      } else {
        const center = view.center ?? view.fit?.[0]
        if (view.zoom) map.setZoom(view.zoom, false)
        if (center) map.setCenter(new maps.LatLng(center[0], center[1]))
      }
    }
  })
  useEffect(() => {
    if (status === 'ready') applyViewRef.current()
  }, [status, viewKey])

  return (
    <div id={id} className={`naver-map ${className}`} data-status={status} role="region" aria-label={ariaLabel}>
      <div ref={canvasRef} className="naver-map-canvas" />
      {status !== 'ready' && (fallback ?? (
        <div className="map-fallback">
          <p>{status === 'failed' ? t('지도를 불러올 수 없어요.', 'The map couldn’t be loaded.') : t('지도를 불러오는 중이에요.', 'Loading the map.')}</p>
          {status === 'failed' && fallbackLink && (
            <a href={fallbackLink} target="_blank" rel="noopener noreferrer">
              {t('네이버 지도에서 보기', 'Open in NAVER Map')}
            </a>
          )}
        </div>
      ))}
    </div>
  )
}
