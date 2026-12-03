/**
 * 추천 코스 목록(/courses). 홈에서 전체 보기로 오면 공개 코스도 함께 표시한다.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { listCourses } from '../api/places.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { loadDiscoverCourses } from '../lib/discoverCourses.js'

export default function Courses() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const { user } = useAuth()
  const discover = search.get('view') === 'all'
  const key = discover ? `all|${lang}|${user?.id ?? ''}` : lang
  const [state, setState] = useState({ key: null, items: [], error: null, partial: false })

  useEffect(() => {
    let cancelled = false
    const load = discover ? loadDiscoverCourses : () => listCourses({ size: 100 })
    load()
      .then(({ items, partial }) => !cancelled && setState({ key, items: items ?? [], error: null, partial }))
      .catch((error) => !cancelled && setState({ key, items: [], error, partial: false }))
    return () => {
      cancelled = true
    }
  }, [discover, key])

  const ready = state.key === key
  const pageTitle = discover ? t('여행 코스 둘러보기', 'Explore walks') : t('추천 여행 코스', 'Curated walks')
  const total = String(state.items.length).padStart(2, '0')

  return (
    <>
      <Header title={pageTitle} />
      <main className="pad bottomspace">
        {!discover && <div className="eyebrow">CURATED JOURNEYS</div>}
        <h1>{pageTitle}</h1>
        {!ready && <p className="small">{t('불러오는 중…', 'Loading…')}</p>}
        {ready && state.error && <p>{t('목록을 불러오지 못했어요.', 'Could not load the list.')}</p>}
        {ready && state.partial && <p className="small">{t('일부 코스 목록을 불러오지 못했어요.', 'Some walks could not be loaded.')}</p>}
        {ready && !state.error && !state.items.length && <p>{t('표시할 여행 코스가 없어요.', 'No walks to show.')}</p>}
        {ready && state.items.map((course, index) => {
          const number = String(index + 1).padStart(2, '0')
          const publicCourse = course.source === 'public'
          const title = publicCourse ? course.title : t(course.title, course.title_en)
          const subtitle = publicCourse ? t('공개 코스', 'Public walk') : course.subtitle
          const href = course.href ?? `/courses/${course.course_id}`
          return (
            <button key={course.key ?? course.course_id} className="journal-entry" onClick={() => navigate(href)}>
              <div className="journal-photo">
                <Photo src={course.thumbnail_url} label={title} />
                {!discover && <span className="journal-num">{number}</span>}
              </div>
              <div className="journal-caption">
                {!discover && <span className="eyebrow">JOURNEY {number} / {total}</span>}
                <h3>{title}</h3>
                <p>
                  {subtitle && `${subtitle} · `}{course.place_count}
                  {t('곳', ' stops')} · {course.total_minutes}
                  {t('분', ' min')}
                </p>
                <span className="journal-arrow">↗</span>
              </div>
            </button>
          )
        })}
      </main>
    </>
  )
}
