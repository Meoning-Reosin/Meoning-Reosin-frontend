export function naverMapScriptUrl(keyId) {
  if (!keyId) return null
  return 'https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=' + encodeURIComponent(keyId)
}
