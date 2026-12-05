import { updateItinerary } from '../api/itineraries.js'
import { local } from './storage.js'

export const itineraryEndDateKey = (userId, itineraryId) => `itinerary_end_date_${userId}_${itineraryId}`

export function validEndDate(startDate, endDate) {
  return startDate && typeof endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(endDate) && endDate >= startDate
    ? endDate
    : ''
}

const migrations = new Map()

export function readLegacyEndDate(userId, itineraryId, startDate) {
  return validEndDate(startDate, local.get(itineraryEndDateKey(userId, itineraryId), ''))
}

export async function migrateItineraryEndDate(userId, walk) {
  if (walk.my_role !== 'owner' || !Object.hasOwn(walk, 'end_date')) return walk
  const key = itineraryEndDateKey(userId, walk.itinerary_id)
  const endDate = readLegacyEndDate(userId, walk.itinerary_id, walk.travel_date)
  if (!endDate) return walk

  function clearSavedDate() {
    if (local.get(key, '') === endDate) local.remove(key)
  }

  if (walk.end_date) {
    if (walk.end_date === endDate) clearSavedDate()
    return walk
  }

  if (!migrations.has(key)) {
    const pending = updateItinerary(walk.itinerary_id, { end_date: endDate })
      .then((updated) => {
        if (updated?.end_date === endDate) clearSavedDate()
        return updated
      })
      .catch(() => null)
      .finally(() => migrations.delete(key))
    migrations.set(key, pending)
  }
  const updated = await migrations.get(key)
  return updated ? { ...walk, ...updated } : walk
}

export function itineraryMonthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}
