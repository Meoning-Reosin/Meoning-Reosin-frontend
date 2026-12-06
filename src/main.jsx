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
