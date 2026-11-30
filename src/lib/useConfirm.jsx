/**
 * 브라우저 기본 confirm 창을 대신하는 앱 확인 창.
 *
 *   const [confirm, confirmDialog] = useConfirm()
 *   if (!(await confirm({ title: '일정을 삭제할까요?', message: '되돌릴 수 없어요.', confirmText: '삭제', danger: true }))) return
 *   ...
 *   return <>{...화면}{confirmDialog}</>   // 화면 어딘가에 confirmDialog 를 꼭 넣는다
 *
 * 옵션: title, message(아래 설명), confirmText, cancelText, danger(빨간 확인 버튼)
 */
import { useCallback, useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog.jsx'

export default function useConfirm() {
  const [request, setRequest] = useState(null) // { options, resolve }

  const confirm = useCallback((options) => new Promise((resolve) => setRequest({ options, resolve })), [])

  const dialog = request ? (
    <ConfirmDialog
      {...request.options}
      onDone={(ok) => {
        request.resolve(ok)
        setRequest(null)
      }}
    />
  ) : null

  return [confirm, dialog]
}
