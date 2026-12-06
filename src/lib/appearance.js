import { local } from './storage.js'

const KEY = 'appearance'

export function getAppearance() {
  return local.get(KEY, 'light') === 'dark' ? 'dark' : 'light'
}

export function applyAppearance(mode = getAppearance()) {
  document.documentElement.dataset.appearance = mode
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#191e28' : '#F9F7F2')
}

export function saveAppearance(mode) {
  local.set(KEY, mode)
  applyAppearance(mode)
}
