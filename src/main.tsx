import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import OrbitApp from './orbit/OrbitApp'
import './orbit/universe.css'
import './orbit/panels.css'
import './orbit/mobile.css'

if (/^#(coast|rain|meadow|snow|train)$/.test(location.hash)) {
  location.replace('/radio.html' + location.hash)
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <OrbitApp />
    </StrictMode>,
  )
}
