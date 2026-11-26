import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/sniglet/latin-400.css'
import '@fontsource/sniglet/latin-800.css'
import '@fontsource-variable/nunito'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
