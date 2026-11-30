/**
 * 알림 목록. 주소: /notifications (위쪽 막대의 종에서 연다)
 *   GET /notifications → 최근 것부터. 누르면 읽음(POST /notifications/{id}/read) 후 그 일정·대화로 간다.
 *   '모두 읽음' → POST /notifications/read-all
 * 문장은 서버가 준 재료(type, 한 사람, 일정 이름, 메시지 앞부분)로 화면 언어에 맞춰 여기서 만든다.
 * 지금은 앱 안 알림만 있다 (휴대폰 푸시는 확장안). 일정 대화 알림은 서비스 설정에서 끌 수 있다.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listNotifications, readAllNotifications, readNotification } from '../api/notifications.js'
import { useAuth } from '../auth/AuthContext.jsx'
import BottomNav from '../components/BottomNav.jsx'
import Header from '../components/Header.jsx'
import LoginGate from '../components/LoginGate.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'
import { setUnreadCount } from '../lib/useUnreadCount.js'

const PAGE_SIZE = 30

function sentence(n, t) {
  const who = n.actor.nickname
  const walk = n.itinerary_title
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
      return walk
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

function List() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [state, setState] = useState({ key: null, data: null, error: null })
  const key = `${user?.id}|${lang}`

  useEffect(() => {
    let cancelled = false
    listNotifications({ size: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return
        setState({ key, data, error: null })
        setUnreadCount(data.unread_count)
      })
      .catch((error) => !cancelled && setState({ key, data: null, error }))
    return () => {
      cancelled = true
    }
  }, [key])

  if (state.key !== key) return <p className="small">{t('불러오는 중…', 'Loading…')}</p>
  if (state.error) return <p>{t('알림을 불러오지 못했어요.', 'Could not load notifications.')}</p>

  const { items, unread_count: unread } = state.data

  function markRead(ids, unreadCount) {
    setState((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        unread_count: unreadCount,
        items: prev.data.items.map((n) => (ids === 'all' || ids.includes(n.notification_id) ? { ...n, is_read: true } : n)),
      },
    }))
    setUnreadCount(unreadCount)
  }

  async function open(n) {
    if (!n.is_read) {
      try {
        const res = await readNotification(n.notification_id)
        markRead([n.notification_id], res.unread_count)
      } catch {
        // 읽음 표시에 실패해도 이동은 한다
      }
    }
    if (n.link) navigate(n.link)
    else notify(t('삭제된 일정이라 열 수 없어요.', 'This walk was deleted.'))
  }

  async function readAll() {
    try {
      const res = await readAllNotifications()
      markRead('all', res.unread_count)
    } catch (error) {
      notify(error.message)
    }
  }

  if (!items.length)
    return (
      <p>
        {t(
          '아직 알림이 없어요. 친구가 일정에 참여하거나 대화를 보내면 여기에 알려 드려요.',
          'No notifications yet. You’ll see them here when friends join your walks or send messages.',
        )}
      </p>
    )

  return (
    <>
      <div className="sw-notice-head">
        <p className="small">{unread ? t(`안 읽은 알림 ${unread}개`, `${unread} unread`) : t('모두 읽었어요', 'All caught up')}</p>
        {unread > 0 && (
          <button type="button" className="linkbtn" onClick={readAll}>
            {t('모두 읽음', 'Mark all read')}
          </button>
        )}
      </div>
      <ul className="sw-notice-list">
        {items.map((n) => (
          <li key={n.notification_id}>
            <button type="button" className={n.is_read ? 'sw-notice' : 'sw-notice unread'} onClick={() => open(n)}>
              {!n.is_read && <span className="sw-notice-dot" aria-label={t('안 읽음', 'Unread')} />}
              <span className="sw-notice-text">
                <strong>{sentence(n, t)}</strong>
                {n.type === 'message' && n.preview && (
                  <span className="small">
                    {n.actor.nickname}: {n.preview}
                  </span>
                )}
                <span className="small">{timeAgo(n.created_at, t, lang)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {state.data.total > items.length && (
        <p className="small">{t(`최근 ${items.length}개만 보여요.`, `Showing the latest ${items.length}.`)}</p>
      )}
    </>
  )
}

export default function Notifications() {
  const { t } = useLanguage()
  return (
    <>
      <Header bell={false} />
      <main className="pad bottomspace">
        <h1>{t('알림', 'Notifications')}</h1>
        <LoginGate next="/notifications">
          <List />
        </LoginGate>
      </main>
      <BottomNav />
    </>
  )
}
