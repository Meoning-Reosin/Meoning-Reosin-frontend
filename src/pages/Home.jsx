import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listCourses, listPlaces } from '../api/places.js'
import { listPublicCourses } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import CardRail from '../components/CardRail.jsx'
import EventMeta from '../components/EventMeta.jsx'
import Footer from '../components/Footer.jsx'
import Header, { BRAND_LOGO } from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import ItineraryPicker from '../components/ItineraryPicker.jsx'
import LocationStatus from '../components/LocationStatus.jsx'
import OnboardingCoach from '../components/OnboardingCoach.jsx'
import Photo from '../components/Photo.jsx'
import PlaceActions from '../components/PlaceActions.jsx'
import PublicCourseCopyButton from '../components/PublicCourseCopyButton.jsx'
import { CULTURE_CALENDAR_URL } from '../data/events.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { coachPending, finishCoach, locationAllowed } from '../lib/entryFlow.js'
import useCourseBookmark from '../lib/useCourseBookmark.js'
import useCurrentPosition from '../lib/useCurrentPosition.js'
import useEvents from '../lib/useEvents.js'

const CARD_COUNT = 5
const RANKING_COUNT = 10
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

async function loadRankedCourses(period) {
  const response = await listPublicCourses({ period, size: RANKING_COUNT })
  const items = response.items ?? []
  const ranked = response.ranking_period === period && items.every(
    (course) => Number.isInteger(course.period_bookmark_count) && course.period_bookmark_count >= 0,
  )
  return {
    period,
    ranked,
    items: ranked
      ? items.filter((course) => course.period_bookmark_count > 0)
        .toSorted((a, b) => b.period_bookmark_count - a.period_bookmark_count)
        .slice(0, RANKING_COUNT)
      : [],
  }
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
    <section className="s25-home-hero" aria-label={t('인기 역사 명소', 'Popular historic places')}>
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

function SectionHead({ id, title, to, action, externalHref }) {
  const { t } = useLanguage()
  return (
    <div className="s25-home-section-head">
      <div className="s25-home-section-title">
        <h2 id={id}>{title}</h2>
        {action}
      </div>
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

function LocationPin({ allowed, status, onClick }) {
  const { t } = useLanguage()
  const label = allowed
    ? status === 'denied'
      ? t('위치 사용에 동의했어요 · 브라우저 위치 권한 확인', 'Location consent is on · Check browser permission')
      : t('위치 사용에 동의했어요 · 현재 위치 확인', 'Location consent is on · Find your location')
    : t('위치 사용에 동의하지 않았어요 · 위치 권한 설정', 'Location consent is off · Set location permission')

  return (
    <button type="button" className="s25-home-location-pin" data-location-consent={allowed ? 'allowed' : 'off'}
      aria-label={label} title={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z" />
        <circle cx="12" cy="10" r="2.2" />
        {!allowed && <path d="m4 3 16 18" />}
      </svg>
    </button>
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

function CourseCard({ course, shared, onAdd, onBookmarkChange }) {
  const { t } = useLanguage()
  const title = shared ? course.title : t(course.title, course.title_en)
  const bookmark = useCourseBookmark(shared ? course : null, { next: '/', onChange: onBookmarkChange })
  const visitMinutes = course.total_visit_minutes
  const minutes = visitMinutes ?? course.total_minutes
  return (
    <article className="sw-card s25-home-card">
      <Link to={(shared ? '/community/' : '/courses/') + course.course_id} className="s25-home-media">
        <Photo src={course.thumbnail_url} />
        <h3>{title}</h3>
      </Link>
      {shared ? (
        <div className="s25-home-card-actions">
          <button
            type="button"
            className="s25-home-card-action"
            disabled={bookmark.busy}
            aria-label={t(title + ' 찜', 'Save ' + title)}
            aria-pressed={bookmark.saved}
            onClick={bookmark.toggle}
          >
            <Icon name="heart" />
          </button>
          <PublicCourseCopyButton course={course} next="/" className="s25-home-card-action" iconOnly />
        </div>
      ) : (
        <button
          type="button"
          className="s25-home-card-action"
          aria-label={t(`${title} 일정에 추가`, `Add ${title} to a walk`)}
          onClick={() => onAdd({ course_id: course.course_id, title })}
        >
          <Icon name="plan" />
        </button>
      )}
      <p className="s25-home-meta">
        {minutes != null && (
          <span>{visitMinutes != null ? t('관람시간 약 ', 'Visit time about ') : t('총 소요 약 ', 'Total time about ')}{minutes}{t('분', ' min')}</span>
        )}
        {shared && <span>{t('기간 찜 ', 'Saves this period ')}{course.period_bookmark_count}</span>}
      </p>
    </article>
  )
}

function PlaceCard({ place }) {
  const { t } = useLanguage()
  const title = t(place.name, place.name_en)
  const distance = place.distance_m == null ? '' : place.distance_m < 1000
    ? place.distance_m + ' m' : (place.distance_m / 1000).toFixed(1) + ' km'
  return (
    <article className="sw-card s25-home-card">
      <Link to={'/places/' + place.place_id} className="s25-home-media">
        <Photo src={place.thumbnail_url} />
        <h3>{title}</h3>
      </Link>
      <PlaceActions place={place} className="s25-home-card-actions" />
      <p className="s25-home-meta">{[place.area, distance].filter(Boolean).join(' · ')}</p>
    </article>
  )
}

export default function Home() {
  const { lang, t } = useLanguage()
  const { user, requireLogin } = useAuth()
  const navigate = useNavigate()
  const { coords, status, refresh } = useCurrentPosition()
  const [coursePeriod, setCoursePeriod] = useState('daily')
  const [rankingRevision, setRankingRevision] = useState(0)
  const [placeSort, setPlaceSort] = useState(null)
  const [pickingCourse, setPickingCourse] = useState(null)
  const [showCoach, setShowCoach] = useState(coachPending)
  const { events } = useEvents()
  const nearby = placeSort !== 'bookmarks' && Boolean(coords)
  const popularPlaces = useList(() => listPlaces({ sort: 'bookmarks', size: CARD_COUNT }), [lang, user?.id])
  const nearbyPlaces = useList(
    () => nearby ? listPlaces({ sort: 'distance', lat: coords.lat, lng: coords.lng, size: CARD_COUNT }) : Promise.resolve({ items: [] }),
    [lang, user?.id, nearby, coords?.lat, coords?.lng],
  )
  const curated = useList(() => listCourses({ size: CARD_COUNT }), [lang])
  const shared = useList(() => loadRankedCourses(coursePeriod), [coursePeriod, lang, user?.id, rankingRevision])

  const places = nearby ? nearbyPlaces : popularPlaces
  const activeRanking = shared.period === coursePeriod && shared.ranked
  const rankingLoading = shared.period !== coursePeriod && !shared.error
  const hasPeriodCourses = activeRanking && shared.items.length > 0
  const courses = hasPeriodCourses ? shared.items : curated.items
  const courseStatus = {
    items: courses, loading: rankingLoading || curated.loading, error: shared.error || curated.error,
  }
  const allCourses = hasPeriodCourses ? '/community' : '/courses'
  const featured = curated.items[0]
  const rankingNote = rankingLoading
    ? t('순위를 불러오는 동안 추천 코스를 보여드려요.', 'Showing recommended walks while ranking loads.')
    : activeRanking
      ? t('이 기간의 찜이 없어 추천 코스를 보여드려요.', 'Showing recommended walks while this period has no saves.')
      : t('기간별 찜 순위 준비 중 · 추천 코스', 'Period rankings are coming · Recommended walks')

  function chooseDistance() {
    if (!locationAllowed()) {
      navigate('/location')
      return
    }
    setPlaceSort('distance')
    if (!coords && status !== 'pending') refresh()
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
          <SectionHead id="home-courses-title" title={t('인기 여행 코스 TOP 10', 'Top 10 walks')} to={allCourses} />
          <div className="s25-home-chips" role="group" aria-label={t('찜 집계 기간', 'Save ranking period')}>
            {[
              ['daily', t('일간', 'Daily')],
              ['weekly', t('주간', 'Weekly')],
              ['monthly', t('월간', 'Monthly')],
            ].map(([period, label]) => (
              <button key={period} type="button" aria-pressed={coursePeriod === period} onClick={() => setCoursePeriod(period)}>{label}</button>
            ))}
          </div>
          {!hasPeriodCourses && courses.length > 0 && (
            <p className="s25-home-list-status">{rankingNote}</p>
          )}
          <ListStatus list={courseStatus} empty={t('표시할 여행 코스가 없어요.', 'No walks to show.')} />
          {courses.length > 0 && (
            <CardRail key={coursePeriod} onMore={() => navigate(allCourses)}>
              {courses.map((course) => (
                <CourseCard key={(hasPeriodCourses ? 'public-' : 'recommended-') + course.course_id}
                  course={course}
                  shared={hasPeriodCourses}
                  onAdd={(selected) => requireLogin('/') && setPickingCourse(selected)}
                  onBookmarkChange={() => setRankingRevision((value) => value + 1)}
                />
              ))}
            </CardRail>
          )}
        </section>

        {featured && (
          <Link to={'/courses/' + featured.course_id} className="s25-home-feature">
            <Photo src={featured.thumbnail_url ?? '/assets/wall.jpg'} />
            <div className="s25-home-feature-copy">
              <small>{t('추천 산책', 'Recommended walk')}</small>
              <h2>{t(featured.title, featured.title_en)}</h2>
              {featured.subtitle && <p>{featured.subtitle}</p>}
            </div>
            <Icon name="arrow" />
          </Link>
        )}

        <section className="s25-home-section s25-home-places" aria-labelledby="home-places-title">
          <SectionHead id="home-places-title" title={t('추천 역사 명소', 'Historic places')} to="/places"
            action={<LocationPin allowed={locationAllowed()} status={status} onClick={chooseDistance} />} />
          <div className="s25-home-chips" role="group" aria-label={t('역사 명소 정렬', 'Sort historic places')}>
            <button type="button" aria-pressed={!nearby} onClick={() => setPlaceSort('bookmarks')}>
              {t('찜 순', 'Most saved')}
            </button>
            <button type="button" aria-pressed={nearby} onClick={chooseDistance}>
              {t('거리순', 'Nearest')}
            </button>
          </div>
          <LocationStatus status={status} />
          <ListStatus list={places} empty={t('표시할 장소가 없어요.', 'No places to show.')} />
          {places.items.length > 0 && (
            <CardRail key={nearby ? 'distance' : 'bookmarks'} places onMore={() => navigate('/places')}>
              {places.items.map((place) => (
                <PlaceCard key={place.place_id} place={place} />
              ))}
            </CardRail>
          )}
        </section>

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
