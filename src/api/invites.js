// 초대·함께하는 사람 API (명세 46~49, 나가기). 미리보기(47)만 로그인 없이 부를 수 있다.
import { request } from './client.js'

/** 46. 만든 사람만. {token, path, url, expires_at}. 아직 쓸 수 있는 링크가 있으면 같은 링크 */
export const createInvite = (itineraryId) => request(`/itineraries/${itineraryId}/invites`, { method: 'POST' })

/** 47. 끝났거나 없는 링크는 ApiError(404, INVITE_NOT_FOUND) */
export const getInvite = (token) => request(`/invites/${encodeURIComponent(token)}`)

/** 48. {itinerary_id, joined}. 인원이 다 찼으면 ApiError(409, ITINERARY_FULL) */
export const joinInvite = (token) => request(`/invites/${encodeURIComponent(token)}/join`, { method: 'POST' })

/** 49. {items: [{user_id, nickname, profile_image_url, role, joined_at}], max_members} */
export const listMembers = (itineraryId) => request(`/itineraries/${itineraryId}/members`)

/** 참여자가 스스로 나가기 (204). 만든 사람은 ApiError(422) */
export const leaveItinerary = (itineraryId) => request(`/itineraries/${itineraryId}/members/me`, { method: 'DELETE' })
