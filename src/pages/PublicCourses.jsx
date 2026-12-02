/**
 * S22 전체 공개 코스 (주소: /community) · S21-A 내가 찜한 공개 코스 (주소: /favorites/walks)
 * 같은 카드 모양이라 한 화면에서 saved 값으로 나눈다.
 * - 전체: GET /public-courses (찜 수가 많은 순, 같으면 최근에 공개한 순). 순위 번호를 붙인다. 비회원도 볼 수 있다.
 * - 찜한 코스: GET /bookmarks/courses (로그인 필요). 찜을 풀면 목록에서 바로 뺀다.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listBookmarkedCourses, listPublicCourses } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import PublicCourseCard from '../components/PublicCourseCard.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function PublicCourses({ saved = false }) {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const { user, loading, requireLogin } = useAuth()
  const [state, setState] = useState({ key: null, items: [], error: null })
  const here = saved ? '/favorites/walks' : '/community'
  // user?.id: 로그인·로그아웃하면 찜 여부를 다시 받는다.
  const key = `${saved}|${user?.id}|${lang}`
  const needsLogin = saved && !user

  useEffect(() => {
    if (loading || needsLogin) return
    let cancelled = false
    const load = saved ? listBookmarkedCourses : listPublicCourses
    load({ size: 100 })
      .then((data) => !cancelled && setState({ key, items: data.items ?? [], error: null }))
      .catch((error) => !cancelled && setState({ key, items: [], error }))
    return () => {
      cancelled = true
    }
  }, [saved, loading, needsLogin, key])

  const ready = state.key === key
  const dropFromList = (courseId) =>
    setState((prev) => ({ ...prev, items: prev.items.filter((c) => c.course_id !== courseId) }))

  let body
  if (loading) body = <p className="small">{t('불러오는 중…', 'Loading…')}</p>
  else if (needsLogin)
    body = (
      <button className="outline" onClick={() => requireLogin(here)}>
        {t('로그인하고 내 찜 보기', 'Sign in to see your saves')}
      </button>
    )
  else if (!ready) body = <p className="small">{t('불러오는 중…', 'Loading…')}</p>
  else if (state.error) body = <p>{t('목록을 불러오지 못했어요.', 'Could not load the list.')}</p>
  else if (!state.items.length)
    body = saved ? (
      <p>{t('아직 찜한 코스가 없어요.', 'No saved walks yet.')}</p>
    ) : (
      <>
        <p>{t('아직 공개된 코스가 없어요. 내 일정을 공개해 첫 코스를 올려 보세요.', 'No public walks yet. Publish one of your walks to be the first.')}</p>
        <button className="outline" onClick={() => navigate('/itineraries')}>
          {t('내 여행 일정 보기', 'My walks')}
        </button>
      </>
    )
  else
    body = (
      <div className="sw-community-grid">
        {state.items.map((course, index) => (
          <PublicCourseCard
            key={course.course_id}
            course={course}
            rank={saved ? undefined : index + 1}
            next={here}
            onUnsaved={saved ? dropFromList : undefined}
          />
        ))}
      </div>
    )

  return (
    <>
      <Header title={saved ? t('찜한 여행 코스', 'Saved walks') : t('전체 공개 코스', 'Public walks')} />
      <main className="pad bottomspace">
        <h1>{saved ? t('찜한 여행 코스', 'Saved walks') : t('전체 공개 코스', 'Public walks')}</h1>
        {!saved && <p className="small">{t('이용자가 공개한 여행 코스를 둘러보세요.', 'Explore walks published by the community.')}</p>}
        {body}
      </main>
    </>
  )
}
