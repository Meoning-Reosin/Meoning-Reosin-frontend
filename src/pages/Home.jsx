import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getWalkRoute } from '../api/directions.js'
import { getCourse, listCourses, listPlaces } from '../api/places.js'
import { useAuth } from '../auth/AuthContext.jsx'
import CardRail from '../components/CardRail.jsx'
import EventMeta from '../components/EventMeta.jsx'
import Footer from '../components/Footer.jsx'
import Header, { BRAND_LOGO } from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import ItineraryPicker from '../components/ItineraryPicker.jsx'
import OnboardingCoach from '../components/OnboardingCoach.jsx'
import Photo from '../components/Photo.jsx'
import { CULTURE_CALENDAR_URL } from '../data/events.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { coachPending, finishCoach } from '../lib/entryFlow.js'
import useEvents from '../lib/useEvents.js'

const CARD_COUNT = 5
const RANKING_COUNT = 10
const COURSE_PAGE_SIZE = 100
const MAX_ROUTE_STOPS = 15
const ROUTE_BATCH_SIZE = 4
const COURSE_SORTS = [
  { id: 'newest', label: ['최신순', 'Newest'] },
  { id: 'added', label: ['담긴순', 'Most added'] },
  { id: 'walk', label: ['이동시간순', 'Walk time'], metric: 'minutes' },
  { id: 'distance', label: ['거리순', 'Distance'], metric: 'meters' },
]
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const storyCopy = {
  Hwangudan: {
    headline: ['고종이 황제가 된 날', 'The day Gojong became emperor'],
    lead: ['1897년, 고종이 황제 즉위를 하늘에 알린 곳이에요.', 'In 1897, Gojong announced his enthronement to the heavens here.'],
  },
  Gwanghwamun: {
    headline: ['조선의 중심 거리와 마주하다', 'Looking out onto the heart of Joseon'],
    lead: ['경복궁의 정문 너머로 조선의 육조거리가 펼쳐졌어요.', 'The main gate of Gyeongbokgung once looked out onto Joseon’s main street.'],
  },
  'Ujeongchongguk (Post Office)': {
    headline: ['편지가 오가기 시작한 곳', 'Where the modern post began'],
    lead: ['1884년, 근대 우편 업무가 시작되고 갑신정변이 일어났어요.', 'Korea’s modern postal service opened here in 1884, the year of the Gapsin Coup.'],
  },
  'Tapgol Park Palgakjeong': {
    headline: ['이곳에서 만세가 시작됐어요', 'Where the cry for independence began'],
    lead: ['1919년 3월 1일, 이곳에서 독립선언서를 낭독했어요.', 'The Declaration of Independence was read here on March 1, 1919.'],
  },
  'Daehan Uiwon': {
    headline: ['시계탑에 남은 대한제국의 시간', 'The Korean Empire’s clock tower'],
    lead: ['대한제국이 세운 근대식 국립병원의 시계탑이 남아 있어요.', 'The clock tower still stands at the site of the Korean Empire’s modern national hospital.'],
  },
}

