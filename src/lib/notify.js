/**
 * 화면 아래에 잠깐 떴다 사라지는 안내 문구 (프로토타입 notify, .toast 스타일).
 *   notify(t('링크를 복사했어요.', 'Link copied.'))
 */
let timer = null

export default function notify(message, action) {
  document.querySelector('.toast')?.remove()
  clearTimeout(timer)

  const toast = document.createElement('div')
  toast.className = 'toast'
  const status = action ? document.createElement('span') : toast
  status.setAttribute('role', 'status')
  const container = document.getElementById('app') || document.body

  if (action) {
    toast.classList.add('toast-with-action')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'toast-action'
    button.textContent = action.label
    button.addEventListener('click', () => {
      clearTimeout(timer)
      toast.remove()
      action.onClick()
    })
    toast.append(status, button)
  }

  container.append(toast)
  status.textContent = message
  timer = setTimeout(() => toast.remove(), action ? 3000 : 2700)
}
