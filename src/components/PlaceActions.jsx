import { placeName } from '../lib/placeEnglish.js'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import useBookmark from '../lib/useBookmark.js'
import Icon from './icons.jsx'
import ItineraryPicker from './ItineraryPicker.jsx'

export default function PlaceActions({ place, onBookmarkChange, className = '' }) {
  const { t } = useLanguage()
  const { requireLogin } = useAuth()
  const { pathname, search } = useLocation()
  const returnTo = pathname + search
  const [picking, setPicking] = useState(false)
  const bookmark = useBookmark(place, { next: returnTo, onChange: onBookmarkChange })
  const name = placeName(place, t)

  return (
    <div className={`place-quick-actions ${className}`.trim()}>
      <button
        type="button"
        className="icon"
        aria-label={name + ' ' + (bookmark.saved ? t('찜 해제', 'remove from saves') : t('찜하기', 'save'))}
        aria-pressed={bookmark.saved}
        disabled={bookmark.busy}
        onClick={bookmark.toggle}
      >
        <Icon name="heart" />
      </button>
      <button
        type="button"
        className="icon"
        aria-label={t(`${name} 일정에 추가`, `Add ${name} to a walk`)}
        onClick={() => requireLogin(returnTo, 'itinerary') && setPicking(true)}
      >
        <Icon name="calendarPlus" />
      </button>
      {picking && <ItineraryPicker placeId={place.place_id} onClose={() => setPicking(false)} />}
    </div>
  )
}
