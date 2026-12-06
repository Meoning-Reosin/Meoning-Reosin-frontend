import { useEffect, useMemo, useState } from 'react'
import { listBookmarks } from '../api/bookmarks.js'
import { listBookmarkedCourses } from '../api/publicCourses.js'
import { useAuth } from '../auth/AuthContext.jsx'

const PAGE_SIZE = 100
const SOURCES = {
  places: { list: listBookmarks, idKey: 'place_id' },
  courses: { list: listBookmarkedCourses, idKey: 'course_id' },
}

async function readSavedIds(list, idKey, signal) {
  const first = await list({ size: PAGE_SIZE }, { signal })
  const pageCount = Math.ceil(first.total / (first.size || PAGE_SIZE))
  const pages = await Promise.all(Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => (
    list({ page: index + 2, size: PAGE_SIZE }, { signal })
  )))
  return new Set([first, ...pages].flatMap(({ items }) => items.map((item) => item[idKey])))
}

export default function useListBookmarks(items, kind) {
  const { user } = useAuth()
  const userId = user?.id
  const { list, idKey } = SOURCES[kind]
  const hasItems = Boolean(items?.some((item) => item.type !== 'curated'))
  const [snapshot, setSnapshot] = useState(null)
  const [edits, setEdits] = useState(null)

  useEffect(() => {
    if (userId == null || !hasItems) return
    const controller = new AbortController()
    const { signal } = controller

    readSavedIds(list, idKey, signal)
      .then((ids) => {
        if (!signal.aborted) setSnapshot({ userId, ids })
      })
      .catch(() => {}) // 공개 목록은 그대로 표시하고 찜 작업은 별도로 처리한다.

    return () => controller.abort()
  }, [hasItems, userId, list, idKey])

  const ids = userId != null && snapshot?.userId === userId ? snapshot.ids : null
  const changes = userId != null && edits?.userId === userId ? edits.byId : null
  const displayed = useMemo(() => {
    if (!items || (!ids && !changes)) return items
    return items.map((item) => {
      if (item.type === 'curated') return item
      const id = item[idKey]
      const change = changes?.get(id)
      if (change) return { ...item, ...change }
      if (!ids || ids.has(id) === item.is_bookmarked) return item
      return { ...item, is_bookmarked: ids.has(id) }
    })
  }, [items, idKey, ids, changes])

  function updateBookmark(saved, id, count) {
    if (userId == null) return
    setEdits((previous) => {
      const byId = new Map(previous?.userId === userId ? previous.byId : [])
      const change = { is_bookmarked: saved }
      if (count != null) change.bookmark_count = count
      byId.set(id, change)
      return { userId, byId }
    })
  }

  return { items: displayed, updateBookmark }
}
