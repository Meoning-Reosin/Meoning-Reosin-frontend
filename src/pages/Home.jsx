import { placeName, placeArea } from '../lib/placeEnglish.js'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listCourseFeed } from '../api/courseFeed.js'
import { listPlaces } from '../api/places.js'
import { useAuth } from '../auth/AuthContext.jsx'
import CardRail from '../components/CardRail.jsx'
import { CourseFeedLink } from '../components/CourseFeedMeta.jsx'
import EventMeta from '../components/EventMeta.jsx'
import Footer from '../components/Footer.jsx'
import Header, { BRAND_LOGO } from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import ItineraryPicker from '../components/ItineraryPicker.jsx'
import OnboardingCoach from '../components/OnboardingCoach.jsx'
import Photo from '../components/Photo.jsx'
import PlaceActions from '../components/PlaceActions.jsx'
import PublicCourseCopyButton from '../components/PublicCourseCopyButton.jsx'
import { CULTURE_CALENDAR_URL } from '../data/events.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { courseWalkTime, feedHasTransitLeg } from '../lib/courseRoute.js'
import { coachPending, finishCoach } from '../lib/entryFlow.js'
import { placeDirectoryUrl } from '../lib/placeCatalog.js'
import useCourseBookmark from '../lib/useCourseBookmark.js'
import useEvents from '../lib/useEvents.js'
import useListBookmarks from '../lib/useListBookmarks.js'

const CARD_COUNT = 5
const RANKING_COUNT = 10
const ALL_COURSES_PATH = '/explore'
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const SLIDE_INTERVAL_MS = 3000
const ALL_POPULAR_PLACES_PATH = placeDirectoryUrl({ rank: 'saved' })
const LOADING_LIST = { items: [], error: null, loading: true }

