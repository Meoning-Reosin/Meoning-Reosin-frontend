// 알림 API (명세 64~69). 모두 로그인 필요.
import { request } from './client.js'

/** {items: [{notification_id, type, itinerary_id, itinerary_title, actor, preview, count, link, created_at, is_read}], unread_count, page, size, total} */
export const listNotifications = (query) => request('/notifications', { query })

export const getUnreadCount = () => request('/notifications/unread-count')

export const readNotification = (id) => request(`/notifications/${id}/read`, { method: 'POST' })

export const readAllNotifications = () => request('/notifications/read-all', { method: 'POST' })

/** {walk_chat, events} */
export const getNotificationSettings = () => request('/users/me/notification-settings')

export const updateNotificationSettings = (changes) => request('/users/me/notification-settings', { method: 'PATCH', body: changes })
