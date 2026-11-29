/**
 * 혼잡도 글자 (서울시 실시간 도시데이터의 4단계). 추천 카드, 연결 설명 화면에서 쓴다.
 *   crowdLabel('약간 붐빔', t) → '약간 붐빔' / 'A bit busy'
 * 백엔드가 못 받았으면(null) null.
 */
const LABELS = {
  여유: 'Not busy',
  보통: 'Moderate',
  '약간 붐빔': 'A bit busy',
  붐빔: 'Busy',
}

export function crowdLabel(level, t) {
  if (!level) return null
  return t(level, LABELS[level] ?? level)
}
