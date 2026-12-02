/**
 * 해치 버튼을 보일지 (설정 S20 '해치봇 표시'). 이 기기에 저장한다.
 * 설정에서 바꾸면 같은 탭의 해치 버튼이 바로 숨거나 나타나도록 이벤트를 보낸다.
 */
import { useSyncExternalStore } from 'react'
import { local } from './storage.js'

const HAECHI_SETTING_EVENT = 'wcc-haechi-setting'

function subscribe(listener) {
  window.addEventListener(HAECHI_SETTING_EVENT, listener)
  return () => window.removeEventListener(HAECHI_SETTING_EVENT, listener)
}

function haechiVisible() {
  return !local.get('haechi_hidden', false)
}

export function useHaechiVisible() {
  return useSyncExternalStore(subscribe, haechiVisible)
}

export function setHaechiVisible(visible) {
  local.set('haechi_hidden', !visible)
  window.dispatchEvent(new Event(HAECHI_SETTING_EVENT))
}
