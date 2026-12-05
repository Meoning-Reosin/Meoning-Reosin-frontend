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

// 운영 장소 API의 category_id를 화면의 주제와 세부 그룹에 연결한다.
export const PLACE_THEMES = [
  {
    key: 'era',
    title: ['시대', 'Era'],
    intro: ['조선부터 대한제국, 일제강점기까지 시대별 명소를 둘러보세요.', 'Explore places from Joseon, the Korean Empire, and the Japanese occupation.'],
    groups: [
      {
        key: 'joseon',
        ids: [1],
        title: ['조선', 'Joseon'],
        description: ['궁궐과 성곽을 따라 조선의 모습을 만나보세요.', 'Look for traces of Joseon in palaces and fortress walls.'],
      },
      {
        key: 'korean-empire',
        ids: [2],
        title: ['대한제국', 'Korean Empire'],
        description: ['근대가 시작된 거리의 흔적을 따라가 보세요.', 'Follow the traces of early modern history.'],
      },
      {
        key: 'occupation',
        ids: [3],
        title: ['일제강점기', 'Japanese occupation'],
        description: ['격변의 시기에 남겨진 장소와 이야기를 만나보세요.', 'Visit places that hold stories from this turbulent period.'],
      },
    ],
  },
  {
    key: 'religion',
    title: ['종교', 'Religion'],
    intro: ['믿음이 도시에 남긴 이야기를 따라 걸어보세요.', 'Explore how faith shaped the city.'],
    groups: [
      {
        key: 'christianity',
        ids: [9],
        title: ['기독교', 'Christianity'],
        description: ['교회와 성당에서 도시의 신앙과 건축을 만나보세요.', 'Explore the history and architecture of churches and cathedrals.'],
      },
    ],
  },
  {
    key: 'architecture',
    title: ['건물', 'Architecture'],
    intro: ['시대에 따라 달라진 건물의 모습과 쓰임을 둘러보세요.', 'See how buildings looked and were used across eras.'],
    groups: [
      {
        key: 'palaces',
        ids: [4, 6],
        title: ['궁궐·누각', 'Palaces and pavilions'],
        description: ['궁궐과 누각의 지붕, 마당, 연못을 살펴보세요.', 'Look at the roofs, courtyards, and ponds of palaces and pavilions.'],
      },
      {
        key: 'fortifications',
        ids: [5],
        title: ['성문·성곽', 'Gates and fortifications'],
        description: ['도시를 지켰던 성문과 성곽을 따라 걸어보세요.', 'Walk along the gates and walls that protected the city.'],
      },
      {
        key: 'modern',
        ids: [7],
        title: ['서양식·근대 건축', 'Western and modern architecture'],
        description: ['거리 곳곳에 남아 있는 근대 건축을 만나보세요.', 'Discover modern buildings preserved in the city.'],
      },
      {
        key: 'monuments',
        ids: [8],
        title: ['기념물·유적', 'Monuments and historic sites'],
        description: ['역사적 사건과 사람을 기억하는 장소를 둘러보세요.', 'Explore places that commemorate past events and people.'],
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
  const name = (place) => (lang === 'en' ? place.name_en || place.name : place.name) ?? ''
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
  const query = new URLSearchParams(filters).toString()
  return query ? '/places/popular?' + query : '/places/popular'
}
