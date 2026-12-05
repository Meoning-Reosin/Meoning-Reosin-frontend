import { useEffect, useState } from 'react'
import { listPlaces } from '../api/places.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const PAGE_SIZE = 100

export default function usePlaceCatalog({ lat, lng } = {}) {
  const { lang } = useLanguage()
  const { user } = useAuth()
  const key = [lang, user?.id].join('|')
  const [state, setState] = useState({ key: null, data: null, error: false })
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const sort = lat != null && lng != null ? 'distance' : 'name'
      const filters = { sort, lat, lng, size: PAGE_SIZE }
      const first = await listPlaces(filters)
      const items = [...first.items]
      const size = first.size || PAGE_SIZE

      for (let page = 2; !cancelled && (page - 1) * size < first.total; page++) {
        const next = await listPlaces({ ...filters, page })
        items.push(...next.items)
      }

      if (!cancelled) setState({ key, data: { ...first, items }, error: false })
    }

    load().catch(() => {
      if (!cancelled) {
        setState((previous) => ({ key, data: previous.key === key ? previous.data : null, error: true }))
      }
    })

    return () => {
      cancelled = true
    }
  }, [key, lat, lng, revision])

  function refresh() {
    setState((previous) => previous.error ? { ...previous, error: false } : previous)
    setRevision((value) => value + 1)
  }

  return {
    data: state.key === key ? state.data : null,
    error: state.key === key && state.error,
    refresh,
  }
}
