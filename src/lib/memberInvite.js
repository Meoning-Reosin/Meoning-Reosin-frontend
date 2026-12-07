import { session } from './storage.js'

const keyFor = (userId, itineraryId) => `member_invite_${userId}_${itineraryId}`

export const invitePath = (token) => `/invites/${encodeURIComponent(token)}`

// 멤버는 서버에서 링크를 새로 발급받을 수 없어, 이 탭에서 확인한 링크만 다시 공유한다.
export const rememberMemberInvite = (userId, itineraryId, token) =>
  session.set(keyFor(userId, itineraryId), token)

export const readMemberInvite = (userId, itineraryId) => session.get(keyFor(userId, itineraryId), null)

export const forgetMemberInvite = (userId, itineraryId) => session.remove(keyFor(userId, itineraryId))
