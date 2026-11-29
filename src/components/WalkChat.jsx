/**
 * 일정 대화 상자 (프로토타입 localDiscussion). 일정 상세 안(펼치기)과 일정 대화 화면(S19-D)에서 쓴다.
 *   <WalkChat key={itineraryId} itineraryId={itineraryId} />   (일정이 바뀌면 key 로 새로 그려 대화를 비운다)
 *
 * - 처음에 최근 메시지 50개를 받고, 화면이 보이는 동안 POLL_MS 마다 새 메시지만(after) 받아 붙인다.
 *   (WebSocket 실시간 연결 API 60 은 다음 단계. 붙이면 이 주기 확인을 대신한다.)
 * - 내가 보낸 메시지는 오른쪽, 다른 사람 메시지는 이름과 함께 왼쪽.
 * - 새 메시지가 오면 맨 아래로 내린다.
 */
import { useEffect, useRef, useState } from 'react'
import { listMessages, sendMessage } from '../api/messages.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'

const POLL_MS = 4000

export default function WalkChat({ itineraryId, tall = false }) {
  const { t } = useLanguage()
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
    lastIdRef.current = null

    async function poll() {
      if (document.hidden) return
      try {
        const data = await listMessages(itineraryId, { after: lastIdRef.current ?? undefined })
        if (cancelled) return
        append(data.items)
        setLoaded(true)
      } catch {
        if (!cancelled) setLoaded(true) // 잠깐 실패해도 다음 확인 때 다시 받는다
      }
    }

    poll()
    const timer = setInterval(poll, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [itineraryId])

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
    <section className="sw-chatbox" aria-label={t('일정 대화', 'Walk discussion')}>
      <div className="chatlog" ref={logRef} style={tall ? { maxHeight: '55dvh' } : undefined} aria-live="polite">
        {!loaded && <p className="small">{t('불러오는 중…', 'Loading…')}</p>}
        {loaded && !messages.length && <p>{t('이 일정에 첫 메시지를 남겨보세요.', 'Leave the first message for this walk.')}</p>}
        {messages.map((m) => (
          <div key={m.message_id} className={`bubble ${m.is_mine ? 'mine' : ''}`}>
            {!m.is_mine && <small>{m.sender.nickname}</small>}
            {m.content}
            <small style={{ opacity: 0.7, marginTop: 2 }}>{time(m.created_at)}</small>
          </div>
        ))}
      </div>
      <form className="chatinput" onSubmit={submit}>
        <input
          value={text}
          maxLength={500}
          onChange={(event) => setText(event.target.value)}
          aria-label={t('일정 메시지', 'Walk message')}
          placeholder={t('일정에 대해 이야기해요', 'Leave a message')}
        />
        <button className="chip" type="submit" disabled={sending || !text.trim()}>
          {t('보내기', 'Send')}
        </button>
      </form>
    </section>
  )
}
