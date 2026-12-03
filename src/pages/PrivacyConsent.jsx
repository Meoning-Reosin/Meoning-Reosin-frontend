/**
 * S06-A 개인정보 수집·이용 동의 (첫 진입 마지막 단계). 동의하든 안 하든 홈으로 간다.
 * 첫 방문의 선택은 브라우저에 기억하고 가입할 때 서버에 전달한다.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from '../components/Header.jsx'
import Icon from '../components/icons.jsx'
import PolicyButton from '../components/PolicyButton.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { finishEntry, setPrivacyConsent } from '../lib/entryFlow.js'

export default function PrivacyConsent() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [checked, setChecked] = useState(false)

  function finish(agreed) {
    setPrivacyConsent(agreed ? 'agreed' : 'declined')
    navigate(finishEntry(), { replace: true })
  }

  return (
    <>
      <Header title={t('개인정보 이용 동의', 'Privacy consent')} />
      <main className="pad sw-location-consent sw-privacy-consent">
        <div className="geo-symbol">
          <Icon name="shield" />
        </div>
        <h1>{t('개인정보 수집·이용 동의', 'Personal data collection and use')}</h1>
        <p>
          {t(
            '계정과 여행 기능에서 사용하는 정보를 확인해 주세요.',
            'Review the information used for your account and travel features.',
          )}
        </p>
        <dl className="privacy-consent-summary">
          <div>
            <dt>{t('수집 항목', 'Data used')}</dt>
            <dd>
              {t(
                '이메일, 소셜 로그인 이용 시 제공자와 계정 식별 정보, 닉네임, 일정·찜·일정 대화',
                'Email address, sign-in provider and account identifier when using social sign-in, nickname, walks, favorites and walk messages',
              )}
            </dd>
          </div>
          <div>
            <dt>{t('선택 기능', 'Optional features')}</dt>
            <dd>{t('프로필 사진, 장소 인식에 직접 고른 사진, 허용한 경우 현재 위치', 'Profile photo, a photo you select for place recognition, and your current location if permitted')}</dd>
          </div>
          <div>
            <dt>{t('이용 목적', 'Purpose')}</dt>
            <dd>
              {t(
                '가입과 로그인, 프로필·여행 기록의 서버 저장, 사진으로 장소 찾기와 주변 명소 안내',
                'Sign-up and sign-in, storing profiles and travel records on our servers, identifying places from photos, and finding nearby places',
              )}
            </dd>
          </div>
          <div>
            <dt>{t('보관 기간', 'Retention')}</dt>
            <dd>
              {t(
                '계정 정보와 내가 만든 일정 등은 계정 탈퇴 시 삭제돼요. 다른 사람의 일정에 남긴 대화와 계정 연결을 해제한 장소 인식 기록은 남을 수 있어요.',
                'Account information and data such as walks you created are deleted when you delete your account. Messages in other users’ walks and place recognition records unlinked from your account may remain.',
              )}
            </dd>
          </div>
        </dl>
        <PolicyButton policy="privacy" className="inline-policy" />
        <label className="sw-check">
          <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
          <span>
            {t(
              '위 내용을 읽었으며 개인정보 수집·이용에 동의합니다.',
              'I have read the information and agree to this use of my data.',
            )}
          </span>
        </label>
        <button type="button" className="primary" onClick={() => finish(true)} disabled={!checked}>
          {t('동의하고 계속', 'Agree and continue')}
        </button>
        <button className="outline" onClick={() => finish(false)}>
          {t('동의하지 않고 둘러보기', 'Browse without agreeing')}
        </button>
      </main>
    </>
  )
}
