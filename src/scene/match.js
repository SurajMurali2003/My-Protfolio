import * as THREE from 'three'
import { journey, reducedMotion } from '../lib/journey'
import { sound } from '../lib/sound'
import { banners, boards, person, player as me, projects, sections, signs, skills } from '../data/portfolio'
import { colors } from './colors'
import { applyPose, createPlayer, mix, poses } from './player'
import { AIM, along, chase, defenders, FLICK, FOUL, GOAL, markers, passers, referee, runs, runStart, shots, SPOT, squad, stands, tackler } from './plan'
import { createBall, createStadium, drawPlayerCard, drawWords, glowTexture } from './stadium'

const { clamp, lerp, smoothstep: smooth, damp } = THREE.MathUtils
const BALL_R = 0.125
// Seconds after Shoot is pressed.
const SHOT = { run: 0.55, strike: 1.35, goal: 2.25, off: 2.45, jump: 3.45, land: 4.1 }

const home = { base: colors.kitRed, rays: '#b00c27', trim: colors.kitGreen, ink: '#ffd35c', sleeves: colors.kitRed, cuffs: colors.kitGreen, shorts: colors.kitGreen, socks: colors.kitRed, boots: '#f6f3ff' }
const away = { base: '#ffffff', stripes: colors.awayBlue, trim: '#1b1b22', ink: '#1b1b22', sleeves: colors.awayBlue, cuffs: '#ffffff', shorts: '#1b1b22', socks: '#ffffff', boots: '#1c1c24' }
const captain = { ...home, longSleeves: true, armband: '#ffffff' }
const refKit = { base: '#ffe14a', trim: '#16161c', ink: '#ffe14a', sleeves: '#ffe14a', cuffs: '#16161c', shorts: '#16161c', socks: '#16161c', boots: '#16161c' }
const keeperKit = { base: colors.keeper, trim: '#ffffff', ink: '#ffffff', sleeves: colors.keeper, shorts: '#3b1030', socks: colors.keeper, boots: '#ffffff' }
const faces = [
  { skin: '#8d5a3c', hair: '#17110f', hairStyle: 'short', beard: 'stubble' },
  { skin: '#c68d68', hair: '#3a2317', hairStyle: 'quiff', beard: 'none' },
  { skin: '#5f3a27', hair: '#120d0c', hairStyle: 'curly', beard: 'full' },
  { skin: '#e0ae8c', hair: '#6b452a', hairStyle: 'short', beard: 'stubble' },
]

const angleLerp = (a, b, t) => {
  const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI
  return a + d * t
}
const headingTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z)

function nameTag(text) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 96
  const g = c.getContext('2d')
  g.font = '700 58px "Saira Variable", sans-serif'
  const w = Math.min(500, g.measureText(text).width + 56)
  g.fillStyle = colors.sun
  g.fillRect(256 - w / 2, 4, w, 88)
  g.fillStyle = colors.night
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 256, 52, 480)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, toneMapped: false, depthTest: false, fog: false }))
  s.scale.set(3.2, 0.6, 1)
  return s
}

