/** Native NAVER URL schemes are offered only on mobile browsers. */
export function isMobileMapDevice() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

const WEB_MERCATOR_RADIUS = 6378137
const RADIANS_PER_DEGREE = Math.PI / 180

function naverWebWaypoint({ lat, lng, name }) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  // PC 네이버 지도 길찾기는 위경도 대신 Web Mercator의 x, y를 사용한다.
  const x = WEB_MERCATOR_RADIUS * lng * RADIANS_PER_DEGREE
  const y = WEB_MERCATOR_RADIUS * Math.asinh(Math.tan(lat * RADIANS_PER_DEGREE))
  return `${x.toFixed(2)},${y.toFixed(2)},${encodeURIComponent(name)},,SIMPLE_POI`
}

export function naverWebDirectionsUrl(origin, destination, mode) {
  const start = naverWebWaypoint(origin)
  const end = naverWebWaypoint(destination)
  return start && end ? `https://map.naver.com/p/directions/${start}/${end}/-/${mode}` : null
}
