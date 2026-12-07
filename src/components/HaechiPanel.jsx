import { placeName } from '../lib/placeEnglish.js'
import { useLayoutEffect, useRef, useState } from 'react'
import { useMatch, useNavigate } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { HAECHI_MESSAGE_LIMIT } from '../lib/useHaechiChat.js'
import useCurrentPosition from '../lib/useCurrentPosition.js'
import Icon from './icons.jsx'
import Photo from './Photo.jsx'

function HaechiMessage({ message, onNavigate }) {
  const { t } = useLanguage()
  const answer = message.text.normalize('NFC').toLowerCase()
  const mentioned = []
  const alternatives = []
  for (const place of message.places ?? []) {
    const name = placeName(place, t)
    const inAnswer = [name, place.name, place.name_en].some((value) =>
      value?.trim() && answer.includes(value.trim().normalize('NFC').toLowerCase()))
    const group = inAnswer ? mentioned : alternatives
    group.push({ place, name })
  }
  const groups = [
    { title: t('답변에 나온 장소', 'Places mentioned in the answer'), cards: mentioned },
    { title: t('다른 추천 장소', 'Other suggested places'), cards: alternatives },
  ]

  return (
    <div className="haechi-turn" data-mine={message.mine || undefined}>
      <div className="haechi-bubble">{message.text}</div>
      {groups.filter(({ cards }) => cards.length > 0).map(({ title, cards }) => (
        <div className="haechi-place-group" role="group" aria-label={title} key={title}>
          <p>{title}</p>
          {cards.map(({ place, name }) => (
            <button
              key={place.place_id}
              type="button"
              className="haechi-result"
              onClick={() => onNavigate(`/places/${place.place_id}`)}
            >
              {place.thumbnail_url && <Photo src={place.thumbnail_url} />}
              <span className="haechi-result-copy">
                <span>
                  <strong>{name}</strong>
                  {place.walk_minutes != null && (
                    <small>{t(`도보 ${place.walk_minutes}분`, `${place.walk_minutes} min walk`)}</small>
                  )}
                </span>
                <Icon name="arrow" />
              </span>
            </button>
          ))}
        </div>
      ))}
      {message.action && (
        <button type="button" className="haechi-result" onClick={() => onNavigate(message.action.path)}>
          <span className="haechi-result-copy">
            <strong>{message.action.label}</strong>
            <Icon name="arrow" />
          </span>
        </button>
      )}
    </div>
  )
}

