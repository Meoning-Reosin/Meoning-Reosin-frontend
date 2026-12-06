/**
 * 전체 공개 코스 (주소: /community). 찜 수가 많은 순, 같으면 최근에 공개한 순으로 표시한다.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listPublicCourses } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import PublicCourseCard from '../components/PublicCourseCard.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import useListBookmarks from '../lib/useListBookmarks.js'

export default function PublicCourses() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [state, setState] = useState({ key: null, items: [], error: null })
  const { items, updateBookmark } = useListBookmarks(state.key === lang ? state.items : null, 'courses')

  useEffect(() => {
    let cancelled = false
    listPublicCourses({ size: 100 })
      .then((data) => !cancelled && setState({ key: lang, items: data.items ?? [], error: null }))
      .catch((error) => !cancelled && setState({ key: lang, items: [], error }))
    return () => {
      cancelled = true
    }
  }, [lang])

  const ready = state.key === lang
  let body
  if (!ready) body = <p className="small">{t('불러오는 중…', 'Loading…')}</p>
  else if (state.error) body = <p>{t('목록을 불러오지 못했어요.', 'Could not load the list.')}</p>
  else if (!state.items.length)
    body = (
      <>
        <p>{t('아직 공개된 코스가 없어요. 내 일정을 공개해 첫 코스를 올려 보세요.', 'No public walks yet. Publish one of your walks to be the first.')}</p>
        <button className="outline" onClick={() => navigate('/itineraries')}>
          {t('내 일정 보기', 'My walks')}
        </button>
      </>
    )
  else
    body = (
      <div className="sw-community-grid">
        {items.map((course, index) => (
          <PublicCourseCard
            key={course.course_id}
            course={{ ...course, is_mine: user != null && course.author.user_id === user.id }}
            rank={index + 1}
            next="/community"
            onBookmarkChange={updateBookmark}
          />
        ))}
      </div>
    )

  return (
    <>
      <Header title={t('전체 공개 코스', 'Public walks')} />
      <main className="pad bottomspace">
        <h1>{t('전체 공개 코스', 'Public walks')}</h1>
        <p className="small">{t('이용자가 공개한 여행 코스를 둘러보세요.', 'Explore walks published by the community.')}</p>
        {body}
      </main>
    </>
  )
}
