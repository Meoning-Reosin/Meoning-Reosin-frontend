/** 사진 선택과 브라우저에 저장하는 접근 동의. */
import { local } from './storage.js'

export const MAX_IMAGE_MB = 10 // 백엔드 RECOGNITION_MAX_IMAGE_MB 와 같게

/**
 * 아이폰 사진(HEIC/HEIF)인지. 백엔드가 JPEG로 바꿔서 인식·저장한다.
 * 일부 브라우저는 HEIC의 file.type 을 빈 값으로 주므로 확장자도 본다.
 */
export const isHeicFile = (file) => /^image\/hei[cf]/.test(file.type) || /\.hei[cf]$/i.test(file.name ?? '')

/** 고른 파일이 사진인지. 진짜 형식 검사는 백엔드가 파일 앞부분으로 한다. */
export const isImageFile = (file) => file.type.startsWith('image/') || isHeicFile(file)

// --- 사진 접근 동의 ---
export const photoAccessAgreed = () => local.get('photo_access', false)
export const photoTrainingAgreed = () => local.get('photo_training', false)

/** 설정에서 카메라·사진 접근을 끌 때. 학습 활용도 함께 끈다. */
export function withdrawPhotoAccess() {
  local.set('photo_access', false)
  local.set('photo_training', false)
}

export const setPhotoTraining = (value) => local.set('photo_training', Boolean(value))

export function agreePhotoAccess(training) {
  local.set('photo_access', true)
  local.set('photo_training', Boolean(training))
}

/**
 * 기기의 사진 선택 창(또는 휴대폰 카메라 앱)을 연다. 버튼을 누른 순간에 불러야 브라우저가 막지 않는다.
 * @param {{camera?: boolean, onPick: (file: File) => void, onCancel?: () => void}} options
 */
export function openPhotoPicker({ camera = false, onPick, onCancel }) {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*,.heic,.heif'
  if (camera) input.capture = 'environment'
  input.onchange = () => {
    const file = input.files?.[0]
    if (file) onPick(file)
    else onCancel?.()
  }
  input.oncancel = onCancel ?? null
  input.click()
}
