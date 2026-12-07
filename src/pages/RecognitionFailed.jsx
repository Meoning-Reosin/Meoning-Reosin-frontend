import { placeName, placeArea } from '../lib/placeEnglish.js'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { listPlaces } from '../api/places.js'
import { selectCandidate } from '../api/recognitions.js'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import Icon from '../components/icons.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { photoAccessAgreed } from '../lib/capture.js'
import { formatMeters } from '../lib/format.js'
import useCurrentPosition from '../lib/useCurrentPosition.js'
import usePhotoPicker from '../lib/usePhotoPicker.js'

function PlaceRow({ place, onClick }) {
  const { t } = useLanguage()
  const name = placeName(place, t)
  const mapParams = new URLSearchParams({ focus: place.place_id })
  return (
    <div className="places-search-row">
      <Link className="places-search-result places-list-entry" to={`/places/${place.place_id}`} onClick={onClick}>
        <Photo src={place.thumbnail_url} label={name} />
        <span>
          <strong>{name}</strong>
          <small>{formatMeters(place.distance_m) || placeArea(place, t) || t('이 장소 보기', 'View this place')}</small>
        </span>
      </Link>
      <Link
        className="recognition-map-link"
        to={`/places?${mapParams}`}
        aria-label={t(`${name} 지도 보기`, `View ${name} on the map`)}
      >
        <Icon name="pin" />
        {t('지도 보기', 'Map')}
      </Link>
    </div>
  )
}

export default function RecognitionFailed() {
  const { lang, t } = useLanguage()
  const { state } = useLocation()
  const { coords, status } = useCurrentPosition()
  const { pickFromGallery, recognizing } = usePhotoPicker(coords)
  const [nearby, setNearby] = useState(null)
  const result = state?.recognition
  const candidates = result?.candidates ?? []
  const places = nearby?.items ?? []
  const nearbyIds = new Set(places.map((place) => place.place_id))
  const otherCandidates = candidates.filter((place) => !nearbyIds.has(place.place_id))

  useEffect(() => {
    if (!coords) return
    let cancelled = false
    listPlaces({ ...coords, sort: 'distance', size: 5 })
      .then((data) => !cancelled && setNearby({ items: data.items ?? [] }))
      .catch(() => !cancelled && setNearby({ error: true }))
    return () => {
      cancelled = true
    }
  }, [coords, lang])

  function reportSelection(placeId) {
    if (result?.recognition_id != null && candidates.some((place) => place.place_id === placeId)) {
      selectCandidate(result.recognition_id, placeId).catch(() => {})
    }
  }

  let nearbyMessage = null
  if (status === 'pending' || (coords && !nearby)) {
    nearbyMessage = t('내 근처 장소를 확인하고 있어요…', 'Looking for nearby places…')
  } else if (!coords) {
    nearbyMessage = t('위치 이용을 허용하면 가까운 장소가 표시돼요.', 'Allow location access to see nearby places.')
  } else if (nearby.error) {
    nearbyMessage = t('내 근처 장소를 불러오지 못했어요.', 'Could not load nearby places.')
  } else if (places.length === 0) {
    nearbyMessage = t('내 근처에 등록된 장소가 없어요.', 'There are no listed places nearby.')
  }

  return (
    <>
      <Header title={t('장소 인식 실패', 'Place not recognized')} />
      <main className="pad recognition-failed">
        <h1>{t('장소를 찾지 못했어요.', 'We couldn’t recognize this place.')}</h1>

        <section aria-labelledby="nearby-places-title">
          <h2 id="nearby-places-title" className="recognition-nearby-title">{t('내 근처 장소', 'Places near me')}</h2>
          {nearbyMessage && <p role="status">{nearbyMessage}</p>}
          {places.map((place) => (
            <PlaceRow key={place.place_id} place={place} onClick={() => reportSelection(place.place_id)} />
          ))}
        </section>

        {otherCandidates.length > 0 && (
          <section aria-labelledby="recognition-candidates-title">
            <h2 id="recognition-candidates-title">{t('혹시 이 장소인가요?', 'Is it one of these?')}</h2>
            {otherCandidates.map((place) => (
              <PlaceRow key={place.place_id} place={place} onClick={() => reportSelection(place.place_id)} />
            ))}
          </section>
        )}

        {recognizing && <p role="status">{t('사진 속 장소를 찾고 있어요…', 'Looking for the place in your photo…')}</p>}
        <Link className="primary" to="/capture" replace>
          {t('다시 찍기', 'Retake photo')}
        </Link>
        {photoAccessAgreed() && (
          <button type="button" className="outline" onClick={pickFromGallery} disabled={recognizing}>
            {t('앨범에서 고르기', 'Choose from library')}
          </button>
        )}
        <Link className="outline" to="/search">
          {t('장소 검색', 'Search places')}
        </Link>
        <Link className="linkbtn" to="/">
          {t('홈으로', 'Back to home')}
        </Link>
      </main>
    </>
  )
}
