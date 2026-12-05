import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCustomCourses } from '../api/customCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import LoginGate from '../components/LoginGate.jsx'
import Photo from '../components/Photo.jsx'
import RouteStops from '../components/RouteStops.jsx'
import RouteSummary from '../components/RouteSummary.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { toCourseRoute } from '../lib/courseRoute.js'

function Recommendations() {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const [retry, setRetry] = useState(0)
  const [state, setState] = useState(null)
  const key = `${user.id}|${lang}|${retry}`

  useEffect(() => {
    let cancelled = false
    getCustomCourses()
      .then((data) => !cancelled && setState({ key, data }))
      .catch(() => !cancelled && setState({ key, error: true }))
    return () => { cancelled = true }
  }, [key])

  if (state?.key !== key) return <p role="status">{t('코스를 불러오는 중…', 'Loading walks…')}</p>
  if (state.error) return (
    <>
      <p role="status">{t('맞춤 코스를 불러오지 못했어요.', 'Could not load personalized walks.')}</p>
      <button className="outline" type="button" onClick={() => setRetry((value) => value + 1)}>{t('다시 시도', 'Try again')}</button>
    </>
  )
  if (state.data.status === 'need_bookmarks') return (
    <>
      <p>{t('관심 있는 장소를 찜하면 맞춤 코스를 추천해 드려요.', 'Save places you like to get personalized walks.')}</p>
      <Link className="outline" to="/places">{t('관광지 둘러보기', 'Explore places')}</Link>
    </>
  )
  if (!state.data.courses.length) return <p>{t('추천할 코스가 아직 없어요.', 'There are no recommendations yet.')}</p>

  return state.data.courses.map((course, index) => {
    const route = toCourseRoute(course)
    return (
      <article className="place-detail-section" key={index}>
        <h2>{course.title}</h2>
        {course.thumbnail_url && <Photo src={course.thumbnail_url} className="wide" />}
        <RouteSummary detail={route} />
        <RouteStops items={route.items} />
      </article>
    )
  })
}

export default function CustomCourses() {
  const { t } = useLanguage()
  const title = t('맞춤 코스', 'Personalized walks')
  return (
    <>
      <Header title={title} />
      <main className="pad bottomspace">
        <h1>{title}</h1>
        <LoginGate next="/custom-courses"><Recommendations /></LoginGate>
      </main>
    </>
  )
}