export function createMatch({ small }) {
  const group = new THREE.Group()
  const stadium = createStadium({
    words: boards,
    crowdSize: small ? 2800 : 6000,
    small,
    banners,
    signs,
  })
  group.add(stadium.group)

  const place = (j, at, face) => {
    const holder = new THREE.Group()
    holder.position.copy(at)
    holder.rotation.y = face
    holder.add(j.root)
    group.add(holder)
    return { j, holder, at }
  }
  const suraj = place(createPlayer({ kit: captain, look: me.look, name: person.name, number: me.number }), stands[0].at, 0)
  const rivals = defenders.map((d, i) => ({
    ...place(createPlayer({ kit: away, look: faces[(i + 1) % 4], name: '', number: i + 3 }), d.from, 0), ...d,
  }))
  const cutters = markers.map((at, i) => place(createPlayer({ kit: away, look: faces[(i * 2 + 1) % 4], name: '', number: i + 14 }), at, 0))
  const slider = place(createPlayer({ kit: away, look: faces[0], name: '', number: 5 }), tackler.from, 0)
  const ref = place(createPlayer({ kit: refKit, look: { skin: '#b9825f', hair: '#2b2624', hairStyle: 'short', beard: 'none' }, name: '', number: '' }), referee.from, 0)
  // Four teammates always play. The projects are shared out between them, first to last.
  const share = (passers.length - 1) / Math.max(1, projects.length - 1)
  const mates = passers.map((_, i) => {
    const p = projects.find((q, k) => Math.round(k * share) === i)
    const m = place(createPlayer({ kit: home, look: faces[i % 4], name: '', number: i + 8 }), passers[i], 0)
    m.tag = nameTag(p ? p.tag ?? p.name : ' ')
    m.tag.visible = !!p
    m.tag.position.set(0, 2.35, 0)
    m.holder.add(m.tag)
    return m
  })
  const stack = skills.slice(0, squad.length).map((s, i) =>
    place(createPlayer({ kit: { ...home, rays: null }, look: faces[(i + 2) % 4], name: s.name, number: s.name[0] }), squad[i], headingTo(squad[i], stands[4].at)))
  const keeper = place(createPlayer({ kit: keeperKit, look: faces[3], name: '', number: 1, gloves: '#ffe14a' }), new THREE.Vector3(0, 0, GOAL.z + 0.5), 0)

  const ball = createBall()
  group.add(ball)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: colors.sun, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }))
  group.add(halo)

  // Target ring in the corner the visitor picked.
  const target = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.42, 40),
    new THREE.MeshBasicMaterial({ color: colors.sun, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthTest: false, fog: false }),
  )
  const bull = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24), target.material)
  target.add(bull)
  target.renderOrder = 5
  group.add(target)

  // Big screens
  const card = { name: person.name, role: person.role, number: me.number }
  drawPlayerCard(stadium.homeScreen, card)
  drawWords(stadium.goalScreen, 'Ready to shoot')
  if (me.photo) {
    const img = new Image()
    img.onload = () => drawPlayerCard(stadium.homeScreen, { ...card, photo: img })
    img.src = me.photo
  }

  const here = new THREE.Vector3()
  const next = new THREE.Vector3()
  const ballAt = new THREE.Vector3()
  const lastBall = new THREE.Vector3(0, BALL_R, 0)
  const move = new THREE.Vector3()
  const axis = new THREE.Vector3()
  const spin = new THREE.Quaternion()
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  let passing = 0
  let rolling = false
  let lastPos = 0
  let landed = false
  let aim = AIM.topRight
  let lastStep = 0
  let shotT = -1
  let scored = false
  let netHit = 0
  let joy = 0.12
  // Each moment of play has its own sound, heard as the scroll passes it.
  const moments = [
    [0.04, sound.take], [1.04, sound.take], [1.4, sound.tackle], [2.02, sound.take], [2.19, sound.tackle],
    [2.45, sound.tackle], [2.655, sound.slide], [2.93, sound.pass], [2.99, sound.receive],
    [3.02, sound.pass], [3.25, sound.take], [4.03, sound.take], [4 + FLICK.up, sound.longBall], [4 + FLICK.down, sound.receive],
    [5.05, sound.take], [5 + FOUL.hit, sound.foul], [5 + FOUL.down, sound.fall], [5 + FOUL.whistle, sound.whistle], [5.8, sound.pass],
  ]
  const net0 = stadium.netMesh.geometry.attributes.position.clone()

  const feet = new THREE.Vector3(stands[3].at.x, BALL_R, stands[3].at.z - 0.5)
  const holdBall = (k, out) => {
    out.copy(passers[k]).setY(BALL_R)
    return out.add(move.copy(feet).sub(out).setY(0).normalize().multiplyScalar(0.55))
  }
  // k: 0..3. Halfway between two teammates the ball comes back through Suraj.
  const from = new THREE.Vector3()
  const matePoint = (k, out) => {
    const i = clamp(Math.floor(k), 0, mates.length - 1)
    const f = k - i
    holdBall(i, from)
    if (f < 0.001) return out.copy(from)
    holdBall(Math.min(mates.length - 1, i + 1), out)
    const half = f < 0.5 ? f * 2 : f * 2 - 1
    if (f < 0.5) out.copy(feet)
    else from.copy(feet)
    out.lerpVectors(from, out, 1 - (1 - half) ** 1.5)
    out.y = BALL_R + 0.22 * Math.sin(Math.PI * half)
    return out
  }

  // A player running from one place to another, facing where he goes.
  const travel = (who, p0, p1, k) => {
    who.holder.position.lerpVectors(p0, p1, k)
    who.holder.rotation.y = headingTo(p0, p1)
    return poses.run((p0.distanceTo(p1) * k * Math.PI * 2) / 2.9)
  }
  const c = new THREE.Vector3()
  const d2 = new THREE.Vector3()

  function update(time, dt) {
    const pos = journey.pos
    const i = Math.min(runs.length - 1, Math.floor(pos))
    const t = clamp(pos - i, 0, 1)

    // ── Penalty clock ──
    if (journey.shoot) {
      journey.shoot = false
      shotT = reducedMotion ? 4.2 : 0
      scored = false
    }
    if (journey.resetShot || (shotT >= 0 && pos < 5.8)) {
      journey.resetShot = false
      if (shotT >= 0) drawWords(stadium.goalScreen, 'Ready to shoot')
      shotT = -1
    }
    if (shotT >= 0) {
      const before = shotT
      shotT += dt
      if (before < SHOT.strike && shotT >= SHOT.strike) sound.shoot()
      if (!scored && shotT >= SHOT.goal) {
        scored = true
        netHit = 1
        drawWords(stadium.goalScreen, 'GOAL!', true)
        sound.goal()
        journey.onGoal?.()
      }
    }
    if (shotT < SHOT.land - 0.12) landed = false
    else if (!landed) {
      landed = true
      sound.landing()
    }
    journey.shotT = shotT
    // The corner is fixed once the run-up starts.
    if (shotT < SHOT.run) aim = AIM[journey.aim]
    const ready = smooth(pos, 5.8, 5.98) * (1 - smooth(shotT, SHOT.strike, SHOT.strike + 0.3))
    target.visible = ready > 0.01
    target.material.opacity = ready
    target.position.set(damp(target.position.x, aim.x * 0.93, 12, dt), damp(target.position.y, aim.y + 0.05, 12, dt), GOAL.z + 0.1)
    target.scale.setScalar(1 + Math.sin(time * 4) * 0.1)
    // Which ability caption belongs to this moment (-1 for none).
    const ability = [[1.35, 1.66], [2.16, 2.37], [2.41, 2.62]].findIndex(([from, to]) => pos > from && pos < to)
    if (ability !== journey.ability) {
      journey.ability = ability
      journey.onAbility?.(ability)
    }
    const flying = pos > 4 + FLICK.up - 0.03 && pos < 4 + FLICK.down + 0.1
    if (flying !== journey.flying) {
      journey.flying = flying
      journey.onFlight?.(flying)
    }
    const fallen = pos > 5 + FOUL.hit + 0.06 && pos < 5 + FOUL.standing
    if (fallen !== journey.fallen) {
      journey.fallen = fallen
      journey.onFall?.(fallen)
      drawWords(stadium.goalScreen, fallen ? 'Penalty!' : 'Ready to shoot', fallen)
    }

    for (const [at, play] of moments) if (lastPos < at && pos >= at && pos - lastPos < 0.5) play()
    lastPos = pos

    // ── Suraj ──
    const q = along(i, t)
    runs[i].getPointAt(q, here)
    runs[i].getPointAt(Math.min(1, q + 0.01), next)
    if (q > 0.985) next.copy(here).add(runs[i].getTangentAt(1, d2))
    const travelled = runStart[i] + (runStart[i + 1] - runStart[i]) * q
    const stride = (travelled / 2.9) * Math.PI * 2
    // He runs only while the pace takes him forward.
    const rate = (along(i, Math.min(1, t + 0.012)) - along(i, Math.max(0, t - 0.012))) / 0.024
    const running = smooth(t, 0.01, 0.07) * (1 - smooth(t, 0.92, 0.99)) * smooth(rate, 0.15, 0.6)
    const heading = headingTo(here, next)
    let face = angleLerp(stands[i].face, stands[i + 1].face, smooth(t, 0.4, 0.6))
    if (t > 0.001 && t < 0.99) face = angleLerp(face, heading, smooth(t, 0, 0.1) * (1 - smooth(t, 0.9, 1)))

    const nearest = Math.round(pos)
    const period = 0.82
    const beat = time / period
    const u = beat % 1
    const left = Math.floor(beat) % 2 === 0
    let rest
    if (nearest === 0) rest = poses.folded(time)
    else if (nearest === 1) rest = poses.handsOnHips(time)
    else if (nearest === 2) rest = mix(poses.idle(time), poses.ready(time), 0.45)
    else if (nearest === 5) rest = poses.juggle(u, left)
    else if (nearest === 6) rest = poses.stance(time)
    else rest = poses.idle(time)
    let body = mix(rest, poses.run(stride), running)
    const during = (t0, t1, soft = 0.035) => smooth(t, t0 - soft, t0) * (1 - smooth(t, t1, t1 + soft))
    let sideBall = 0
    let ballClose = 0
    if (i === 1) body = mix(body, poses.shield(stride, 1), during(0.38, 0.54))
    if (i === 2) {
      // Sole on the ball, roll it away from the first man, cut past the second, dance round the slide.
      const sole = during(0.12, 0.17, 0.03)
      body = mix(body, poses.soleOnBall(time), sole)
      ballClose = sole
      const roll = during(0.18, 0.25, 0.03)
      body = mix(body, poses.shield(stride, -1), roll * 0.9)
      sideBall += roll * 0.38
      const cut = during(0.42, 0.46, 0.04)
      body = mix(body, poses.cut(1), cut * 0.85)
      sideBall += cut * 0.55
      const dance = during(0.63, 0.67, 0.04)
      body = mix(body, poses.cut(-1), dance * 0.9)
      sideBall -= dance * 0.6
      body = mix(body, poses.kick(smooth(t, 0.89, 0.97)), during(0.89, 0.95, 0.02))
    }
    if (i === 4) {
      const f = smooth(t, FLICK.start, FLICK.up + 0.05)
      body = mix(body, poses.heelFlick(f), during(FLICK.start, FLICK.up + 0.02, 0.025))
    }
    if (nearest === 3) {
      // First time passes: he returns every ball straight away.
      const f = passing % 1
      body = mix(body, poses.kick(smooth(f, 0.36, 0.68)), smooth(f, 0.34, 0.42) * (1 - smooth(f, 0.62, 0.74)) * (1 - running))
    }
    if (i === 5) {
      const lie = smooth(t, 0.4, FOUL.down)
      const out = d2.set(Math.sin(heading), 0, Math.cos(heading))
      body = mix(body, poses.trip(), smooth(t, FOUL.hit - 0.01, FOUL.hit + 0.045))
      body = mix(body, poses.fallen(time), lie)
      body = { ...body, y: body.y + Math.sin(Math.PI * clamp((t - FOUL.hit) / 0.1, 0, 1)) * 0.2 }
      const knee = smooth(t, FOUL.up, FOUL.up + 0.055)
      body = mix(body, poses.kneel(), knee)
      body = mix(body, mix(poses.idle(time), poses.run(stride), running), smooth(t, FOUL.standing - 0.06, FOUL.standing))
      // He gets up where his body landed, then walks back to the spot.
      here.addScaledVector(out, 0.35 * smooth(t, FOUL.hit, FOUL.down) + 0.75 * knee - 1.1 * smooth(t, FOUL.standing, 0.93))
      body = mix(body, poses.stance(time), smooth(t, 0.94, 1))
    }

    if (shotT >= 0) {
      // Still, three quick little steps, then the run and the strike.
      const s0 = stands[6].at
      a.set(SPOT.x - 0.26, 0, SPOT.z + 0.14)
      const small = smooth(shotT, 0.1, SHOT.run) * 0.12
      const r = small + (1 - small) * clamp((shotT - SHOT.run) / (SHOT.strike - 0.08 - SHOT.run), 0, 1) ** 1.25
      here.lerpVectors(s0, a, r)
      face = angleLerp(stands[6].face, headingTo(s0, a), smooth(shotT, 0, 0.3))
      const steps = small * 45 + (r - small) * 3.6 * 2.3
      body = mix(poses.stance(time), poses.run(steps), smooth(shotT, 0.1, 0.25) * (shotT < SHOT.run ? 0.4 : 0.4 + 0.6 * smooth(shotT, SHOT.run, SHOT.run + 0.15)))
      body = mix(body, poses.kick(smooth(shotT, SHOT.strike - 0.26, SHOT.strike + 0.24)), smooth(shotT, SHOT.strike - 0.3, SHOT.strike - 0.14))
      body = mix(body, poses.idle(time), smooth(shotT, SHOT.strike + 0.35, SHOT.strike + 0.6))
      // Celebration: runs to the crowd with an arm out, jumps, turns in the air, lands with his back to us.
      const away = clamp((shotT - SHOT.off) / (SHOT.jump - 0.12 - SHOT.off), 0, 1)
      b.set(-0.9, 0, SPOT.z + 4.1)
      const turned = smooth(shotT, SHOT.off - 0.1, SHOT.off + 0.25)
      face = angleLerp(face, headingTo(a, b), turned)
      here.lerp(b, away * (2 - away) * 0.5 + away * 0.5)
      body = mix(body, poses.armOut(away * 9.4), smooth(shotT, SHOT.off, SHOT.off + 0.2))
      const jump = clamp((shotT - SHOT.jump) / (SHOT.land - SHOT.jump), 0, 1)
      const crouch = smooth(shotT, SHOT.jump - 0.2, SHOT.jump - 0.04) * (1 - smooth(jump, 0, 0.15))
      body = mix(body, poses.leap(0), crouch)
      body = mix(body, poses.handsUp(), smooth(jump, 0.02, 0.3))
      face += (Math.PI + 0.3) * smooth(jump, 0.12, 0.92)
      body = mix(body, poses.landed(time), smooth(jump, 0.76, 1))
      body = { ...body, y: body.y + Math.sin(Math.PI * jump) * 0.78 - crouch * 0.12 }
    }
    suraj.holder.position.set(here.x, 0, here.z)
    suraj.holder.rotation.y = face
    applyPose(suraj.j, body)

    // ── Ball ──
    const reach = lerp(0.5 + running * (0.25 + 0.3 * Math.sin(stride * 2)), 0.36, ballClose)
    const across = -0.12 + sideBall
    ballAt.set(here.x + Math.sin(face) * reach + Math.cos(face) * across, BALL_R, here.z + Math.cos(face) * reach - Math.sin(face) * across)
    const wantPass = clamp(Math.round(Math.max(0, journey.project) * share), 0, mates.length - 1)
    passing += clamp(wantPass - passing, -dt * 0.95, dt * 0.95)
    if (Math.abs(wantPass - passing) < 0.002) passing = wantPass
    const onTheWay = Math.abs(passing * 2 - Math.round(passing * 2)) > 0.09
    if (onTheWay !== rolling) {
      rolling = onTheWay
      if (nearest === 3) onTheWay ? sound.pass() : sound.receive()
    }
    if (i === 2 && t > 0.92) {
      matePoint(passing, b)
      ballAt.lerp(b, smooth(t, 0.92, 0.995))
    } else if (i === 3) {
      matePoint(passing, b)
      ballAt.lerpVectors(b, ballAt, smooth(t, 0.01, 0.26))
    } else if (i === 4 && t > FLICK.start) {
      // Rolled back between the heels, then up over both of them.
      runs[4].getPointAt(along(4, FLICK.up), c)
      const back = smooth(t, FLICK.start, FLICK.up)
      const h = heading
      a.set(c.x - Math.sin(h) * 0.5, BALL_R + 0.45 * back * back, c.z - Math.cos(h) * 0.5)
      ballAt.lerp(a, back)
      if (t > FLICK.up) {
        const f = clamp((t - FLICK.up) / (FLICK.down - FLICK.up), 0, 1)
        runs[4].getPointAt(along(4, FLICK.down), b)
        runs[4].getTangentAt(along(4, FLICK.down), d2)
        b.addScaledVector(d2, 0.75)
        ballAt.lerpVectors(a, b, f)
        ballAt.y = lerp(a.y, BALL_R, f) + 4 * f * (1 - f) * 3.5
        if (f >= 1) {
          ballAt.set(here.x + Math.sin(face) * reach, BALL_R, here.z + Math.cos(face) * reach)
        }
      }
    } else if (i === 5 && t > FOUL.hit) {
      // Knocked away by the tackle, then the ball is put on the spot.
      runs[5].getPointAt(along(5, FOUL.hit), c)
      a.set(c.x - 3.6, BALL_R, c.z - 2.2)
      const f = clamp((t - FOUL.hit) / 0.2, 0, 1)
      ballAt.set(c.x + 0.4, BALL_R, c.z - 0.5).lerp(a, 1 - (1 - f) ** 2)
      ballAt.y += Math.abs(Math.sin(f * 7)) * 0.3 * (1 - f)
      a.set(SPOT.x, BALL_R, SPOT.z)
      ballAt.lerp(a, smooth(t, 0.78, 0.96))
    }
    // Keepy-uppies at Interests
    const juggling = 1 - smooth(Math.abs(pos - 5), 0.02, 0.1)
    if (juggling > 0) {
      const side = lerp(left ? 0.1 : -0.1, left ? -0.1 : 0.1, u)
      const fwd = 0.42
      const f = stands[5].face
      a.set(
        stands[5].at.x + Math.sin(f) * fwd + Math.cos(f) * side,
        1.06 + 4 * u * (1 - u) * 1.05,
        stands[5].at.z + Math.cos(f) * fwd - Math.sin(f) * side,
      )
      ballAt.lerp(a, juggling)
      if (nearest === 5 && Math.floor(beat) !== lastStep) {
        lastStep = Math.floor(beat)
        sound.juggle()
      }
    } else if (running > 0.4) {
      const step = Math.floor(stride / Math.PI)
      if (step !== lastStep) {
        lastStep = step
        sound.dribble()
      }
    }
    if (shotT >= 0) {
      ballAt.set(SPOT.x, BALL_R, SPOT.z)
      const f = clamp((shotT - SHOT.strike) / (SHOT.goal - SHOT.strike), 0, 1)
      if (f > 0) {
        // Swings out the other way first, then bends into the chosen corner.
        const way = Math.sign(aim.x)
        const e = f * (1.18 - 0.18 * f)
        b.set(aim.x, aim.y, GOAL.z - GOAL.depth + 0.1)
        ballAt.lerp(b, Math.min(1, e))
        ballAt.x -= Math.sin(Math.PI * f) * 1.55 * way
        ballAt.y += Math.sin(Math.PI * f) * (aim.y > 1 ? 1.25 : 0.4)
        const drop = shotT - SHOT.goal
        if (drop > 0) {
          ballAt.y = Math.max(BALL_R, aim.y - 4.9 * drop * drop)
          ballAt.z += Math.min(0.9, drop * 1.1)
        }
      }
    }
    move.subVectors(ballAt, lastBall)
    const dist = move.length()
    if (dist > 0.0005) {
      axis.set(move.z, 0, -move.x)
      if (axis.lengthSq() < 1e-7) axis.set(1, 0, 0)
      ball.quaternion.premultiply(spin.setFromAxisAngle(axis.normalize(), Math.min(1.1, dist / BALL_R)))
    }
    lastBall.copy(ballAt)
    ball.position.copy(ballAt)
    journey.ball = ball.position
    halo.position.copy(ballAt)
    const pace = clamp(dist / Math.max(dt, 0.001) / 22, 0, 1)
    halo.material.opacity = damp(halo.material.opacity, 0.12 + pace * 0.6, 8, dt)
    halo.scale.setScalar(0.9 + pace * 1.6)

    // ── Defenders: one after another, each with his own move ──
    rivals.forEach((r, k) => {
      const at = pos - r.leg
      r.holder.visible = at > -0.75 && at < 1.55
      if (!r.holder.visible) return
      const w = clamp(at, 0, 1)
      const p = r.holder.position
      // Meeting point: beside Suraj on this defender's side.
      const beside = (scroll, gap, out) => {
        const u0 = along(r.leg, scroll)
        runs[r.leg].getPointAt(u0, out)
        runs[r.leg].getTangentAt(u0, d2)
        out.x += d2.z * r.side * gap
        out.z -= d2.x * r.side * gap
        return Math.atan2(d2.x, d2.z)
      }
      const come = clamp((w - (r.t - 0.24)) / 0.22, 0, 1)
      const eager = smooth(w, r.t - 0.24, r.t - 0.19) * (1 - smooth(w, r.t - 0.05, r.t - 0.01))
      const watchBall = headingTo(p, ball.position)
      let body
      if (r.move === 'push') {
        const dir = beside(w, 0.5, a)
        body = mix(poses.ready(time, k * 2), travel(r, r.from, a, come), eager)
        const on = smooth(w, r.t - 0.04, r.t)
        const lose = smooth(w, r.t + 0.13, r.t + 0.34)
        r.holder.rotation.y = come === 0 ? watchBall : angleLerp(headingTo(r.from, a), dir, on)
        body = mix(body, poses.press(w * 60, -r.side), on)
        if (lose > 0) {
          // Shaken off: he keeps running but falls further and further behind.
          const lag = beside(Math.max(r.t + 0.13, w - lose * 0.45), 0.55, p)
          r.holder.rotation.y = lag
          body = mix(body, poses.run(w * 48), smooth(lose, 0, 0.3))
          body = mix(body, poses.handsOnHips(time, k), smooth(w, r.t + 0.4, r.t + 0.47))
        }
      } else if (r.move === 'lunge') {
        const dir = beside(r.t, 1.05, a)
        body = mix(poses.ready(time, k * 2), travel(r, r.from, a, come), eager)
        if (come === 0 || come === 1) r.holder.rotation.y = watchBall
        const reachFor = smooth(w, r.t - 0.045, r.t + 0.005) * (1 - smooth(w, r.t + 0.07, r.t + 0.12))
        body = mix(body, poses.stretch(1), reachFor)
        r.holder.rotation.y = angleLerp(r.holder.rotation.y, dir + Math.PI * 0.5 * r.side + Math.PI, reachFor)
        // Turns and gives chase for a few steps.
        const after = smooth(w, r.t + 0.12, r.t + 0.32)
        if (after > 0 && after < 1) {
          beside(r.t + 0.12, 0.9, b)
          body = mix(body, travel(r, a, b, after), Math.min(1, after * 6) * (1 - smooth(after, 0.85, 1)))
        } else if (after === 1) beside(r.t + 0.12, 0.9, p)
      } else if (r.move === 'slide') {
        const dir = beside(r.t, 1.5, a)
        beside(r.t + 0.005, 0.5, b)
        body = mix(poses.ready(time, k * 2), travel(r, r.from, a, come), eager)
        const go = smooth(w, r.t - 0.06, r.t + 0.06)
        if (come === 0) r.holder.rotation.y = watchBall
        if (go > 0) {
          p.lerpVectors(a, b, go)
          r.holder.rotation.y = dir - Math.PI * 0.5 * r.side
        }
        body = mix(body, poses.slide(), smooth(w, r.t - 0.07, r.t - 0.02))
        body = mix(body, poses.allFours(), smooth(w, r.t + 0.1, r.t + 0.17))
      } else {
        // Comes out, stops, and watches the ball sail over his head before he turns.
        body = mix(poses.ready(time, k * 2), travel(r, r.from, r.at, come), eager)
        r.holder.rotation.y = come > 0.9 || come === 0 ? watchBall : r.holder.rotation.y
        const over = smooth(w, FLICK.up, FLICK.up + 0.07)
        body = mix(body, poses.watch(time), over)
        if (over > 0) r.holder.rotation.y = angleLerp(headingTo(r.at, stands[4].at), headingTo(r.at, stands[5].at), smooth(w, 0.55, 0.68))
        const back = clamp((w - 0.64) / 0.3, 0, 1)
        if (back > 0) {
          a.set(-3.4, 0, -28.9)
          body = mix(body, travel(r, r.at, a, back), Math.min(1, back * 5) * (1 - smooth(back, 0.88, 1)))
          body = mix(body, poses.handsOnHips(time), smooth(back, 0.9, 1))
        }
      }
      applyPose(r.j, body)
    })

    // ── Two opponents trying to read the passes ──
    cutters.forEach((m, k) => {
      m.holder.visible = pos > 1.95 && pos < 4.1
      if (!m.holder.visible) return
      a.copy(ball.position).setY(0).sub(m.at)
      const gap = a.length()
      const step = Math.min(1.15, gap * 0.2) * smooth(pos, 2.85, 3) * (1 - smooth(pos, 3.03, 3.2))
      a.normalize()
      m.holder.position.x = damp(m.holder.position.x, m.at.x + a.x * step, 5, dt)
      m.holder.position.z = damp(m.holder.position.z, m.at.z + a.z * step, 5, dt)
      m.holder.rotation.y = headingTo(m.holder.position, ball.position)
      const want = onTheWay && nearest === 3 && m.holder.position.distanceTo(ball.position) < 2.1 ? 1 : 0
      m.reach = damp(m.reach ?? 0, want, want ? 13 : 5, dt)
      applyPose(m.j, mix(poses.ready(time, k * 3), poses.stretch(k ? 1 : -1), m.reach))
    })

    // ── The foul ──
    slider.holder.visible = pos > 4.9
    if (slider.holder.visible) {
      const w = pos - 5
      const runIn = clamp((w - 0.08) / 0.19, 0, 1)
      const go = clamp((w - 0.27) / (FOUL.hit - 0.27 + 0.02), 0, 1)
      let body = mix(poses.ready(time), travel(slider, tackler.from, tackler.down, runIn), smooth(runIn, 0, 0.1))
      if (runIn === 0) slider.holder.rotation.y = headingTo(tackler.from, suraj.holder.position)
      if (go > 0) {
        travel(slider, tackler.down, tackler.hit, 1 - (1 - go) ** 1.6)
        body = mix(body, poses.slide(), smooth(go, 0, 0.35))
        body = mix(body, poses.onSide(time), smooth(w, FOUL.hit + 0.02, FOUL.down))
        body = mix(body, poses.kneel(), smooth(w, 0.58, 0.64))
        const up = smooth(w, 0.64, 0.7)
        body = mix(body, poses.protest(time), up)
        // Rolls clear before he gets up.
        if (w > 0.52) slider.holder.position.lerpVectors(tackler.hit, tackler.rise, smooth(w, 0.52, 0.64))
        const leave = clamp((w - 0.74) / 0.22, 0, 1)
        if (leave > 0) body = mix(body, travel(slider, tackler.rise, tackler.off, leave), smooth(leave, 0, 0.1) * (1 - smooth(leave, 0.92, 1)))
        else if (up > 0) slider.holder.rotation.y = angleLerp(headingTo(tackler.down, tackler.hit), headingTo(tackler.rise, referee.at), up)
      }
      applyPose(slider.j, body)
    }
    ref.holder.visible = pos > 4.9
    if (ref.holder.visible) {
      const w = pos - 5
      const come = clamp((w - 0.2) / 0.3, 0, 1)
      const leave = clamp((w - 0.8) / 0.17, 0, 1)
      let body = mix(poses.idle(time), travel(ref, referee.from, referee.at, come), smooth(come, 0, 0.08) * (1 - smooth(come, 0.93, 1)))
      const spot = smooth(w, 0.49, 0.53)
      ref.holder.rotation.y = angleLerp(ref.holder.rotation.y, headingTo(referee.at, SPOT), spot)
      body = mix(body, poses.pointing(time), spot * (1 - smooth(w, 0.76, 0.8)))
      if (leave > 0) {
        body = mix(body, travel(ref, referee.at, referee.off, leave), smooth(leave, 0, 0.08) * (1 - smooth(leave, 0.92, 1)))
        ref.holder.rotation.y = angleLerp(ref.holder.rotation.y, headingTo(referee.off, SPOT), smooth(leave, 0.88, 1))
      }
      applyPose(ref.j, body)
    }

    // ── Passing square ──
    mates.forEach((m, k) => {
      m.holder.visible = pos > 1.9 && pos < 4.3
      if (!m.holder.visible) return
      m.holder.rotation.y = headingTo(m.at, ballAt)
      const has = 1 - smooth(Math.abs(passing - k), 0.05, 0.45)
      const leaving = passing > k ? smooth(passing - k, 0.0, 0.22) : 0
      let q = mix(poses.ready(time, k * 1.7), poses.idle(time, k), 0.55 + has * 0.45)
      if (leaving > 0 && leaving < 1) q = mix(q, poses.kick(leaving), Math.sin(Math.PI * leaving))
      applyPose(m.j, q)
      m.tag.material.opacity = damp(m.tag.material.opacity, nearest === 3 ? 0.25 + has * 0.75 : 0, 7, dt)
      const size = 1 + has * 0.35
      m.tag.scale.set(3.2 * size, 0.6 * size, 1)
    })

    stack.forEach((m, k) => {
      m.holder.visible = pos > 2.7 && pos < 5.4
      if (m.holder.visible) applyPose(m.j, k % 2 ? poses.handsOnHips(time, k) : poses.idle(time, k * 2))
    })

    // ── Goalkeeper ──
    keeper.holder.visible = pos > 4.2
    if (keeper.holder.visible) {
      // He shuffles, then the shot leaves him standing: he can only turn his head and watch it in.
      if (shotT < 0) keeperX = Math.sin(time * 1.5) * 0.7
      const seen = smooth(shotT, SHOT.strike + 0.12, SHOT.strike + 0.45)
      const lean = seen * 0.45 * Math.sign(aim.x)
      keeper.holder.position.x = keeperX + lean
      let g = mix(poses.ready(time * 1.6), poses.idle(time), seen)
      g = { ...g, hy: lerp(g.hy, 0.75 * Math.sign(aim.x), seen), hx: lerp(g.hx, aim.y > 1 ? -0.2 : 0.2, seen) }
      g = mix(g, poses.handsOnHips(time), smooth(shotT, SHOT.goal + 0.3, SHOT.goal + 0.8))
      applyPose(keeper.j, g)
      const turn = smooth(shotT, SHOT.goal - 0.25, SHOT.goal + 0.35)
      keeper.holder.rotation.y = turn * 2.2 * Math.sign(aim.x)
    }

    // ── Net, crowd, lights ──
    if (netHit > 0.002 || shotT >= SHOT.goal) {
      netHit = damp(netHit, 0, 1.7, dt)
      const p = stadium.netMesh.geometry.attributes.position
      for (let k = 0; k < p.count; k++) {
        const dx = net0.getX(k) - aim.x
        const dy = net0.getY(k) - (aim.y - GOAL.h / 2)
        const r = Math.hypot(dx, dy)
        p.setZ(k, -Math.exp(-r * r * 0.5) * netHit * 1.1 - Math.sin(r * 5 - time * 13) * 0.07 * netHit)
      }
      p.needsUpdate = true
    }
    joy = damp(joy, shotT >= SHOT.goal ? 1 : 0.1 + Math.min(0.35, journey.speed * 0.5), 3, dt)
    stadium.crowd.uJoy.value = joy
    stadium.crowd.uTime.value = time
    const on = reducedMotion ? 1 : smooth(time, 0.2, 1.7)
    stadium.lamps.forEach((l, k) => (l.scale.setScalar(13 * smooth(on, (k % 3) * 0.22, 0.5 + (k % 3) * 0.22))))
    journey.lights = on
  }
  let keeperX = 0

  // ── Camera ──
  const look = new THREE.Vector3()
  const pointer = { x: 0, y: 0 }
  let cover = 1
  function moveCamera(camera, size, mouse, dt) {
    const pos = journey.pos
    const i = Math.min(shots.length - 2, Math.floor(pos))
    const t = clamp(pos - i, 0, 1)
    const e = t * t * (3 - 2 * t)
    const air = smooth(t, 0, 0.2) * (1 - smooth(t, 0.8, 1))
    const portrait = size.width < 900 || size.width / size.height < 1
    const shotFor = (s) => (portrait && s.phone ? { ...s, ...s.phone } : s)
    const p = shotFor(shots[i])
    const q = shotFor(shots[i + 1])
    look.lerpVectors(p.look, q.look, e)
    // Between sections the camera follows the ball.
    a.copy(suraj.holder.position).setY(1).lerp(ball.position, i === 5 && t > FOUL.hit ? 0.03 : 0.35)
    if (i === 5) {
      // Keep the whole body in the middle of the picture while he is down.
      const down = smooth(t, FOUL.hit, FOUL.down) * (1 - smooth(t, FOUL.up, FOUL.standing))
      const f = suraj.holder.rotation.y
      a.x += Math.sin(f) * 0.9 * down
      a.z += Math.cos(f) * 0.9 * down
      a.y -= 0.3 * down
    }
    look.lerp(a, smooth(air, 0, 0.8))
    const wide = lerp(p.wide ?? 1, q.wide ?? 1, e)
    const far = portrait ? 1.42 * wide : 1
    pointer.x = damp(pointer.x, mouse.x, 3, dt)
    pointer.y = damp(pointer.y, mouse.y, 3, dt)
    const sway = reducedMotion || portrait ? 0 : 0.06
    let d = lerp(p.d, q.d, e)
    const mid = smooth(air, 0.05, 0.95)
    d = lerp(d, chase[i].d * (portrait ? 1.3 : 1), mid) * far
    let el = lerp(lerp(p.el, q.el, e), chase[i].el, mid) - pointer.y * sway * 0.4
    let az = lerp(lerp(p.az, q.az, e), chase[i].az, mid) + pointer.x * sway
    const shot = shotT >= 0 ? smooth(shotT, 0.8, 2.1) * (1 - smooth(shotT, SHOT.off, SHOT.jump)) : 0
    d *= 1 - 0.2 * shot
    look.z -= shot * 1.5
    // Move in on the celebration.
    const party = smooth(shotT, SHOT.off, SHOT.jump - 0.1)
    a.set(-0.9, portrait ? 2.1 : 2.15, SPOT.z + 4.1)
    look.lerp(a, party * 0.9)
    d = lerp(d, 9.2 * (portrait ? 2.15 : 1), party)
    camera.position.set(
      look.x + Math.sin(az) * Math.cos(el) * d,
      Math.max(0.35, look.y + Math.sin(el) * d),
      look.z + Math.cos(az) * Math.cos(el) * d,
    )
    if (shotT > SHOT.land && shotT < SHOT.land + 0.4 && !reducedMotion) camera.position.y += Math.sin(shotT * 60) * 0.06 * (SHOT.land + 0.4 - shotT)
    camera.lookAt(look)
    const dir = (s) => (s.side === 'left' ? 1 : -1)
    const { width: w, height: h } = size
    const sx = portrait ? 0 : lerp(dir(sections[i]), dir(sections[i + 1]), e) * 0.22 * (1 - 0.85 * air)
    // On phones, centre the play in whatever part of the screen the text leaves free (below the header).
    cover = damp(cover, journey.cover, 6, dt)
    const sy = !portrait ? 0 : size.width < 900 ? lerp(0.05, 0.45 - journey.split / 2, cover) : 0.23 * (1 - 0.5 * air)
    camera.setViewOffset(w, h, -sx * w, sy * h, w, h)
    return look
  }

  return { group, update, moveCamera, suraj }
}
