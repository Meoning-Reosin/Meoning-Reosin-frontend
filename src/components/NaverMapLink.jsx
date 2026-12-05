import { useEffect, useRef } from 'react'

const APP_OPEN_TIMEOUT = 1500

function canOpenMapApp() {
  const { userAgent, platform, maxTouchPoints } = navigator
  return /Android|iPhone|iPad|iPod/i.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1)
}

export default function NaverMapLink({ appUrl, webUrl, children, className }) {
  const cancelPending = useRef(null)

  useEffect(() => () => cancelPending.current?.(), [])

  function open(event) {
    if (!appUrl?.startsWith('nmap://') || !canOpenMapApp()) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

    event.preventDefault()
    cancelPending.current?.()

    let timer
    function cancel() {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', cancel)
      cancelPending.current = null
    }

    function onVisibilityChange() {
      if (document.hidden) cancel()
    }

    function openWeb() {
      cancel()
      if (!document.hidden) window.location.assign(webUrl)
    }

    cancelPending.current = cancel
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', cancel)
    timer = window.setTimeout(openWeb, APP_OPEN_TIMEOUT)
    try {
      window.location.assign(appUrl)
    } catch {
      openWeb()
    }
  }

  if (!webUrl) return null
  return (
    <a className={className} href={webUrl} target="_blank" rel="noopener noreferrer" onClick={open}>
      {children}
    </a>
  )
}
