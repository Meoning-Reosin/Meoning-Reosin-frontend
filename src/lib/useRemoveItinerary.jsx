import { deleteItinerary } from '../api/itineraries.js'
import { leaveItinerary } from '../api/invites.js'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import notify from './notify.js'
import useConfirm from './useConfirm.jsx'

export default function useRemoveItinerary() {
  const { t } = useLanguage()
  const [confirm, dialog] = useConfirm()

  async function removeWalk(walk) {
    const isOwner = walk.my_role === 'owner'
    const confirmed = await confirm({
      title: isOwner
        ? t('이 일정을 삭제할까요?', 'Delete this walk?')
        : t('이 일정에서 나갈까요?', 'Leave this walk?'),
      message: isOwner
        ? t(
          `‘${walk.title}’ 일정이 모든 동행자의 목록에서 사라져요.\n삭제한 일정은 복구할 수 없어요.`,
          `“${walk.title}” will be removed from every companion’s list.\nThe walk cannot be restored.`,
        )
        : t('다시 참여하려면 초대 링크가 필요해요.', 'You need an invite link to join again.'),
      confirmText: isOwner ? t('삭제', 'Delete') : t('나가기', 'Leave'),
      danger: true,
    })
    if (!confirmed) return false
    const remove = isOwner ? deleteItinerary : leaveItinerary
    await remove(walk.itinerary_id)
    notify(isOwner ? t('일정을 삭제했어요.', 'Walk deleted.') : t('일정에서 나왔어요.', 'You left the walk.'))
    return true
  }

  return [removeWalk, dialog]
}
