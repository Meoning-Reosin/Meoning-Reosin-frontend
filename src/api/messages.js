// 일정 대화 API (명세 50~52). 만든 사람과 참여자만.
import { request } from './client.js'

/** 50. 내 일정마다 마지막 메시지 */
export const listConversations = () => request('/conversations')

/** 51. after 를 주면 그 번호 다음 메시지만. {items, last_message_id} */
export const listMessages = (itineraryId, { after, limit } = {}) =>
  request(`/itineraries/${itineraryId}/messages`, { query: { after, limit } })

/** 52 */
export const sendMessage = (itineraryId, content) =>
  request(`/itineraries/${itineraryId}/messages`, { method: 'POST', body: { content } })
