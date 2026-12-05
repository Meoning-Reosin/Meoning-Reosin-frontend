import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCustomCourses } from '../api/courseFeed.js'
import { saveLoginNext, useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { toCourseRoute } from '../lib/courseRoute.js'
import LoginGate from './LoginGate.jsx'
import Photo from './Photo.jsx'
import RouteStops from './RouteStops.jsx'
import RouteSummary from './RouteSummary.jsx'

function CourseResult({ next }) {
  const { lang, t } = useLanguage()
  const { user, setUser } = useAuth()
  const [state, setState] = useState(null)
  const key = `${user.id}|${lang}`

  useEffect(() => {
    let cancelled = false
    getCustomCourses()
      .then((data) => !cancelled && setState({ key, data, error: null }))
      .catch((error) => !cancelled && setState({ key, data: null, error }))
    return () => {
      cancelled = true
    }
  }, [key])

  if (state?.key !== key) {
    return <p className="small" role="status">{t('불러오는 중…', 'Loading…')}</p>
  }
  if (state.error?.status === 401) {
    return (
      <>
        <p>{t('다시 로그인하면 맞춤코스를 볼 수 있어요.', 'Sign in again to see your personalized walk.')}</p>
        <Link
          className="outline"
          to="/login"
          state={{ next }}
          onClick={() => {
            saveLoginNext(next)
            setUser(null)
          }}
        >
          {t('로그인', 'Sign in')}
        </Link>
      </>
    )
  }
  if (state.error) {
    return <p role="status">{t('맞춤코스를 불러오지 못했어요.', 'Could not load your personalized walk.')}</p>
  }
  if (state.data.status === 'need_bookmarks') {
    return (
      <>
        <p>{t('장소를 찜해 주세요', 'Save some places to get started')}</p>
        <Link className="outline" to="/places">{t('관광지 둘러보기', 'Explore places')}</Link>
      </>
    )
  }

  const course = state.data.courses[0]
  if (!course) return <p>{t('표시할 맞춤코스가 없어요.', 'No personalized walks to show.')}</p>
  const route = toCourseRoute(course)

  return (
    <article>
      <Photo src={course.thumbnail_url} className="wide" />
      <h2>{course.title}</h2>
      <RouteSummary detail={route} />
      <RouteStops items={route.items} />
    </article>
  )
}

export default function CustomCourse({ next }) {
  const { t } = useLanguage()

  return (
    <LoginGate
      next={next}
      message={t('로그인하면 찜한 장소로 만든 맞춤코스를 볼 수 있어요.', 'Sign in to see a personalized walk based on your saved places.')}
    >
      <CourseResult next={next} />
    </LoginGate>
  )
}
