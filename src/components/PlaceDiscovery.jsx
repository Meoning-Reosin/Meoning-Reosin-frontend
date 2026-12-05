import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { matchesPlaceGroup, orderPlaces, placeDirectoryUrl, PLACE_RANKS, PLACE_THEMES } from '../lib/placeCatalog.js'
import CardRail from './CardRail.jsx'
import Icon from './icons.jsx'
import PlaceActions from './PlaceActions.jsx'
import Photo from './Photo.jsx'

const PLACE_PREVIEW_COUNT = 3

export function PlaceFilters({ options, value, onChange, label }) {
  const { t } = useLanguage()

  return (
    <div className="places-chips" role="group" aria-label={label}>
      {options.map(({ key, title }) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
          {t(...title)}
        </button>
      ))}
    </div>
  )
}

export function PlaceCatalogStatus({ error, onRetry }) {
  const { t } = useLanguage()

  if (error) {
    return (
      <div className="places-message">
        <p role="status">{t('관광지 목록을 불러오지 못했어요.', 'Could not load places.')}</p>
        <button className="places-more" type="button" onClick={onRetry}>{t('다시 시도', 'Try again')}</button>
      </div>
    )
  }

  return <p className="places-message" role="status">{t('관광지를 불러오는 중이에요.', 'Loading places.')}</p>
}

function PlaceCard({ place, ranked = false, onBookmarkChange }) {
  const { t } = useLanguage()
  const name = t(place.name, place.name_en)
  const detail = '/places/' + place.place_id
  const categories = (place.categories ?? []).slice(0, 2).map((category) => category.name)

  return (
    <article className={ranked ? 'places-rank-card' : 'places-theme-card'}>
      <Link className="places-card-photo" to={detail} aria-label={name}>
        <Photo src={place.thumbnail_url} label={name} />
      </Link>
      <div className="places-card-caption">
        <Link to={detail}><h3>{name}</h3></Link>
        <small>{place.area}</small>
        {!ranked && categories.length > 0 && <p>{categories.join(' · ')}</p>}
      </div>
      <PlaceActions place={place} className="places-card-actions" onBookmarkChange={onBookmarkChange} />
    </article>
  )
}

function MoreLink({ to, children }) {
  return <Link className="places-rank-all" to={to}>{children} <Icon name="arrow" /></Link>
}

function PlacePreviewList({ places, moreTo, onBookmarkChange }) {
  const { t } = useLanguage()

  return (
    <>
      <div className="places-preview-cards">
        {places.slice(0, PLACE_PREVIEW_COUNT).map((place) => (
          <PlaceCard key={place.place_id} place={place} onBookmarkChange={onBookmarkChange} />
        ))}
      </div>
      {places.length > PLACE_PREVIEW_COUNT && (
        <Link className="places-more places-preview-more" to={moreTo}>{t('+ 더보기', '+ Show more')}</Link>
      )}
    </>
  )
}

function TopicGroup({ group, theme, onBookmarkChange }) {
  const { t } = useLanguage()
  const moreTo = placeDirectoryUrl({ view: 'themes', theme, group: group.key })

  return (
    <section className="places-topic-group">
      <h3>{t(...group.title)}</h3>
      <p className="places-note">{t(...group.description)}</p>
      <PlacePreviewList places={group.places} moreTo={moreTo} onBookmarkChange={onBookmarkChange} />
    </section>
  )
}

export default function PlaceDiscovery({ places, updatedAt, onBookmarkChange }) {
  const { t, lang } = useLanguage()
  const [rank, setRank] = useState(PLACE_RANKS[0].key)
  const [theme, setTheme] = useState(PLACE_THEMES[0].key)
  const { places: ranked, fallback, basis } = orderPlaces(places, rank, lang)
  const freshness = !fallback && places.length > 0 && Number.isFinite(Date.parse(updatedAt))
    ? new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'Asia/Seoul' }).format(new Date(updatedAt)) : null
  const activeTheme = PLACE_THEMES.find(({ key }) => key === theme)
  const groups = activeTheme.groups.map((group) => ({
    ...group,
    places: places.filter((place) => matchesPlaceGroup(place, group)),
  })).filter((group) => group.places.length > 0)
  const empty = t('등록된 관광지가 없어요.', 'No places are listed yet.')

  return (
    <>
      <section className="places-discovery" aria-labelledby="places-rank">
        <div className="places-section-heading">
          <h2 id="places-rank">{t('많이 찾는 장소', 'Popular places')}</h2>
          <MoreLink to={placeDirectoryUrl({ rank })}>{t('전체보기', 'See all')}</MoreLink>
        </div>
        <PlaceFilters options={PLACE_RANKS} value={rank} onChange={setRank} label={t('인기 장소 기준', 'Place ranking')} />
        {ranked.length > 0 ? (
          <div className="places-rank-grid">
            {ranked.slice(0, PLACE_PREVIEW_COUNT).map((place) => (
              <PlaceCard key={place.place_id} place={place} ranked onBookmarkChange={onBookmarkChange} />
            ))}
          </div>
        ) : <p className="places-note">{empty}</p>}
        {ranked.length > 0 && (basis || freshness) && (
          <div className="places-rank-meta">
            {basis && <small role={fallback ? 'status' : undefined}>{t(...basis)}</small>}
            {freshness && <small className="places-rank-freshness">{freshness} {t('업데이트', 'updated')}</small>}
          </div>
        )}
      </section>
      <section className="places-discovery places-topics" aria-labelledby="places-topics">
        <div className="places-section-heading">
          <h2 id="places-topics">{t('주제별로 둘러보기', 'Browse by theme')}</h2>
          <MoreLink to={placeDirectoryUrl({ view: 'themes', theme })}>{t('더보기', 'See more')}</MoreLink>
        </div>
        <PlaceFilters options={PLACE_THEMES} value={theme} onChange={setTheme} label={t('추천 주제', 'Themes')} />
        <p className="places-note">{t(...activeTheme.intro)}</p>
        {groups.length > 0 ? (
          <CardRail key={theme} iconArrows centerOn=".places-theme-card:nth-child(2), .places-theme-card:only-child">
            {groups.map((group) => (
              <TopicGroup key={group.key} group={group} theme={theme} onBookmarkChange={onBookmarkChange} />
            ))}
          </CardRail>
        ) : <p className="places-note">{t('이 주제에 해당하는 관광지가 없어요.', 'There are no places for this theme.')}</p>}
      </section>

    </>
  )
}
