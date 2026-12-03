const MODES = {
  walk: { label: ['도보', 'Walk'], speed: 4, wait: 0, map: 'walk' },
  subway: { label: ['지하철', 'Subway'], speed: 24, wait: 12, map: 'traffic' },
  bus: { label: ['버스', 'Bus'], speed: 14, wait: 8, map: 'traffic' },
  taxi: { label: ['택시', 'Taxi'], speed: 20, wait: 4, map: 'car' },
}

function estimateFare(mode, meters) {
  // 서울 성인 교통카드와 주간 중형택시 기준. 구간별 거리만 적용한다.
  switch (mode) {
    case 'subway': {
      const betweenTenAndFifty = Math.max(0, Math.min(meters, 50000) - 10000)
      const beyondFifty = Math.max(0, meters - 50000)
      return 1550 + Math.ceil(betweenTenAndFifty / 5000) * 100 + Math.ceil(beyondFifty / 8000) * 100
    }
    case 'bus':
      return 1500
    case 'taxi':
      return 4800 + Math.floor(Math.max(0, meters - 1600) / 131) * 100
    default:
      return 0
  }
}

function estimateLeg(from, to, distance, key, savedMode) {
  const defaultMode = distance <= 1200 ? 'walk' : 'subway'
  const mode = Object.hasOwn(MODES, savedMode) ? savedMode : defaultMode
  const options = Object.entries(MODES).map(([id, { label, speed, wait }]) => ({
    id,
    label,
    minutes: Math.max(2, Math.ceil(distance * 60 / (speed * 1000) + wait)),
    fare: estimateFare(id, distance),
  }))
  const selected = options.find((option) => option.id === mode)
  return { key, from, to, distance, options, selected, mapMode: MODES[mode].map }
}

export function estimateItineraryTravel(items, savedModes) {
  const legs = items.slice(1).map((to, index) => {
    const from = items[index]
    if (!Number.isFinite(to.distance_m_from_previous)) return null
    const distance = Math.round(to.distance_m_from_previous * 1.25)
    const key = `${from.item_id}:${to.item_id}`
    return estimateLeg(from.place, to.place, distance, key, savedModes?.[key])
  })
  const total = { minutes: 0, meters: 0, transitFare: 0, taxiFare: 0 }
  for (const leg of legs) {
    if (!leg) continue
    total.minutes += leg.selected.minutes
    total.meters += leg.distance
    if (leg.selected.id === 'taxi') total.taxiFare += leg.selected.fare
    else total.transitFare += leg.selected.fare
  }
  return { ...total, legs }
}

export function formatFare(won, t) {
  return t(`${won.toLocaleString('ko-KR')}원`, `₩${won.toLocaleString('en-US')}`)
}
