/**
 * 브라우저 기본 prompt 창을 대신하는 앱 입력 창.
 *
 *   const [askText, textDialog] = useTextPrompt()
 *   const title = await askText({ title: '새 일정', label: '일정 이름', value: '서울 산책', max: 50 })
 *   if (title === null) return   // 취소
 *   ...
 *   return <>{...화면}{textDialog}</>   // 화면 어딘가에 textDialog 를 꼭 넣는다
 *
 * save를 넘기면 성공 시 반환값을 돌려주고, 실패 시 입력값과 창을 보존한다.
 */
import { useCallback, useState } from 'react'
import TextPromptDialog from '../components/TextPromptDialog.jsx'

export default function useTextPrompt() {
  const [request, setRequest] = useState(null) // { options, resolve }

  const askText = useCallback((options) => new Promise((resolve) => setRequest({ options, resolve })), [])

  const dialog = request ? (
    <TextPromptDialog
      {...request.options}
      onDone={(value) => {
        request.resolve(value)
        setRequest(null)
      }}
    />
  ) : null

  return [askText, dialog]
}
