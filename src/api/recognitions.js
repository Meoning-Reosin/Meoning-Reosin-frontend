// 사진 인식 API (명세 3, 4). 사진 1장과 (있으면) 현재 위치를 보낸다.
// 응답: {recognition_id, status: 'matched'|'not_matched', place_id, confidence, candidates: [최대 3곳]}
import { request } from './client.js'

/** image: input[type=file] 에서 고른 File */
export function recognize(image, { lat, lng } = {}) {
  const form = new FormData()
  form.append('image', image)
  if (lat != null && lng != null) {
    form.append('lat', lat)
    form.append('lng', lng)
  }
  return request('/recognitions', { method: 'POST', body: form })
}

/** 4. 인식 실패 화면에서 고른 장소를 알린다 (인식 품질 확인용, 실패해도 화면 흐름과 무관). */
export const selectCandidate = (recognitionId, placeId) =>
  request(`/recognitions/${recognitionId}/selection`, { method: 'POST', body: { place_id: placeId } })
