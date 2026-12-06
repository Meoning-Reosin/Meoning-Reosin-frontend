import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { listCourseFeed } from '../api/courseFeed.js'
import { useAuth } from '../auth/AuthContext.jsx'
import CourseFeedMeta, { CourseFeedLink } from '../components/CourseFeedMeta.jsx'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { COURSE_SORTS, COURSE_TYPES } from '../lib/courseCatalog.js'

const PAGE_SIZE = 20
function positiveInteger(value, fallback) {
  const number = Number(value)
  return Number.isSafeInteger(number) && number > 0 ? number : fallback
}

export function CourseList({ allCourses = false, sortControl }) {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const location = useLocation()
  const [search, setSearch] = useSearchParams()
  const selectedType = search.get('type')
  const type = allCourses ? (Object.hasOwn(COURSE_TYPES, selectedType) ? selectedType : 'all') : 'curated'
  const sort = (allCourses && COURSE_SORTS.find(({ key }) => key === search.get('sort'))?.key) || 'popular'
  const page = positiveInteger(search.get('page'), 1)
  const key = `${type}|${sort}|${page}|${lang}|${user?.id}`
  const [state, setState] = useState({ key: null, data: null, error: false })

  useEffect(() => {
    let cancelled = false
    listCourseFeed({ type, sort, page, size: PAGE_SIZE })
      .then((data) => !cancelled && setState({ key, data, error: false }))
      .catch(() => !cancelled && setState({ key, data: null, error: true }))
    return () => {
      cancelled = true
    }
  }, [type, sort, page, key])

  function setPage(value) {
    const next = new URLSearchParams(search)
    if (value > 1) next.set('page', value)
    else next.delete('page')
    setSearch(next, { state: location.state })
  }

  const ready = state.key === key
  const data = ready ? state.data : null
  return (
    <>
      {sortControl && (
        <div className="explore-sort">
          {data && (
            <p className="explore-result-count" role="status">{t(`총 ${data.total}개 코스`, `${data.total} walks`)}</p>
          )}
          {sortControl}
        </div>
      )}
      {!ready && <p className="small" role="status">{t('불러오는 중…', 'Loading…')}</p>}
      {ready && state.error && <p>{t('목록을 불러오지 못했어요.', 'Could not load the list.')}</p>}
      {data?.items.length === 0 && <p>{t('표시할 여행 코스가 없어요.', 'No walks to show.')}</p>}
      {data?.items.map((course) => (
        <CourseFeedLink key={`${course.type}:${course.course_id}`} course={course} className="journal-entry course-feed-entry" state={allCourses ? { appParent: location.pathname + location.search } : undefined}>
          <div className="journal-photo">
            <Photo src={course.thumbnail_url} label={course.title} />
          </div>
          <div className="journal-caption">
            <h3>{course.title}</h3>
            <CourseFeedMeta course={course} showPlaces />
            <span className="journal-arrow">↗</span>
          </div>
        </CourseFeedLink>
      ))}
      {data && (page > 1 || page * data.size < data.total) && (
        <div className="row course-feed-pagination">
          <button type="button" className="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            {t('이전', 'Previous')}
          </button>
          <button type="button" className="outline" disabled={page * data.size >= data.total} onClick={() => setPage(page + 1)}>
            {t('다음', 'Next')}
          </button>
        </div>
      )}
    </>
  )
}

export default function Courses() {
  const { t } = useLanguage()
  const { state } = useLocation()
  const [params] = useSearchParams()
  if (params.get('view') === 'all') {
    const next = new URLSearchParams(params)
    next.delete('view')
    next.delete('category_id')
    return <Navigate to={'/explore' + (next.size ? '?' + next : '')} state={state} replace />
  }

  const title = t('추천 여행 코스', 'Curated walks')
  return (
    <>
      <Header title={title} />
      <main className="pad bottomspace">
        <h1>{title}</h1>
        <nav className="tabs course-feed-tabs" aria-label={t('코스 목록', 'Walk listings')}>
          <Link to="/explore">{t('전체보기', 'Browse all')}</Link>
          <Link to="/courses" aria-current="page">{t('추천 코스', 'Curated walks')}</Link>
          <Link to="/custom-courses">{t('맞춤 코스', 'Personalized walks')}</Link>
        </nav>
        <CourseList />
      </main>
    </>
  )
}
