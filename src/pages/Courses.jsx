import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listCourseFeed } from '../api/courseFeed.js'
import { listCategories } from '../api/places.js'
import { useAuth } from '../auth/AuthContext.jsx'
import CourseFeedMeta, { CourseFeedLink } from '../components/CourseFeedMeta.jsx'
import CustomCourse from '../components/CustomCourse.jsx'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const PAGE_SIZE = 20
const CUSTOM_PATH = '/courses?view=custom'
const TYPES = {
  all: ['전체', 'All'],
  curated: ['추천 코스', 'Curated walks'],
  public: ['공개 코스', 'Public walks'],
}
const SORTS = {
  popular: ['인기순', 'Popular'],
  walk_time: ['이동 시간 짧은 순', 'Shortest walk time'],
  distance: ['거리 짧은 순', 'Shortest distance'],
  latest: ['최신 공개 순', 'Recently published'],
}

function positiveInteger(value, fallback) {
  const number = Number(value)
  return Number.isSafeInteger(number) && number > 0 ? number : fallback
}

function CourseList({ allCourses }) {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const [search, setSearch] = useSearchParams()
  const selectedType = search.get('type')
  const selectedSort = search.get('sort')
  const defaultType = allCourses ? 'all' : 'curated'
  const type = allCourses && Object.hasOwn(TYPES, selectedType) ? selectedType : defaultType
  const sort = allCourses && Object.hasOwn(SORTS, selectedSort) ? selectedSort : 'popular'
  const categoryId = allCourses ? positiveInteger(search.get('category_id'), undefined) : undefined
  const page = positiveInteger(search.get('page'), 1)
  const key = `${type}|${sort}|${categoryId}|${page}|${lang}|${user?.id}`
  const [state, setState] = useState({ key: null, data: null, error: false })
  const [categories, setCategories] = useState({ lang: null, items: [] })

  useEffect(() => {
    let cancelled = false
    listCourseFeed({ type, sort, category_id: categoryId, page, size: PAGE_SIZE })
      .then((data) => !cancelled && setState({ key, data, error: false }))
      .catch(() => !cancelled && setState({ key, data: null, error: true }))
    return () => {
      cancelled = true
    }
  }, [type, sort, categoryId, page, key])

  useEffect(() => {
    if (!allCourses || categories.lang === lang) return
    let cancelled = false
    listCategories()
      .then(({ items }) => !cancelled && setCategories({ lang, items }))
      .catch(() => !cancelled && setCategories({ lang, items: [] }))
    return () => {
      cancelled = true
    }
  }, [allCourses, categories.lang, lang])

  function setFilter(name, value) {
    const next = new URLSearchParams(search)
    next.delete('page')
    if (value) next.set(name, value)
    else next.delete(name)
    setSearch(next)
  }

  function setPage(value) {
    const next = new URLSearchParams(search)
    if (value > 1) next.set('page', value)
    else next.delete('page')
    setSearch(next)
  }

  const ready = state.key === key
  const data = ready ? state.data : null

  return (
    <>
      {allCourses && (
        <div className="course-feed-filters">
          <label>
            {t('코스 종류', 'Walk type')}
            <select value={type} onChange={(event) => setFilter('type', event.target.value === 'all' ? '' : event.target.value)}>
              {Object.entries(TYPES).map(([value, label]) => <option key={value} value={value}>{t(...label)}</option>)}
            </select>
          </label>
          <label>
            {t('정렬', 'Sort')}
            <select value={sort} onChange={(event) => setFilter('sort', event.target.value === 'popular' ? '' : event.target.value)}>
              {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{t(...label)}</option>)}
            </select>
          </label>
          <label>
            {t('주제', 'Category')}
            <select value={categoryId ?? ''} onChange={(event) => setFilter('category_id', event.target.value)}>
              <option value="">{t('전체 주제', 'All categories')}</option>
              {categories.lang === lang && categories.items.map((category) => (
                <option key={category.category_id} value={category.category_id}>{t(category.name, category.name_en)}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      {!ready && <p className="small" role="status">{t('불러오는 중…', 'Loading…')}</p>}
      {ready && state.error && <p>{t('목록을 불러오지 못했어요.', 'Could not load the list.')}</p>}
      {data?.items.length === 0 && <p>{t('표시할 여행 코스가 없어요.', 'No walks to show.')}</p>}
      {data?.items.map((course) => (
        <CourseFeedLink key={`${course.type}:${course.course_id}`} course={course} className="journal-entry course-feed-entry">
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
  const [search] = useSearchParams()
  const view = search.get('view')
  const allCourses = view === 'all'
  const custom = view === 'custom'
  const curated = !allCourses && !custom
  const title = custom
    ? t('맞춤코스', 'For you')
    : allCourses ? t('전체코스', 'All walks') : t('추천 여행 코스', 'Curated walks')

  return (
    <>
      <Header title={title} />
      <main className="pad bottomspace">
        <h1>{title}</h1>
        <nav className="tabs course-feed-tabs" aria-label={t('코스 목록', 'Walk listings')}>
          <Link to="/courses?view=all" aria-current={allCourses ? 'page' : undefined}>{t('전체코스', 'All walks')}</Link>
          <Link to="/courses" aria-current={curated ? 'page' : undefined}>{t('추천 코스', 'Curated walks')}</Link>
          <Link to={CUSTOM_PATH} aria-current={custom ? 'page' : undefined}>{t('맞춤코스', 'For you')}</Link>
        </nav>
        {custom ? <CustomCourse next={CUSTOM_PATH} /> : <CourseList allCourses={allCourses} />}
      </main>
    </>
  )
}
