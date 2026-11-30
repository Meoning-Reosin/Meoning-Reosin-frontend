/**
 * 공개 코스 동선 지도 (S19-B 모양 그대로). 주소: /community/3/route
 *   예상 시간 요약 → 번호 핀 지도 → 장소 순서
 */
import { useParams } from 'react-router-dom'
import BottomNav from '../components/BottomNav.jsx'
import Header from '../components/Header.jsx'
import RouteMap from '../components/RouteMap.jsx'
import RouteStops from '../components/RouteStops.jsx'
import RouteSummary from '../components/RouteSummary.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import usePublicCourse from '../lib/usePublicCourse.js'
import useWalkRoute from '../lib/useWalkRoute.js'

export default function PublicCourseRoute() {
  const { t } = useLanguage()
  const { courseId } = useParams()
  const { course, route, error, loading } = usePublicCourse(courseId)
  const walk = useWalkRoute(route ? route.items.map((item) => item.place.place_id) : [])

  return (
    <>
      <Header />
      <main className="pad bottomspace sw-walk-map-page">
        {loading && <p className="small">{t('불러오는 중…', 'Loading…')}</p>}
        {error && <p>{t('코스를 불러오지 못했어요.', 'Could not load the walk.')}</p>}
        {course && (
          <>
            <h1>{t('코스 동선', 'Walk route')}</h1>
            <p className="small">{course.title}</p>
            <RouteSummary detail={route} walk={walk} />
            <div className="sw-map-wrap">
              <RouteMap items={route.items} walk={walk} />
            </div>
            <p className="small walk-map-note">
              {walk?.source === 'tmap'
                ? t('지도의 선은 실제 걷는 길이에요.', 'The line follows the actual walking path.')
                : t('연결선은 방문 순서를 보여줘요. 실제 도보 경로는 달라질 수 있어요.', 'The line shows stop order. Actual walking routes may differ.')}
            </p>
            <RouteStops items={route.items} />
          </>
        )}
      </main>
      <BottomNav />
    </>
  )
}
