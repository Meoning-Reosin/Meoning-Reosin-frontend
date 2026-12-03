import { deleteItinerary } from '../api/itineraries.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from './notify.js'
import useConfirm from './useConfirm.jsx'

export default function useDeleteItinerary() {
  const { t } = useLanguage()
  const [confirm, dialog] = useConfirm()

  async function deleteWalk(walk) {
    const confirmed = await confirm({
      title: t('이 일정을 삭제할까요?', 'Delete this walk?'),
      message: t(
        `‘${walk.title}’의 장소·메모·대화가 모두 지워지고 되돌릴 수 없어요.`,
        `Deleting “${walk.title}” permanently removes its stops, notes and chat.`,
      ),
      confirmText: t('삭제', 'Delete'),
      danger: true,
    })
    if (!confirmed) return false
    await deleteItinerary(walk.itinerary_id)
    notify(t('일정을 삭제했어요.', 'Walk deleted.'))
    return true
  }

  return [deleteWalk, dialog]
}
