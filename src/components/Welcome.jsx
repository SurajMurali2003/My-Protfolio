import { useEffect, useState } from 'react'
import { lockScroll } from '../lib/journey'
import { sound } from '../lib/sound'

// Browsers keep a new page silent until the visitor clicks it. So when the sound is blocked,
// one click on this screen lets them in with the crowd already singing.
// If the browser allows sound straight away, it never appears.
export default function Welcome() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const wait = setTimeout(() => !sound.playing() && setShow(true), 500)
    const off = sound.onPlay(() => {
      clearTimeout(wait)
      setShow(false)
    })
    return () => {
      clearTimeout(wait)
      off()
    }
  }, [])

  useEffect(() => {
    if (!show) return
    lockScroll(true)
    document.body.style.overflow = 'hidden'
    const esc = (e) => e.key === 'Escape' && setShow(false)
    window.addEventListener('keydown', esc)
    return () => {
      lockScroll(false)
      document.body.style.overflow = ''
      window.removeEventListener('keydown', esc)
    }
  }, [show])

  if (!show) return null
  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-label="Welcome" onClick={() => setShow(false)}>
      <button type="button" autoFocus className="button solid display">Enter the stadium</button>
      <p>Plays with sound</p>
    </div>
  )
}
