import { createRoot } from 'react-dom/client'
import { inject } from '@vercel/analytics'
import CONFIG from './config.js'
import App from './App.jsx'
import './styles.css'

// Visitor + custom-event analytics. Turn on "Web Analytics" for the project in the Vercel dashboard.
inject()

const root = document.documentElement
for (const [k, v] of Object.entries(CONFIG.colors)) root.style.setProperty(`--${k}`, v)
document.title = `${CONFIG.name} · ${CONFIG.tagline}`

createRoot(document.getElementById('root')).render(<App />)
