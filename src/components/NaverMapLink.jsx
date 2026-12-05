import { useEffect, useRef } from 'react'
import { isMobileMapDevice } from '../lib/mapLinks.js'

const APP_OPEN_TIMEOUT = 1500

export default function NaverMapLink({ appUrl, webUrl, children, className }) {
  const cancelPending = useRef(null)
  const canOpenApp = appUrl?.startsWith('nmap://') && isMobileMapDevice()

  useEffect(() => () => cancelPending.current?.(), [])

  function open(event) {
    if (!canOpenApp || !webUrl) return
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

  const href = webUrl || (canOpenApp ? appUrl : null)
  if (!href) return null
  return (
    <a className={className} href={href} target={webUrl ? '_blank' : undefined} rel="noopener noreferrer" onClick={open}>
      {children}
    </a>
  )
}
