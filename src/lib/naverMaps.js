/**
 * 네이버 지도 JavaScript API v3 불러오기. 처음 부를 때 한 번만 <script>를 붙이고, 모든 지도가 같은 것을 쓴다.
 *
 *   const maps = await loadNaverMaps()   // window.naver.maps
 *
 * 키: .env.local 의 VITE_NAVER_MAP_KEY_ID (네이버 클라우드 Maps 애플리케이션의 Client ID).
 * 이 값은 브라우저에 그대로 보이는 공개 값이다. 대신 네이버 클라우드 콘솔에 등록한 Web 서비스 URL에서만 지도가 열린다.
 * 2025년 서비스 개편으로 주소의 파라미터 이름이 ncpClientId → ncpKeyId 로 바뀌었다.
 */
const KEY_ID = import.meta.env.VITE_NAVER_MAP_KEY_ID
const SCRIPT_URL = 'https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId='

let loading = null

export function loadNaverMaps() {
  if (window.naver?.maps) return Promise.resolve(window.naver.maps)
  if (loading) return loading
  if (!KEY_ID) return Promise.reject(new Error('VITE_NAVER_MAP_KEY_ID 가 없습니다'))

  loading = new Promise((resolve, reject) => {
    // 키가 틀렸거나 등록하지 않은 주소에서 열면 네이버가 이 함수를 부른다 (공식 문서의 인증 실패 처리)
    window.navermap_authFailure = () => reject(new Error('네이버 지도 인증 실패 (Client ID 또는 Web 서비스 URL 확인)'))
    const script = document.createElement('script')
    script.src = SCRIPT_URL + encodeURIComponent(KEY_ID)
    script.async = true
    script.onload = () => (window.naver?.maps ? resolve(window.naver.maps) : reject(new Error('네이버 지도를 불러오지 못했습니다')))
    script.onerror = () => reject(new Error('네이버 지도 스크립트를 받지 못했습니다'))
    document.head.appendChild(script)
  }).catch((error) => {
    loading = null // 다음에 다시 시도할 수 있게
    throw error
  })
  return loading
}
