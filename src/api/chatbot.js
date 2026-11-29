// 해치 챗봇 API (명세 39, 59). 로그인 없이 쓸 수 있다.
import { request } from './client.js'

/** 59. {greeting, items: [{question_id, text}]} */
export const getChatQuestions = () => request('/chat/questions')

/**
 * 39. body: {message, question_id?, place_id?, lat?, lng?}
 * → {answer, related_places, action: {label, path} | null, references, matched_question_id, is_fallback}
 */
export const askChatbot = (body) => request('/chat', { method: 'POST', body })
