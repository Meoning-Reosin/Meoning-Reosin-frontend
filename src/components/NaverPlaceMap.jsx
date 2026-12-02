import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const AUTH_FAILURE = 'wcc:naver-map-auth-failure'
let loadingSdk
let authenticationFailed = false

function loadSdk(clientId) {
  if (authenticationFailed) return Promise.reject(new Error('Naver Maps authentication failed'))
  if (window.naver?.maps?.Map) return Promise.resolve(window.naver.maps)
  if (loadingSdk) return loadingSdk

  loadingSdk = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const source = new URL('https://oapi.map.naver.com/openapi/v3/maps.js')
    const ready = 'wccNaverMapReady'
    source.searchParams.set('ncpKeyId', clientId)
    source.searchParams.set('callback', ready)

    function fail() {
      window.clearTimeout(timer)
      delete window[ready]
      script.remove()
      reject(new Error('Naver Maps SDK could not be loaded'))
    }

    const timer = window.setTimeout(fail, 8000)
    window[ready] = () => {
      const maps = window.naver?.maps
      if (!maps?.Map) {
        fail()
        return
      }

      window.clearTimeout(timer)
      delete window[ready]
      resolve(maps)
    }

    window.navermap_authFailure = () => {
      authenticationFailed = true
      fail()
      window.dispatchEvent(new Event(AUTH_FAILURE))
    }

    script.src = source.href
    script.async = true
    script.onerror = fail
    document.head.append(script)
  }).catch((error) => {
    loadingSdk = undefined
    throw error
  })

  return loadingSdk
}

const pinContent = [
  '<svg viewBox="0 0 24 24" aria-hidden="true">',
  '<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z"/>',
  '<circle cx="12" cy="10" r="2.2"/>',
  '</svg>',
].join('')

function mapIcon(sdk, selected, location = false) {
  const size = location ? 15 : 35
  const className = location ? 'places-map-location' : 'places-map-pin' + (selected ? ' is-selected' : '')

  return {
    content: '<span class="' + className + ' naver-map-symbol" aria-hidden="true">'
      + (location ? '' : pinContent) + '</span>',
    size: new sdk.Size(size, size),
    anchor: new sdk.Point(size / 2, location ? size / 2 : size),
  }
}

export default function NaverPlaceMap({
  clientId, ready, places, selectedId, center, coords,
  followLocation, locateRequest, onSelect, onReady, onError,
}) {
  const { t } = useLanguage()
  const container = useRef(null)
  const callbacks = useRef(null)
  const [instance, setInstance] = useState(null)

  useEffect(() => {
    callbacks.current = { onSelect, onReady, onError }
  }, [onSelect, onReady, onError])

  useEffect(() => {
    let cancelled = false
    let map
    let observer
    const element = container.current
    const fail = () => !cancelled && callbacks.current.onError()
    window.addEventListener(AUTH_FAILURE, fail)

    loadSdk(clientId)
      .then((sdk) => {
        if (cancelled) return
        map = new sdk.Map(element, {
          center: new sdk.LatLng(...center),
          zoom: 14,
          scrollWheel: true,
          mapTypeControl: false,
        })

        observer = new ResizeObserver(() => {
          map.setSize(new sdk.Size(element.clientWidth, element.clientHeight))
        })
        observer.observe(element)
        setInstance({ map, sdk })
        callbacks.current.onReady()
      })
      .catch(fail)

    return () => {
      cancelled = true
      window.removeEventListener(AUTH_FAILURE, fail)
      observer?.disconnect()
      map?.destroy()
    }
  }, [center, clientId])

  useEffect(() => {
    if (!instance) return

    const { map, sdk } = instance
    const markers = places.map((place) => {
      const selected = place.place_id === selectedId
      const marker = new sdk.Marker({
        map,
        position: new sdk.LatLng(place.lat, place.lng),
        icon: mapIcon(sdk, selected),
        title: t(place.name, place.name_en),
        zIndex: selected ? 2 : 1,
      })
      const listener = sdk.Event.addListener(marker, 'click', () => callbacks.current.onSelect(place.place_id))
      return { marker, listener }
    })

    if (coords) {
      const marker = new sdk.Marker({
        map,
        position: new sdk.LatLng(coords.lat, coords.lng),
        title: t('내 위치', 'My location'),
        icon: mapIcon(sdk, false, true),
        clickable: false,
        zIndex: 3,
      })
      markers.push({ marker })
    }

    return () => {
      for (const { marker, listener } of markers) {
        if (listener) sdk.Event.removeListener(listener)
        marker.setMap(null)
      }
    }
  }, [coords, instance, places, selectedId, t])

  const selected = places.find((place) => place.place_id === selectedId)
  const lat = followLocation ? coords?.lat : null
  const lng = followLocation ? coords?.lng : null

  useEffect(() => {
    if (!instance) return

    const { map, sdk } = instance
    const point = selected ? [selected.lat, selected.lng] : lat != null && lng != null ? [lat, lng] : center
    map.setCenter(new sdk.LatLng(...point))
  }, [center, instance, lat, lng, locateRequest, selected])

  return <div className="places-naver-map" ref={container} data-ready={ready} aria-hidden={!ready} />
}
