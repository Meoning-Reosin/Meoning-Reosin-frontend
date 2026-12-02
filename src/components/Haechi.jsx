/**
 * 해치 버튼과 S24 '도승지 해치' 창 (프로토타입 #haechi, #haechiPanel). 앱 전체 틀(AppShell)에 한 번 넣는다.
 *
 * - 화면 오른쪽 아래 해치 버튼 → 누르면 창이 열린다. 다시 누르거나 × · Esc 로 닫는다.
 * - 창: 첫 인사 → 대화 → 질문 버튼(GET /chat/questions) → 궁금한 기능 입력
 *   질문하면 POST /chat. 답 아래에 장소 카드와 '바로 가기' 버튼이 붙는다.
 * - 장소 화면(/places/3)에서 열면 그 장소를, 위치를 허용했으면 현재 위치를 함께 보낸다 ('가까운 곳', '다음 장소').
 * - 대화는 이 탭이 열려 있는 동안만 기억한다 (서버에 저장하지 않음, Q-24).
 * - 첫 진입 화면(오프닝·언어·동의)에서는 보이지 않는다. 설정의 '해치봇 표시'로 끌 수 있다.
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useMatch, useNavigate } from 'react-router-dom'
import { askChatbot, getChatQuestions } from '../api/chatbot.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { HAECHI_SETTING_EVENT, haechiVisible } from '../lib/haechi.js'
import useCurrentPosition from '../lib/useCurrentPosition.js'
import Icon from './icons.jsx'
import Photo from './Photo.jsx'

const HAECHI = '/assets/haechi.png'
const HIDDEN_ON = ['/opening', '/language', '/location', '/privacy-consent']

let history = [] // 탭이 열려 있는 동안 대화 기억 [{mine, text, places, action}]

export default function Haechi({ open, onOpenChange }) {
  const { t } = useLanguage()
  const { pathname } = useLocation()
  const [visible, setVisible] = useState(haechiVisible)
  const buttonRef = useRef(null)

  useEffect(() => {
    const sync = () => setVisible(haechiVisible())
    window.addEventListener(HAECHI_SETTING_EVENT, sync)
    return () => window.removeEventListener(HAECHI_SETTING_EVENT, sync)
  }, [])

  if (HIDDEN_ON.includes(pathname)) return null

  const close = () => {
    onOpenChange(false)
    buttonRef.current?.focus({ preventScroll: true })
  }

  return createPortal(
    <>
      {visible && (
        <button
          ref={buttonRef}
          id="haechi"
          className="haechi"
          style={{ right: 'max(12px, calc((100vw - var(--app-width)) / 2 + 12px))', bottom: 'max(83px, calc(env(safe-area-inset-bottom) + 78px))' }}
          aria-label={t('해치봇 기능 안내', 'Haechi assistant')}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => onOpenChange((value) => !value)}
        >
          <img src={HAECHI} alt="" draggable="false" />
          <span className="haechi-label">{t('해치', 'Haechi')}</span>
        </button>
      )}
      {open && <Panel onClose={close} />}
    </>,
    document.body,
  )
}

function Panel({ onClose }) {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const placeMatch = useMatch('/places/:placeId')
  const placeId = placeMatch ? Number(placeMatch.params.placeId) || undefined : undefined
  const { coords } = useCurrentPosition()
  const [questions, setQuestions] = useState({ key: null, greeting: '', items: [] })
  const [messages, setMessages] = useState(history)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const logRef = useRef(null)
  const closeRef = useRef(null)

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (event) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    let cancelled = false
    getChatQuestions()
      .then((data) => !cancelled && setQuestions({ key: lang, ...data }))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [lang])

  useEffect(() => {
    history = messages
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages])

  async function ask(message, questionId) {
    const value = message.trim().slice(0, 500)
    if (!value || busy) return
    setMessages((prev) => [...prev, { mine: true, text: value }])
    setText('')
    setBusy(true)
    try {
      const reply = await askChatbot({
        message: value,
        question_id: questionId,
        place_id: placeId,
        lat: coords?.lat,
        lng: coords?.lng,
      })
      setMessages((prev) => [...prev, { mine: false, text: reply.answer, places: reply.related_places, action: reply.action }])
    } catch {
      setMessages((prev) => [
        ...prev,
        { mine: false, text: t('소인이 잠시 답을 올리지 못했사옵니다. 다시 여쭈어 주시옵소서.', 'Sorry, I could not answer just now. Please try again.') },
      ])
    } finally {
      setBusy(false)
    }
  }

  function go(path) {
    onClose()
    navigate(path)
  }

  const greeting =
    questions.key === lang && questions.greeting
      ? questions.greeting
      : t('소인 도승지 해치, 문안 올리옵니다. 무엇을 찾고 계시옵니까?', 'Hello, I’m Haechi. What would you like to find?')

  return (
    <section id="haechiPanel" className={expanded ? 'expanded' : undefined} role="dialog" aria-labelledby="haechiPanelTitle">
      <header className="haechi-panel-head">
        <img src={HAECHI} alt="" />
        <h2 id="haechiPanelTitle">{t('도승지 해치', 'Haechi assistant')}</h2>
        <button
          type="button"
          className="haechi-resize"
          aria-pressed={expanded}
          aria-label={expanded ? t('해치 패널 줄이기', 'Shrink Haechi panel') : t('해치 패널 확대', 'Expand Haechi panel')}
          title={expanded ? t('해치 패널 줄이기', 'Shrink Haechi panel') : t('해치 패널 확대', 'Expand Haechi panel')}
          onClick={() => setExpanded((value) => !value)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {expanded ? (
              <path d="M4 8h4V4m12 4h-4V4M4 16h4v4m12-4h-4v4" />
            ) : (
              <path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4" />
            )}
          </svg>
        </button>
        <button ref={closeRef} className="haechi-close" type="button" aria-label={t('닫기', 'Close')} onClick={onClose}>
          ×
        </button>
      </header>

      <div className="haechi-panel-scroll" id="haechiPanelLog" ref={logRef} aria-live="polite">
        <div className="bubble">{greeting}</div>
        {messages.map((m, index) => (
          <div key={index} className={`bubble ${m.mine ? 'mine' : ''}`}>
            {m.text}
            {m.places?.length > 0 && (
              <div className="haechi-places">
                {m.places.map((p) => (
                  <button key={p.place_id} type="button" className="item" onClick={() => go(`/places/${p.place_id}`)}>
                    <Photo src={p.thumbnail_url} label={t(p.name, p.name_en)} />
                    <span className="text">
                      <strong>{t(p.name, p.name_en)}</strong>
                      {p.walk_minutes != null && <span className="small"> · {t(`도보 ${p.walk_minutes}분`, `${p.walk_minutes} min walk`)}</span>}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {m.action && (
              <button type="button" className="haechi-panel-reply" onClick={() => go(m.action.path)}>
                {m.action.label} ›
              </button>
            )}
          </div>
        ))}
        {busy && <div className="bubble">…</div>}
      </div>

      <div className="haechi-questions" aria-label={t('자주 묻는 질문', 'Frequently asked questions')}>
        {questions.items.map((q) => (
          <button key={q.question_id} className="chip" type="button" disabled={busy} onClick={() => ask(q.text, q.question_id)}>
            {q.text}
          </button>
        ))}
      </div>

      <form
        className="sw-search"
        role="search"
        aria-label={t('궁금한 기능 검색', 'Search for a feature')}
        onSubmit={(event) => {
          event.preventDefault()
          ask(text)
        }}
      >
        <input
          type="search"
          enterKeyHint="send"
          maxLength={500}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t('궁금한 기능을 입력해주세요.', 'Ask about a feature or place')}
          aria-label={t('궁금한 기능', 'Feature search')}
        />
        <button type="submit" aria-label={t('보내기', 'Send')} disabled={busy}>
          <Icon name="search" />
        </button>
      </form>
    </section>
  )
}
