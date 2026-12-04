export const itineraryEndDateKey = (userId, itineraryId) => `itinerary_end_date_${userId}_${itineraryId}`

export function validEndDate(startDate, endDate) {
  return endDate && (!startDate || endDate >= startDate) ? endDate : ''
}
