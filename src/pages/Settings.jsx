/**
 * S20 서비스 설정. 주소: /settings
 * - 화면 모드: 이 브라우저에 저장하고 앱 전체에 적용한다.
 * - 알림 설정: 이 기기에 저장하고, 로그인했으면 계정(PATCH /users/me/notification-settings, API 69)에도 저장한다.
 * - 선택 동의: 위치 · 카메라·사진 · 사진 학습
 *   스위치는 이 기기에서 실제로 쓰는 값(기기 저장값)을 보여 주고, 바꾸면 기기 값을 바꾼다.
 *   로그인했으면 계정(PATCH /users/me/consents, API 43)에도 같은 값을 저장한다.
 *   - 위치를 끄면 위치 동의 선택을 '거부'로 바꾸고 받아 둔 좌표를 버린다 → 다시 켤 때까지 위치를 묻지 않는다.
 *   - 카메라를 켜려면 사진 접근 동의 화면(S09-A)을 거친다. 끄면 학습 활용도 함께 끈다.
 * - 언어, 온보딩 다시 보기, 사진 동의 다시 설정, 내 계정 관리, 콘텐츠 출처
 * - 해치봇 표시: 화면 구석의 해치 버튼을 보일지 (이 기기에 저장)
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getConsents, updateConsents } from '../api/auth.js'
import { getNotificationSettings, updateNotificationSettings } from '../api/notifications.js'
import { useAuth } from '../auth/AuthContext.jsx'
import Header from '../components/Header.jsx'
import MenuRow from '../components/MenuRow.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { getAppearance, saveAppearance } from '../lib/appearance.js'
import { setHaechiVisible, useHaechiVisible } from '../lib/haechi.js'
import { photoAccessAgreed, photoTrainingAgreed, setPhotoTraining, withdrawPhotoAccess } from '../lib/capture.js'
import { locationAllowed, replayCoach, setLocationChoice } from '../lib/entryFlow.js'
import notify from '../lib/notify.js'
import { local } from '../lib/storage.js'
import { clearPositionCache } from '../lib/useCurrentPosition.js'

/** 이 기기에 저장된 선택 동의 */
const deviceConsents = () => ({
  location: locationAllowed(),
  camera: photoAccessAgreed(),
  photo_training: photoTrainingAgreed(),
})

const APPEARANCES = [
  ['light', '라이트 모드', 'Light mode'],
  ['dark', '다크 모드', 'Dark mode'],
]

function Toggle({ label, checked, onChange, disabled }) {
  return (
    <label className="sw-toggle">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
    </label>
  )
}

