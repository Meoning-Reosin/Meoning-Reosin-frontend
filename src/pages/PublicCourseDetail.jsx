/**
 * S22-A 공개 코스 상세. 주소: /community/3
 *   큰 사진 → 제목 + '지도에서 보기' → 예상 시간 요약 → 작성자 · 찜 → 장소 순서 → 따라 걷기
 * 데이터: GET /public-courses/{id} (API 54). 찜은 55·56, 따라 걷기는 58 (내 새 일정으로 복사 → 그 일정 화면).
 * 내가 공개한 코스면 '따라 걷기' 대신 '내 일정에서 고치기'를 보여 준다.
 */
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { copyCourse } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import BottomNav from '../components/BottomNav.jsx'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import Icon from '../components/icons.jsx'
import RouteStops from '../components/RouteStops.jsx'
import RouteSummary from '../components/RouteSummary.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'
import useCourseBookmark from '../lib/useCourseBookmark.js'
import usePublicCourse from '../lib/usePublicCourse.js'

export default function PublicCourseDetail() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { requireLogin } = useAuth()
  const { courseId } = useParams()
  const { course, route, error, loading } = usePublicCourse(courseId)
  const here = `/community/${courseId}`
  const bookmark = useCourseBookmark(course, { next: here })
  const [copying, setCopying] = useState(false)

  async function copy() {
    if (!requireLogin(here)) return
    setCopying(true)
    try {
      const result = await copyCourse(course.course_id)
      notify(t('내 일정으로 복사했어요.', 'Copied to your walks.'))
      navigate(`/itineraries/${result.itinerary_id}`)
    } catch (err) {
      notify(err.message)
      setCopying(false)
    }
  }

  return (
    <>
      <Header />
      <main className="bottomspace">
        {loading && <p className="pad small">{t('불러오는 중…', 'Loading…')}</p>}
        {error && (
          <div className="pad">
            <p>
              {error.status === 404
                ? t('없거나 비공개로 바뀐 코스예요.', 'This walk is gone or no longer public.')
                : t('코스를 불러오지 못했어요.', 'Could not load the walk.')}
            </p>
            <button className="outline" onClick={() => navigate('/community')}>
              {t('전체 공개 코스 보기', 'All public walks')}
            </button>
          </div>
        )}
        {course && (
          <>
            <Photo src={course.places[0]?.thumbnail_url} label={course.title} className="wide" />
            <div className="pad">
              <div className="sw-route-head">
                <h1>{course.title}</h1>
                <button className="route-show-map" type="button" onClick={() => navigate(`${here}/route`)}>
                  {t('지도에서 보기', 'View on map')}
                </button>
              </div>
              <RouteSummary detail={route} />
              <div className="sw-public-meta">
                <p className="small">
                  {course.author.nickname}
                  {course.is_mine && t(' (나)', ' (me)')} · {t('공개 코스', 'Public walk')} · {course.place_count}
                  {t('곳', ' stops')}
                </p>
                <div className="sw-public-votes">
                  <button className="chip" aria-pressed={bookmark.saved} disabled={bookmark.busy} onClick={bookmark.toggle}>
                    <Icon name="courseBookmark" />
                    {t('찜', 'Save')} {bookmark.count}
                  </button>
                </div>
              </div>
              <div className="public-route">
                <RouteStops items={route.items} />
              </div>
              {course.is_mine ? (
                <button className="outline" onClick={() => navigate(`/itineraries/${course.course_id}`)}>
                  {t('내 일정에서 고치기', 'Edit in my walks')}
                </button>
              ) : (
                <button className="primary" disabled={copying} onClick={copy}>
                  {t('따라 걷기', 'Copy this walk')}
                </button>
              )}
              <p className="small" style={{ marginTop: 10 }}>
                {course.is_mine
                  ? t('일정을 고치면 공개 코스에도 바로 반영돼요.', 'Changes to your walk show up here right away.')
                  : t('따라 걷기를 누르면 이 코스가 내 새 일정으로 복사돼요.', 'Copying adds this walk to your own walks.')}
              </p>
            </div>
          </>
        )}
      </main>
      <BottomNav />
    </>
  )
}
