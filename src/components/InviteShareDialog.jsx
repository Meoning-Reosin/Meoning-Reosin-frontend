import { useLanguage } from '../i18n/LanguageContext.jsx'
import ShareDialog from './ShareDialog.jsx'

export default function InviteShareDialog({ title, url, expiresAt, onClose }) {
  const { t } = useLanguage()
  const date = expiresAt.slice(0, 10)

  return (
    <ShareDialog
      title={title}
      url={url}
      heading={t('동행자 초대', 'Invite companions')}
      note={t(
        `링크를 받은 사람은 로그인 후 이 일정에 함께할 수 있어요. ${date}까지 쓸 수 있어요.`,
        `Anyone with this link can join after signing in. Valid until ${date}.`,
      )}
      copied={t('초대 링크를 복사했어요.', 'Invite link copied.')}
      onClose={onClose}
    />
  )
}
