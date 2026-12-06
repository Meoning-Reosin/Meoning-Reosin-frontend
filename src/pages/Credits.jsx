import { useEffect, useState } from 'react'
import { getPlace } from '../api/places.js'
import Header from '../components/Header.jsx'
import { CULTURE_CALENDAR_URL } from '../data/events.js'
import policies from '../data/policies.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import usePlaceCatalog from '../lib/usePlaceCatalog.js'

const PHOTO_DETAIL_BATCH_SIZE = 10

const GUIDE_SOURCES = [
  ['서울문화포털 행사 일정', 'Seoul culture calendar', CULTURE_CALENDAR_URL],
  ['궁능유적본부 관람 정보', 'Royal palaces visitor information', 'https://royal.khs.go.kr/ROYAL/contents/R702000000.do'],
  ['수원화성 관람 정보', 'Suwon Hwaseong visitor information', 'https://www.suwon.go.kr/sw-www/sw-visitsuwon/sw-visitsuwon-01/sw-visitsuwon-01-01/sw-visitsuwon-01-01-01.jsp'],
  ['한국관광공사 오디 해설', 'Odii audio guides', 'https://www.odii.kr/smarttour_web/home/main'],
  ['서울시 실시간 도시데이터', 'Seoul real-time city data', 'https://data.seoul.go.kr/SeoulRtd/map'],
]

const POLICY_SOURCES = [...new Map(
  Object.values(policies).flatMap((policy) => policy.sources.map((item) => [item[2], item])),
).values()]

function SourceList({ title, sources }) {
  const { t } = useLanguage()
  return (
    <section className="credits-section">
      <h2>{title}</h2>
      <ul>
        {sources.map(([ko, en, url]) => (
          <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{t(ko, en)}</a></li>
        ))}
      </ul>
    </section>
  )
}

export default function Credits() {
  const { t } = useLanguage()
  const { data: catalog, error: catalogError } = usePlaceCatalog()
  const [state, setState] = useState(null)

  useEffect(() => {
    if (!catalog) return
    let cancelled = false

    async function loadPhotoCredits() {
      const entries = []
      let error = false
      const { items } = catalog
      for (let offset = 0; !cancelled && offset < items.length; offset += PHOTO_DETAIL_BATCH_SIZE) {
        const batch = items.slice(offset, offset + PHOTO_DETAIL_BATCH_SIZE)
        const details = await Promise.allSettled(batch.map(({ place_id }) => getPlace(place_id)))
        for (const detail of details) {
          if (detail.status === 'rejected') {
            error = true
            continue
          }
          const place = detail.value
          for (const image of place.images ?? []) entries.push({ place, image })
        }
      }
      if (!cancelled) setState({ catalog, entries, error })
    }

    loadPhotoCredits()
    return () => { cancelled = true }
  }, [catalog])

  const ready = Boolean(catalog && state?.catalog === catalog)
  const entries = ready ? state.entries : []
  const error = catalogError || (ready && state.error)

  return (
    <>
      <Header title={t('콘텐츠 출처', 'Content credits')} />
      <main className="pad bottomspace credits-page">
        <h1>{t('콘텐츠 출처', 'Content credits')}</h1>

        <section className="credits-section">
          <h2>{t('장소 사진', 'Place photos')}</h2>
          {!ready && !error && <p className="small">{t('불러오는 중…', 'Loading…')}</p>}
          {error && <p>{t('일부 사진 출처를 불러오지 못했어요.', 'Some photo credits could not be loaded.')}</p>}
          {ready && !error && !entries.length && (
            <p>{t('아직 등록된 장소 사진이 없어요.', 'No place photos have been added yet.')}</p>
          )}
          {entries.map(({ place, image }) => (
            <div key={`${place.place_id}-${image.image_id}`} className="item">
              <div className="text">
                <a href={image.url} target="_blank" rel="noopener noreferrer">
                  {t(place.name, place.name_en)}
                </a>
                <div className="small">
                  {[image.author, image.source].filter(Boolean).join(' · ')}
                  {image.license && (
                    <>
                      {' · '}
                      {image.license_url ? (
                        <a href={image.license_url} target="_blank" rel="noopener noreferrer">
                          {image.license}
                        </a>
                      ) : (
                        image.license
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}

        </section>

        <SourceList title={t('관람·해설·행사 정보', 'Visiting, guides, and events')} sources={GUIDE_SOURCES} />
        <SourceList title={t('약관 참고 자료', 'Policy references')} sources={POLICY_SOURCES} />
        <SourceList
          title={t('글꼴', 'Fonts')}
          sources={[['Pretendard · SIL Open Font License 1.1', 'Pretendard · SIL Open Font License 1.1', 'https://github.com/orioncactus/pretendard/blob/main/LICENSE']]}
        />

        <h2>{t('배너와 오프닝 영상', 'Banners and opening film')}</h2>
        <p>
          {t(
            '홈 배너 사진과 오프닝 영상은 화면 시연용 AI 생성 이미지·영상이며 실제 관광지 촬영본이 아닙니다.',
            'Home banner images and the opening film are AI-generated for the demo, not actual photographs of the landmarks.',
          )}
        </p>
      </main>
    </>
  )
}
