import { useRef, useState } from 'react'
import { removeItineraryItem, updateItineraryItem } from '../api/itineraries.js'
import notify from './notify.js'

export default function useItineraryEdits(itineraryId, { setDetail, refresh }) {
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)

  async function run(action) {
    if (saving.current) return
    saving.current = true
    setBusy(true)
    try {
      await action()
    } catch (error) {
      notify(error.message)
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  const move = (item, delta) => run(async () => {
    setDetail(await updateItineraryItem(itineraryId, item.item_id, { visit_order: item.visit_order + delta }))
  })

  const remove = (item) => run(async () => {
    await removeItineraryItem(itineraryId, item.item_id)
    // 삭제 응답은 204이므로 서버에서 다시 계산한 방문 순서와 거리 데이터를 받는다.
    refresh()
  })

  return { busy, run, move, remove }
}
