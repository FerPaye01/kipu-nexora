import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import App from '@/App'
import '@/styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('No se encontró el contenedor de la aplicación')

createRoot(root).render(
  <StrictMode>
    <MotionConfig reducedMotion="user"><App /></MotionConfig>
  </StrictMode>,
)
