import { useRef, useState } from 'react'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import useConfirm from '../lib/useConfirm.jsx'
import '../styles/inquiries.css'

const TYPES = {
  place: ['장소·해설', 'Places and guides'],
  photo: ['사진으로 장소 찾기', 'Place recognition'],
  itinerary: ['일정·공유', 'Itineraries and sharing'],
  other: ['계정·기타', 'Account and other'],
}
const SAMPLES = [
  {
    id: 1, type: 'itinerary', date: '2026-12-07',
    title: ['일정 초대 링크가 열리지 않아요', 'My itinerary invite link does not open'],
    question: ['친구에게 내 일정 초대 링크를 보냈는데 링크를 누르면 홈이 열려요. 새 링크를 보내야 하나요?', 'I shared an itinerary invite with a friend, but it opens the home screen. Should I send a new link?'],
  },
  {
    id: 2, type: 'photo', date: '2026-12-06',
    title: ['사진을 찍었는데 장소를 찾지 못했어요', 'The app could not recognize my photo'],
    question: ['혜화문 앞에서 사진을 찍었는데 장소를 찾을 수 없다는 화면이 나왔어요. 해설을 어디서 볼 수 있나요?', 'I took a photo at Hyehwamun Gate, but the app did not recognize the place. Where can I find its guide?'],
    answer: ['인식 실패 화면의 내 근처 장소에서 혜화문을 선택하거나, 관광지 탭에서 혜화문을 검색해 장소 상세의 해설 탭을 열어주세요.', 'Select Hyehwamun Gate from the nearby places on the recognition screen, or search for it in Places and open its Guide tab.'],
  },
]
const FILE_LIMIT = 3
const MAX_FILE_BYTES = 5 * 1024 * 1024
const MAX_MESSAGE_LENGTH = 4000
const DATE_FORMAT = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' })

function InquiryStatus({ answered }) {
  const { t } = useLanguage()
  return <span className="inquiry-status" data-answered={answered}>
    {answered ? t('답변 완료', 'Answered') : t('답변 대기', 'Pending')}
  </span>
}

function InquiryDate({ date }) {
  const { t } = useLanguage()
  return <time className="small" dateTime={date}>{t('문의일', 'Sent')} {date.replaceAll('-', '.')}</time>
}

function InquiryForm({ item, onSave }) {
  const { t } = useLanguage()
  const [type, setType] = useState(item?.type ?? '')
  const [question, setQuestion] = useState(item ? t(...item.question) : '')
  const [files, setFiles] = useState(item?.files ?? [])
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  function addFiles(event) {
    const next = [...files, ...event.target.files]
    event.target.value = ''
    if (next.length > FILE_LIMIT || next.some((file) => !['image/jpeg', 'image/png'].includes(file.type) || file.size >= MAX_FILE_BYTES)) {
      setError(t('5MB 미만의 JPG 또는 PNG 사진을 최대 3장까지 선택해 주세요.', 'Select up to three JPG or PNG photos under 5 MB each.'))
      return
    }
    setError('')
    setFiles(next)
  }

  function submit(event) {
    event.preventDefault()
    const message = question.trim()
    if (!message) {
      setError(t('문의 내용을 입력해 주세요.', 'Enter your message.'))
      return
    }
    const heading = message.replace(/\s+/g, ' ').slice(0, 45)
    onSave({
      ...item,
      type,
      title: item && message === t(...item.question) ? item.title : [heading, heading],
      question: item && message === t(...item.question) ? item.question : [message, message],
      files,
    })
  }

  return (
    <form className="inquiry-form" onSubmit={submit}>
      <p className="inquiry-note">{t('문의를 남겨주시면 접수 후 72시간 이내에 답변드려요.', 'We respond within 72 hours of receiving your inquiry.')}</p>
      <label htmlFor="inquiry-type">{t('문의 유형', 'Inquiry type')}</label>
      <select id="inquiry-type" value={type} onChange={(event) => setType(event.target.value)} required>
        <option value="">{t('문의 유형을 선택해 주세요', 'Select an inquiry type')}</option>
        {Object.entries(TYPES).map(([key, title]) => <option key={key} value={key}>{t(...title)}</option>)}
      </select>
      <label htmlFor="inquiry-question">{t('문의 내용', 'Message')}</label>
      <textarea id="inquiry-question" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={MAX_MESSAGE_LENGTH} required />
      <p className="inquiry-counter small">{question.length} / {MAX_MESSAGE_LENGTH}</p>
      <fieldset>
        <legend>{t('사진 첨부', 'Attach photos')} <span className="small">{t('(선택)', '(optional)')}</span></legend>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png" multiple hidden onChange={addFiles} />
        <div className="inquiry-attachments">
          {files.map((file, index) => (
            <button key={index} type="button" aria-label={t(`${file.name} 제거`, `Remove ${file.name}`)}
              onClick={() => { setFiles(files.filter((_, fileIndex) => index !== fileIndex)); setError('') }}>
              <span>{file.name}</span><Icon name="close" />
            </button>
          ))}
          {files.length < FILE_LIMIT && (
            <button type="button" aria-label={t('사진 선택', 'Choose photos')} onClick={() => inputRef.current.click()}><Icon name="cam" /></button>
          )}
        </div>
        <p className="small">{t('5MB 미만의 JPG 또는 PNG 사진을 최대 3장까지 첨부할 수 있어요.', 'Attach up to three JPG or PNG photos under 5 MB each.')}</p>
      </fieldset>
      {error && <p role="alert" className="inquiry-error">{error}</p>}
      <button className="primary" type="submit">{item ? t('수정 완료', 'Save changes') : t('시연 문의 등록', 'Add demo inquiry')}</button>
      <p className="inquiry-disclaimer small">{t('시연 화면이며 문의는 실제로 접수되지 않아요.', 'This is a demo. Inquiries are not submitted.')}</p>
    </form>
  )
}

