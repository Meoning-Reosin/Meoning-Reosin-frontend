/**
 * 글자 한 줄을 입력받는 창 (브라우저 기본 prompt 창 대신). 직접 쓰지 않고 lib/useTextPrompt.jsx 로 띄운다.
 *
 * - 처음 값이 선택된 채로 열려서 바로 고쳐 쓸 수 있다.
 * - 앞뒤 띄어쓰기를 지운 길이가 min~max 가 아니면 창 안에 안내를 보여 주고 닫지 않는다. min=0 이면 빈칸도 됨(지우기).
 * - 취소·Esc 는 null, 확인은 다듬은 글자를 onDone 으로 넘긴다.
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function TextPromptDialog({ title, label, value = '', min = 1, max = 50, confirmText, hint, save, onDone }) {
  const { t } = useLanguage()
  const dialogRef = useRef(null)
  const inputRef = useRef(null)
  const [text, setText] = useState(value)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal()
    inputRef.current?.select()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const trimmed = text.trim()
    if (trimmed.length < min || trimmed.length > max) {
      setError(
        min === 0
          ? t(`${max}자까지 입력할 수 있어요.`, `Up to ${max} characters.`)
          : min > 1
            ? t(`${min}~${max}자로 입력해 주세요.`, `Use ${min}–${max} characters.`)
            : t(`1~${max}자로 입력해 주세요.`, `Use 1–${max} characters.`),
      )
      inputRef.current?.focus()
      return
    }
    if (!save) {
      onDone(trimmed)
      return
    }
    setError('')
    setSaving(true)
    try {
      const result = await save(trimmed)
      onDone(result)
    } catch (reason) {
      setError(reason?.message || t('저장하지 못했어요. 다시 시도해 주세요.', 'Could not save. Try again.'))
      setSaving(false)
      inputRef.current?.focus()
    }
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className="walk-dialog sw-text-dialog"
      aria-labelledby="textPromptTitle"
      onCancel={(event) => {
        event.preventDefault() // Esc: 브라우저가 닫기 전에 우리가 정리한다
        if (!saving) onDone(null)
      }}
    >
      <form onSubmit={submit} noValidate aria-busy={saving}>
        <h2 id="textPromptTitle">{title}</h2>
        <label className="small" htmlFor="textPromptInput">
          {label}
        </label>
        <input
          ref={inputRef}
          id="textPromptInput"
          className="search"
          value={text}
          maxLength={max}
          readOnly={saving}
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby="textPromptHelp"
          onChange={(event) => {
            setText(event.target.value)
            setError('')
          }}
        />
        <p id="textPromptHelp" className="small" role={error ? 'alert' : undefined} style={error ? { color: 'var(--seal)' } : undefined}>
          {error || hint || `${text.trim().length} / ${max}`}
        </p>
        <button type="submit" className="primary" disabled={saving}>
          {saving ? t('저장 중…', 'Saving…') : confirmText || t('확인', 'OK')}
        </button>
        <button type="button" className="outline" disabled={saving} onClick={() => onDone(null)}>
          {t('취소', 'Cancel')}
        </button>
      </form>
    </dialog>,
    document.body,
  )
}
