import { Component, lazy, Suspense, useEffect, useState } from 'react'
import Header from './components/Header'
import Sections from './components/Sections'
import Welcome from './components/Welcome'
import { onActive, startJourney } from './lib/journey'
import { sections } from './data/portfolio'

// Shirt names and stadium screens are drawn with the site font, so load that first.
const Scene = lazy(async () => {
  await Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 40px "Saira Variable"`))).catch(() => {})
  return import('./scene/Scene')
})

// If a device can't draw 3D, the page still works on a plain background.
class SceneGuard extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function canDraw3D() {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

export default function App() {
  const [active, setActive] = useState(0)
  const [has3D] = useState(canDraw3D)

  useEffect(() => {
    const stop = startJourney()
    const off = onActive(setActive)
    return () => {
      stop()
      off()
    }
  }, [])

  return (
    <>
      <div id="pitch" className="fixed inset-0" aria-hidden="true">
        {has3D && (
          <SceneGuard>
            <Suspense fallback={null}>
              <Scene />
            </Suspense>
          </SceneGuard>
        )}
      </div>
      {has3D && <div className="pitch-front" aria-hidden="true" />}
      {['left', 'right'].map((side) => (
        <div key={side} className={`scrim ${side} ${sections[active].side === side ? 'show' : ''}`} />
      ))}
      <Header active={active} />
      <Sections />
      <Welcome />
    </>
  )
}
