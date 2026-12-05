import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { listPlaces } from '../api/places.js'
import { useAuth } from '../auth/AuthContext.jsx'
import PlaceDiscovery from '../components/PlaceDiscovery.jsx'
import { useGoBack } from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import LocationStatus from '../components/LocationStatus.jsx'
import PlaceMap from '../components/PlaceMap.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { locationAllowed } from '../lib/entryFlow.js'
import useCurrentPosition from '../lib/useCurrentPosition.js'
import { PlaceDetailContent } from './PlaceDetail.jsx'

const PLACE_REGIONS = {
  seoul: { label: ['서울', 'Seoul'], center: [37.5709, 126.9821] },
  suwon: { label: ['수원', 'Suwon'], center: [37.2866, 127.0128] },
}

function regionOf(place) {
  return /수원|suwon/i.test([place.area, place.address, place.name_en].join(' ')) ? 'suwon' : 'seoul'
}

function PlacesHeader({ returnTo, popularOnly = false }) {
  const { t } = useLanguage()
  const back = useGoBack()

  return (
    <header className="places-header">
      <button type="button" className="places-icon" onClick={back} aria-label={t('뒤로', 'Back')}>
        <Icon name="back" />
      </button>
      <h1>{popularOnly ? t('많이 찾는 장소', 'Popular places') : t('관광 명소', 'Places to visit')}</h1>
      <Link
        className="places-icon"
        to="/search?from=places"
        state={{ returnTo }}
        aria-label={t('관광 명소 검색', 'Search places')}
      >
        <Icon name="search" />
      </Link>
    </header>
  )
}

