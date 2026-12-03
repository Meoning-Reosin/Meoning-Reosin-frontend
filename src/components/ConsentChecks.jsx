/**
 * 가입 동의 체크 목록 (소셜 가입 S18, 이메일 가입 화면이 함께 씀).
 *   필수: 이용약관, 개인정보 / 선택: 위치, 카메라·사진, 사진 학습
 * form: {terms, privacy, location, camera, training}, set(key)(value)
 */
import PolicyButton from './PolicyButton.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { photoAccessAgreed, photoTrainingAgreed } from '../lib/capture.js'
import { locationAllowed, privacyConsent } from '../lib/entryFlow.js'

/** 앞 화면에서 직접 허용한 기록이 있는 항목만 미리 체크한다. */
// eslint-disable-next-line react/only-export-components
export function initialConsents() {
  const camera = photoAccessAgreed() === true
  return {
    terms: false,
    privacy: privacyConsent() === 'agreed',
    location: locationAllowed(),
    camera,
    training: camera && photoTrainingAgreed() === true,
  }
}

/** 백엔드 가입 요청에 넣을 값 */
// eslint-disable-next-line react/only-export-components
export const consentBody = (form) => ({
  agree_terms: form.terms,
  agree_privacy: form.privacy,
  agree_location: form.location,
  agree_camera: form.camera,
  agree_photo_training: form.training,
})

function Check({ checked, onChange, children }) {
  return (
    <label className="sw-check">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{children}</span>
    </label>
  )
}

export default function ConsentChecks({ form, set }) {
  const { t } = useLanguage()
  return (
    <>
      <Check checked={form.terms} onChange={set('terms')}>
        {t('이용약관에 동의합니다. (필수)', 'I agree to the terms of use. (Required)')}
      </Check>
      <Check checked={form.privacy} onChange={set('privacy')}>
        {t('개인정보 수집·이용에 동의합니다. (필수)', 'I agree to the collection and use of personal data. (Required)')}
      </Check>
      <Check checked={form.location} onChange={set('location')}>
        {t('위치 정보 이용에 동의합니다. (선택)', 'I agree to the use of my location. (Optional)')}
      </Check>
      <Check checked={form.camera} onChange={set('camera')}>
        {t('카메라·사진 접근에 동의합니다. (선택)', 'I agree to camera and photo access. (Optional)')}
      </Check>
      <Check checked={form.training} onChange={set('training')}>
        {t('올린 사진을 장소 인식 개선에 쓰는 데 동의합니다. (선택)', 'I agree to the use of my photos to improve recognition. (Optional)')}
      </Check>

      <div className="footer-policies">
        <PolicyButton policy="terms" />
        <PolicyButton policy="privacy" />
        <PolicyButton policy="location" />
        <PolicyButton policy="photos" />
      </div>
    </>
  )
}
