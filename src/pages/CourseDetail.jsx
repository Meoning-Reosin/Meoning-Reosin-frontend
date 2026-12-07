/**
 * 코스 상세. 주소: /courses/1 (프로토타입 'CURATED JOURNEY' 테마 화면 모양)
 *   대표 사진 → 제목·부제·설명 → 이야기의 순서(장소 목록, 관람 시간과 앞 장소에서 걷는 시간)
 * 백엔드: GET /courses/{id}
 * '이 코스 일정에 담기': 로그인 확인 후 일정 고르기 창 (API 31 POST /itineraries/courses)
 */
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getCourse } from '../api/places.js'
import { useAuth } from '../auth/AuthContext.jsx'
import CourseVisitSummary from '../components/CourseVisitSummary.jsx'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import ItineraryPicker from '../components/ItineraryPicker.jsx'
import Photo from '../components/Photo.jsx'
import RouteStops from '../components/RouteStops.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { toCourseRoute } from '../lib/courseRoute.js'

export default function CourseDetail() {
  const { lang, t } = useLanguage()
  const { requireLogin } = useAuth()
  const [picking, setPicking] = useState(false)
  const { courseId } = useParams()
  const [state, setState] = useState({ key: null, course: null, error: null })
  const key = `${courseId}|${lang}`

  useEffect(() => {
    let cancelled = false
    getCourse(courseId)
      .then((course) => !cancelled && setState({ key, course, error: null }))
      .catch((error) => !cancelled && setState({ key, course: null, error }))
    return () => {
      cancelled = true
    }
  }, [courseId, lang, key])

  const ready = state.key === key
  const course = ready ? state.course : null
  const route = course ? toCourseRoute(course) : null

  return (
    <>
      <Header title={t('코스 상세', 'Walk details')} />
      <div className="bottomspace course-detail-page">
        {!ready && <p className="pad small">{t('불러오는 중…', 'Loading…')}</p>}
        {ready && state.error && (
          <p className="pad">
            {state.error.status === 404 ? t('코스를 찾을 수 없어요.', 'Walk not found.') : t('정보를 불러오지 못했어요.', 'Could not load the information.')}
          </p>
        )}
        {course && (
          <>
            <Photo src={course.places[0]?.thumbnail_url} label={t(course.title, course.title_en)} className="tall" />
            <div className="pad center">
              <div className="eyebrow">CURATED JOURNEY</div>
              <h1>{t(course.title, course.title_en)}</h1>
              <p className="course-official-meta small">
                {t('공식 코스', 'Official walk')} ·{' '}
                <span className="course-detail-stop-count">{t(`${route.items.length}곳`, `${route.items.length} stops`)}</span>
              </p>
              <CourseVisitSummary key={course.course_id} route={route} />
              <p>{course.subtitle}</p>
              <p>{course.description}</p>
              <button className="primary itinerary-add-action" onClick={() => requireLogin(`/courses/${courseId}`, 'itinerary') && setPicking(true)}>
                <Icon name="calendarPlus" />
                {t('이 코스 일정에 담기', 'Add this course to a walk')}
              </button>
            </div>
            <section className="section">
              <div className="eyebrow">THE JOURNEY</div>
              <h2>{t('이야기의 순서', 'Stops in order')}</h2>
              <RouteStops items={route.items} />
            </section>
          </>
        )}
      </div>
      {picking && course && (
        <ItineraryPicker
          course={{ course_id: course.course_id, title: t(course.title, course.title_en) }}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  )
}
