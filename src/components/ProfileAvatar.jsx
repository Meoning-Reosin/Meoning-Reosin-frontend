export default function ProfileAvatar({ src, alt }) {
  return src ? (
    <img className="profile-avatar" src={src} alt={alt} />
  ) : (
    <img className="profile-avatar profile-avatar-default" src="/assets/haechi.png" alt="" />
  )
}