function useList(load, key) {
  const [list, setList] = useState(null)
  useEffect(() => {
    let cancelled = false
    load()
      .then((data) => !cancelled && setList({ key, items: data.items ?? [], error: null, loading: false }))
      .catch((error) => !cancelled && setList({ key, items: [], error, loading: false }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return list?.key === key ? list : LOADING_LIST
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
  const stories = places.map((place) => ({
    key: place.place_id,
    name: placeName(place, t),
    caption: placeArea(place, t),
    image: place.thumbnail_url,
    to: '/places/' + place.place_id,
  }))
  const active = Math.min(index, Math.max(0, stories.length - 1))

  useEffect(() => {
    if (paused || stories.length < 2) return
    timer.current = window.setInterval(() => {
      if (!document.hidden) moveStory(track.current, 1, stories.length)
    }, SLIDE_INTERVAL_MS)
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
    <section className="s25-home-hero" aria-label={t('인기 여행 장소', 'Popular places')}>
      <div className="s25-home-track" ref={track} onScroll={synchronize}>
        {stories.length ? stories.map((story, position) => (
          <article key={story.key} className="s25-home-story" aria-hidden={position !== active}>
            <Photo
              key={story.image ?? story.key}
              src={story.image}
              label={story.name}
              loading={position === 0 ? 'eager' : 'lazy'}
            />
            <div className="s25-home-story-copy">
              <small>{story.caption}</small>
              {position === 0 ? <h1>{story.name}</h1> : <h2>{story.name}</h2>}
            </div>
          </article>
        )) : (
          <article className="s25-home-story">
            <Photo src="/assets/hanok.jpg" label={t('서울의 한옥', 'Hanok in Seoul')} loading="eager" />
            <div className="s25-home-story-copy">
              <h1>{t('옛것을 벗 삼아, 서울을 걷다.', 'Walk Seoul, with the past.')}</h1>
            </div>
          </article>
        )}
      </div>
      <div className="s25-home-hero-controls">
        <Link to={stories[active]?.to ?? '/places'}>
          {stories.length ? t('장소 보기', 'View place') : t('역사 명소 둘러보기', 'Explore historic places')}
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

function SectionHead({ id, title, to, linkLabel }) {
  const { t } = useLanguage()
  return (
    <div className="s25-home-section-head">
      <h2 id={id}>{title}</h2>
      <Link to={to}>
        {linkLabel ?? t('전체 보기', 'See all')} <Icon name="arrow" />
      </Link>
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

function PopularPlaceCard({ place, rank, onBookmarkChange }) {
  const { t } = useLanguage()
  const name = placeName(place, t)

  return (
    <article className="sw-card s25-home-card s25-home-course-card s25-home-place-card">
      <Link to={`/places/${place.place_id}`} className="s25-home-course-link">
        <Photo src={place.thumbnail_url} label={name} />
        <span className="sw-rank">{rank}</span>
        <div className="s25-home-course-copy">
          <h3>{name}</h3>
          {placeArea(place, t) && <p>{placeArea(place, t)}</p>}
        </div>
      </Link>
      <PlaceActions place={place} className="s25-home-place-actions places-card-actions" onBookmarkChange={onBookmarkChange} />
    </article>
  )
}

function CourseCard({ course, rank, onAdd, onBookmarkChange }) {
  const { t } = useLanguage()
  const { user } = useAuth()
  const isPublic = course.type === 'public'
  const isMine = course.author.user_id != null && course.author.user_id === user?.id
  const bookmark = useCourseBookmark(isPublic ? course : null, { next: '/', onChange: onBookmarkChange })
  const courseType = isPublic ? t('공개 코스', 'Public walk') : t('공식 코스', 'Official walk')
  const visitMinutes = course.total_visit_minutes
  const walkTime = isPublic ? courseWalkTime(course, t) : ''
  const hasTransitLeg = isPublic && feedHasTransitLeg(course)
  const added = course.itinerary_count

  return (
    <article className="sw-card s25-home-card s25-home-course-card">
      <CourseFeedLink course={course} className="s25-home-course-link">
        <Photo src={course.thumbnail_url} />
        <span className="sw-rank">{rank}</span>
        <div className="s25-home-course-copy">
          <h3>{course.title}</h3>
          <p>
            {courseType}
            {Number.isFinite(visitMinutes) && (
              <> · {t(`관람시간 약 ${visitMinutes}분`, `About ${visitMinutes} min to visit`)}</>
            )}
          </p>
          {walkTime && <p>{walkTime}</p>}
          {hasTransitLeg && (
            <p className="course-transit-note">{t('대중교통 추천 구간 있음', 'Public transit recommended for part of this walk')}</p>
          )}
          {Number.isSafeInteger(added) && added >= 0 && (
            <p>{t(`${added}명이 담았어요`, `${added} ${added === 1 ? 'person' : 'people'} added this walk`)}</p>
          )}
        </div>
      </CourseFeedLink>
      {isPublic ? (
        <>
          <button
            type="button"
            className="s25-home-card-action s25-home-course-heart"
            aria-label={bookmark.saved
              ? t(`${course.title} 찜 해제`, `Remove ${course.title} from saves`)
              : t(`${course.title} 찜하기`, `Save ${course.title}`)}
            aria-pressed={bookmark.saved}
            disabled={bookmark.busy}
            onClick={bookmark.toggle}
          >
            <Icon name="heart" />
          </button>
          <PublicCourseCopyButton course={{ ...course, is_mine: isMine }} next="/" className="s25-home-card-action" iconOnly />
        </>
      ) : (
        <button
          type="button"
          className="s25-home-card-action"
          aria-label={t(`${course.title} 일정에 추가`, `Add ${course.title} to a walk`)}
          onClick={() => onAdd({ course_id: course.course_id, title: course.title })}
        >
          <Icon name="calendarPlus" />
        </button>
      )}
    </article>
  )
}

function SuwonBanner() {
  const { t } = useLanguage()

  return (
    <Link to="/places/suwon" className="s25-home-feature">
      <Photo src="/assets/suwon-janganmun.jpg" />
      <div className="s25-home-feature-copy">
        <small>{t('새로 추가된 지역', 'New region')}</small>
        <h2>{t('새로 만나는 수원', 'Discover Suwon')}</h2>
        <p>{t('수원화성에서 정조의 도시를 걸어보세요.', 'Walk through King Jeongjo’s city at Suwon Hwaseong.')}</p>
      </div>
      <Icon name="arrow" />
    </Link>
  )
}

export default function Home() {
  const { lang, t } = useLanguage()
  const { requireLogin } = useAuth()
  const navigate = useNavigate()
  const [pickingCourse, setPickingCourse] = useState(null)
  const [showCoach, setShowCoach] = useState(coachPending)
  const { events } = useEvents()
  const popularPlaces = useList(() => listPlaces({ sort: 'bookmarks', size: RANKING_COUNT }), lang)
  const courses = useList(() => listCourseFeed({ size: RANKING_COUNT }), lang)
  const placeBookmarks = useListBookmarks(popularPlaces.items, 'places')
  const courseBookmarks = useListBookmarks(courses.items, 'courses')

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
        <StoryBanner places={popularPlaces.items.slice(0, CARD_COUNT)} />

        <section className="s25-home-section" aria-labelledby="home-places-title">
          <SectionHead id="home-places-title" title={t('인기 여행 장소 TOP 10', 'Top 10 places')} to={ALL_POPULAR_PLACES_PATH} />
          <ListStatus
            list={popularPlaces}
            empty={t('표시할 여행 장소가 없어요.', 'No places to show.')}
          />
          {popularPlaces.items.length > 0 && (
            <CardRail onMore={() => navigate(ALL_POPULAR_PLACES_PATH)}>
              {placeBookmarks.items.map((place, index) => (
                <PopularPlaceCard
                  key={place.place_id}
                  place={place}
                  rank={index + 1}
                  onBookmarkChange={placeBookmarks.updateBookmark}
                />
              ))}
            </CardRail>
          )}
        </section>

        <section className="s25-home-section s25-home-popular-courses" aria-labelledby="home-courses-title">
          <SectionHead id="home-courses-title" title={t('인기 여행 코스 TOP 10', 'Top 10 walks')} to={ALL_COURSES_PATH} />
          <ListStatus list={courses} empty={t('표시할 여행 코스가 없어요.', 'No walks to show.')} />
          {courses.items.length > 0 && (
            <CardRail onMore={() => navigate(ALL_COURSES_PATH)}>
              {courseBookmarks.items.map((course, index) => (
                <CourseCard
                  key={`${course.type}:${course.course_id}`}
                  course={course}
                  rank={index + 1}
                  onBookmarkChange={courseBookmarks.updateBookmark}
                  onAdd={(selected) => requireLogin('/', 'itinerary') && setPickingCourse(selected)}
                />
              ))}
            </CardRail>
          )}
        </section>

        <SuwonBanner />

        <section className="s25-home-section s25-home-events" aria-labelledby="home-events-title">
          <SectionHead
            id="home-events-title"
            title={t('축제 행사 소식', 'Festival and event news')}
            to="/events"
            linkLabel={t('더보기', 'See more')}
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
