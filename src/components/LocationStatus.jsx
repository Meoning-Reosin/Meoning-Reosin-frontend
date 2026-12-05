/** 관광지 지도에서 현재 위치 확인 결과를 알려 준다. */
import { useLanguage } from '../i18n/LanguageContext.jsx'

export default function LocationStatus({ status, failure }) {
  const { t } = useLanguage()
  const failureText = {
    permission: t('브라우저의 이 사이트 설정에서 위치를 허용해 주세요.', 'Allow location for this site in your browser settings.'),
    unsupported: t('이 브라우저 환경에서는 위치 권한을 요청할 수 없어요.', 'Location permission is unavailable in this browser context.'),
    unavailable: t('위치를 확인하지 못했어요. 기기의 위치 서비스를 확인해 주세요.', 'Could not find your location. Check your device’s location services.'),
  }[failure]
  const text = {
    denied: failureText || t('위치 접근을 허용하지 않았어요.', 'Location access was declined.'),
    pending: t('현재 위치를 확인하고 있어요…', 'Finding your location…'),
    good: t('✓ 현재 위치를 확인했어요.', '✓ Location found.'),
    idle: t('현재 위치를 아직 확인하지 않았어요.', 'Location not checked yet.'),
  }[status]
  const tone = status === 'denied' ? 'bad' : status === 'good' ? 'good' : ''
  return (
    <p className={`location-status ${tone}`} role="status">
      {text}
    </p>
  )
}
