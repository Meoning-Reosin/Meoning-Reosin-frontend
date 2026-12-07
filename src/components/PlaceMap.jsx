import { placeName } from '../lib/placeEnglish.js'
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import Icon from './icons.jsx'
import { escapeHtml } from '../lib/format.js'
import NaverMap from './NaverMap.jsx'

const BOUNDS = {
  all: { south: 37.26, north: 37.62, west: 126.89, east: 127.09 },
  seoul: { south: 37.509, north: 37.607, west: 126.949, east: 127.069 },
  suwon: { south: 37.276, north: 37.298, west: 127.002, east: 127.025 },
}

const INITIAL_VIEWS = {
  all: { center: [37.44, 126.99], zoom: 10 },
  seoul: { center: [37.5709, 126.9821], zoom: 14 },
  suwon: { center: [37.2866, 127.0128], zoom: 14 },
}

const PIN_SIZE = 28
const SAVED_PIN_SIZE = 20
const atRest = { zoom: 1, x: 0, y: 0 }
const PIN_OFFSETS = [
  [0, 0], [36, 0], [-36, 0], [0, 36], [0, -36],
  [32, 30], [-32, 30], [32, -30], [-32, -30],
  [52, 0], [-52, 0], [0, 49], [0, -49],
]

const NAVER_HEART_CONTENT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 3.9 13a4.8 4.8 0 0 1 6.6-7l1.5 1.4L13.5 6a4.8 4.8 0 0 1 6.6 7Z"/></svg>'
const pinClass = (saved, active) => `places-map-pin${saved ? ' is-saved' : ''}${active ? ' is-selected' : ''}`

const NAVER_PIN_CONTENT = [
  '<svg viewBox="0 0 24 24" aria-hidden="true">',
  '<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z"/>',
  '<circle cx="12" cy="10" r="2.2"/>',
  '</svg>',
].join('')

function plotPosition({ lat, lng }, bounds) {
  return {
    x: 10 + (lng - bounds.west) / (bounds.east - bounds.west) * 80,
    y: 10 + (bounds.north - lat) / (bounds.north - bounds.south) * 75,
  }
}

function inBounds({ lat, lng }, bounds) {
  return lat >= bounds.south && lat <= bounds.north && lng >= bounds.west && lng <= bounds.east
}

function arrangePins(places, bounds, size, shiftX, shiftY) {
  const pins = []

  for (const place of places) {
    const point = plotPosition(place, bounds)
    const x = (point.x + shiftX) * size.width / 100
    const y = (point.y + shiftY) * size.height / 100
    if (x < 0 || x > size.width || y < 0 || y > size.height) continue

    // 그림 지도에서는 가까운 장소의 버튼이 서로 가리지 않게 옆으로 조금씩 옮긴다.
    const offset = PIN_OFFSETS.find(([dx, dy]) => {
      const left = x + dx
      const top = y + dy
      return left >= 18 && left <= size.width - 18 && top >= 35 && top <= size.height
        && pins.every((pin) => Math.hypot(pin.x - left, pin.y - top) >= 35)
    }) ?? PIN_OFFSETS[0]
    pins.push({ place, x: x + offset[0], y: y + offset[1] })
  }

  return pins
}

function drawStreetGrid(context, width, height, colors) {
  context.save()
  context.translate(width * 0.48, height * 0.47)
  context.rotate(-0.24)
  context.strokeStyle = colors.getPropertyValue('--sketch-street')
  context.lineWidth = 5

  context.beginPath()
  for (let x = -2 * width; x < 2 * width; x += 28) {
    context.moveTo(x, -2 * height)
    context.lineTo(x, 2 * height)
  }
  for (let y = -2 * height; y < 2 * height; y += 27) {
    context.moveTo(-2 * width, y)
    context.lineTo(2 * width, y)
  }
  context.stroke()

  context.lineWidth = 13
  context.strokeStyle = colors.getPropertyValue('--sketch-road')
  context.beginPath()
  context.moveTo(-width, height * 0.23)
  context.bezierCurveTo(-width * 0.26, height * 0.05, width * 0.33, height * 0.33, width, height * 0.16)
  context.stroke()

  context.strokeStyle = colors.getPropertyValue('--sketch-water')
  context.lineWidth = 8
  context.beginPath()
  context.moveTo(-width, -height * 0.2)
  context.bezierCurveTo(-width * 0.2, -height * 0.22, 0, -height * 0.43, width, -height * 0.22)
  context.stroke()
  context.restore()
}

