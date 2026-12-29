import * as THREE from 'three'
import { phone } from '../lib/journey'

// The pitch: x is width (68), z is length (105). Suraj attacks towards -z.
export const HALF_W = 34
export const HALF_L = 52.5
export const GOAL = { w: 7.32, h: 2.44, z: -HALF_L, depth: 2.1 }
export const SPOT = new THREE.Vector3(0, 0, -HALF_L + 11)
// Where each shot ends up inside the goal.
export const AIM = {
  topLeft: { x: -3.02, y: 1.95 },
  topRight: { x: 3.02, y: 1.95 },
  lowLeft: { x: -3.12, y: 0.4 },
  lowRight: { x: 3.12, y: 0.4 },
}
const { clamp, smoothstep: smooth } = THREE.MathUtils
const v = (x, z, y = 0) => new THREE.Vector3(x, y, z)

// Where Suraj stands for each section, and which way he faces (radians, PI = goal).
export const stands = [
  { at: v(0, 44), face: 2.86 },
  { at: v(-7, 31), face: 2.62 },
  { at: v(6, 14), face: 3.35 },
  { at: v(0, -11), face: 3.1 },
  { at: v(8, -26), face: 0.05 },
  { at: v(-11, -29), face: 2.2 },
  { at: v(-1.5, -38.2), face: 2.7 },
]

// His run between sections.
const bends = [
  [v(-2.5, 40), v(-4, 35.5)],
  [v(-6, 26), v(-1.5, 21.5), v(3.4, 18.4)],
  [v(4.4, 9.6), v(1.2, 6.6), v(-2, 3.4), v(-1.6, -0.4), v(1.8, -3.6), v(1.6, -7.4)],
  [v(4, -13.4), v(9.6, -15.6), v(12.6, -19.5), v(11.4, -24.6)],
  [v(4.4, -28), v(1.9, -28.7), v(0.1, -30.6), v(-3, -31), v(-7, -30)],
  [v(-10.4, -32), v(-7, -35.4), v(-3.4, -37.3)],
]
export const runs = bends.map(
  (mid, i) => new THREE.CatmullRomCurve3([stands[i].at, ...mid, stands[i + 1].at], false, 'catmullrom', 0.5),
)
export const runStart = [0]
runs.forEach((r, i) => runStart.push(runStart[i] + r.getLength()))

// How far along run `leg` (0..1) the path is closest to a point.
function near(leg, p) {
  let best = 0
  let least = Infinity
  for (let i = 0; i <= 400; i++) {
    const d = runs[leg].getPointAt(i / 400).distanceTo(p)
    if (d < least) {
      least = d
      best = i / 400
    }
  }
  return best
}
const pushAt = near(1, v(-1.5, 21.5))
const rollAt = near(2, v(3.4, 8.6))
const cutAt = near(2, v(-2.1, 2.4))
const slideAt = near(2, v(1.4, -3.2))
const flickAt = near(4, v(1.9, -28.7))
const foulAt = near(5, v(-3.4, -37.3))

// [scroll, place on the run]. Flat stretches are where he stops to do something.
const pace = [
  [[0, 0], [1, 1]],
  [[0, 0], [0.36, pushAt - 0.04], [0.58, pushAt + 0.16], [1, 1]],
  [[0, 0], [0.13, rollAt - 0.02], [0.25, rollAt], [0.45, cutAt], [0.65, slideAt], [0.72, slideAt + 0.05], [0.94, 1], [1, 1]],
  [[0, 0], [1, 1]],
  [[0, 0], [0.3, flickAt - 0.02], [0.41, flickAt + 0.015], [0.74, 0.74], [1, 1]],
  [[0, 0], [0.31, foulAt - 0.05], [0.37, foulAt], [0.77, foulAt], [0.95, 1], [1, 1]],
]
export function along(leg, t) {
  const k = pace[leg]
  let i = 1
  while (i < k.length - 1 && k[i][0] < t) i++
  const [t0, q0] = k[i - 1]
  const [t1, q1] = k[i]
  return clamp(q0 + ((q1 - q0) * clamp((t - t0) / (t1 - t0), 0, 1)), 0, 1)
}

// Scroll times (0..1 of each run) for the moves, used by the match and the sounds.
export const FLICK = { start: 0.31, up: 0.4, down: 0.73 }
export const FOUL = { hit: 0.35, down: 0.45, whistle: 0.5, up: 0.64, standing: 0.76 }

// Every defender: which run, when he meets Suraj, where he waits, and what he tries.
// side: 1 = Suraj's left, -1 = his right.
export const defenders = [
  { leg: 1, t: 0.4, from: v(4.5, 23.5), side: 1, move: 'push' },
  { leg: 2, t: 0.19, from: v(-3.5, 9.5), side: -1, move: 'push' },
  { leg: 2, t: 0.45, from: v(-8, -2), side: -1, move: 'lunge' },
  { leg: 2, t: 0.655, from: v(8.5, -7.5), side: 1, move: 'slide' },
  { leg: 4, t: 0.34, from: v(-4.5, -26.8), at: v(0.1, -28.75), side: 1, move: 'chase' },
]
// The one who brings him down, and the referee.
export const tackler = { from: v(5.5, -43.5), down: v(1.2, -40), hit: v(-2.75, -37.75), rise: v(-3.9, -39.3), off: v(-12, -41) }
export const referee = { from: v(-15, -33), at: v(-5.7, -37.5), off: v(5.6, -42.5) }

// One teammate per project: far left, far right, near, then ahead.
// On phones they stand closer together, so everyone and every pass fits on the screen.
const tight = phone.matches ? 0.5 : 1
export const passers = [v(-7.8 * tight, -16.8), v(5.9 * tight, -17.2), v(-2.4 * tight, -16), v(1.2, -22.4)]
// Two opponents trying to cut the passes out.
export const markers = [v(-5.2 * tight, -12.4), v(3.9 * tight, -12.6)]
// One teammate per skill, backs to the camera.
export const squad = [v(5.75, -22.6), v(7.05, -22.1), v(8.95, -22.1), v(10.25, -22.6)]

// Camera for each section: what it looks at, distance, height angle, side angle.
// `wide` pulls it further back on phones, `phone` replaces values there.
export const shots = [
  { look: v(0, 44, 1.5), d: 2.15, el: -0.03, az: 2.78 },
  { look: v(-7, 31, 1.0), d: 5.6, el: 0.07, az: 2.3 },
  { look: v(3.2, 7.5, 0.7), d: 16, el: 0.24, az: -0.12, phone: { look: v(5.5, 9.5, 0.8), d: 11.5 } },
  { look: v(-0.4, -16, 0.5), d: 25, el: 0.52, az: 0.12, phone: { look: v(-0.5, -16.4, 0.5), d: 27 } },
  { look: v(7.75, -22.6, 1.1), d: 9.8, el: 0.13, az: 0.03, wide: 1.55 },
  { look: v(-11, -29, 1.25), d: 6.4, el: -0.09, az: 1.9 },
  { look: v(-0.5, -45, 2.3), d: 18, el: 0.13, az: -0.05, phone: { look: v(0, -45, 3.5), d: 26, el: 0.0, az: -0.01 } },
]
// Camera while he runs between two sections.
export const chase = [
  { d: 7.8, el: 0.16, az: 1.7 },
  { d: 7, el: 0.16, az: 1.0 },
  { d: 8.6, el: 0.27, az: 0.35 },
  { d: 9, el: 0.28, az: 0.3 },
  { d: 9.6, el: 0.17, az: 0.12 },
  { d: 7.2, el: 0.2, az: 0.55 },
]
export { smooth }
