/**
 * S11 인식 실패. 주소: /capture/failed
 *   고른 사진 → '혹시 이 장소인가요?' 후보 최대 3곳(REC-08, Q-16) → 다시 찍기 · 앨범 · 장소 검색 · 주변 장소 · 홈
 * 후보는 인식 응답(POST /recognitions)의 candidates. 후보를 누르면 POST /recognitions/{id}/selection 으로
 * 고른 장소를 알리고(실패해도 무시) 그 장소 화면으로 간다.
 * 지금 인식은 임시 결과라 후보는 현재 위치에서 가까운 순(위치가 없으면 기본 순서)이다.
 */
import { useNavigate } from 'react-router-dom'
import { selectCandidate } from '../api/recognitions.js'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { getCapturedPhoto, getRecognitionResult } from '../lib/capture.js'
import usePhotoPicker from '../lib/usePhotoPicker.js'

export default function RecognitionFailed() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { pickFromGallery } = usePhotoPicker()
  const photo = getCapturedPhoto()
  const result = getRecognitionResult()
  const candidates = result?.candidates ?? []

  function choose(placeId) {
    if (result?.recognition_id) selectCandidate(result.recognition_id, placeId).catch(() => {})
    navigate(`/places/${placeId}`)
  }

  return (
    <>
      <Header title={t('사진 인식 결과', 'Photo search result')} />
      <div className="pad">
        {photo ? (
          <div className="photo wide loaded">
            <img src={photo.url} alt={t('선택한 사진', 'Selected photo')} />
          </div>
        ) : (
          <Photo className="wide" />
        )}
        <div className="eyebrow" style={{ marginTop: 24 }}>
          TRY ANOTHER WAY
        </div>
        <h1>{t('장소를 찾지 못했어요.', 'We couldn’t recognize this place.')}</h1>

        {candidates.length > 0 && (
          <>
            <h2>{t('혹시 이 장소인가요?', 'Is it one of these?')}</h2>
            {candidates.map((c) => (
              <button key={c.place_id} type="button" className="item" style={{ width: '100%' }} onClick={() => choose(c.place_id)}>
                <Photo src={c.thumbnail_url} label={t(c.name, c.name_en)} />
                <span className="text">
                  <h3>{t(c.name, c.name_en)}</h3>
                  <span className="small">{t('이 장소 보기', 'View this place')} ›</span>
                </span>
              </button>
            ))}
          </>
        )}

        <p>
          {t(
            '현판과 건물 전체가 보이게 다시 찍으면 더 잘 찾아요.',
            'Try again with the sign and the whole building in the frame.',
          )}
        </p>
        <button className="primary" onClick={() => navigate('/capture')}>
          {t('다시 찍기', 'Retake photo')}
        </button>
        <button className="outline" onClick={pickFromGallery}>
          {t('앨범에서 고르기', 'Choose from library')}
        </button>
        <button className="outline" onClick={() => navigate('/search')}>
          {t('장소 검색', 'Search places')}
        </button>
        <button className="outline" onClick={() => navigate('/places')}>
          {t('내 주변 장소 보기', 'See places near me')}
        </button>
        <button className="linkbtn" onClick={() => navigate('/')}>
          {t('홈으로', 'Back to home')}
        </button>
      </div>
    </>
  )
}
