/**
 * 촬영 탭은 카메라를 바로 연다. 사진 접근에 동의하기 전에는 동의 화면을 먼저 보여 준다.
 */
import { useState } from 'react'
import { updateConsents } from '../api/auth.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import PolicyButton from '../components/PolicyButton.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { agreePhotoAccess, photoAccessAgreed } from '../lib/capture.js'
import notify from '../lib/notify.js'
import CameraPage from './CameraPage.jsx'

export default function Capture() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const [ready, setReady] = useState(photoAccessAgreed)
  const [access, setAccess] = useState(false)
  const [training, setTraining] = useState(false)

  function agree() {
    if (!access) {
      notify(t('촬영·사진 선택 안내에 동의해 주세요.', 'Please agree to the photo access notice to continue.'))
      return
    }
    agreePhotoAccess(training)
    // 로그인했으면 백엔드 동의 기록에도 남긴다 (API 43). 실패해도 촬영은 계속할 수 있게 둔다.
    if (user) updateConsents({ camera: true, photo_training: training }).catch(() => {})
    setReady(true)
  }

  if (ready) return <CameraPage />

  return (
    <>
      <Header title={t('카메라·사진 접근', 'Camera and photo access')} />
      <main className="pad bottomspace">
        <h1>{t('카메라·사진 접근', 'Camera and photo access')}</h1>
        <p className="small">
          {t(
            '장소를 찾을 때 촬영하거나 선택한 사진을 서버로 보내 처리해요. 사진 학습에 동의하지 않아도 장소를 찾을 수 있어요.',
            'To find a place, we send the photo you take or select to the server for processing. You can use photo recognition without agreeing to photo training.',
          )}
        </p>

        <label className="sw-check">
          <input type="checkbox" checked={access} onChange={(event) => setAccess(event.target.checked)} />
          <span>
            {t(
              '카메라 사용과 갤러리 사진 선택에 동의합니다. 권한이 필요하면 촬영 시 브라우저가 요청해요. (필수)',
              'I agree to use the camera and choose photos. Your browser asks for permissions when needed. (Required)',
            )}
          </span>
        </label>
        <label className="sw-check">
          <input type="checkbox" checked={training} onChange={(event) => setTraining(event.target.checked)} />
          <span>
            {t(
              '장소를 찾기 위해 제출한 사진을 향후 장소 인식 모델 학습에 사용하는 데 동의합니다. (선택)',
              'I agree to future use of the photos I submit for place recognition to train the recognition model. (Optional)',
            )}
          </span>
        </label>
        <button className="primary" onClick={agree}>
          {t('동의하고 계속', 'Agree and continue')}
        </button>
        <PolicyButton policy="photos" className="inline-policy" />
      </main>
    </>
  )
}
