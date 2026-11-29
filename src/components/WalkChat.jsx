/**
 * 일정 대화 상자 (프로토타입 localDiscussion). 일정 상세 안(펼치기)과 일정 대화 화면(S19-D)에서 쓴다.
 *   <WalkChat key={itineraryId} itineraryId={itineraryId} />   (일정이 바뀌면 key 로 새로 그려 대화를 비운다)
 *
 * - 처음에 최근 메시지 50개를 받고(API 51), WebSocket(API 60)을 연결해 새 메시지를 바로 받는다.
 * - 연결될 때마다 끊긴 동안 놓친 메시지를 51번(after)으로 한 번 채운다.
 * - 연결이 안 되거나 끊긴 동안에는 POLL_MS 마다 51번으로 확인하고, 다시 연결을 시도한다(1초 → 2초 → … 최대 15초).
 * - 닫기 코드 4403(볼 수 없음)·4404(없는 일정)이면 다시 연결하지 않는다. 4401(로그인 만료)이면
 *   51번 확인이 토큰을 새로 받아 주므로(api/client.js) 잠시 뒤 다시 연결한다.
 * - 연결이 살아 있는지 30초마다 ping 을 보낸다 (Q-38).
 * - 내가 보낸 메시지는 오른쪽, 다른 사람 메시지는 이름과 함께 왼쪽.
 * - 새 메시지가 오면 맨 아래로 내린다.
 */
import { useEffect, useRef, useState } from 'react'
import { listMessages, sendMessage } from '../api/messages.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'

const POLL_MS = 4000
const PING_MS = 30000
const MAX_RETRY_MS = 15000
const STOP_CODES = [4403, 4404]

function socketUrl(itineraryId, lang) {
  const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${scheme}://${window.location.host}/api/v1/itineraries/${itineraryId}/messages/ws?lang=${lang}`
}

export default function WalkChat({ itineraryId, tall = false }) {
  const { lang, t } = useLanguage()
  const [live, setLive] = useState(false)
  const [messages, setMessages] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const lastIdRef = useRef(null)
  const logRef = useRef(null)

  // 새 메시지를 겹치지 않게 붙인다 (내가 보낸 메시지가 주기 확인으로 다시 올 수 있어서)
  function append(items) {
    if (!items.length) return
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.message_id))
      return [...prev, ...items.filter((m) => !seen.has(m.message_id))]
    })
    lastIdRef.current = Math.max(lastIdRef.current ?? 0, ...items.map((m) => m.message_id))
  }

  useEffect(() => {
    let cancelled = false
    let socket = null
    let connected = false
    let retryMs = 1000
    let retryTimer = null
    let pingTimer = null
    lastIdRef.current = null

    async function poll() {
      try {
        const data = await listMessages(itineraryId, { after: lastIdRef.current ?? undefined })
        if (cancelled) return
        append(data.items)
        setLoaded(true)
      } catch {
        if (!cancelled) setLoaded(true) // 잠깐 실패해도 다음 확인 때 다시 받는다
      }
    }

    function connect() {
      if (cancelled || !('WebSocket' in window)) return
      socket = new WebSocket(socketUrl(itineraryId, lang))
      socket.onmessage = (event) => {
        let data
        try {
          data = JSON.parse(event.data)
        } catch {
          return
        }
        if (data.type === 'ready') {
          connected = true
          retryMs = 1000
          setLive(true)
          poll() // 끊긴 동안 놓친 메시지 채우기
          clearInterval(pingTimer)
          pingTimer = setInterval(() => socket?.readyState === 1 && socket.send(JSON.stringify({ type: 'ping' })), PING_MS)
        } else if (data.type === 'message' && data.message) {
          append([data.message])
        }
      }
      socket.onclose = (event) => {
        connected = false
        setLive(false)
        clearInterval(pingTimer)
        if (cancelled || STOP_CODES.includes(event.code)) return
        retryTimer = setTimeout(connect, retryMs)
        retryMs = Math.min(retryMs * 2, MAX_RETRY_MS)
      }
    }

    poll()
    connect()
    // 연결이 안 된 동안에만, 화면이 보일 때 주기적으로 확인
    const pollTimer = setInterval(() => !connected && !document.hidden && poll(), POLL_MS)
    return () => {
      cancelled = true
      clearInterval(pollTimer)
      clearInterval(pingTimer)
      clearTimeout(retryTimer)
      if (socket) {
        socket.onclose = null
        socket.close()
      }
    }
  }, [itineraryId, lang])

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages.length])

  async function submit(event) {
    event.preventDefault()
    const content = text.trim()
    if (!content || sending) return
    setSending(true)
    try {
      append([await sendMessage(itineraryId, content)])
      setText('')
    } catch (error) {
      notify(error.message)
    } finally {
      setSending(false)
    }
  }

  const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <section className="sw-chatbox" aria-label={t('일정 대화', 'Walk chat')}>
      <div className="chatlog" ref={logRef} style={tall ? { maxHeight: '55dvh' } : undefined} aria-live="polite">
        {!loaded && <p className="small">{t('불러오는 중…', 'Loading…')}</p>}
        {loaded && !messages.length && <p>{t('이 일정에 첫 메시지를 남겨보세요.', 'Start the conversation for this walk.')}</p>}
        {messages.map((m) => (
          <div key={m.message_id} className={`bubble ${m.is_mine ? 'mine' : ''}`}>
            {!m.is_mine && <small>{m.sender.nickname}</small>}
            {m.content}
            <small style={{ opacity: 0.7, marginTop: 2 }}>{time(m.created_at)}</small>
          </div>
        ))}
      </div>
      <p className="small" style={{ margin: '6px 0 0' }} aria-live="polite">
        {live ? t('● 실시간 연결됨', '● Live') : t('○ 연결 중… 새 메시지는 몇 초마다 확인해요', '○ Connecting… checking for new messages every few seconds')}
      </p>
      <form className="chatinput" onSubmit={submit}>
        <input
          value={text}
          maxLength={500}
          onChange={(event) => setText(event.target.value)}
          aria-label={t('일정 메시지', 'Walk message')}
          placeholder={t('일정에 대해 이야기해요', 'Message your group')}
        />
        <button className="chip" type="submit" disabled={sending || !text.trim()}>
          {t('보내기', 'Send')}
        </button>
      </form>
    </section>
  )
}