function paintSketch(canvas, region, offset, outside, labels) {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  const scale = Math.min(2, window.devicePixelRatio || 1)
  const context = canvas.getContext('2d')
  if (!context || !width || !height) return

  const colors = getComputedStyle(canvas)
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  context.scale(scale, scale)
  context.fillStyle = colors.getPropertyValue('--sketch-land')
  context.fillRect(0, 0, width, height)
  if (outside) return

  context.translate(width * offset.x / 100, height * offset.y / 100)
  context.fillStyle = colors.getPropertyValue('--sketch-park')
  context.beginPath()
  context.roundRect(width * 0.52, height * 0.08, width * 0.42, height * 0.23, 23)
  context.roundRect(width * 0.07, height * 0.32, width * 0.29, height * 0.21, 17)
  context.fill()
  drawStreetGrid(context, width, height, colors)

  context.fillStyle = colors.getPropertyValue('--sketch-label')
  context.font = '11px "Pretendard Variable", sans-serif'
  context.fillText(labels[0], width * 0.7, height * (region === 'all' ? 0.2 : 0.43))
  if (labels[1]) context.fillText(labels[1], width * (region === 'all' ? 0.72 : 0.29), height * 0.82)
}

function SketchMap({ places, coords, region, selectedId, focus, onSelect, bottomInset }) {
  const { t } = useLanguage()
  const bounds = BOUNDS[region]
  const canvas = useRef(null)
  const stage = useRef(null)
  const [view, setView] = useState(atRest)
  const [size, setSize] = useState(null)
  const focusPosition = focus ? plotPosition(focus, bounds) : null
  const myPosition = coords ? plotPosition(coords, bounds) : null
  const shiftX = focusPosition ? 50 - focusPosition.x : 0
  const visibleCenterY = size?.height > bottomInset ? 50 * (1 - bottomInset / size.height) : 50
  const shiftY = focusPosition ? visibleCenterY - focusPosition.y : 0
  const outside = Boolean(focus && !inBounds(focus, bounds))

  useEffect(() => {
    const element = canvas.current
    const labels = {
      all: [t('서울', 'Seoul'), t('수원', 'Suwon')],
      seoul: [t('광화문 일대', 'Gwanghwamun'), t('정동', 'Jeong-dong')],
      suwon: [t('수원화성 일대', 'Suwon Hwaseong')],
    }[region]

    function render() {
      const width = element.clientWidth
      const height = element.clientHeight
      setSize((previous) => previous?.width === width && previous.height === height ? previous : { width, height })
      paintSketch(element, region, { x: shiftX, y: shiftY }, outside, labels)
    }
    const resize = new ResizeObserver(render)

    render()
    resize.observe(element)
    return () => resize.disconnect()
  }, [t, outside, region, shiftX, shiftY])

  useEffect(() => {
    const element = stage.current

    function zoomAtPointer(event) {
      event.preventDefault()
      const { width, height, left, top } = element.getBoundingClientRect()
      setView((before) => {
        const zoom = Math.max(1, Math.min(3.2, before.zoom * (event.deltaY < 0 ? 1.18 : 1 / 1.18)))
        const ratio = zoom / before.zoom
        const nextX = (event.clientX - left) * (1 - ratio) + before.x * ratio
        const nextY = (event.clientY - top) * (1 - ratio) + before.y * ratio

        return {
          zoom,
          x: Math.min(0, Math.max((1 - zoom) * width, nextX)),
          y: Math.min(0, Math.max((1 - zoom) * height, nextY)),
        }
      })
    }

    element.addEventListener('wheel', zoomAtPointer, { passive: false })
    return () => element.removeEventListener('wheel', zoomAtPointer)
  }, [])

  const pins = !outside && size ? arrangePins(places, bounds, size, shiftX, shiftY) : []

  return (
    <div ref={stage} className="places-sketch-stage">
      <div
        className="places-sketch-scene"
        style={{ transform: 'translate(' + view.x + 'px, ' + view.y + 'px) scale(' + view.zoom + ')' }}
      >
        <canvas ref={canvas} aria-label={t('위치 안내용 약도', 'Illustrated map')} />
        {pins.map(({ place, x, y }) => {
          const active = place.place_id === selectedId

          return (
            <button
              key={place.place_id}
              type="button"
              className={pinClass(place.is_bookmarked, active)}
              style={{ left: x, top: y }}
              aria-label={placeName(place, t) + t(' 지도 핀', ' map pin')}
              aria-pressed={active}
              onClick={() => onSelect(place.place_id)}
            >
              <Icon name={place.is_bookmarked ? 'heart' : 'pin'} />
              {place.is_bookmarked && <span className="places-map-pin-label">{placeName(place, t)}</span>}
            </button>
          )
        })}
        {myPosition && (outside || inBounds(coords, bounds)) && (
          <span
            className="places-map-location"
            role="img"
            aria-label={t('내 위치', 'My location')}
            style={{ left: myPosition.x + shiftX + '%', top: myPosition.y + shiftY + '%' }}
          />
        )}
      </div>
    </div>
  )
}

