import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import { PlaceFilters } from '../components/PlaceDiscovery.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { placeDirectoryUrl, PLACE_SORTS, PLACE_THEMES } from '../lib/placeCatalog.js'
import { COURSE_SORTS } from '../lib/courseCatalog.js'
import { CourseList } from './Courses.jsx'
import PlacesDirectory from './PlacesDirectory.jsx'

const ALL = { key: '', title: ['전체보기', 'Browse all'] }

export function LegacyPlacesDirectory() {
  const { state } = useLocation()
  const [params] = useSearchParams()
  return <Navigate replace to={placeDirectoryUrl(Object.fromEntries(params))} state={state} />
}

export default function Explore() {
  const { t } = useLanguage()
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const placesTab = params.get('tab') === 'places'
  const title = t('전체 관광지', 'All places')
  const theme = PLACE_THEMES.find(({ key }) => key === params.get('theme'))
    ?? (params.get('view') === 'themes' ? PLACE_THEMES[0] : undefined)
  const group = theme?.groups.find(({ key }) => key === params.get('group'))
  const selectedGroups = group ? [group] : theme?.groups ?? []
  const sortOptions = placesTab ? PLACE_SORTS : COURSE_SORTS
  const sortParam = placesTab ? 'rank' : 'sort'
  const sort = sortOptions.find(({ key }) => key === params.get(sortParam))?.key ?? ''
  const region = params.get('region')
  const mapPath = region === 'suwon' || region === 'seoul' ? '/places?region=' + region : '/places'

  function updateFilters(filters) {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [key, value] of Object.entries(filters)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true, state })
  }

  function resetFilters() {
    updateFilters({ [sortParam]: null, theme: null, group: null, view: null, category_id: null, type: null })
  }

  function switchTab(showPlaces) {
    if (showPlaces === placesTab) return
    const next = new URLSearchParams()
    if (showPlaces) next.set('tab', 'places')
    if (region) next.set('region', region)
    setParams(next, { replace: true, state })
  }

  function changeCategory(row, key) {
    const selected = group?.key === key
    updateFilters({ view: null, theme: selected ? null : row.key, group: selected ? null : key })
  }

  const sortControl = (
    <details key={sortParam} className="explore-filter">
      <summary>
        <span>{t(...(sortOptions.find(({ key }) => key === sort) ?? ALL).title)}</span>
        <Icon name="chevron" />
      </summary>
      <div className="explore-filter-options" role="group" aria-label={t('정렬', 'Sort')}>
        {[ALL, ...sortOptions].map(({ key, title }) => (
          <button key={key} type="button" aria-pressed={sort === key} onClick={(event) => {
            const details = event.currentTarget.closest('details')
            details.open = false
            details.querySelector('summary').focus()
            if (key) updateFilters({ [sortParam]: key })
            else resetFilters()
          }}>
            {t(...title)}
          </button>
        ))}
      </div>
    </details>
  )

  return (
    <>
      <Header title={title} bell={false} actions={placesTab && (
        <Link className="icon" to="/search?from=places" state={{ returnTo: mapPath }} aria-label={t('관광 명소 검색', 'Search places')}>
          <Icon name="search" />
        </Link>
      )} />
      <main className="places-directory explore-page pad bottomspace" aria-label={title}>
        <div className="sw-segments sw-segments--filled places-directory-tabs" role="group" aria-label={t('목록 선택', 'Browse lists')}>
          <button type="button" className={placesTab ? undefined : 'active'} aria-pressed={!placesTab} onClick={() => switchTab(false)}>
            {t('코스', 'Walks')}
          </button>
          <button type="button" className={placesTab ? 'active' : undefined} aria-pressed={placesTab} onClick={() => switchTab(true)}>
            {t('장소', 'Places')}
          </button>
        </div>
        {placesTab && (
          <div className="explore-categories">
            {PLACE_THEMES.map((row) => (
              <div className="explore-category-row" key={row.key}>
                <span>{t(...row.title)}</span>
                <PlaceFilters
                  options={row.groups}
                  value={group?.key}
                  onChange={(key) => changeCategory(row, key)}
                  label={t(...row.title)}
                />
              </div>
            ))}
          </div>
        )}
        {placesTab ? (
          <PlacesDirectory rank={sort || 'name'} groups={selectedGroups} sortControl={sortControl} />
        ) : (
          <CourseList allCourses sortControl={sortControl} />
        )}
      </main>
    </>
  )
}
