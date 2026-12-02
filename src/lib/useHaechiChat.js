import { useEffect, useRef, useState } from 'react'
import { askChatbot, getChatQuestions } from '../api/chatbot.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export const HAECHI_MESSAGE_LIMIT = 500

/** 앱에 머무는 동안 대화와 진행 중인 응답을 유지한다. */
export default function useHaechiChat(open) {
  const { lang, t } = useLanguage()
  const [prompts, setPrompts] = useState(null)
  const [messages, setMessages] = useState([])
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    getChatQuestions()
      .then((data) => {
        if (!cancelled) setPrompts({ ...data, lang })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [lang, open])

  async function ask(message, context) {
    if (sending.current) return
    sending.current = true
    setMessages((previous) => [...previous, { mine: true, text: message }])
    setBusy(true)

    try {
      const reply = await askChatbot({ message, ...context })
      setMessages((previous) => [...previous, {
        text: reply.answer,
        places: reply.related_places,
        action: reply.action,
      }])
    } catch {
      const text = t(
        '소인이 잠시 답을 올리지 못했사옵니다. 다시 여쭈어 주시옵소서.',
        'Sorry, I could not answer just now. Please try again.',
      )
      setMessages((previous) => [...previous, { text }])
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  const currentPrompts = prompts?.lang === lang ? prompts : null
  const greeting = currentPrompts?.greeting || t(
    '안녕하세요, 도승지 해치예요. 지금 어디를 걷고 싶으세요? 서울과 수원에서 이야기가 있는 장소를 찾아드릴게요.',
    'Hello, I’m Haechi. Where would you like to walk? I can help you discover places with stories in Seoul and Suwon.',
  )

  return { greeting, questions: currentPrompts?.items ?? [], messages, busy, ask }
}
