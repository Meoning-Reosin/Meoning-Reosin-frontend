import { useEffect, useRef, useState } from 'react'
import { listAllPlaces } from '../api/places.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

function applyBookmarks(data, bookmarks) {
  if (!bookmarks.size) return data
  const items = data.items.map((place) => {
    const saved = bookmarks.get(place.place_id)
    return saved === undefined || saved === place.is_bookmarked ? place : { ...place, is_bookmarked: saved }
  })
  return { ...data, items }
}

export default function usePlaceCatalog({ lat, lng, sort = lat != null && lng != null ? 'distance' : 'name' } = {}) {
  const { lang } = useLanguage()
  const { user, loading } = useAuth()
  const key = [lang, user?.id].join('|')
  const [state, setState] = useState({ key: null, data: null, error: false })
  const [revision, setRevision] = useState(0)
  const pending = useRef(null)

  useEffect(() => {
    if (loading) return
    const controller = new AbortController()
    const request = { key, bookmarks: new Map() }
    pending.current = request

    listAllPlaces({ sort, lat, lng }, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ key, data: applyBookmarks(data, request.bookmarks), error: false })
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState((previous) => ({ key, data: previous.key === key ? previous.data : null, error: true }))
        }
      })
      .finally(() => {
        if (pending.current === request) pending.current = null
      })

    return () => controller.abort()
  }, [key, lat, lng, sort, revision, loading])

  function refresh() {
    setState((previous) => previous.error ? { ...previous, error: false } : previous)
    setRevision((value) => value + 1)
  }

  function updateBookmark(saved, placeId) {
    // 위치로 목록을 다시 조회하는 중이면 그 응답에도 찜 결과를 반영한다.
    if (pending.current?.key === key) pending.current.bookmarks.set(placeId, saved)
    setState((previous) => {
      if (previous.key !== key || !previous.data) return previous
      return { ...previous, data: applyBookmarks(previous.data, new Map([[placeId, saved]])) }
    })
  }

  return {
    data: state.key === key ? state.data : null,
    error: state.key === key && state.error,
    refresh,
    updateBookmark,
  }
}
