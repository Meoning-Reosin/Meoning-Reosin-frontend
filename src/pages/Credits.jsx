import { placeName } from '../lib/placeEnglish.js'
import { useEffect, useState } from 'react'
import { getPlace, listAllPlaces } from '../api/places.js'
import Header from '../components/Header.jsx'
import { CULTURE_CALENDAR_URL } from '../data/events.js'
import policies from '../data/policies.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const CREDIT_BATCH_SIZE = 16
const CREW_SOURCE_PLACE_IDS = new Set([18, 25, 29])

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
  const { lang, t } = useLanguage()
  const [state, setState] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function load() {
      const { items } = await listAllPlaces({}, { signal })
      let entries = []
      let error = false

      // 사진 출처는 장소 상세에만 있어서 상세 요청을 제한된 묶음으로 보낸다.
      for (let index = 0; index < items.length && !signal.aborted; index += CREDIT_BATCH_SIZE) {
        const batch = items.slice(index, index + CREDIT_BATCH_SIZE)
        const details = await Promise.allSettled(batch.map((place) => getPlace(place.place_id, { signal, anonymous: true })))
        if (signal.aborted) return

        const credits = details
          .filter((detail) => detail.status === 'fulfilled')
          .flatMap(({ value: place }) => {
            const images = place.images ?? []
            const image = images.find(({ source }) => source?.trim())
              ?? images.find(({ author, license }) => author?.trim() || license?.trim())
              ?? images[0]
            if (!image) return []
            const source = image.source?.trim() || (CREW_SOURCE_PLACE_IDS.has(place.place_id) ? 'Walk Creator Crew' : '')
            return [{ place, image, source }]
          })
        entries = entries.concat(credits)
        error ||= details.some((detail) => detail.status === 'rejected')
        const loading = index + CREDIT_BATCH_SIZE < items.length
        setState({ key: lang, entries, error, loading })
      }
      if (!signal.aborted && !items.length) setState({ key: lang, entries, error, loading: false })
    }

    load().catch(() => {
      if (!signal.aborted) setState({ key: lang, entries: [], error: true, loading: false })
    })
    return () => controller.abort()
  }, [lang])

  const current = state?.key === lang ? state : null

  return (
    <>
      <Header title={t('콘텐츠 출처', 'Content credits')} />
      <main className="pad bottomspace credits-page">
        <h1>{t('콘텐츠 출처', 'Content credits')}</h1>

        <section className="credits-section">
          <h2>{t('장소 사진', 'Place photos')}</h2>
          {(!current || current.loading) && <p className="small" role="status">{t('불러오는 중…', 'Loading…')}</p>}
          {current?.error && <p>{t('일부 사진 출처를 불러오지 못했어요.', 'Some photo credits could not be loaded.')}</p>}
          {current && !current.loading && !current.error && !current.entries.length && (
            <p>{t('아직 등록된 장소 사진이 없어요.', 'No place photos have been added yet.')}</p>
          )}
          {current?.entries.map(({ place, image, source }) => (
            <div key={place.place_id} className="item">
              <div className="text">
                <a href={image.url} target="_blank" rel="noopener noreferrer">
                  {placeName(place, t)}
                </a>
                <div className="small">
                  {[image.author?.trim(), source].filter(Boolean).join(' · ')}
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
