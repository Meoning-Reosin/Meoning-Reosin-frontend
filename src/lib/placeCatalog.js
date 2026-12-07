import { placeName } from './placeEnglish.js'

// 장소 API의 recent_bookmark_count 집계 기간이다.
const RECENT_BOOKMARK_DAYS = 7

export const PLACE_RANKS = [
  {
    key: 'recent',
    title: [`최근 ${RECENT_BOOKMARK_DAYS}일 인기`, `${RECENT_BOOKMARK_DAYS}-day popularity`],
    count: 'recent_bookmark_count',
    basis: [`최근 ${RECENT_BOOKMARK_DAYS}일간 받은 찜 수 기준`, `By saves received in the last ${RECENT_BOOKMARK_DAYS} days`],
  },
  { key: 'saved', title: ['찜 수 많은', 'Most saved'], count: 'bookmark_count' },
  { key: 'courses', title: ['코스 저장 수 많은', 'Most saved in walks'], count: 'saved_course_count' },
]

export const PLACE_SORTS = [...PLACE_RANKS, { key: 'name', title: ['이름순', 'By name'] }]

// 운영 장소 API의 category_id를 화면의 주제와 세부 그룹에 연결한다.
export const PLACE_THEMES = [
  {
    key: 'era',
    title: ['시대', 'Era'],
    groups: [
      {
        key: 'joseon',
        ids: [1],
        title: ['조선', 'Joseon'],
      },
      {
        key: 'korean-empire',
        ids: [2],
        title: ['대한제국', 'Korean Empire'],
      },
      {
        key: 'occupation',
        ids: [3],
        title: ['일제강점기', 'Japanese occupation'],
      },
    ],
  },
  {
    key: 'religion',
    title: ['종교', 'Religion'],
    groups: [
      {
        key: 'christianity',
        ids: [9],
        title: ['기독교', 'Christianity'],
      },
    ],
  },
  {
    key: 'architecture',
    title: ['건물', 'Architecture'],
    groups: [
      {
        key: 'palaces',
        ids: [4, 6],
        title: ['궁궐·누각', 'Palaces and pavilions'],
      },
      {
        key: 'fortifications',
        ids: [5],
        title: ['성문·성곽', 'Gates and fortifications'],
      },
      {
        key: 'modern',
        ids: [7],
        title: ['서양식·근대 건축', 'Western and modern architecture'],
      },
      {
        key: 'monuments',
        ids: [8],
        title: ['기념물·유적', 'Monuments and historic sites'],
      },
    ],
  },
]

export function matchesPlaceGroup(place, group) {
  return place.categories?.some(({ category_id }) => group.ids.includes(category_id))
}

export function orderPlaces(places, sort, lang) {
  const rank = PLACE_RANKS.find(({ key }) => key === sort)
  const fallback = Boolean(rank && !places.every((place) =>
    Number.isInteger(place[rank.count]) && place[rank.count] >= 0,
  ))
  const countField = fallback ? 'bookmark_count' : rank?.count
  const collator = new Intl.Collator(lang)
  const name = (place) => placeName(place, (ko, en) => lang === 'en' ? en : ko) ?? ''
  const byName = (a, b) => collator.compare(name(a), name(b)) || a.place_id - b.place_id

  return {
    places: places.toSorted((a, b) =>
      (countField ? (b[countField] ?? 0) - (a[countField] ?? 0) : 0) || byName(a, b),
    ),
    fallback,
    basis: fallback ? ['누적 찜 기준', 'By total saves'] : rank?.basis,
  }
}

export function placeDirectoryUrl(filters = {}) {
  return '/explore?' + new URLSearchParams({ tab: 'places', ...filters }).toString()
}