export default function Places({ popularOnly = false }) {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { coords, status, refresh } = useCurrentPosition()
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)
  const [sheetStop, setSheetStop] = useState(2)
  const [locateRequest, setLocateRequest] = useState(0)
  const sheet = useRef(null)
  const sheetContent = useRef(null)
  const gesture = useRef(null)
  const skipClick = useRef(false)
  const lat = coords?.lat
  const lng = coords?.lng

  useEffect(() => {
    let cancelled = false

    async function loadPlaces() {
      const filters = { sort: lat != null && lng != null ? 'distance' : 'name', lat, lng, size: 100 }
      const result = await listPlaces(filters)
      const items = [...result.items]

      for (let page = 2; !cancelled && (page - 1) * result.size < result.total; page++) {
        const next = await listPlaces({ ...filters, page })
        items.push(...next.items)
      }

      if (!cancelled) {
        setData({ ...result, items })
        setError(false)
      }
    }

    loadPlaces().catch(() => !cancelled && setError(true))

    return () => {
      cancelled = true
    }
  }, [lang, user?.id, lat, lng, revision])

  const places = data?.items ?? []
  const selection = !popularOnly && places.find((place) => String(place.place_id) === params.get('focus'))
  const activeRegion = params.get('region') === 'suwon' ? 'suwon' : 'seoul'
  const region = selection ? regionOf(selection) : activeRegion
  const regionPlaces = places.filter((place) => regionOf(place) === region)
  const stopRatios = selection ? [0, 0.34, 0.68, 1] : [0, 0.21, 0.42, 1]
  const expanded = sheetStop === 3
  const collapsed = sheetStop === 0

  function changeView({ nextRegion, id = null } = {}) {
    const next = new URLSearchParams(params)
    if (nextRegion) next.set('region', nextRegion)
    else if (activeRegion !== region) next.set('region', region)
    if (id == null) next.delete('focus')
    else next.set('focus', String(id))
    setParams(next, { replace: true })
    setSheetStop(2)
    sheetContent.current?.scrollTo({ top: 0 })
  }

  function chooseRegion(event) {
    setLocateRequest(0)
    changeView({ nextRegion: event.target.value })
  }

  function showLocation() {
    if (!locationAllowed()) {
      navigate('/location')
      return
    }
    changeView()
    setLocateRequest((value) => value + 1)
    refresh()
  }

  function dragStart(event) {
    if (!event.isPrimary || event.button !== 0) return
    skipClick.current = false
    const element = sheet.current
    const layoutHeight = element.parentElement.clientHeight
    const minimum = element.firstElementChild.offsetHeight + 1
    gesture.current = {
      id: event.pointerId,
      y: event.clientY,
      height: element.offsetHeight,
      stops: stopRatios.map((ratio) => Math.max(minimum, ratio * layoutHeight)),
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function dragMove(event) {
    const start = gesture.current
    if (start?.id !== event.pointerId) return
    const distance = start.y - event.clientY
    if (Math.abs(distance) < 5 && !skipClick.current) return
    skipClick.current = true
    const element = sheet.current
    const height = Math.max(start.stops[0], Math.min(start.stops.at(-1), start.height + distance))
    element.dataset.dragging = 'true'
    element.style.setProperty('--sheet-drag-height', `${height}px`)
  }

  function dragEnd(event) {
    const start = gesture.current
    if (start?.id !== event.pointerId) return
    gesture.current = null
    const element = sheet.current
    const distance = start.y - event.clientY
    if (event.type === 'pointerup' && skipClick.current) {
      skipClick.current = true
      const targetHeight = start.height + distance
      const nearestStop = start.stops.reduce((closest, height, index) =>
        Math.abs(height - targetHeight) < Math.abs(start.stops[closest] - targetHeight) ? index : closest, sheetStop)
      setSheetStop(nearestStop)
    }
    if (event.type !== 'pointerup') skipClick.current = false
    delete element.dataset.dragging
    element.style.removeProperty('--sheet-drag-height')
  }

  function toggleSheet(event) {
    if (!skipClick.current || event.detail === 0) setSheetStop((value) => value === 2 ? 3 : 2)
    skipClick.current = false
  }

  function moveSheetWithKeyboard(event) {
    const target = {
      ArrowUp: Math.min(3, sheetStop + 1),
      ArrowDown: Math.max(0, sheetStop - 1),
      Home: 0,
      End: 3,
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    setSheetStop(target)
  }

  function refreshPlaces() {
    setRevision((value) => value + 1)
  }

  const expandLabel = selection
    ? t('장소 미리보기 펼치기', 'Expand place preview')
    : t('목록 펼치기', 'Expand list')
  const collapseLabel = selection ? t('장소 미리보기 접기', 'Collapse place preview') : t('목록 접기', 'Collapse list')
  const searchReturnTo = '/places' + (params.size ? '?' + params.toString() : '')

  let sheetBody

  if (selection) {
    sheetBody = (
      <PlaceDetailContent
        key={selection.place_id}
        placeId={selection.place_id}
        previewReturnTo={searchReturnTo}
        onBookmarkChange={refreshPlaces}
      />
    )
  } else if (error) {
    sheetBody = (
      <div className="places-message" role="status">
        <p>{t('관광지 목록을 불러오지 못했어요.', 'Could not load places.')}</p>
        <button className="places-more" type="button" onClick={refreshPlaces}>{t('다시 시도', 'Try again')}</button>
      </div>
    )
  } else if (!data) {
    sheetBody = (
      <p className="places-message" role="status">{t('관광지를 불러오는 중이에요.', 'Loading places.')}</p>
    )
  } else {
    sheetBody = (
      <PlaceDiscovery
        key={region}
        places={regionPlaces}
        area={PLACE_REGIONS[region].label}
        region={region}
        rankingOnly={popularOnly}
        initialRank={params.get('rank')}
        updatedAt={data.ranking_updated_at}
        onBookmarkChange={refreshPlaces}
      />
    )
  }

  if (popularOnly) {
    return (
      <>
        <PlacesHeader returnTo={searchReturnTo} popularOnly />
        <main className="places-search-page bottomspace">{sheetBody}</main>
      </>
    )
  }

  return (
    <>
      <div className="places-route">
        <PlacesHeader returnTo={searchReturnTo} />
        <main className="places-layout">
          <div className="places-map-area" inert={expanded}>
            <PlaceMap
              places={regionPlaces}
              selectedId={selection?.place_id}
              coords={coords}
              region={region}
              center={PLACE_REGIONS[region].center}
              locateRequest={locateRequest}
              followLocation={!params.has('region') || locateRequest > 0}
              onSelect={(id) => changeView({ id })}
            />
            <label className="places-region">
              <span>{t('지역', 'Region')}</span>
              <select aria-label={t('관광 지역', 'Places region')} value={region} onChange={chooseRegion}>
                {Object.entries(PLACE_REGIONS).map(([key, { label }]) => (
                  <option value={key} key={key}>{t(...label)}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="places-icon places-locate"
              disabled={status === 'pending'}
              aria-label={t('내 위치 갱신', 'Find my location')}
              onClick={showLocation}
            >
              <Icon name="focus" />
            </button>
            {locateRequest > 0 && <LocationStatus status={status} />}
          </div>
          <section
            ref={sheet}
            className="places-sheet"
            data-expanded={expanded}
            data-stop={sheetStop}
            style={{ '--sheet-stop-height': collapsed ? 'var(--sheet-closed)' : `${stopRatios[sheetStop] * 100}%` }}
            data-selection={Boolean(selection)}
            aria-label={selection ? t(selection.name, selection.name_en) : t('지도 관광지 목록', 'Places on the map')}
          >
            <div className="places-sheet-toolbar">
              <button
                type="button"
                className="places-grab"
                aria-expanded={!collapsed}
                aria-label={expanded ? collapseLabel : expandLabel}
                onPointerDown={dragStart}
                onPointerMove={dragMove}
                onPointerUp={dragEnd}
                onPointerCancel={dragEnd}
                onLostPointerCapture={dragEnd}
                onKeyDown={moveSheetWithKeyboard}
                onClick={toggleSheet}
              />
              {selection && (
                <button
                  type="button"
                  className="places-icon places-close"
                  aria-label={t('장소 상세 닫기', 'Close place details')}
                  onClick={() => changeView()}
                >
                  <Icon name="close" />
                </button>
              )}
            </div>
            <div className="places-sheet-scroll" ref={sheetContent} inert={collapsed}>
              {sheetBody}
            </div>
          </section>
        </main>
      </div>
    </>
  )
}
