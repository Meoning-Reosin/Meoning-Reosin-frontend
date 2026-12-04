import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import Icon from './icons.jsx'

const STEPS = [
  {
    id: 'camera',
    image: '/assets/onboarding/camera.webp',
    title: ['사진으로 장소를 찾아요', 'Find places with a photo'],
    copy: [
      ['눈앞의 문화재를 찍어보세요.', 'Take a photo of the landmark in front of you.'],
      ['사진 속 장소의 이름과 해설을 확인할 수 있어요.', 'See its name and find its audio guide.'],
    ],
  },
  {
    id: 'map',
    image: '/assets/onboarding/map.webp',
    title: ['지도에서 명소를 둘러봐요', 'Explore landmarks on the map'],
    copy: [
      ['지도에서 핀을 눌러 장소를 확인해요.', 'Tap a pin to see the place.'],
      ['마음에 드는 명소는 찜해두세요.', 'Save the landmarks you want to visit.'],
    ],
  },
  {
    id: 'audio',
    image: '/assets/onboarding/audio.webp',
    title: ['걸으면서 해설을 들어요', 'Listen to stories as you walk'],
    copy: [
      ['장소 상세에서 재생 버튼을 눌러요.', 'Tap play on the place details page.'],
      ['눈앞의 장소에 담긴 이야기를 들을 수 있어요.', 'Hear the story behind the place you are visiting.'],
    ],
  },
  {
    id: 'plan',
    image: '/assets/onboarding/plan.webp',
    title: ['나만의 여행 일정을 만들어요', 'Plan your own walks'],
    copy: [
      ['찜한 장소를 골라 내 코스에 담아요.', 'Add your saved places to a walk.'],
      ['동행자를 초대해 함께 걸을 수 있어요.', 'Invite your companions to explore together.'],
    ],
  },
]

export default function OnboardingCoach({ onFinish }) {
  const { t } = useLanguage()
  const [step, setStep] = useState(0)
  const [skip, setSkip] = useState(false)
  const dialogRef = useRef(null)
  const titleRef = useRef(null)
  const current = STEPS[step]
  const last = step === STEPS.length - 1

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  useEffect(() => {
    dialogRef.current.scrollTop = 0
    titleRef.current.focus({ preventScroll: true })
  }, [step])

  const finish = () => onFinish(skip)

  return createPortal(
    <dialog
      ref={dialogRef}
      className="coach-dialog"
      aria-labelledby="coachTitle"
      aria-describedby="coachDescription"
      onCancel={(event) => {
        event.preventDefault()
        finish()
      }}
    >
      <div className="coach-visual" data-step={current.id}>
        <header className="coach-header">
          <button type="button" aria-label={t('이전 단계', 'Previous step')} hidden={step === 0} onClick={() => setStep(step - 1)}>
            <Icon name="back" />
          </button>
          <span className="coach-brand" lang="en">WALK CREATOR CREW</span>
          <button type="button" aria-label={t('온보딩 건너뛰기', 'Skip tutorial')} onClick={finish}>
            <Icon name="close" />
          </button>
        </header>
        <div className="coach-preview">
          {STEPS.map(({ id, image }) => (
            <img key={id} src={image} width="680" height="1053" alt="" hidden={id !== current.id} />
          ))}
        </div>
      </div>
      <div className="coach-body">
        <h2 id="coachTitle" ref={titleRef} tabIndex={-1}>{t(...current.title)}</h2>
        <p id="coachDescription">
          {current.copy.map((line) => <span key={line[0]}>{t(...line)}</span>)}
        </p>
        <div className="coach-options">
          <div className="coach-progress" role="img" aria-label={t(`전체 ${STEPS.length}단계 중 ${step + 1}단계`, `Step ${step + 1} of ${STEPS.length}`)}>
            {STEPS.map(({ id }, index) => <span key={id} className={index === step ? 'active' : undefined} />)}
          </div>
          <label>
            <input type="checkbox" checked={skip} onChange={(event) => setSkip(event.target.checked)} />
            {t('다시 보지 않기', 'Do not show again')}
          </label>
        </div>
        <button className="coach-next" data-final={last} type="button" onClick={() => (last ? finish() : setStep(step + 1))}>
          {last ? t('시작하기', 'Get started') : t('다음', 'Next')}
        </button>
      </div>
    </dialog>,
    document.body,
  )
}
