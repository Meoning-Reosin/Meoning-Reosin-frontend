import { useEffect, useState } from 'react'
import { listAllPlaces } from '../api/places.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import useListBookmarks from './useListBookmarks.js'

export default function usePlaceCatalog({ lat, lng, sort = lat != null && lng != null ? 'distance' : 'name' } = {}) {
  const { lang } = useLanguage()
  const [state, setState] = useState({ key: null, data: null, error: false })
  const [revision, setRevision] = useState(0)
  const data = state.key === lang ? state.data : null
  const { items, updateBookmark } = useListBookmarks(data?.items, 'places')

  useEffect(() => {
    const controller = new AbortController()

    listAllPlaces({ sort, lat, lng }, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ key: lang, data, error: false })
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState((previous) => ({ key: lang, data: previous.key === lang ? previous.data : null, error: true }))
        }
      })

    return () => controller.abort()
  }, [lang, lat, lng, sort, revision])

  function refresh() {
    setState((previous) => previous.error ? { ...previous, error: false } : previous)
    setRevision((value) => value + 1)
  }

  return {
    data: data && { ...data, items },
    error: state.key === lang && state.error,
    refresh,
    updateBookmark,
  }
}
