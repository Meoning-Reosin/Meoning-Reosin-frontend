import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import CardRail from './CardRail.jsx'
import PlaceActions from './PlaceActions.jsx'
import Photo from './Photo.jsx'
import Icon from './icons.jsx'

const PLACE_PREVIEW_COUNT = 3

const PLACE_RANKS = [
  { key: 'recent', title: ['지금 인기', 'Trending now'], count: 'recent_bookmark_count' },
  { key: 'saved', title: ['찜 수 많은', 'Most saved'], count: 'bookmark_count' },
  { key: 'courses', title: ['코스 저장 수 많은', 'Most saved in walks'], count: 'saved_course_count' },
]

// 관광지 API의 category_id를 화면의 주제 그룹에 연결한다.
const PLACE_THEMES = [
  {
    key: 'era',
    title: ['시대', 'Era'],
    intro: [
      '조선부터 개화기와 독립운동까지, 시대가 바뀌는 풍경을 만나보세요.',
      'Walk from Joseon through the Enlightenment era and the independence movement.',
    ],
    groups: [
      {
        ids: [1],
        title: ['조선', 'Joseon'],
        description: ['왕조가 세운 도시의 모습을 둘러보세요.', 'Explore the city shaped by a dynasty.'],
      },
      {
        ids: [2, 3],
        title: ['개화기·대한제국', 'Enlightenment era and Korean Empire'],
        description: ['근대가 시작된 거리의 흔적을 따라가 보세요.', 'Follow the traces of early modern history.'],
      },
      {
        ids: [4],
        title: ['독립운동', 'Independence movement'],
        description: ['독립운동의 이야기가 남은 자리를 만나보세요.', 'Visit places that hold stories of independence.'],
      },
    ],
  },
  {
    key: 'religion',
    title: ['종교', 'Religion'],
    intro: ['서로 다른 믿음이 도시에 남긴 이야기를 따라 걸어보세요.', 'Explore what different faiths left in the city.'],
    groups: [
      {
        ids: [6],
        title: ['종교와 교육의 흔적', 'Faith and education'],
        description: ['신앙과 배움의 역사가 남은 장소를 만나보세요.', 'See how faith and education shaped these places.'],
      },
    ],
  },
  {
    key: 'architecture',
    title: ['건물', 'Architecture'],
    intro: ['시대에 따라 달라진 건물의 모습과 쓰임을 비교해 보세요.', 'Compare how buildings looked and were used across eras.'],
    groups: [
      {
        ids: [1],
        title: ['조선의 건축', 'Joseon architecture'],
        description: ['도시의 상징이 된 건축을 살펴보세요.', 'Look at the buildings that became symbols of the city.'],
      },
      {
        ids: [5],
        title: ['근대 건축', 'Modern architecture'],
        description: ['거리 곳곳에 남아 있는 근대 건축을 만나보세요.', 'Discover the modern buildings preserved in the city.'],
      },
    ],
  },
]

