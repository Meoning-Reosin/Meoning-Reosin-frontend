import { useLayoutEffect, useRef, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { local } from '../lib/storage.js'
import Icon from './icons.jsx'

const POSITION_KEY = 'haechi_position'
const DRAG_THRESHOLD = 7

function savedPosition() {
  const saved = local.get(POSITION_KEY, null)
  return Number.isFinite(saved?.x) && Number.isFinite(saved?.y) ? saved : null
}

function limitPosition(button, position, dragging = false) {
  const app = button.closest('#app')
  const tabBar = app.querySelector('.sw-tabs')
  const bottom = dragging ? 0 : (tabBar?.offsetHeight || 64)
  return {
    x: Math.max(6, Math.min(app.clientWidth - button.offsetWidth - 6, position.x)),
    y: Math.max(8, Math.min(window.innerHeight - bottom - button.offsetHeight, position.y)),
  }
}

export default function HaechiLauncher({ open, onOpen, onHide }) {
  const { t } = useLanguage()
  const button = useRef(null)
  const hideTarget = useRef(null)
  const gesture = useRef(null)
  const ignoreClick = useRef(false)
  const [position, setPosition] = useState(savedPosition)
  const [dragState, setDragState] = useState(null)

  useLayoutEffect(() => {
    const element = button.current
    function resize() {
      setPosition((current) => {
        if (!current || gesture.current) return current
        const next = limitPosition(element, current)
        return next.x === current.x && next.y === current.y ? current : next
      })
    }

    const observer = new ResizeObserver(resize)
    observer.observe(element.closest('#app'))
    observer.observe(element)
    window.addEventListener('resize', resize)
    resize()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0) return
    const element = event.currentTarget
    const bounds = element.getBoundingClientRect()
    const appLeft = element.closest('#app').getBoundingClientRect().left
    ignoreClick.current = false
    gesture.current = {
      pointer: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      left: bounds.left - appLeft,
      top: bounds.top,
      appLeft,
      previous: position,
    }
    element.setPointerCapture(event.pointerId)
  }

  function moveDrag(event) {
    const drag = gesture.current
    if (!drag || drag.pointer !== event.pointerId) return
    const dx = event.clientX - drag.pointerX
    const dy = event.clientY - drag.pointerY
    if (!drag.position && Math.hypot(dx, dy) < DRAG_THRESHOLD) return

    const element = event.currentTarget
    const next = limitPosition(element, { x: drag.left + dx, y: drag.top + dy }, true)
    const target = hideTarget.current.getBoundingClientRect()
    const centerX = drag.appLeft + next.x + element.offsetWidth / 2
    const centerY = next.y + element.offsetHeight / 2
    drag.overTarget = centerX >= target.left && centerX <= target.right
      && centerY >= target.top && centerY <= target.bottom
    drag.position = next
    setPosition(next)
    setDragState(drag.overTarget ? 'target' : 'moving')
  }

  function endDrag(event) {
    const drag = gesture.current
    if (!drag || drag.pointer !== event.pointerId) return
    gesture.current = null
    if (!drag.position) return

    ignoreClick.current = true
    setDragState(null)
    if (event.type !== 'pointerup') {
      setPosition(drag.previous)
    } else if (drag.overTarget) {
      onHide()
    } else {
      const next = limitPosition(event.currentTarget, drag.position)
      local.set(POSITION_KEY, next)
      setPosition(next)
    }
  }

  function openChat(event) {
    if (!ignoreClick.current || event.detail === 0) onOpen()
    ignoreClick.current = false
  }

  return (
    <>
      <button
        ref={button}
        id="haechi"
        className="haechi-launcher"
        type="button"
        aria-label={t('AI 비서 열기', 'Open AI assistant')}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-positioned={Boolean(position) || undefined}
        data-dragging={Boolean(dragState) || undefined}
        style={position && { '--haechi-x': `${position.x}px`, '--haechi-y': `${position.y}px` }}
        onClick={openChat}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <span className="haechi-portrait">
          <img src="/assets/haechi-launcher.webp" alt="" draggable={false} />
        </span>
        <span className="haechi-label">{t('AI 비서', 'AI assistant')}</span>
      </button>
      <div ref={hideTarget} className="haechi-hide-target" data-drag={dragState} aria-hidden="true">
        <Icon name="close" />
      </div>
    </>
  )
}
