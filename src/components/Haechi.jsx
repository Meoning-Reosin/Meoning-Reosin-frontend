/** 공통 해치봇 진입점과 대화 상태를 관리한다. */
import { useLocation } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { setHaechiVisible, useHaechiVisible } from '../lib/haechi.js'
import notify from '../lib/notify.js'
import useHaechiChat from '../lib/useHaechiChat.js'
import HaechiLauncher from './HaechiLauncher.jsx'
import HaechiPanel from './HaechiPanel.jsx'

const HIDDEN_ON = [
  '/opening', '/language', '/location', '/privacy-consent',
  '/login', '/login/done', '/login/reset', '/signup', '/signup/email',
]

export default function Haechi({ open, onOpen, onClose }) {
  const { pathname } = useLocation()
  const { t } = useLanguage()
  const visible = useHaechiVisible()
  const available = !HIDDEN_ON.includes(pathname)
  const chat = useHaechiChat(available && open)

  if (!available) return null

  function hide() {
    setHaechiVisible(false)
    if (open) onClose()
    notify(t(
      '해치를 숨겼어요. 마이페이지의 서비스 설정에서 다시 표시할 수 있어요.',
      'Haechi is hidden. You can show it again in Settings from My Page.',
    ))
  }

  return (
    <>
      {visible && <HaechiLauncher open={open} onOpen={onOpen} onHide={hide} />}
      {open && <HaechiPanel chat={chat} onClose={onClose} onHide={hide} />}
    </>
  )
}
