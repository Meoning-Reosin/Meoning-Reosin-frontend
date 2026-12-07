/** 촬영과 갤러리 선택은 같은 인식 요청과 결과 화면을 사용한다. */
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { recognize } from '../api/recognitions.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { isImageFile, MAX_IMAGE_MB, openPhotoPicker } from './capture.js'
import notify from './notify.js'

export default function usePhotoPicker(coords) {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [recognizing, setRecognizing] = useState(false)
  const phase = useRef('idle')

  useEffect(() => {
    phase.current = 'idle'
    return () => {
      phase.current = 'closed'
    }
  }, [])

  async function acceptPhoto(file) {
    if (phase.current !== 'idle') return
    if (!isImageFile(file)) {
      notify(t('이미지 파일을 선택해 주세요.', 'Please choose an image.'))
      return
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      notify(t(`이미지 용량은 ${MAX_IMAGE_MB}MB 이하여야 해요.`, `Image must be ${MAX_IMAGE_MB}MB or smaller.`))
      return
    }

    phase.current = 'pending'
    setRecognizing(true)
    try {
      const result = await recognize(file, coords ?? {})
      if (phase.current !== 'pending') return
      if (result?.status === 'matched' && result.place_id != null) {
        navigate(`/places/${result.place_id}?tab=guide`, { replace: true })
      } else {
        navigate('/capture/failed', { replace: true, state: { recognition: result } })
      }
    } catch (error) {
      if (phase.current === 'pending') {
        notify(error.message || t('사진을 보내지 못했어요. 다시 시도해 주세요.', 'Could not send the photo. Try again.'))
      }
    } finally {
      if (phase.current === 'pending') {
        phase.current = 'idle'
        setRecognizing(false)
      }
    }
  }

  function pickPhoto(camera, onSettled) {
    if (phase.current !== 'idle') return
    function finish() {
      if (phase.current !== 'closed') onSettled?.()
    }
    openPhotoPicker({
      camera,
      onPick: (file) => acceptPhoto(file).finally(finish),
      onCancel: finish,
    })
  }

  return {
    acceptPhoto,
    recognizing,
    pickFromGallery: () => pickPhoto(false),
    pickWithCameraApp: (onSettled) => pickPhoto(true, onSettled),
  }
}
