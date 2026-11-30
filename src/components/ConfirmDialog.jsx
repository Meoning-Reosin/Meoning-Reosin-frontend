/**
 * 예/아니요를 묻는 창 (브라우저 기본 confirm 창 대신). 직접 쓰지 않고 lib/useConfirm.jsx 로 띄운다.
 *
 * - 확인 버튼에 포커스가 가지 않고 '취소'에 먼저 간다. 실수로 Enter를 눌러도 지워지지 않게.
 * - danger 면 확인 버튼을 빨간색(--seal)으로 보여 준다 (삭제·나가기처럼 되돌릴 수 없는 일).
 * - 취소·Esc·바깥 누르기는 false, 확인은 true 를 onDone 으로 넘긴다.
 */
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function ConfirmDialog({ title, message, confirmText, cancelText, danger = false, onDone }) {
  const { t } = useLanguage()
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)

  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal()
    cancelRef.current?.focus()
  }, [])

  return createPortal(
    <dialog
      ref={dialogRef}
      className="walk-dialog sw-confirm-dialog"
      aria-labelledby="confirmTitle"
      aria-describedby={message ? 'confirmMessage' : undefined}
      onCancel={(event) => {
        event.preventDefault() // Esc: 브라우저가 닫기 전에 우리가 정리한다
        onDone(false)
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onDone(false) // 창 바깥(어두운 배경) 누르기
      }}
    >
      <h2 id="confirmTitle">{title}</h2>
      {message && (
        <p id="confirmMessage" className="small">
          {message}
        </p>
      )}
      <button type="button" className={danger ? 'primary danger' : 'primary'} onClick={() => onDone(true)}>
        {confirmText || t('확인', 'OK')}
      </button>
      <button ref={cancelRef} type="button" className="outline" onClick={() => onDone(false)}>
        {cancelText || t('취소', 'Cancel')}
      </button>
    </dialog>,
    document.body,
  )
}
