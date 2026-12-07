import { placeName, placeArea } from '../lib/placeEnglish.js'
import { Link, useLocation } from 'react-router-dom'
import PlaceActions from '../components/PlaceActions.jsx'
import { PlaceCatalogStatus } from '../components/PlaceDiscovery.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { matchesPlaceGroup, orderPlaces } from '../lib/placeCatalog.js'
import usePlaceCatalog from '../lib/usePlaceCatalog.js'

function DirectoryRow({ place, returnTo, onBookmarkChange }) {
  const { t } = useLanguage()
  const name = placeName(place, t)
  const categories = place.categories?.map(({ name }) => name).join(' · ')

  return (
    <li className="places-search-row">
      <Link className="places-list-entry" to={`/places/${place.place_id}`} state={{ appParent: returnTo }}>
        <Photo src={place.thumbnail_url} label={name} loading="lazy" />
        <span>
          <strong>{name}</strong>
          <small>{placeArea(place, t)}</small>
          {categories && <small>{categories}</small>}
        </span>
      </Link>
      <PlaceActions place={place} onBookmarkChange={onBookmarkChange} />
    </li>
  )
}

export default function PlacesDirectory({ rank, groups, sortControl }) {
  const { t, lang } = useLanguage()
  const { pathname, search } = useLocation()
  const { data, error, refresh, updateBookmark } = usePlaceCatalog()
  const items = data?.items ?? []
  const visible = groups.length ? items.filter((place) => groups.some((group) => matchesPlaceGroup(place, group))) : items
  const { places, fallback, basis } = orderPlaces(visible, rank, lang)

  return (
    <>
      <div className="explore-sort">
        {data && (
          <p className="explore-result-count" role="status">{t(`총 ${places.length}곳`, `${places.length} places`)}</p>
        )}
        {sortControl}
      </div>
      {places.length > 0 && fallback && <small role="status">{t(...basis)}</small>}
      {(!data || error) && <PlaceCatalogStatus error={error} onRetry={refresh} />}
      {data && (
        <>
          {places.length > 0 ? (
            <ul className="places-directory-list">
              {places.map((place) => (
                <DirectoryRow key={place.place_id} place={place} returnTo={pathname + search} onBookmarkChange={updateBookmark} />
              ))}
            </ul>
          ) : <p className="places-message" role="status">{t('표시할 관광지가 없어요.', 'No places to show.')}</p>}
        </>
      )}
    </>
  )
}
