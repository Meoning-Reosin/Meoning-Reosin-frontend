/**
 * 촬영 탭의 화면 안 카메라. 셔터로 찍거나 갤러리에서 고르면 장소 인식을 시작한다.
 */
import { useEffect, useRef, useState } from 'react'
import Header from '../components/Header.jsx'
import Photo from '../components/Photo.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from '../lib/notify.js'
import useCurrentPosition from '../lib/useCurrentPosition.js'
import usePhotoPicker from '../lib/usePhotoPicker.js'

export default function CameraPage() {
  const { t } = useLanguage()
  const { coords } = useCurrentPosition()
  const { acceptPhoto, pickFromGallery, pickWithCameraApp, recognizing } = usePhotoPicker(coords)
  const videoRef = useRef(null)
  const canStream = Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia)
  const [status, setStatus] = useState(canStream ? 'starting' : 'unavailable')
  const [attempt, setAttempt] = useState(0)
  const [encoding, setEncoding] = useState(false)
  const busy = encoding || recognizing
  const canUseDeviceCamera = window.matchMedia('(pointer: coarse)').matches

  useEffect(() => {
    if (!canStream) return
    const video = videoRef.current
    let cancelled = false
    let stream

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        video.srcObject = stream
        await video.play()
        if (!cancelled) setStatus('live')
      } catch {
        stream?.getTracks().forEach((track) => track.stop())
        if (!cancelled) setStatus('denied')
      }
    }

    start()
    return () => {
      cancelled = true
      stream?.getTracks().forEach((track) => track.stop())
      video.srcObject = null
    }
  }, [attempt, canStream])

  function retryCamera() {
    setStatus('starting')
    setAttempt((value) => value + 1)
  }

  function shootWithDeviceCamera() {
    const wasLive = status === 'live'
    if (wasLive) {
      videoRef.current.srcObject?.getTracks().forEach((track) => track.stop())
      setStatus('starting')
    }
    pickWithCameraApp(wasLive ? retryCamera : undefined)
  }

  function shoot() {
    if (busy) return
    const video = videoRef.current
    if (status !== 'live' || !video?.videoWidth) {
      notify(t('카메라 준비 중입니다.', 'Camera is starting.'))
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext('2d')
    if (!context) {
      notify(t('사진을 찍지 못했어요. 다시 시도해 주세요.', 'Could not take a photo. Try again.'))
      return
    }
    context.drawImage(video, 0, 0)
    setEncoding(true)
    canvas.toBlob((blob) => {
      setEncoding(false)
      if (blob) acceptPhoto(blob)
      else notify(t('사진을 찍지 못했어요. 다시 시도해 주세요.', 'Could not take a photo. Try again.'))
    }, 'image/jpeg', 0.85)
  }

  const cameraMessage = {
    starting: t('카메라를 켜는 중이에요…', 'Starting the camera…'),
    live: t('구조물이 화면 안에 들어오도록 촬영', 'Keep the landmark inside the frame'),
    unavailable: t('카메라는 HTTPS 또는 localhost 환경에서 사용할 수 있어요.', 'The camera only works over a secure (HTTPS) connection.'),
    denied: t(
      '카메라 접근이 허용되지 않았거나 사용할 수 없습니다. 갤러리를 이용하거나 브라우저 설정을 확인하세요.',
      'Camera unavailable or permission denied. Use the gallery or check browser settings.',
    ),
  }[status]
  const message = busy ? t('사진 속 장소를 찾고 있어요…', 'Looking for the place in your photo…') : cameraMessage

  return (
    <>
      <Header title={t('카메라', 'Camera')} />
      <div className="camera">
        <video ref={videoRef} autoPlay playsInline muted hidden={status !== 'live'} />
        {status !== 'live' && <Photo label={t('카메라 미리보기', 'Camera preview')} />}
        <div className="frame"></div>
        <span className="camtext" role="status">{message}</span>
      </div>
      <div className="pad center bottomspace">
        <div className="capture-controls">
          <button type="button" onClick={pickFromGallery} disabled={busy}>{t('갤러리', 'Library')}</button>
          <button
            type="button"
            aria-label={t('사진 촬영', 'Take photo')}
            className="shutter"
            onClick={shoot}
            disabled={status !== 'live' || busy}
          />
          <div className="capture-camera-options">
            {canUseDeviceCamera && (
              <button type="button" onClick={shootWithDeviceCamera} disabled={busy || status === 'starting'}>{t('기기 카메라', 'Device camera')}</button>
            )}
            {status === 'denied' && (
              <button type="button" onClick={retryCamera} disabled={busy}>{t('카메라 다시 연결', 'Reconnect camera')}</button>
            )}
          </div>
        </div>
        <p className="small">
          {canUseDeviceCamera
            ? t('기기 카메라로 다시 찍거나 갤러리에서 사진을 고를 수 있어요.', 'Retake the photo with your device camera or choose one from the gallery.')
            : t('갤러리는 기기의 사진 선택창을 엽니다. 선택한 파일만 읽습니다.', 'Gallery opens the system picker. Only the selected file is read.')}
        </p>
      </div>
    </>
  )
}
