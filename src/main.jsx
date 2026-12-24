import { createRoot } from 'react-dom/client'
import { inject } from '@vercel/analytics'
import CONFIG from './config.js'
import App from './App.jsx'
import './styles.css'

inject() // Vercel Web Analytics: visitors + custom events
const root = document.documentElement
for (const [k, v] of Object.entries(CONFIG.colors)) root.style.setProperty(`--${k}`, v)
document.title = `${CONFIG.name} · ${CONFIG.subtitle.toLowerCase()}`
createRoot(document.getElementById('root')).render(<App />)