export default function SupportInquiry() {
  const { t } = useLanguage()
  const [items, setItems] = useState(SAMPLES)
  const [view, setView] = useState({ screen: 'list' })
  const [confirm, dialog] = useConfirm()
  const nextId = useRef(3)
  const item = items.find(({ id }) => id === view.id)
  const isDetail = view.screen === 'detail'
  const isForm = view.screen === 'form'

  function show(screen, id) {
    setView({ screen, id })
    window.scrollTo(0, 0)
  }

  function save(values) {
    if (item) {
      if (item.answer) return
      setItems((current) => current.map((entry) => entry.id === item.id ? values : entry))
      show('detail', item.id)
    } else {
      const id = nextId.current++
      setItems((current) => [{ ...values, id, date: DATE_FORMAT.format(new Date()) }, ...current])
      show('list')
    }
  }

  async function remove() {
    if (!item || !(await confirm({ title: t('이 문의를 삭제할까요?', 'Delete this inquiry?'), danger: true, confirmText: t('삭제', 'Delete') }))) return
    setItems((current) => current.filter(({ id }) => id !== item.id))
    show('list')
  }

  const title = isDetail ? t('문의 상세', 'Inquiry details')
    : isForm && item ? t('문의 수정', 'Edit inquiry') : t('1:1 문의', '1:1 inquiry')

  return (
    <>
      <Header title={title} menu bell={false} onBack={view.screen === 'list' ? undefined : () => {
        if (isForm && item) show('detail', item.id)
        else show('list')
      }} />
      <main className="pad bottomspace inquiry-page" aria-label={title}>
        {isForm ? <InquiryForm item={item} onSave={save} /> : isDetail && item ? (
          <article>
            <div className="inquiry-detail-meta">
              <InquiryDate date={item.date} />
              <InquiryStatus answered={Boolean(item.answer)} />
              <div className="inquiry-actions">
                <button type="button" disabled={Boolean(item.answer)} onClick={() => show('form', item.id)}>{t('수정', 'Edit')}</button>
                <button type="button" onClick={remove}>{t('삭제', 'Delete')}</button>
              </div>
            </div>
            <h1>{t(...item.title)}</h1>
            <section className="inquiry-thread">
              <strong aria-hidden="true">Q.</strong>
              <div>
                <h2>{t('내 문의', 'My inquiry')}</h2>
                <p className="small">{t(...TYPES[item.type])}</p>
                <p>{t(...item.question)}</p>
                {item.files?.length > 0 && <ul className="small">{item.files.map((file, index) => <li key={index}>{file.name}</li>)}</ul>}
              </div>
            </section>
            <section className="inquiry-thread">
              <strong aria-hidden="true">A.</strong>
              <div>
                <h2>{t('Walk Creator Crew 답변', 'Walk Creator Crew response')}</h2>
                <p>{item.answer
                  ? t(`안녕하세요, Walk Creator Crew 팀 입니다.\n${item.answer[0]}\n감사합니다.`, `Hello, this is the Walk Creator Crew team.\n${item.answer[1]}\nThank you.`)
                  : t('아직 등록된 답변이 없어요.', 'There is no reply yet.')}</p>
              </div>
            </section>
          </article>
        ) : (
          <>
            <p className="inquiry-note">{t('문의를 남겨주시면 접수 후 72시간 이내에 답변드려요.', 'We respond within 72 hours of receiving your inquiry.')}</p>
            {items.length ? <ul className="inquiry-list">
              {items.map((entry) => <li key={entry.id}>
                <button type="button" onClick={() => show('detail', entry.id)}>
                  <span className="inquiry-list-copy">
                    <small>{t(...TYPES[entry.type])}</small>
                    <strong>{t(...entry.title)}</strong>
                    <InquiryDate date={entry.date} />
                  </span>
                  <InquiryStatus answered={Boolean(entry.answer)} />
                </button>
              </li>)}
            </ul> : <p>{t('등록된 문의가 없어요.', 'There are no inquiries yet.')}</p>}
            <button className="primary" type="button" onClick={() => show('form')}>{t('1:1 문의하기', 'New inquiry')}</button>
            <p className="inquiry-disclaimer small">{t('시연 화면이며 문의는 실제로 접수되지 않아요.', 'This is a demo. Inquiries are not submitted.')}</p>
          </>
        )}
      </main>
      {dialog}
    </>
  )
}
