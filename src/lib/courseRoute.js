/** 추천·공개 코스 응답을 일정 화면과 같은 구간 목록으로 바꾼다. */
export function toCourseRoute(course) {
  const items = course.places.map((place) => ({
    item_id: place.order,
    place,
    walk_minutes_from_previous: place.walk_minutes_from_previous,
    distance_m_from_previous: place.distance_m_from_previous,
    walk_source_from_previous: place.walk_source_from_previous,
    transit_recommended: place.transit_recommended,
    transit_links: place.transit_links,
  }))

  // 추천 코스 상세는 관람·도보 합계를 따로 제공하지 않는다.
  return {
    items,
    total_walk_minutes: course.total_walk_minutes
      ?? items.reduce((sum, item) => sum + (item.walk_minutes_from_previous ?? 0), 0),
    total_visit_minutes: course.total_visit_minutes
      ?? course.places.reduce((sum, place) => sum + (place.expected_visit_minutes ?? 0), 0),
    total_minutes: course.total_minutes,
    total_distance_m: course.total_distance_m,
    route_source: course.route_source,
  }
}
