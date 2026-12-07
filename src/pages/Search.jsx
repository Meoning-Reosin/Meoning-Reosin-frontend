import { placeName, placeAddress, placeArea } from '../lib/placeEnglish.js'
import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { listAllPlaces } from '../api/places.js'
import { useGoBack } from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import PlaceActions from '../components/PlaceActions.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { local } from '../lib/storage.js'
import useListBookmarks from '../lib/useListBookmarks.js'

const HISTORY_KEY = 'places_search_recent'

const GROUPS = [
  ['all', '전체', 'All'],
  ['history', '역사', 'History'],
  ['sns', '사진 명소', 'Photo spots'],
  ['content', '문화·전시', 'Culture'],
]

function matchesTerms(place, terms) {
  const categories = (place.categories ?? []).map(({ name }) => name)
  const description = [place.name, place.name_en, place.area, place.address, placeName(place, (_, en) => en), placeAddress(place, (_, en) => en), ...categories].join(' ').toLowerCase()
  return terms.every((term) => description.includes(term))
}

function SearchHeader({ fromMap, returnTo }) {
  const { t } = useLanguage()
  const goBack = useGoBack()
  const label = t('뒤로', 'Back')

  return (
    <header className="places-header">
      {fromMap ? (
        <Link className="places-icon" to={returnTo} replace aria-label={label}>
          <Icon name="back" />
        </Link>
      ) : (
        <button type="button" className="places-icon" onClick={goBack} aria-label={label}>
          <Icon name="back" />
        </button>
      )}
      <h1>{t('장소 찾기', 'Find a place')}</h1>
    </header>
  )
}

function SearchResult({ place, mapReturnTo, onClick, onBookmarkChange }) {
  const { t } = useLanguage()
  const name = placeName(place, t)
  const mapParams = new URLSearchParams(mapReturnTo?.split('?')[1])
  mapParams.set('focus', String(place.place_id))
  const path = mapReturnTo ? '/places?' + mapParams.toString() : '/places/' + place.place_id

  return (
    <div className="places-search-row">
      <Link className="places-search-result places-list-entry" to={path} replace={Boolean(mapReturnTo)} onClick={onClick}>
        <Photo src={place.thumbnail_url} label={name} />
        <span>
          <strong>{name}</strong>
          <small>{placeArea(place, t)}</small>
        </span>
      </Link>
      <PlaceActions place={place} onBookmarkChange={onBookmarkChange} />
    </div>
  )
}

