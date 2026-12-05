/** Native NAVER URL schemes are offered only on mobile browsers. */
export function isMobileMapDevice() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}