function useList(load, deps) {
  const [list, setList] = useState({ items: [], error: null, loading: true })
  useEffect(() => {
    let cancelled = false
    load()
      .then((data) => !cancelled && setList({ ...data, items: data.items ?? [], error: null, loading: false }))
      .catch((error) => !cancelled && setList({ items: [], error, loading: false }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return list
}

async function loadCuratedCourses() {
  const first = await listCourses({ page: 1, size: COURSE_PAGE_SIZE })
  const items = [...first.items]
  for (let page = 2; (page - 1) * first.size < first.total; page++) {
    const next = await listCourses({ page, size: COURSE_PAGE_SIZE })
    items.push(...next.items)
  }
  return { ...first, items }
}

async function loadCourseRoute(courseId) {
  const { places } = await getCourse(courseId)
  const ids = places.map((place) => place.place_id)
  if (!ids.length) return null

  let minutes = 0
  let meters = 0
  // 경로 API는 최대 15곳을 받는다. 다음 요청은 앞 구간의 마지막 장소에서 시작한다.
  for (let start = 0; start < ids.length - 1; start += MAX_ROUTE_STOPS - 1) {
    const route = await getWalkRoute(ids.slice(start, start + MAX_ROUTE_STOPS))
    minutes += route.total_walk_minutes
    meters += route.total_distance_m
  }
  return { minutes, meters }
}

function useCourseRoutes(courses, enabled) {
  const [result, setResult] = useState(null)
  const routes = result?.courses === courses ? result.routes : null

  useEffect(() => {
    if (!enabled || !courses.length || routes) return
    let cancelled = false

    async function load() {
      const estimates = new Map()
      for (let index = 0; index < courses.length && !cancelled; index += ROUTE_BATCH_SIZE) {
        const batch = courses.slice(index, index + ROUTE_BATCH_SIZE)
        const results = await Promise.allSettled(batch.map(({ course_id }) => loadCourseRoute(course_id)))
        results.forEach((entry, offset) => {
          if (entry.status === 'fulfilled' && entry.value) {
            estimates.set(batch[offset].course_id, entry.value)
          }
        })
      }
      if (!cancelled) setResult({ courses, routes: estimates })
    }

    load()
    return () => {
      cancelled = true
    }
  }, [courses, enabled, routes])

  return routes
}

function moveStory(track, direction, count) {
  if (!track?.clientWidth) return
  const current = Math.round(track.scrollLeft / track.clientWidth)
  const next = (current + direction + count) % count
  track.scrollTo({ left: next * track.clientWidth, behavior: reducedMotion() ? 'instant' : 'smooth' })
}

function StoryBanner({ places }) {
  const { t } = useLanguage()
  const track = useRef(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const timer = useRef(null)
  const stories = places.map((place) => {
    const name = t(place.name, place.name_en)
    const copy = storyCopy[place.name_en]
    return {
      key: place.place_id,
      name,
      caption: copy ? [place.area, name].filter(Boolean).join(' · ') : place.area,
      headline: copy ? t(...copy.headline) : name,
      lead: copy ? t(...copy.lead) : null,
      image: place.thumbnail_url,
      to: '/places/' + place.place_id,
    }
  })
  const active = Math.min(index, Math.max(0, stories.length - 1))

  useEffect(() => {
    if (paused || stories.length < 2) return
    timer.current = window.setInterval(() => {
      if (!document.hidden) moveStory(track.current, 1, stories.length)
    }, 6500)
    return () => window.clearInterval(timer.current)
  }, [active, paused, stories.length])

  function togglePlayback() {
    window.clearInterval(timer.current)
    setPaused((value) => !value)
  }

  function synchronize(event) {
    const { scrollLeft, clientWidth } = event.currentTarget
    if (clientWidth) setIndex(Math.round(scrollLeft / clientWidth))
  }

  return (
    <section className="s25-home-hero" aria-label={t('인기 여행지', 'Popular destinations')}>
      <div className="s25-home-track" ref={track} onScroll={synchronize}>
        {stories.length ? stories.map((story, position) => (
          <article key={story.key} className="s25-home-story" aria-hidden={position !== active}>
            <Photo key={story.image ?? story.key} src={story.image} label={story.name} />
            <div className="s25-home-story-copy">
              <small>{story.caption}</small>
              {position === 0 ? <h1>{story.headline}</h1> : <h2>{story.headline}</h2>}
              {story.lead && <p>{story.lead}</p>}
            </div>
          </article>
        )) : (
          <article className="s25-home-story">
            <Photo src="/assets/hanok.jpg" label={t('서울의 한옥', 'Hanok in Seoul')} />
            <div className="s25-home-story-copy">
              <h1>{t('옛것을 벗 삼아, 서울을 걷다.', 'Walk Seoul, with the past.')}</h1>
            </div>
          </article>
        )}
      </div>
      <div className="s25-home-hero-controls">
        <Link to={stories[active]?.to ?? '/places'}>
          {stories.length ? t('이야기 읽기', 'Read the story') : t('역사 명소 둘러보기', 'Explore historic places')}
          <Icon name="arrow" />
        </Link>
        {stories.length > 1 && (
          <div className="s25-home-pager">
            <button type="button" onClick={togglePlayback}
              aria-label={paused ? t('자동 넘김 시작', 'Play slides') : t('자동 넘김 일시정지', 'Pause slides')}>
              <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
            </button>
            <button type="button" onClick={() => moveStory(track.current, -1, stories.length)}
              aria-label={t('이전 관광지', 'Previous place')}>
              <Icon name="back" />
            </button>
            <span aria-live={paused ? 'polite' : 'off'}>{active + 1} / {stories.length}</span>
            <button type="button" className="s25-home-next" onClick={() => moveStory(track.current, 1, stories.length)}
              aria-label={t('다음 관광지', 'Next place')}>
              <Icon name="back" />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

function SectionHead({ id, title, to, externalHref }) {
  const { t } = useLanguage()
  return (
    <div className="s25-home-section-head">
      <h2 id={id}>{title}</h2>
      {externalHref ? (
        <a href={externalHref} target="_blank" rel="noopener noreferrer">
          {t('행사 더 보기', 'Event calendar')} <Icon name="arrow" />
        </a>
      ) : (
        <Link to={to}>{t('전체 보기', 'See all')} <Icon name="arrow" /></Link>
      )}
    </div>
  )
}

function ListStatus({ list, empty }) {
  const { t } = useLanguage()
  if (list.items.length) return null
  const text = list.loading
    ? t('불러오는 중…', 'Loading…')
    : list.error ? t('목록을 불러오지 못했어요.', 'Could not load the list.') : empty
  return <p className="s25-home-list-status" role="status">{text}</p>
}

function CourseCard({ course, sort, route, onAdd }) {
  const { t } = useLanguage()
  const title = t(course.title, course.title_en)

  return (
    <article className="sw-card s25-home-card s25-home-course-card">
      <Link to={'/courses/' + course.course_id} className="s25-home-course-link">
        <Photo src={course.thumbnail_url} />
        <div className="s25-home-course-copy">
          <h3>{title}</h3>
          {course.subtitle && <p>{course.subtitle}</p>}
          {sort === 'distance' && route && (
            <p>{t('이동 거리 약 ', 'Distance about ')}{(route.meters / 1000).toFixed(1)} km</p>
          )}
          {sort === 'walk' && route && (
            <p>{t('이동 약 ', 'Walk about ')}{route.minutes}{t('분', ' min')}</p>
          )}
        </div>
      </Link>
      <button
        type="button"
        className="s25-home-card-action"
        aria-label={t(`${title} 일정에 추가`, `Add ${title} to a walk`)}
        onClick={() => onAdd({ course_id: course.course_id, title })}
      >
        <Icon name="plan" />
      </button>
    </article>
  )
}

function SuwonBanner() {
  const { t } = useLanguage()

  return (
    <Link to="/places/suwon" className="s25-home-feature">
      <Photo src="/assets/suwon-janganmun.jpg" />
      <div className="s25-home-feature-copy">
        <small lang="en">NEW PLACE</small>
        <h2>{t('새로 만나는 수원', 'Discover Suwon')}</h2>
        <p>{t('수원화성에서 정조의 도시를 걸어보세요.', 'Walk through King Jeongjo’s city at Suwon Hwaseong.')}</p>
      </div>
      <Icon name="arrow" />
    </Link>
  )
}

export default function Home() {
  const { lang, t } = useLanguage()
  const { user, requireLogin } = useAuth()
  const navigate = useNavigate()
  const [courseSort, setCourseSort] = useState('added')
  const [pickingCourse, setPickingCourse] = useState(null)
  const [showCoach, setShowCoach] = useState(coachPending)
  const { events } = useEvents()
  const popularPlaces = useList(() => listPlaces({ sort: 'bookmarks', size: CARD_COUNT }), [lang, user?.id])
  const curated = useList(loadCuratedCourses, [lang])
  const { metric } = COURSE_SORTS.find(({ id }) => id === courseSort)
  const routes = useCourseRoutes(curated.items, Boolean(metric))
  // 경로를 받지 못한 코스는 거리나 시간을 0으로 처리하지 않고 뒤에 둔다.
  const sortValue = (course) => routes?.get(course.course_id)?.[metric] ?? Number.MAX_VALUE
  const orderedCourses = metric && routes
    ? curated.items.toSorted((first, second) => sortValue(first) - sortValue(second))
    : curated.items
  const courses = orderedCourses.slice(0, RANKING_COUNT)

  let rankingNote = null
  if (!metric) {
    rankingNote = t('일정 담기 집계가 준비 중이에요. 추천 코스를 보여드려요.', 'Walk-add rankings are coming. Showing recommended walks.')
  } else if (!routes) {
    rankingNote = t('도보 경로를 불러오는 중이에요.', 'Loading walking routes…')
  } else if (routes.size < curated.items.length) {
    rankingNote = t('일부 코스의 도보 경로를 불러오지 못했어요.', 'Some walking routes are unavailable.')
  }

  return (
    <>
      <Header
        brand={
          <Link to="/" className="s25-home-brand">
            <span className="s25-home-brand-mark">
              <img src={BRAND_LOGO} alt="" width="190" height="170" />
            </span>
            <span lang="en">WALK CREATOR CREW</span>
          </Link>
        }
        bell
        menu
        actions={
          <Link id="swSearch" to="/search" className="icon" aria-label={t('장소 검색', 'Search for a place')}>
            <Icon name="search" />
          </Link>
        }
      />
      <main className="s25-home">
        <StoryBanner places={popularPlaces.items} />

        <section className="s25-home-section" aria-labelledby="home-courses-title">
          <SectionHead id="home-courses-title" title={t('인기 여행 코스 TOP 10', 'Top 10 walks')} to="/courses" />
          <div className="s25-home-chips s25-home-sorts" role="group" aria-label={t('인기 코스 정렬', 'Walk ranking')}>
            {COURSE_SORTS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={courseSort === id}
                onClick={() => setCourseSort(id)}
              >
                {t(...label)}
              </button>
            ))}
          </div>
          {courses.length > 0 && rankingNote && (
            <p className="s25-home-list-status" role="status">{rankingNote}</p>
          )}
          <ListStatus list={curated} empty={t('표시할 여행 코스가 없어요.', 'No walks to show.')} />
          {courses.length > 0 && (
            <CardRail key={courseSort} onMore={() => navigate('/courses')}>
              {courses.map((course) => (
                <CourseCard
                  key={course.course_id}
                  course={course}
                  sort={courseSort}
                  route={routes?.get(course.course_id)}
                  onAdd={(selected) => requireLogin('/') && setPickingCourse(selected)}
                />
              ))}
            </CardRail>
          )}
        </section>

        <SuwonBanner />

        <section className="s25-home-section s25-home-events" aria-labelledby="home-events-title">
          <SectionHead
            id="home-events-title"
            title={t('서울 축제·행사', 'Seoul festivals and events')}
            externalHref={CULTURE_CALENDAR_URL}
          />
          {events.length > 0 ? (
            <CardRail onMore={() => navigate('/events')}>
              {events.map((event) => (
                <article key={event.key} className="sw-card s25-home-card">
                  <a href={event.url || CULTURE_CALENDAR_URL} target="_blank" rel="noopener noreferrer" className="s25-home-media">
                    <Photo src={event.image} />
                    <div>
                      <h3>{t(event.ko, event.en)}</h3>
                      <EventMeta event={event} />
                    </div>
                  </a>
                </article>
              ))}
            </CardRail>
          ) : <p className="s25-home-list-status">{t('행사 목록에서 최신 일정을 확인해 주세요.', 'Check the events page for the latest schedule.')}</p>}
        </section>
        <Footer />
      </main>
      {pickingCourse && <ItineraryPicker course={pickingCourse} onClose={() => setPickingCourse(null)} />}
      {showCoach && (
        <OnboardingCoach onFinish={(skipNextTime) => {
          finishCoach(skipNextTime)
          setShowCoach(false)
        }} />
      )}
    </>
  )
}
