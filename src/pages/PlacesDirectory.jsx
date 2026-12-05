import { Link, useLocation, useSearchParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import PlaceActions from '../components/PlaceActions.jsx'
import { PlaceCatalogStatus, PlaceFilters } from '../components/PlaceDiscovery.jsx'
import Photo from '../components/Photo.jsx'
import Icon from '../components/icons.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { matchesPlaceGroup, orderPlaces, PLACE_RANKS, PLACE_THEMES } from '../lib/placeCatalog.js'
import usePlaceCatalog from '../lib/usePlaceCatalog.js'

const SORTS = [...PLACE_RANKS, { key: 'name', title: ['이름순', 'By name'] }]
const ALL_GROUPS = { key: 'all', title: ['전체', 'All'] }

function DirectoryRow({ place, returnTo, onBookmarkChange }) {
  const { t } = useLanguage()
  const name = t(place.name, place.name_en || place.name)
  const categories = place.categories?.map(({ name }) => name).join(' · ')

  return (
    <li className="places-search-row">
      <Link className="places-list-entry" to={`/places/${place.place_id}`} state={{ appParent: returnTo }}>
        <Photo src={place.thumbnail_url} label={name} loading="lazy" />
        <span>
          <strong>{name}</strong>
          <small>{place.area}</small>
          {categories && <small>{categories}</small>}
        </span>
      </Link>
      <PlaceActions place={place} onBookmarkChange={onBookmarkChange} />
    </li>
  )
}

export default function PlacesDirectory() {
  const { t, lang } = useLanguage()
  const { pathname, search, state } = useLocation()
  const [params, setParams] = useSearchParams()
  const { data, error, refresh } = usePlaceCatalog()
  const themeView = params.get('view') === 'themes'
  const rank = SORTS.find(({ key }) => key === params.get('rank'))?.key ?? PLACE_RANKS[0].key
  const theme = PLACE_THEMES.find(({ key }) => key === params.get('theme')) ?? PLACE_THEMES[0]
  const group = theme.groups.find(({ key }) => key === params.get('group'))

  function updateFilters(filters) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(filters)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true, state })
  }

  const items = data?.items ?? []
  const groups = group ? [group] : theme.groups
  const visible = themeView ? items.filter((place) => groups.some((item) => matchesPlaceGroup(place, item))) : items
  const { places, fallback, basis } = orderPlaces(visible, themeView ? 'name' : rank, lang)
  const title = t('관광 명소 전체보기', 'All places to visit')
  const region = params.get('region')
  const mapPath = region === 'suwon' || region === 'seoul' ? `/places?region=${region}` : '/places'

  return (
    <>
      <Header
        title={title}
        bell={false}
        actions={(
          <Link className="icon" to="/search?from=places" state={{ returnTo: mapPath }} aria-label={t('관광 명소 검색', 'Search places')}>
            <Icon name="search" />
          </Link>
        )}
      />
      <main className="places-directory pad bottomspace" aria-label={title}>
        <div className="sw-segments places-directory-tabs" role="group" aria-label={t('장소 목록 보기', 'Place lists')}>
          <button type="button" className={themeView ? undefined : 'active'} aria-pressed={!themeView} onClick={() => updateFilters({ view: null })}>
            {t('전체 장소', 'All places')}
          </button>
          <button type="button" className={themeView ? 'active' : undefined} aria-pressed={themeView} onClick={() => updateFilters({ view: 'themes' })}>
            {t('주제별로 둘러보기', 'Browse by theme')}
          </button>
        </div>
        {themeView ? (
          <>
            <PlaceFilters
              options={PLACE_THEMES}
              value={theme.key}
              onChange={(key) => updateFilters({ theme: key, group: null })}
              label={t('추천 주제', 'Themes')}
            />
            <PlaceFilters
              options={[ALL_GROUPS, ...theme.groups]}
              value={group?.key ?? ALL_GROUPS.key}
              onChange={(key) => updateFilters({ group: key === ALL_GROUPS.key ? null : key })}
              label={t('세부 주제', 'Topics')}
            />
            <p className="places-note">{t(...(group?.description ?? theme.intro))}</p>
          </>
        ) : (
          <PlaceFilters options={SORTS} value={rank} onChange={(key) => updateFilters({ rank: key })} label={t('장소 정렬', 'Sort places')} />
        )}
        {(!data || error) && <PlaceCatalogStatus error={error} onRetry={refresh} />}
        {data && (
          <>
            <div className="places-directory-summary">
              <p role="status">{t(`총 ${places.length}곳`, `${places.length} places`)}</p>
              {places.length > 0 && basis && <small role={fallback ? 'status' : undefined}>{t(...basis)}</small>}
            </div>
            {places.length > 0 ? (
              <ul className="places-directory-list">
                {places.map((place) => (
                  <DirectoryRow key={place.place_id} place={place} returnTo={pathname + search} onBookmarkChange={refresh} />
                ))}
              </ul>
            ) : <p className="places-message" role="status">{t('표시할 관광지가 없어요.', 'No places to show.')}</p>}
          </>
        )}
      </main>
    </>
  )
}
