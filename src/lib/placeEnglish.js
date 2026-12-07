// WCC_DB v1.20 확장본의 2.장소 상세 시트에서 가져온 영문 표기.
import english from '../data/placeEnglish.json'

function match(place) {
  const { aliases, places } = english
  const index = aliases[place.name?.trim()] ?? aliases[place.address?.trim()] ?? aliases[place.name_en?.trim()]
  return places[index]
}

export function placeName(place, translate) {
  return translate(place.name, match(place)?.[0] || place.name_en || place.name)
}

export function placeAddress(place, translate) {
  const address = place.address?.trim()
  return translate(address, match(place)?.[1] || place.address_en?.trim() || address)
}

export function placeArea(place, translate) {
  return translate(place.area, match(place)?.[1] || place.address_en?.trim() || place.area)
}
