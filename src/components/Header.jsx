import { useEffect, useRef, useState } from 'react'
import { goTo, lockScroll } from '../lib/journey'
import { sound } from '../lib/sound'
import { person, player, sections } from '../data/portfolio'

const menu = sections.slice(1)

// A scoreboard that plays 90 minutes from the top of the page to the contact form.
function MatchClock({ goals }) {
  const minute = useRef()
  const bar = useRef()
  useEffect(() => {
    const tick = () => {
      const end = document.getElementById(sections[sections.length - 1].id).offsetTop
      const played = Math.min(1, Math.max(0, window.scrollY / Math.max(1, end)))
      minute.current.textContent = goals && played === 1 ? '90+1’' : `${Math.round(played * 90)}’`
      bar.current.style.transform = `scaleX(${played})`
    }
    tick()
    window.addEventListener('scroll', tick, { passive: true })
    window.addEventListener('resize', tick)
    return () => {
      window.removeEventListener('scroll', tick)
      window.removeEventListener('resize', tick)
    }
  }, [goals])
  return (
    <div className="clock" aria-hidden="true">
      <span className="clock-score">
        <span className="clock-shirt">{player.number}</span>
        <b key={goals} className={goals ? 'scored' : ''}>{goals}</b>
      </span>
      <span className="clock-time" ref={minute}>0’</span>
      <i ref={bar} />
    </div>
  )
}

export default function Header({ active }) {
  const [open, setOpen] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [goals, setGoals] = useState(0)
  useEffect(() => sound.start(), [])
  useEffect(() => {
    const count = () => setGoals((n) => n + 1)
    window.addEventListener('goal', count)
    return () => window.removeEventListener('goal', count)
  }, [])

  useEffect(() => {
    lockScroll(open)
    document.body.style.overflow = open ? 'hidden' : ''
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  const go = (e, id) => {
    e.preventDefault()
    setOpen(false)
    lockScroll(false)
    document.body.style.overflow = ''
    goTo(id)
  }

  return (
    <header className="fixed inset-x-0 top-0 z-20">
      <div className="relative z-10 flex items-center justify-between bg-linear-to-b from-night to-transparent px-5 py-4 min-[900px]:px-[6vw]">
        <div className="flex items-center gap-3 min-[900px]:gap-5">
          <a href="#home" onClick={(e) => go(e, 'home')} className="display py-1 text-3xl">
            {person.name}
          </a>
          <MatchClock goals={goals} />
        </div>
        <div className="flex items-center gap-4 min-[900px]:gap-8">
          <nav aria-label="Sections" className="hidden gap-5 min-[900px]:flex min-[1200px]:gap-7">
            {menu.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                onClick={(e) => go(e, s.id)}
                onPointerEnter={() => sound.peep()}
                aria-current={sections[active].id === s.id ? 'true' : undefined}
                className={`border-b-2 py-2 font-medium hover:text-sun ${
                  sections[active].id === s.id ? 'border-sun text-chalk' : 'border-transparent text-chalk/80'
                }`}
              >
                {s.label}
              </a>
            ))}
          </nav>
          <button
            type="button"
            data-sound
            onClick={() => setSoundOn(sound.toggle())}
            className="min-h-11 cursor-pointer font-medium whitespace-nowrap text-sun hover:text-chalk"
          >
            {soundOn ? 'Sound: on' : 'Sound: off'}
          </button>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(!open)}
            className="min-h-11 cursor-pointer font-medium min-[900px]:hidden"
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Sections" className="fixed inset-0 flex flex-col justify-center gap-3 overflow-y-auto bg-night px-5 pt-20 min-[900px]:hidden">
          {menu.map((s) => (
            <a key={s.id} href={`#${s.id}`} onClick={(e) => go(e, s.id)} className="display py-1 text-5xl">
              {s.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  )
}
