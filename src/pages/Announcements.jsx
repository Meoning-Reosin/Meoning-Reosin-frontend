import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import { ANNOUNCEMENTS } from '../data/announcements.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import '../styles/announcements.css'

const LIST_PATH = '/announcements'

function PublishedDate({ publishedAt }) {
  const date = publishedAt.slice(0, 10)
  return <time dateTime={publishedAt}>{date.replaceAll('-', '.')}</time>
}

export default function Announcements() {
  const { noticeId } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const { t } = useLanguage()
  const pageTitle = t('공지사항', 'Announcements')
  const notice = ANNOUNCEMENTS.find(({ id }) => id === noticeId)

  function returnToList() {
    if (state?.appParent === LIST_PATH) {
      navigate(-1)
      return
    }
    navigate(LIST_PATH, { replace: true, state: { appParent: '/' } })
  }

  return (
    <>
      <Header title={pageTitle} menu bell={false} onBack={noticeId ? returnToList : undefined} />
      <section className="announcements-page bottomspace" aria-label={pageTitle}>
        {!noticeId ? (
          <ul className="announcement-list">
            {ANNOUNCEMENTS.map(({ id, title, publishedAt }) => (
              <li key={id}>
                <Link className="announcement-row" to={`${LIST_PATH}/${id}`} state={{ appParent: LIST_PATH }}>
                  <span className="announcement-row-text">
                    <span className="announcement-row-title" lang="ko">{title}</span>
                    <PublishedDate publishedAt={publishedAt} />
                  </span>
                  <Icon name="chevron" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="announcement-detail">
            {notice ? (
              <article lang="ko">
                <header className="announcement-heading">
                  <h1>{notice.title}</h1>
                  <PublishedDate publishedAt={notice.publishedAt} />
                </header>
                <div className="announcement-copy">
                  <p className="announcement-greeting">안녕하세요, Walk Creator Crew 팀 입니다.</p>
                  {notice.content}
                </div>
              </article>
            ) : (
              <h1>{t('공지사항을 찾을 수 없어요.', 'Announcement not found.')}</h1>
            )}
            <button className="announcement-return" type="button" onClick={returnToList}>
              {t('목록으로', 'Back to announcements')}
            </button>
          </div>
        )}
      </section>
    </>
  )
}
