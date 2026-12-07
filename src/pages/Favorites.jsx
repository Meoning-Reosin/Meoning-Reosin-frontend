import { placeName, placeAddress } from '../lib/placeEnglish.js'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listBookmarks } from '../api/bookmarks.js'
import { listBookmarkedCourses } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import LoginGate from '../components/LoginGate.jsx'
import Photo from '../components/Photo.jsx'
import PlaceActions from '../components/PlaceActions.jsx'
import PublicCourseCard from '../components/PublicCourseCard.jsx'
import Icon from '../components/icons.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const PAGE_SIZE = 100

function SavedPlace({ place, returnTo, onRemoved }) {
  const { t } = useLanguage()
  const name = placeName(place, t)
  const categories = place.categories ?? []
  const address = placeAddress(place, t)

  return (
    <div className="item saved-place-row">
      <Photo src={place.thumbnail_url} label={name} />
      <Link className="text" to={`/places/${place.place_id}`} state={{ appParent: returnTo }}>
        <h3>{name}</h3>
        {categories.length > 0 && (
          <div className="small saved-place-tags">
            {categories.map((category) => <span key={category.category_id}>#{category.name}</span>)}
          </div>
        )}
        {address && <div className="small saved-place-address">{address}</div>}
      </Link>
      <PlaceActions place={place} onBookmarkChange={(saved) => !saved && onRemoved(place.place_id)} />
    </div>
  )
}

function SavedSection({ label, empty, load, idKey, initiallyOpen, renderItems }) {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const [opened, setOpened] = useState(initiallyOpen)
  const [state, setState] = useState(null)
  const key = `${user.id}|${lang}`

  useEffect(() => {
    if (!opened && !initiallyOpen) return
    let cancelled = false

    async function loadItems() {
      const first = await load({ size: PAGE_SIZE })
      const items = [...(first.items ?? [])]
      const pageSize = first.size || PAGE_SIZE

      for (let page = 2; !cancelled && (page - 1) * pageSize < first.total; page++) {
        const next = await load({ page, size: pageSize })
        if (!next.items?.length) break
        items.push(...next.items)
      }

      if (!cancelled) setState({ key, items, error: false })
    }

    loadItems().catch(() => !cancelled && setState({ key, items: [], error: true }))
    return () => {
      cancelled = true
    }
  }, [initiallyOpen, key, load, opened])

  function removeItem(id) {
    setState((previous) => previous?.key === key
      ? { ...previous, items: previous.items.filter((item) => item[idKey] !== id) }
      : previous)
  }

  return (
    <details className="saved-section" open={initiallyOpen} onToggle={(event) => {
      if (event.currentTarget.open) setOpened(true)
    }}>
      <summary>
        {label}
        <Icon name="chevron" />
      </summary>
      <div className="saved-section-content">
        {state?.key !== key ? <p className="small" role="status">{t('불러오는 중…', 'Loading…')}</p>
          : state.error ? <p role="status">{t('목록을 불러오지 못했어요.', 'Could not load the list.')}</p>
          : state.items.length > 0 ? renderItems(state.items, removeItem)
          : <p className="small">{empty}</p>}
      </div>
    </details>
  )
}

function sectionPath(returnTo, section) {
  const [path, query] = returnTo.split('?')
  const params = new URLSearchParams(query)
  params.set('section', section)
  return path + '?' + params.toString()
}

export function SavedFavorites({ returnTo = '/favorites', defaultSection }) {
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const section = params.get('section')
  const openSection = section ?? defaultSection
  const placesReturnTo = sectionPath(returnTo, 'places')
  const coursesReturnTo = sectionPath(returnTo, 'courses')
  const loginReturnTo = { places: placesReturnTo, courses: coursesReturnTo }[section] ?? returnTo

  return (
    <LoginGate next={loginReturnTo} message={t('로그인하면 찜한 장소와 공개 코스를 볼 수 있어요.', 'Sign in to see your saved places and public walks.')}>
      <div className="saved-sections">
        <SavedSection
          label={t('내 찜 장소', 'Saved places')}
          empty={t('아직 찜한 장소가 없어요.', 'No saved places yet.')}
          load={listBookmarks}
          idKey="place_id"
          initiallyOpen={openSection === 'places'}
          renderItems={(places, removeItem) => places.map((place) => (
            <SavedPlace key={place.place_id} place={place} returnTo={placesReturnTo} onRemoved={removeItem} />
          ))}
        />
        <SavedSection
          label={t('내 찜 코스', 'Saved courses')}
          empty={t('아직 찜한 공개 코스가 없어요.', 'No saved public walks yet.')}
          load={listBookmarkedCourses}
          idKey="course_id"
          initiallyOpen={openSection === 'courses'}
          renderItems={(courses, removeItem) => (
            <div className="sw-community-grid">
              {courses.map((course) => (
                <PublicCourseCard key={course.course_id} course={course} next={coursesReturnTo} onUnsaved={removeItem} />
              ))}
            </div>
          )}
        />
      </div>
    </LoginGate>
  )
}

export default function Favorites() {
  const { t } = useLanguage()

  return (
    <>
      <Header title={t('내 찜 목록', 'My favorites')} />
      <main className="pad bottomspace">
        <h1>{t('내 찜 목록', 'My favorites')}</h1>
        <SavedFavorites />
      </main>
    </>
  )
}
