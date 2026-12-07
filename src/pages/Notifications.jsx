/**
 * 알림 목록. 주소: /notifications (위쪽 막대의 종에서 연다)
 *   GET /notifications → 최근 것부터. 누르면 읽음(POST /notifications/{id}/read) 후 그 일정·대화로 간다.
 *   '전체 읽음' → POST /notifications/read-all
 * 문장은 서버가 준 재료(type, 한 사람, 일정 이름, 메시지 앞부분)로 화면 언어에 맞춰 여기서 만든다.
 * 지금은 앱 안 알림만 있다 (휴대폰 푸시는 확장안). 일정 대화 알림은 서비스 설정에서 끌 수 있다.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listNotifications, readAllNotifications, readNotification } from '../api/notifications.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import LoginGate from '../components/LoginGate.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'
import { setUnreadCount } from '../lib/useUnreadCount.js'

const PAGE_SIZE = 30

function sentence(n, t) {
  const who = n.actor?.nickname || t('다른 참여자', 'Someone')
  const walk = n.itinerary_title || t('제목 없는 일정', 'Untitled walk')
  switch (n.type) {
    case 'member_joined':
      return t(`${who}님이 '${walk}' 일정에 함께하기 시작했어요.`, `${who} joined '${walk}'.`)
    case 'member_left':
      return t(`${who}님이 '${walk}' 일정에서 나갔어요.`, `${who} left '${walk}'.`)
    case 'message':
      return n.count > 1
        ? t(`'${walk}' 대화에 새 메시지 ${n.count}개`, `${n.count} new messages in '${walk}'`)
        : t(`'${walk}' 대화에 새 메시지`, `New message in '${walk}'`)
    case 'itinerary_deleted':
      return t(`${who}님이 '${walk}' 일정을 삭제했어요.`, `${who} deleted '${walk}'.`)
    default:
      return t(`'${walk}' 일정에 새 알림`, `New notification for '${walk}'`)
  }
}

/** 방금 · 5분 전 · 3시간 전 · 2일 전 · 11월 28일 */
function timeAgo(iso, t, lang) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return t('방금', 'Just now')
  if (minutes < 60) return t(`${minutes}분 전`, `${minutes} min ago`)
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t(`${hours}시간 전`, `${hours} h ago`)
  const days = Math.floor(hours / 24)
  if (days < 7) return t(`${days}일 전`, `${days} d ago`)
  return new Date(iso).toLocaleDateString(lang === 'en' ? 'en-US' : 'ko-KR', { month: 'short', day: 'numeric' })
}

function NotificationList({ data, error, pending, onOpen, onRead }) {
  const { lang, t } = useLanguage()
  if (error) return <p>{t('알림을 불러오지 못했어요.', 'Could not load notifications.')}</p>
  if (!data) return <p className="small">{t('불러오는 중…', 'Loading…')}</p>
  if (!data.items.length) return <p className="small">{t('알림이 없어요.', 'No notifications yet.')}</p>

  return (
    <ul className="sw-notice-list">
      {data.items.map((n) => (
        <li key={n.notification_id} className={n.is_read ? 'sw-notice' : 'sw-notice unread'}>
          {!n.is_read && <span className="sw-notice-dot" aria-hidden="true" />}
          <button type="button" className="sw-notice-open" disabled={pending} onClick={() => onOpen(n)}>
            <span className="sw-notice-title">{sentence(n, t)}</span>
            {n.type === 'message' && n.preview && (
              <span className="small sw-notice-preview">
                {n.actor?.nickname && `${n.actor.nickname}: `}{n.preview}
              </span>
            )}
          </button>
          <div className="small sw-notice-meta">
            <time dateTime={n.created_at}>{timeAgo(n.created_at, t, lang)}</time>
            {n.is_read ? (
              <span className="sw-notice-status">{t('읽음', 'Read')}</span>
            ) : (
              <button
                type="button"
                className="sw-notice-status"
                disabled={pending}
                onClick={() => onRead(n.notification_id)}
                aria-label={t('안 읽음. 읽음으로 표시', 'Unread. Mark as read')}
              >
                {t('안 읽음', 'Unread')}
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function Notifications() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [state, setState] = useState({ key: null, data: null, error: null })
  const [pending, setPending] = useState(false)
  const userId = user?.id
  const key = userId == null ? null : `${userId}|${lang}`
  const { data, error } = state.key === key ? state : { data: null, error: null }
  const title = t('알림', 'Notifications')

  useEffect(() => {
    if (key === null) return
    let cancelled = false
    listNotifications({ size: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return
        setState({ key, data, error: null })
        setUnreadCount(userId, data.unread_count)
      })
      .catch((error) => !cancelled && setState({ key, data: null, error }))
    return () => {
      cancelled = true
    }
  }, [key, userId])

  function markRead(id, unreadCount) {
    setState((prev) => {
      if (prev.key !== key || !prev.data) return prev
      return {
        ...prev,
        data: {
          ...prev.data,
          unread_count: unreadCount,
          items: prev.data.items.map((n) => (id === null || n.notification_id === id ? { ...n, is_read: true } : n)),
        },
      }
    })
    setUnreadCount(userId, unreadCount)
  }

  async function markOneRead(id) {
    setPending(true)
    try {
      const res = await readNotification(id)
      markRead(id, res.unread_count)
    } finally {
      setPending(false)
    }
  }

  async function read(id) {
    try {
      await markOneRead(id)
    } catch {
      notify(t('알림을 읽음으로 표시하지 못했어요.', 'Could not mark the notification as read.'))
    }
  }

  async function open(n) {
    if (!n.is_read) {
      try {
        await markOneRead(n.notification_id)
      } catch {
        // 읽음 표시에 실패해도 이동은 한다
      }
    }
    if (n.link) navigate(n.link)
    else notify(t('삭제된 일정이라 열 수 없어요.', 'This walk was deleted.'))
  }

  async function readAll() {
    setPending(true)
    try {
      const res = await readAllNotifications()
      markRead(null, res.unread_count)
    } catch {
      notify(t('알림을 모두 읽음으로 표시하지 못했어요.', 'Could not mark all notifications as read.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <Header title={title} bell={false} />
      <main className="pad bottomspace sw-notifications-page" aria-label={title}>
        <LoginGate next="/notifications" message={t('로그인하면 알림을 확인할 수 있어요.', 'Sign in to view your notifications.')}>
          <button
            type="button"
            className="sw-notice-read-all"
            onClick={readAll}
            disabled={pending || !data?.unread_count}
          >
            {t('전체 읽음', 'Mark all as read')}
          </button>
          <NotificationList
            data={data}
            error={error}
            pending={pending}
            onOpen={open}
            onRead={read}
          />
        </LoginGate>
      </main>
    </>
  )
}
