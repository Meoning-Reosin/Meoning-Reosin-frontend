import { listCourses } from '../api/places.js'
import { listPublicCourses } from '../api/publicCourses.js'

const PAGE_SIZE = 100

async function loadCoursePages(list, source, basePath) {
  const first = await list({ page: 1, size: PAGE_SIZE })
  const items = [...first.items]
  let partial = false
  for (let page = 2; (page - 1) * first.size < first.total; page++) {
    try {
      const next = await list({ page, size: PAGE_SIZE })
      items.push(...next.items)
    } catch {
      partial = true
      break
    }
  }

  return {
    partial,
    items: items.map((course) => ({
      ...course,
      source,
      key: `${source}:${course.course_id}`,
      href: `${basePath}/${course.course_id}`,
    })),
  }
}

export async function loadDiscoverCourses() {
  const [published, recommended] = await Promise.allSettled([
    loadCoursePages(listPublicCourses, 'public', '/community'),
    loadCoursePages(listCourses, 'recommended', '/courses'),
  ])
  if (published.status === 'rejected' && recommended.status === 'rejected') {
    throw published.reason
  }

  const publicItems = published.value?.items ?? []
  const recommendedItems = recommended.value?.items ?? []
  const items = []
  // 공통 담기 집계가 연결되기 전에는 두 목록을 번갈아 보여 준다.
  for (let index = 0; index < Math.max(publicItems.length, recommendedItems.length); index++) {
    if (publicItems[index]) items.push(publicItems[index])
    if (recommendedItems[index]) items.push(recommendedItems[index])
  }
  const partial = [published, recommended].some(
    (result) => result.status === 'rejected' || result.value.partial,
  )
  return { items, partial }
}