export default function HaechiPanel({ chat, onClose }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { greeting, questions, messages, busy, ask } = chat
  const place = useMatch('/places/:placeId')
  const { coords } = useCurrentPosition()
  const [draft, setDraft] = useState('')
  const dialog = useRef(null)
  const layout = useRef(null)
  const header = useRef(null)
  const log = useRef(null)
  const promptDrag = useRef(null)
  const promptRows = []
  for (let start = 0; start < questions.length; start += 3) {
    promptRows.push(questions.slice(start, start + 3))
  }

  function startPromptDrag(event) {
    promptDrag.current = null
    const strip = event.currentTarget
    if (event.pointerType !== 'mouse' || event.button !== 0 || strip.scrollWidth <= strip.clientWidth) return
    promptDrag.current = { id: event.pointerId, x: event.clientX, left: strip.scrollLeft, moved: false }
  }

  function movePrompts(event) {
    const drag = promptDrag.current
    if (!drag || drag.id !== event.pointerId || !(event.buttons & 1)) return
    const distance = event.clientX - drag.x
    if (!drag.moved && Math.abs(distance) < 5) return
    const strip = event.currentTarget
    if (!drag.moved) strip.setPointerCapture(event.pointerId)
    drag.moved = true
    strip.scrollLeft = drag.left - distance
    event.preventDefault()
  }

  useLayoutEffect(() => {
    const element = dialog.current
    const viewport = window.visualViewport
    function fitViewport() {
      if (!viewport) return
      element.style.setProperty('--haechi-viewport-height', `${viewport.height}px`)
      element.style.setProperty('--haechi-viewport-top', `${viewport.offsetTop}px`)
    }

    fitViewport()
    viewport?.addEventListener('resize', fitViewport)
    viewport?.addEventListener('scroll', fitViewport)
    element.showModal()
    const chatHeader = header.current
    function fitHeader() {
      element.style.setProperty('--haechi-header-height', `${chatHeader.getBoundingClientRect().height}px`)
    }

    fitHeader()
    const headerObserver = new ResizeObserver(fitHeader)
    headerObserver.observe(chatHeader)
    layout.current.focus({ preventScroll: true })
    return () => {
      headerObserver.disconnect()
      viewport?.removeEventListener('resize', fitViewport)
      viewport?.removeEventListener('scroll', fitViewport)
      element.close()
    }
  }, [])

  useLayoutEffect(() => {
    const output = log.current
    output.scrollTop = messages.length || busy ? output.scrollHeight : 0
  }, [messages, busy])

  function dismiss(next) {
    if (!dialog.current.open) return
    dialog.current.close()
    next()
  }

  function send(value, questionId) {
    const message = value.trim()
    if (!message || busy) return
    setDraft('')
    ask(message, {
      question_id: questionId,
      place_id: Number(place?.params.placeId) || undefined,
      lat: coords?.lat,
      lng: coords?.lng,
    })
  }

  function go(path) {
    dismiss(() => navigate(path, { replace: true }))
  }

  return (
    <dialog
      ref={dialog}
      id="haechiPanel"
      className="haechi-dialog"
      aria-labelledby="haechiPanelTitle"
      onCancel={(event) => {
        event.preventDefault()
        dismiss(onClose)
      }}
    >
      <div ref={layout} className="haechi-layout" tabIndex={-1}>
        <header ref={header} className="haechi-header">
          <button
            className="haechi-back"
            type="button"
            aria-label={t('이전 화면', 'Back')}
            onClick={() => dismiss(onClose)}
          >
            <Icon name="back" />
          </button>
          <div className="haechi-identity">
            <img
              src="/assets/haechi-reading.webp"
              alt={t('상소문을 읽는 도승지 해치', 'Haechi reading a scroll')}
            />
            <div>
              <h2 id="haechiPanelTitle">{t('도승지 해치', 'Haechi assistant')}</h2>
              <span className="haechi-status" data-working={busy || undefined} role="status">
                {busy ? t('해치 업무 중', 'Haechi is working') : t('서울·수원 여행 가이드', 'Seoul & Suwon travel guide')}
              </span>
            </div>
          </div>
        </header>

        <div ref={log} className="haechi-log" role="log" aria-label={t('해치와의 대화', 'Conversation with Haechi')}>
          <HaechiMessage message={{ text: greeting }} onNavigate={go} />
          {messages.map((message, index) => (
            <HaechiMessage key={index} message={message} onNavigate={go} />
          ))}
          {busy && <div className="haechi-typing" aria-hidden="true"><span /><span /><span /></div>}
        </div>

        <div
          className="haechi-prompts"
          role="group"
          aria-label={t('추천 질문', 'Suggested questions')}
          onPointerDown={startPromptDrag}
          onPointerMove={movePrompts}
          onPointerCancel={() => { promptDrag.current = null }}
          onClickCapture={(event) => {
            if (!promptDrag.current?.moved || event.detail === 0) return
            promptDrag.current = null
            event.stopPropagation()
          }}
        >
          {promptRows.map((row) => (
            <div className="haechi-prompt-row" key={row[0].question_id}>
              {row.map((question) => (
                <button
                  key={question.question_id}
                  type="button"
                  disabled={busy}
                  onClick={() => send(question.text, question.question_id)}
                >
                  {question.text}
                </button>
              ))}
            </div>
          ))}
        </div>

        <form
          className="haechi-form"
          onSubmit={(event) => {
            event.preventDefault()
            send(draft)
          }}
        >
          <input
            type="text"
            value={draft}
            enterKeyHint="send"
            maxLength={HAECHI_MESSAGE_LIMIT}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t('해치에게 물어보세요', 'Ask Haechi')}
            aria-label={t('메시지 입력', 'Message')}
          />
          <button type="submit" aria-label={t('전송', 'Send')} disabled={busy || !draft.trim()}>
            <Icon name="arrow" />
          </button>
        </form>
      </div>
    </dialog>
  )
}