export default function Search() {
  const { lang, t } = useLanguage()
  const { state: navigation } = useLocation()
  const [params, setParams] = useSearchParams()
  const fromMap = params.get('from') === 'places'
  const group = params.get('group') ?? 'all'
  const q = params.get('q') ?? ''
  const [input, setInput] = useState(q)
  const [recent, setRecent] = useState(() => local.get(HISTORY_KEY, []))
  const [state, setState] = useState({ key: null, items: [], error: false })
  const key = `${lang}|${group}`
  const loading = state.key !== key
  const { items, updateBookmark } = useListBookmarks(loading ? null : state.items, 'places')

  useEffect(() => {
    const controller = new AbortController()
    const filters = { sort: 'bookmarks' }
    if (group !== 'all') filters.group = group

    listAllPlaces(filters, { signal: controller.signal })
      .then((data) => !controller.signal.aborted && setState({ key, items: data.items ?? [], error: false }))
      .catch(() => !controller.signal.aborted && setState({ key, items: [], error: true }))

    return () => {
      controller.abort()
    }
  }, [group, key])

  useEffect(() => {
    const timeout = setTimeout(() => {
      const term = input.trim()
      if (term === q) return

      const next = new URLSearchParams(params)
      if (term) next.set('q', term)
      else next.delete('q')
      setParams(next, { replace: true, state: navigation })
    }, 250)

    return () => clearTimeout(timeout)
  }, [input, navigation, params, q, setParams])

  function updateHistory(terms) {
    setRecent(terms)
    local.set(HISTORY_KEY, terms)
  }

  function remember(term) {
    if (term) updateHistory([term, ...recent.filter((item) => item !== term)].slice(0, 6))
  }

  function submitSearch(event) {
    event.preventDefault()
    const term = input.trim()
    const next = new URLSearchParams(params)
    if (term) next.set('q', term)
    else next.delete('q')
    remember(term)
    setInput(term)
    setParams(next, { replace: true, state: navigation })
  }

  function changeGroup(value) {
    const next = new URLSearchParams(params)
    next.set('group', value)
    setParams(next, { replace: true, state: navigation })
  }

  const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
  const results = items?.filter((place) => matchesTerms(place, terms)) ?? []
  const keywords = [...new Set(state.items.flatMap((place) => (place.categories ?? []).map(({ name }) => name)))].slice(0, 7)

  return (
    <>
      <SearchHeader fromMap={fromMap} returnTo={navigation?.returnTo ?? '/places'} />
      <main className="places-search-page">
        <form className="places-search-box" role="search" onSubmit={submitSearch}>
          <input
            type="search"
            value={input}
            maxLength={50}
            enterKeyHint="search"
            aria-label={t('장소 또는 키워드 검색', 'Search places or keywords')}
            placeholder={t('궁궐, 정동, 수원을 검색해 보세요', 'Search palaces, Jeong-dong or Suwon')}
            onChange={(event) => setInput(event.target.value)}
          />
          <button type="submit" className="places-icon" aria-label={t('검색', 'Search')}>
            <Icon name="search" />
          </button>
        </form>
        <Link className="places-photo-search" to="/capture">
          <Icon name="cam" />
          {t('사진으로 장소 찾기', 'Find a place from a photo')}
        </Link>

        {params.has('group') && (
          <div className="places-chips">
            {GROUPS.map(([value, ko, en]) => (
              <button type="button" key={value} aria-pressed={value === group} onClick={() => changeGroup(value)}>
                {t(ko, en)}
              </button>
            ))}
          </div>
        )}

        {!q && recent.length > 0 && (
          <section className="places-discovery">
            <div className="places-section-heading">
              <h2>{t('최근 검색', 'Recent searches')}</h2>
              <button type="button" onClick={() => updateHistory([])}>{t('검색기록 삭제', 'Clear history')}</button>
            </div>
            <div className="places-chips">
              {recent.map((term) => (
                <button type="button" key={term} onClick={() => setInput(term)}>{term}</button>
              ))}
            </div>
          </section>
        )}
        {!q && !loading && keywords.length > 0 && (
          <section className="places-discovery">
            <div className="places-section-heading">
              <h2>{t('추천 키워드', 'Suggested keywords')}</h2>
              <small>{t('찜 순 기준', 'By total saves')}</small>
            </div>
            <div className="places-chips">
              {keywords.map((term) => (
                <button type="button" key={term} onClick={() => setInput(term)}>{term}</button>
              ))}
            </div>
          </section>
        )}
        <section className="places-discovery">
          <h2>{q ? t('검색 결과', 'Search results') : t('이런 장소는 어때요?', 'Places to explore')}</h2>
          {loading && <p role="status">{t('관광지를 불러오는 중이에요.', 'Loading places.')}</p>}
          {!loading && state.error && (
            <p role="status">{t('목록을 불러오지 못했어요.', 'Could not load the list.')}</p>
          )}
          {!loading && !state.error && results.length === 0 && (
            <p role="status">
              {t('맞는 장소가 없어요. 다른 장소나 키워드를 검색해 보세요.', 'No matching places. Try another search.')}
            </p>
          )}
          {!loading && results.map((place) => (
            <SearchResult
              key={place.place_id}
              place={place}
              mapReturnTo={fromMap ? (navigation?.returnTo ?? '/places') : null}
              onClick={() => remember(input.trim())}
              onBookmarkChange={updateBookmark}
            />
          ))}
        </section>
      </main>
    </>
  )
}