function hasPlaceInGroup(place, group) {
  return place.categories?.some((category) => group.ids.includes(category.category_id))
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

function PlacePreviewList({ places, onBookmarkChange }) {
  const { t } = useLanguage()
  const listId = useId()
  const [limit, setLimit] = useState(PLACE_PREVIEW_COUNT)
  const hasMore = places.length > limit

  return (
    <>
      <div id={listId} className="places-preview-cards">
        {places.slice(0, limit).map((place) => (
          <PlaceCard key={place.place_id} place={place} onBookmarkChange={onBookmarkChange} />
        ))}
      </div>
      {places.length > PLACE_PREVIEW_COUNT && (
        <button
          type="button"
          className="places-more places-preview-more"
          aria-controls={listId}
          aria-expanded={limit > PLACE_PREVIEW_COUNT}
          onClick={() => setLimit(hasMore ? limit + PLACE_PREVIEW_COUNT : PLACE_PREVIEW_COUNT)}
        >
          {hasMore ? t('+ 더보기', '+ Show more') : t('접기', 'Show less')}
        </button>
      )}
    </>
  )
}

function TopicGroup({ group, onBookmarkChange }) {
  const { t } = useLanguage()

  return (
    <section className="places-topic-group">
      <h3>{t(...group.title)}</h3>
      <p className="places-note">{t(...group.description)}</p>
      <PlacePreviewList places={group.places} onBookmarkChange={onBookmarkChange} />
    </section>
  )
}

export default function PlaceDiscovery({ places, area, region, updatedAt, onBookmarkChange, rankingOnly = false, initialRank }) {
  const { t, lang } = useLanguage()
  const useKorean = lang !== 'en'
  const [rank, setRank] = useState(() => PLACE_RANKS.some(({ key }) => key === initialRank) ? initialRank : 'recent')
  const [theme, setTheme] = useState('era')
  const rankField = PLACE_RANKS.find((option) => option.key === rank).count
  const rankAvailable = rankField === 'bookmark_count' || places.every(
    (place) => Number.isInteger(place[rankField]) && place[rankField] >= 0,
  )
  const orderBy = rankAvailable ? rankField : 'bookmark_count'
  const compareNames = (first, second) => t(first.name, first.name_en)
    .localeCompare(t(second.name, second.name_en), useKorean ? 'ko' : 'en')
  const ranked = places.toSorted((a, b) =>
    (b[orderBy] ?? 0) - (a[orderBy] ?? 0) || compareNames(a, b),
  )
  const visibleRanks = rankingOnly ? ranked : ranked.slice(0, 3)
  const dateFormat = new Intl.DateTimeFormat(useKorean ? 'ko-KR' : 'en', {
    dateStyle: 'medium',
    timeZone: 'Asia/Seoul',
  })
  const freshness = rankAvailable && places.length && updatedAt && Number.isFinite(Date.parse(updatedAt))
    ? dateFormat.format(new Date(updatedAt)) : null
  const activeTheme = PLACE_THEMES.find((option) => option.key === theme)
  const groups = activeTheme.groups.map((group) => ({
    ...group,
    places: places.filter((place) => hasPlaceInGroup(place, group)),
  })).filter((group) => group.places.length)

  return (
    <>
      <section className="places-discovery" aria-labelledby="places-rank">
        <div className="places-section-heading">
          <h2 id="places-rank">{t(area[0] + ' 많이 찾는 장소', 'Popular in ' + area[1])}</h2>
          {!rankingOnly && ranked.length > 0 && (
            <Link className="places-rank-all" to={`/places/popular?${new URLSearchParams({ region, rank })}`}>
              {t('전체 보기', 'See all')} <Icon name="arrow" />
            </Link>
          )}
        </div>
        <div className="places-chips" aria-label={t('인기 장소 기준', 'Place ranking')}>
          {PLACE_RANKS.map((option) => (
            <button
              type="button"
              key={option.key}
              aria-pressed={rank === option.key}
              onClick={() => setRank(option.key)}
            >
              {t(...option.title)}
            </button>
          ))}
        </div>
        {ranked.length ? <div className={rankingOnly ? 'places-preview-cards' : 'places-rank-grid'}>
          {visibleRanks.map((place) => (
            <PlaceCard key={place.place_id} place={place} ranked={!rankingOnly} onBookmarkChange={onBookmarkChange} />
          ))}
        </div> : <p className="places-note">{t('이 지역에 등록된 관광지가 없어요.', 'There are no listed places in this area.')}</p>}
        {(freshness || !rankAvailable) && (
          <small className="places-rank-freshness" role={!rankAvailable ? 'status' : undefined}>
            {freshness ? `${freshness} ${t('업데이트', 'updated')}` : t('누적 찜 기준', 'Total saves')}
          </small>
        )}
      </section>
      {!rankingOnly && <section className="places-discovery places-topics" aria-labelledby="places-topics">
        <h2 id="places-topics">{t('주제별로 둘러보기', 'Browse by theme')}</h2>
        <div className="places-chips" aria-label={t('추천 주제', 'Themes')}>
          {PLACE_THEMES.map((option) => (
            <button type="button" key={option.key} aria-pressed={theme === option.key} onClick={() => setTheme(option.key)}>
              {t(...option.title)}
            </button>
          ))}
        </div>
        <p className="places-note">{t(...activeTheme.intro)}</p>
        {groups.length ? (
          <CardRail key={theme} iconArrows centerOn=".places-theme-card:nth-child(2), .places-theme-card:only-child">
            {groups.map((group) => (
              <TopicGroup key={group.title[0]} group={group} onBookmarkChange={onBookmarkChange} />
            ))}
          </CardRail>
        ) : (
          <p className="places-note">{t('이 주제에 해당하는 관광지가 없어요.', 'There are no places for this theme.')}</p>
        )}
      </section>}
    </>
  )
}
