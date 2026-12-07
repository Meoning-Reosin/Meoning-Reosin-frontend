/**
 * S22-A 공개 코스 상세. 주소: /community/3
 *   큰 사진 → 제목 → 작성자 · 찜 → 총 관람시간과 동선 지도 → 장소 순서 → 따라 걷기
 * 데이터: GET /public-courses/{id} (API 54). 찜은 55·56, 따라 걷기는 58 (내 새 일정으로 복사 → 그 일정 화면).
 * 내가 공개한 코스면 '따라 걷기' 대신 '내 일정에서 고치기'를 보여 준다.
 */
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import CourseVisitSummary from '../components/CourseVisitSummary.jsx'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import Icon from '../components/icons.jsx'
import PublicCourseCopyButton from '../components/PublicCourseCopyButton.jsx'
import RouteStops from '../components/RouteStops.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import useCourseBookmark from '../lib/useCourseBookmark.js'
import usePublicCourse from '../lib/usePublicCourse.js'

export default function PublicCourseDetail() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { courseId } = useParams()
  const [search] = useSearchParams()
  const { course, route, error, loading } = usePublicCourse(courseId)
  const here = `/community/${courseId}`
  const bookmark = useCourseBookmark(course, { next: here })

  return (
    <>
      <Header title={t('공개 코스 상세', 'Public walk details')} />
      <main className="bottomspace course-detail-page">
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
            <Photo src={course.thumbnail_url ?? course.places[0]?.thumbnail_url} label={course.title} className="wide" />
            <div className="pad">
              <h1>{course.title}</h1>
              <div className="sw-public-meta">
                <p className="small">
                  {course.author.nickname}
                  {course.is_mine && t(' (나)', ' (me)')} · {t('공개 코스', 'Public walk')} ·{' '}
                  <span className="course-detail-stop-count">{t(`${course.place_count}곳`, `${course.place_count} stops`)}</span>
                </p>
                <div className="sw-public-votes">
                  <button className="chip" aria-pressed={bookmark.saved} disabled={bookmark.busy} onClick={bookmark.toggle}>
                    <Icon name="heart" />
                    {t('찜', 'Save')} {bookmark.count}
                  </button>
                </div>
              </div>
              <CourseVisitSummary
                key={course.course_id}
                route={route}
                initiallyOpen={search.get('map') === 'open'}
                showTravel
              />
              <div className="public-route">
                <RouteStops items={route.items} />
              </div>
              <PublicCourseCopyButton
                course={course}
                next={here}
                copyLabel={t('따라 걷기', 'Copy this walk')}
                className={course.is_mine ? 'outline' : 'primary'}
              />
              <p className="small" style={{ marginTop: 10 }}>
                {course.is_mine
                  ? t('일정을 고치면 공개 코스에도 바로 반영돼요.', 'Changes to your walk show up here right away.')
                  : t('따라 걷기를 누르면 이 코스가 내 새 일정으로 복사돼요.', 'Copy this walk to add it to your walks.')}
              </p>
            </div>
          </>
        )}
      </main>
    </>
  )
}
