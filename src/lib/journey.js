import Lenis from 'lenis'
import { sections } from '../data/portfolio'

// Shared, mutable state read by the 3D scene every frame.
// target: where the scrollbar says we are (0 = first section, 1 = second ...)
// pos:    the smoothed value the camera and players actually use
export const journey = { target: 0, pos: 0, speed: 0, active: 0, project: -1, lights: 0, ready: false, shoot: false, fallen: false, flying: false, ability: -1, aim: 'topRight', cover: 0, split: 0.5 }

// The chosen corner, set from the form or by clicking the goal itself.
const aimers = new Set()
export const onAim = (fn) => {
  aimers.add(fn)
  return () => aimers.delete(fn)
}
export function aimAt(corner) {
  journey.aim = corner
  aimers.forEach((fn) => fn(corner))
}

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const listeners = new Set()
export const onActive = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

let lenis

// On phones the match stays pinned to the top of the screen and the text scrolls out from under it.
export const phone = window.matchMedia('(max-width: 899px)')

// Opens a window in the lower part of the picture, exactly where there is text to read.
// With no text on screen the match fills the whole phone.
function openWindow(y) {
  const pitch = document.getElementById('pitch')
  if (!pitch) return
  let from = 0
  let to = 0
  const h = pitch.clientHeight
  if (phone.matches) {
    for (const { id } of sections) {
      const el = document.getElementById(id)
      const text = el.firstElementChild
      const split = parseFloat(getComputedStyle(el).paddingTop)
      const top = text.offsetTop - y
      const bottom = top + text.offsetHeight
      journey.split = split / h
      if (bottom <= split || top >= h) continue
      from = Math.max(split, top)
      to = bottom
      break
    }
  }
  const open = Math.min(to, h) - from
  journey.cover = Math.min(1, Math.max(0, open / (h * (1 - journey.split))))
  pitch.classList.toggle('reading', open > 0)
  if (open > 0) {
    pitch.style.setProperty('--from', `${from}px`)
    pitch.style.setProperty('--to', `${to}px`)
    pitch.style.setProperty('--fade', `${Math.min(36, open / 2)}px`)
  }
}

// While a section fills the screen play pauses there.
// The gap between two sections is the run to the next one.
function measure() {
  const vh = window.innerHeight
  const y = window.scrollY
  const boxes = sections.map((s) => {
    const el = document.getElementById(s.id)
    const top = el.offsetTop
    const leave = Math.max(top, top + el.offsetHeight - vh)
    // On phones he sets off while the last lines are still being read.
    // Not in Projects: there every project already has its own pass.
    const early = phone.matches && s.id !== 'projects' ? Math.min(vh * 0.5, (leave - top) * 0.5) : 0
    return { arrive: top, leave: leave - early }
  })
  let t = boxes.length - 1
  for (let i = 0; i < boxes.length; i++) {
    if (y <= boxes[i].leave) {
      if (i === 0 || y >= boxes[i].arrive) t = i
      else {
        const a = boxes[i - 1].leave
        t = i - 1 + (y - a) / (boxes[i].arrive - a)
      }
      break
    }
  }
  openWindow(y)
  journey.target = reducedMotion ? Math.round(t) : t
  // Between sections there is no text to protect, so the CSS clears the dark side.
  const clear = boxes.every((b) => y > b.leave + vh * 0.6 || y < b.arrive - vh * 0.55)
  document.documentElement.classList.toggle('flying', clear)
  const active = Math.round(t)
  if (active !== journey.active) {
    journey.active = active
    listeners.forEach((fn) => fn(active))
  }
}

export function startJourney() {
  let raf
  if (!reducedMotion) {
    lenis = new Lenis({ lerp: 0.09 })
    const loop = (time) => {
      lenis.raf(time)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
  }
  window.addEventListener('scroll', measure, { passive: true })
  window.addEventListener('resize', measure)
  // Text can change height without a scroll: fonts and logos arrive, messages appear.
  const grown = new ResizeObserver(measure)
  grown.observe(document.body)
  measure()
  return () => {
    grown.disconnect()
    cancelAnimationFrame(raf)
    lenis?.destroy()
    lenis = undefined
    window.removeEventListener('scroll', measure)
    window.removeEventListener('resize', measure)
  }
}

export function goTo(id, duration = 2.4) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { duration, force: true })
  else el.scrollIntoView()
  // Move keyboard focus with the view.
  el.focus({ preventScroll: true })
}

export const lockScroll = (locked) => (locked ? lenis?.stop() : lenis?.start())