export default function PlaceMap({ places, region, selectedId, locateRequest, coords, followLocation, onSelect, bottomInset = 0 }) {
  const { t } = useLanguage()
  const pins = places.filter(({ lat, lng }) => Number.isFinite(lat) && Number.isFinite(lng))
  const selection = pins.find((place) => place.place_id === selectedId)
  const focus = selection ?? (followLocation ? coords : null)
  const destination = selection?.name ?? (region === 'suwon' ? '수원화성 장안문' : '서울시청')
  const externalMap = 'https://map.naver.com/p/search/' + encodeURIComponent(destination)
  const markers = pins.map((place) => {
    const active = place.place_id === selectedId
    const saved = Boolean(place.is_bookmarked)
    const size = saved ? SAVED_PIN_SIZE : PIN_SIZE
    const name = placeName(place, t)
    const label = saved ? '<span class="places-map-pin-label">' + escapeHtml(name) + '</span>' : ''
    const className = pinClass(saved, active)

    return {
      key: place.place_id,
      position: [place.lat, place.lng],
      html: '<span class="' + className + ' naver-map-symbol" aria-hidden="true">' + (saved ? NAVER_HEART_CONTENT : NAVER_PIN_CONTENT) + label + '</span>',
      size: [size, size],
      anchor: [size / 2, size],
      title: name,
      zIndex: active ? 300 : saved ? 200 : 100,
      onClick: () => onSelect(place.place_id),
    }
  })

  if (coords) {
    markers.push({
      key: 'location',
      position: [coords.lat, coords.lng],
      html: '<span class="places-map-location naver-map-symbol" aria-hidden="true"></span>',
      size: [15, 15],
      anchor: [7.5, 7.5],
      title: t('내 위치', 'My location'),
      zIndex: 400,
    })
  }

  let view = INITIAL_VIEWS[region]
  let viewKey = region
  if (focus) {
    view = { center: [focus.lat, focus.lng], zoom: 15 }
    viewKey += `:${selectedId ?? locateRequest}:${focus.lat},${focus.lng}`
  } else if (region === 'all' && pins.length > 0) {
    view = { fit: pins.map(({ lat, lng }) => [lat, lng]), padding: 38, maxZoom: 14, zoom: 14 }
    viewKey += ':' + pins.length
  }
  const sketchRegion = focus && !inBounds(focus, BOUNDS[region]) ? 'all' : region

  return (
    <NaverMap
      id="liveMap"
      className="places-map-surface"
      ariaLabel={t('관광지 지도', 'Map of places')}
      view={view}
      viewKey={viewKey}
      markers={markers}
      zoomControl={false}
      padding={{ bottom: bottomInset }}
      fallback={
        <>
          <SketchMap
            key={viewKey}
            places={pins}
            coords={coords}
            region={sketchRegion}
            selectedId={selectedId}
            focus={focus}
            onSelect={onSelect}
            bottomInset={bottomInset}
          />
          <a className="places-map-credit" href={externalMap} target="_blank" rel="noopener noreferrer">
            {t('네이버 지도 미연결 · 위치 약도', 'Illustrated map · Open in Naver Maps')}
          </a>
        </>
      }
    />
  )
}