export default function Settings() {
  const { lang, t } = useLanguage()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [appearance, setAppearance] = useState(getAppearance)
  const [eventNotice, setEventNotice] = useState(() => local.get('notice_event', true))
  const [consents, setConsents] = useState(deviceConsents)
  const haechiOn = useHaechiVisible()

  // 로그인했으면 계정에 저장된 값이 기기와 다를 때 기기 값으로 맞춘다 (앱이 실제로 쓰는 값은 기기 값).
  useEffect(() => {
    if (!user) return
    let cancelled = false
    const device = deviceConsents()
    getConsents()
      .then((server) => {
        const changed = Object.fromEntries(Object.entries(device).filter(([key, value]) => Boolean(server[key]) !== value))
        if (!cancelled && Object.keys(changed).length) updateConsents(changed).catch(() => {})
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [user])

  // 알림 설정도 같은 방식: 로그인했으면 계정 값을 기기 값으로 맞춘다.
  useEffect(() => {
    if (!user) return
    const events = local.get('notice_event', true)
    getNotificationSettings()
      .then((server) => {
        if (server.events !== events) updateNotificationSettings({ events }).catch(() => {})
      })
      .catch(() => {})
  }, [user])

  function changeEventNotice(value) {
    local.set('notice_event', value)
    setEventNotice(value)
    if (user) updateNotificationSettings({ events: value }).catch((error) => notify(error.message))
  }

  async function setConsent(key, value) {
    const changes = { [key]: value }
    if (key === 'location') {
      setLocationChoice(value ? 'always' : 'denied')
      if (!value) clearPositionCache()
      notify(
        value
          ? t('위치를 쓸 때 브라우저가 권한을 물어볼 수 있어요.', 'Your browser may ask for location permission.')
          : t('위치 정보를 쓰지 않아요.', 'Location is off.'),
      )
    } else if (key === 'camera') {
      if (value) {
        navigate('/capture') // 사진 접근 동의 화면에서 켠다
        return
      }
      withdrawPhotoAccess()
      changes.photo_training = false
    } else if (key === 'photo_training') {
      setPhotoTraining(value)
    }
    setConsents(deviceConsents())
    if (user) updateConsents(changes).catch((error) => notify(error.message))
  }

  function resetPhotoConsent() {
    withdrawPhotoAccess()
    if (user) updateConsents({ camera: false, photo_training: false }).catch(() => {})
    navigate('/capture')
  }

  return (
    <>
      <Header title={t('서비스 설정', 'Settings')} />
      <main className="pad bottomspace">
        <h1>{t('서비스 설정', 'Settings')}</h1>

        <h2 id="appearance-title">{t('화면 모드', 'Appearance')}</h2>
        <div className="sw-segments sw-segments--filled" role="group" aria-labelledby="appearance-title">
          {APPEARANCES.map(([mode, ko, en]) => (
            <button
              key={mode}
              type="button"
              className={appearance === mode ? 'active' : undefined}
              aria-pressed={appearance === mode}
              onClick={() => {
                saveAppearance(mode)
                setAppearance(mode)
              }}
            >
              {t(ko, en)}
            </button>
          ))}
        </div>

        <h2>{t('알림 설정', 'Notifications')}</h2>
        <Toggle label={t('서울 행사 소식', 'Seoul event updates')} checked={eventNotice} onChange={changeEventNotice} />
        <p className="small">
          {t(
            '알림은 위쪽 종 모양에서 확인해요. 휴대폰 푸시 알림은 준비 중이에요.',
            'Check notifications from the bell at the top. Phone push notifications are coming soon.',
          )}
        </p>

        <h2>{t('해치봇', 'Haechi')}</h2>
        <Toggle
          label={t('해치봇 표시', 'Show Haechi')}
          checked={haechiOn}
          onChange={setHaechiVisible}
        />

        <h2>{t('선택 동의', 'Optional consents')}</h2>
        <Toggle label={t('위치 정보 이용', 'Use my location')} checked={consents.location} onChange={(v) => setConsent('location', v)} />
        <Toggle
          label={t('카메라·사진 접근', 'Camera and photo access')}
          checked={consents.camera}
          onChange={(v) => setConsent('camera', v)}
        />
        <Toggle
          label={t('사진을 인식 개선에 활용', 'Use my photos to improve recognition')}
          checked={consents.photo_training}
          disabled={!consents.camera}
          onChange={(v) => setConsent('photo_training', v)}
        />
        <p className="small">
          {user
            ? t(
                '이 기기와 계정에 함께 저장해요. 필수 동의(이용약관·개인정보)는 계정 탈퇴로 철회할 수 있어요.',
                'Saved on this device and your account. Required consents can be withdrawn by deleting your account.',
              )
            : t('이 기기에 저장해요. 로그인하면 계정에도 저장돼요.', 'Saved on this device. Sign in to save them to your account too.')}
        </p>

        <MenuRow
          label={t('언어 선택', 'Language')}
          sub={lang === 'ko' ? '한국어' : 'English'}
          onClick={() => navigate('/language', { state: { fromMenu: true, appParent: '/settings' } })}
        />
        <MenuRow
          label={t('온보딩 다시 보기', 'Replay tutorial')}
          onClick={() => {
            replayCoach()
            navigate('/')
          }}
        />
        <MenuRow label={t('사진·학습 동의 다시 설정', 'Reset photo and training choices')} onClick={resetPhotoConsent} />
        <MenuRow label={t('내 계정 관리', 'Manage my account')} onClick={() => navigate('/account')} />
        <MenuRow label={t('콘텐츠 출처', 'Content credits')} onClick={() => navigate('/credits', { state: { appParent: '/settings' } })} />
      </main>
    </>
  )
}
