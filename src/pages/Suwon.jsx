import { Link } from 'react-router-dom'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'

const VISITOR_GUIDE_URL = 'https://www.suwon.go.kr/sw-www/sw-visitsuwon/sw-visitsuwon-01/sw-visitsuwon-01-01/sw-visitsuwon-01-01-01.jsp'
const WALK_GUIDE_URL = 'https://www.suwon.go.kr/sw-www/sw-visitsuwon/sw-visitsuwon-02/sw-visitsuwon-02-02/sw-visitsuwon-02-02-01/sw-visitsuwon-02-02-01-02.jsp'
const PHOTO_SOURCE_URL = 'https://commons.wikimedia.org/wiki/File:Hwaseong.Fortress-Janganmun.01.jpg'
const PHOTO_LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/2.0/'

export default function Suwon() {
  const { t } = useLanguage()
  const landmark = t('수원화성 장안문', 'Janganmun at Suwon Hwaseong Fortress')

  return (
    <>
      <Header title={t('수원 Crew', 'Suwon Crew')} />
      <main className="bottomspace suwon-page">
        <figure className="suwon-photo">
          <Photo src="/assets/suwon-janganmun.jpg" label={landmark} className="wide" />
          <figcaption className="small">
            <a href={PHOTO_SOURCE_URL} target="_blank" rel="noopener noreferrer">{landmark} · d’n’c</a>
            {' · '}
            <a href={PHOTO_LICENSE_URL} target="_blank" rel="noopener noreferrer">CC BY-SA 2.0</a>
          </figcaption>
        </figure>
        <section className="pad" aria-labelledby="suwon-title">
          <p className="eyebrow">{t('경기 수원', 'Suwon, Gyeonggi-do')}</p>
          <h1 id="suwon-title">{t('새로 만나는 수원', 'Discover Suwon')}</h1>
          <p>
            {t(
              '수원화성의 북문인 장안문에서 성곽길 산책을 시작해 보세요.',
              'Start your walk along the fortress walls at Janganmun, the north gate of Suwon Hwaseong.',
            )}
          </p>
          <div className="suwon-links">
            <a className="listbutton" href={VISITOR_GUIDE_URL} target="_blank" rel="noopener noreferrer">
              <span>{t('수원화성 장안문 관람 안내', 'Visiting Janganmun')}</span>
              <span aria-hidden="true">↗</span>
            </a>
            <a className="primary" href={WALK_GUIDE_URL} target="_blank" rel="noopener noreferrer">
              {t('수원 산책 코스 보기', 'See the Suwon walking route')} ↗
            </a>
            <Link className="outline" to="/places?region=suwon">{t('지도에서 보기', 'View on map')}</Link>
          </div>
        </section>
      </main>
    </>
  )
}
