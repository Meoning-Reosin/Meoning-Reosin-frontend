import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/base.css'
import './styles/app.css'
import './styles/haechi.css'
import './styles/auth.css'
import './styles/appearance.css'
import App from './App.jsx'
import { AuthProvider } from './auth/AuthContext.jsx'
import { LanguageProvider } from './i18n/LanguageContext.jsx'
import { applyAppearance } from './lib/appearance.js'

applyAppearance()

document.addEventListener('pointerdown', () => {
  document.documentElement.setAttribute('data-pointer-focus', '')
}, { capture: true, passive: true })

document.addEventListener('keydown', (event) => {
  const { key, target } = event
  const isEditing = target instanceof HTMLElement
    && (target.matches('input, textarea') || target.isContentEditable)

  // 클릭한 입력칸에서 글을 입력할 때는 포커스 테두리를 다시 표시하지 않는다.
  if ((isEditing && key !== 'Tab') || event.metaKey || event.ctrlKey || event.altKey) return

  document.documentElement.removeAttribute('data-pointer-focus')
}, true)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>,
)
