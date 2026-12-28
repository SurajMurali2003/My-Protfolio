import * as THREE from 'three'

// ── Body building blocks ───────────────────────────────────────
const cache = new Map()
const cached = (key, make) => {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)
}
const mat = (color, roughness = 0.65) =>
  cached(`m${color}${roughness}`, () => new THREE.MeshStandardMaterial({ color, roughness }))

// Tapered limb hanging down from its joint, with round ends.
function limb(r0, r1, len) {
  return cached(`l${r0},${r1},${len}`, () => {
    const p = []
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2)
      p.push(new THREE.Vector2(r1 * Math.sin(a), -len - r1 * Math.cos(a)))
    }
    for (let i = 1; i < 6; i++) p.push(new THREE.Vector2(THREE.MathUtils.lerp(r1, r0, i / 6), -len + (len * i) / 6))
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2)
      p.push(new THREE.Vector2(r0 * Math.cos(a), r0 * Math.sin(a)))
    }
    return new THREE.LatheGeometry(p, 20)
  })
}

// Open tube of cloth (sleeve, shorts leg).
function cloth(r0, r1, len) {
  return cached(`c${r0},${r1},${len}`, () => {
    const p = [[r1 - 0.012, -len + 0.01], [r1, -len], [r1, -len + 0.012]]
    for (let i = 1; i <= 5; i++) p.push([THREE.MathUtils.lerp(r1, r0, i / 5), -len + (len * i) / 5])
    for (let i = 1; i <= 5; i++) p.push([r0 * Math.cos((i / 5) * 1.57), r0 * Math.sin((i / 5) * 1.57)])
    return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)), 24)
  })
}

const ball = (seg = 24) => cached(`s${seg}`, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)))

function add(parent, geo, material, pos = [0, 0, 0], scale = 1, rot) {
  const m = new THREE.Mesh(geo, material)
  m.position.set(...pos)
  if (Array.isArray(scale)) m.scale.set(...scale)
  else m.scale.setScalar(scale)
  if (rot) m.rotation.set(...rot)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}
function joint(parent, x, y, z = 0) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// ── Shirt print ────────────────────────────────────────────────
function shirtTexture({ base, trim, ink, rays, stripes }, name, number) {
  const W = 1024
  const H = 512
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')
  g.fillStyle = base
  g.fillRect(0, 0, W, H)
  if (stripes) {
    // Vertical stripes all the way round.
    g.fillStyle = stripes
    for (let x = 32; x < W; x += 128) g.fillRect(x, 0, 64, H)
  }
  if (rays) {
    // Sunrise across the chest: Suraj means "sun".
    g.save()
    g.beginPath()
    g.rect(0, 0, W / 2, H)
    g.clip()
    g.translate(256, 470)
    g.fillStyle = rays
    for (let i = -8; i <= 8; i++) {
      const a = -Math.PI / 2 + i * 0.2
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(Math.cos(a - 0.045) * 700, Math.sin(a - 0.045) * 700)
      g.lineTo(Math.cos(a + 0.045) * 700, Math.sin(a + 0.045) * 700)
      g.fill()
    }
    g.restore()
  }
  g.fillStyle = trim
  g.fillRect(0, H - 16, W, 16)
  g.fillStyle = ink
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const write = (text, x, y, size, max) => {
    let s = size
    do g.font = `700 ${s}px "Saira Variable", sans-serif`
    while (g.measureText(text).width > max && (s -= 4) > 20)
    g.fillText(text, x, y)
  }
  write(String(number), 256, 300, 130, 180)
  write(name, 768, 205, 74, 290)
  write(String(number), 768, 345, 220, 270)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.offset.x = 0.25
  t.anisotropy = 8
  return t
}

// ── Head ───────────────────────────────────────────────────────
const R = 0.128
const smooth = THREE.MathUtils.smoothstep

// One shared skull shape. Hair and beard are the same shape pushed outwards,
// tucked inside the skull wherever they should not show.
function skull(offset, taper = 0.3) {
  const g = new THREE.SphereGeometry(1, 72, 56)
  const p = g.attributes.position
  const n = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i)
    const low = Math.max(0, -n.y)
    const jaw = 1 - taper * low * low
    const r = R + (offset ? offset(n) : 0)
    p.setXYZ(
      i,
      n.x * r * 0.93 * jaw,
      n.y * r * 1.22,
      n.z * r * (n.z > 0 ? 0.98 - 0.1 * low : 1.06 - 0.25 * low) + 0.018 * low * low,
    )
  }
  g.computeVertexNormals()
  return g
}

function hairOffset(style) {
  return (n) => {
    const front = smooth(n.z, 0.1, 0.75)
    const back = smooth(-n.z, 0.1, 0.8)
    const line = 0.12 + front * 0.47 - back * 0.62 - 0.1 * Math.abs(n.x) * (1 - front)
    const m = smooth(n.y, line - 0.05, line + 0.09)
    let lift = 0.012 + 0.012 * smooth(n.y, 0.2, 0.9)
    if (style === 'swept') {
      // Thick and full: short sideburns, straight front line, volume on top.
      const wave = 0.0014 * Math.sin(n.x * 26 - n.z * 15) + 0.0012 * Math.sin(n.x * 47 + n.y * 21)
      const l2 = 0.02 + front * 0.6 - back * 0.55 - 0.07 * smooth(Math.abs(n.x), 0.5, 0.95) * (1 - back)
      const m2 = smooth(n.y, l2 - 0.035, l2 + 0.05)
      const top = smooth(n.y, 0.3, 0.8)
      return -0.012 + m2 * (0.024 + 0.018 * top + 0.014 * top * smooth(n.z, -0.2, 0.6) + 0.009 * smooth(Math.abs(n.x), 0.35, 0.8) * smooth(n.y, 0.05, 0.4) + wave)
    }
    if (style === 'quiff') lift += 0.03 * smooth(n.y, 0.45, 0.85) * smooth(n.z, -0.35, 0.5) + 0.004 * Math.sin(n.x * 34 + n.z * 7)
    if (style === 'curly') lift += 0.018 + 0.009 * Math.sin(n.x * 21) * Math.sin(n.y * 19) * Math.sin(n.z * 23 + 1)
    return -0.012 + m * (0.012 + lift)
  }
}
function beardOffset(n) {
  const cheek = smooth(-n.y, 0.18 + 0.12 * smooth(n.z, 0.5, 0.95), 0.42)
  const side = smooth(n.z, -0.12, 0.12)
  const lips = 1 - smooth(Math.hypot(n.x / 0.3, (n.y + 0.4) / 0.13), 0.7, 1.1)
  return -0.008 + cheek * side * (1 - lips * smooth(n.z, 0.3, 0.5)) * 0.0135
}

// Thin beard that follows the jaw and chin, leaving the cheeks clear.
function jawlineOffset(n) {
  const edge = 0.6 + 0.15 * smooth(n.z, 0.35, 0.95) - 0.62 * smooth(-n.z, -0.42, 0.05)
  return -0.008 + smooth(-n.y, edge - 0.1, edge + 0.12) * smooth(n.z, -0.2, 0.0) * 0.0115
}

function buildHead(parent, look) {
  const taper = look.wideJaw ? 0.1 : 0.3
  const own = look.wideJaw ? 'wide' : ''
  const head = joint(parent, 0, 0.565)
  const skin = mat(look.skin, 0.58)
  const hair = mat(look.hair, 0.85)
  add(head, cached('neck', () => new THREE.CylinderGeometry(0.056, 0.066, 0.13, 20)), skin, [0, -0.02, -0.008])
  const h = joint(head, 0, 0.17, 0.008)
  add(h, cached(`skull${own}`, () => skull(null, taper)), skin)
  if (look.hairStyle !== 'none') add(h, cached(`hair${look.hairStyle}${own}`, () => skull(hairOffset(look.hairStyle), taper)), hair)
  if (look.beard !== 'none') {
    const line = look.beard === 'jawline'
    const stubble = look.beard === 'stubble' || line
    const m = cached(`b${look.hair}${look.beard}`, () =>
      new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.95, transparent: stubble, opacity: line ? 0.5 : stubble ? 0.36 : 1 }))
    const b = add(h, cached(`beard${line}${own}`, () => skull(line ? jawlineOffset : beardOffset, taper)), m)
    b.castShadow = false
  }
  const white = mat('#f7f3ee', 0.3)
  const iris = mat('#2b1810', 0.15)
  const shade = cached(`lip${look.skin}`, () =>
    new THREE.MeshStandardMaterial({ color: new THREE.Color(look.skin).multiplyScalar(0.52), roughness: 0.6 }))
  for (const s of [-1, 1]) {
    add(h, ball(), white, [s * 0.045, 0.012, 0.1055], look.eyes === 'calm' ? [0.0215, 0.0118, 0.0145] : [0.0235, 0.0165, 0.0155])
    add(h, ball(), look.eyes === 'calm' ? mat('#3b2318', 0.2) : iris, [s * 0.0435, 0.0125, 0.1172], look.eyes === 'calm' ? [0.0098, 0.0105, 0.0052] : [0.0112, 0.0122, 0.0055])
    add(h, ball(8), mat('#ffffff', 0.1), [s * 0.0435 + 0.0035, 0.0172, 0.1222], 0.0024)
    const lid = cached('lid', () => new THREE.TorusGeometry(0.0205, 0.0036, 8, 20, Math.PI))
    add(h, lid, iris, [s * 0.045, 0.0135, 0.1125], look.eyes === 'calm' ? [1.08, 0.5, 0.9] : [1.14, 0.8, 1], [-0.1, s * 0.25, 0])
    // Upper eyelid
    if (look.eyes === 'calm') add(h, ball(16), skin, [s * 0.0455, 0.0262, 0.1065], [0.0245, 0.0088, 0.0125], [0, s * 0.3, 0])
    const brow = cached('brow', () => new THREE.CapsuleGeometry(0.0058, 0.036, 6, 12))
    if (look.brows === 'thick') {
      // Heavy near the nose, thinner towards the temple.
      const soft = mat('#2c211d', 0.95)
      add(h, brow, soft, [s * 0.036, 0.0445, 0.1135], [1.45, 0.72, 0.8], [0, s * 0.26, Math.PI / 2 + s * 0.1])
      add(h, brow, soft, [s * 0.058, 0.045, 0.1035], [1.05, 0.72, 0.8], [0, s * 0.5, Math.PI / 2 - s * 0.2])
    } else add(h, brow, hair, [s * 0.046, 0.047, 0.1085], [1, 1, 0.8], [0, s * 0.32, Math.PI / 2 - s * 0.13])
    const ear = look.wideJaw ? 1.22 : 1
    add(h, ball(), skin, [s * (look.wideJaw ? 0.122 : 0.117), -0.004, -0.004], [0.015 * ear, 0.032 * ear, 0.021], [0, s * 0.3, s * 0.08 * (ear - 1) * 5])
    const nostril = look.nose === 'broad' ? 1.32 : 1
    add(h, ball(12), skin, [s * 0.0125 * nostril, -0.034, 0.121], [0.0095 * nostril, 0.008, 0.0095])
  }
  add(h, ball(), skin, [0, -0.008, 0.119], [0.0095, 0.031, 0.012], [-0.22, 0, 0])
  add(h, ball(), skin, [0, -0.031, 0.1295], [0.0135, 0.0115, 0.0125])
  if (look.moustache) {
    const m = cached(`mo${look.hair}`, () => new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.95, transparent: true, opacity: 0.2, depthWrite: false }))
    for (const s of [-1, 1]) add(h, ball(16), m, [s * 0.017, -0.0525, 0.1135], [0.021, 0.0062, 0.009], [0, s * 0.3, -s * 0.24]).castShadow = false
  }
  if (look.mouth === 'full') {
    // Full lips, closed, with the corners just lifted.
    const lips = cached(`lips${look.skin}`, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(look.skin).lerp(new THREE.Color('#a4565a'), 0.42), roughness: 0.5 }))
    for (const s of [-1, 1]) add(h, ball(16), lips, [s * 0.0125, -0.0675, 0.1128], [0.019, 0.0052, 0.0072], [0, s * 0.3, -s * 0.12])
    add(h, ball(16), lips, [0, -0.0785, 0.1118], [0.0245, 0.0064, 0.0082])
    add(h, cached('seam', () => new THREE.TorusGeometry(0.06, 0.0016, 6, 24, 1.05)), shade, [0, -0.0125, 0.1195], [1, 1, 1], [0.14, 0, -Math.PI / 2 - 0.525])
  } else add(h, cached('smile', () => new THREE.TorusGeometry(0.036, 0.0042, 8, 24, 1.6)), shade, [0, -0.036, 0.1125], [1, 0.95, 1], [0.12, 0, -Math.PI / 2 - 0.8])
  if (look.glasses) {
    const f = mat('#16161c', 0.3)
    const ring = cached('ring', () => new THREE.TorusGeometry(0.029, 0.0032, 8, 28))
    const arm = cached('garm', () => new THREE.CylinderGeometry(0.0026, 0.0026, 0.11, 6))
    for (const s of [-1, 1]) {
      add(h, ring, f, [s * 0.044, 0.01, 0.124], 1, [0, s * 0.16, 0])
      add(h, arm, f, [s * 0.1, 0.014, 0.068], 1, [Math.PI / 2, 0, s * -0.5])
    }
    add(h, cached('bridge', () => new THREE.CylinderGeometry(0.0026, 0.0026, 0.03, 6)), f, [0, 0.014, 0.131], 1, [0, 0, Math.PI / 2])
  }
  return head
}

// ── The whole player, about 1.85 units tall, facing +z ─────────
export function createPlayer({ kit, look, name = '', number = '', gloves }) {
  const root = new THREE.Group()
  const hips = joint(root, 0, 0.93)
  const skin = mat(look.skin, 0.58)
  const shorts = mat(kit.shorts, 0.8)
  const sock = mat(kit.socks, 0.85)
  const boot = mat(kit.boots, 0.35)
  const sleeve = mat(kit.sleeves, 0.75)
  sleeve.side = THREE.DoubleSide
  const glove = gloves && mat(gloves, 0.6)

  add(hips, ball(), shorts, [0, -0.035, 0], [0.165, 0.11, 0.104])

  const spine = joint(hips, 0, 0.02)
  const torso = cached('torso', () => {
    const pts = [
      [0.158, -0.07], [0.166, -0.062], [0.164, 0.02], [0.166, 0.12], [0.18, 0.24], [0.192, 0.34],
      [0.19, 0.415], [0.172, 0.465], [0.135, 0.5], [0.085, 0.522], [0.066, 0.535], [0.06, 0.53],
    ]
    const curve = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)))
    const g = new THREE.LatheGeometry(curve.getPoints(44), 56)
    const p = g.attributes.position
    const uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setY(i, (p.getY(i) + 0.07) / 0.6)
    g.scale(1.06, 1, 0.69)
    g.computeVertexNormals()
    return g
  })
  const shirt = new THREE.MeshStandardMaterial({ map: shirtTexture(kit, name, number), roughness: 0.72, side: THREE.DoubleSide })
  add(spine, torso, shirt)
  add(spine, cached('collar', () => new THREE.TorusGeometry(0.068, 0.011, 10, 32)), mat(kit.trim, 0.8), [0, 0.53, 0], [1.05, 0.78, 1], [Math.PI / 2, 0, 0])
  const head = buildHead(spine, look)

  const j = { root, hips, spine, head }
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const arm = joint(spine, s * 0.203, 0.435)
    add(arm, limb(0.05, 0.041, 0.27), skin)
    add(arm, cloth(0.066, 0.066, 0.19), sleeve)
    if (kit.cuffs && !kit.longSleeves) add(arm, cached('cuff', () => new THREE.CylinderGeometry(0.0672, 0.0672, 0.026, 24, 1, true)), mat(kit.cuffs, 0.8), [0, -0.177, 0])
    if (kit.armband && k === 'L') add(arm, cached('band', () => new THREE.CylinderGeometry(0.0685, 0.0685, 0.06, 24, 1, true)), mat(kit.armband, 0.7), [0, -0.1, 0])
    const elbow = joint(arm, 0, -0.275)
    add(elbow, limb(0.041, 0.029, 0.22), skin)
    if (kit.longSleeves) {
      add(arm, limb(0.064, 0.055, 0.27), sleeve)
      add(elbow, limb(0.055, 0.04, 0.225), sleeve)
      add(elbow, cached('wrist', () => new THREE.CylinderGeometry(0.0425, 0.0415, 0.03, 20)), mat(kit.cuffs, 0.8), [0, -0.225, 0])
    }
    const hand = joint(elbow, 0, -0.275)
    const big = glove ? 1.5 : 1
    add(hand, ball(16), glove || skin, [0, -0.02, 0.004], [0.026 * big, 0.05 * big, 0.036 * big])
    add(hand, ball(10), glove || skin, [-s * 0.012, 0, 0.036], [0.012 * big, 0.027 * big, 0.013 * big], [-0.5, 0, 0])
    const thigh = joint(hips, s * 0.092, -0.03)
    add(thigh, limb(0.084, 0.056, 0.4), skin)
    add(thigh, cloth(0.106, 0.12, 0.3), shorts)
    const knee = joint(thigh, 0, -0.41)
    add(knee, limb(0.055, 0.037, 0.38), sock)
    add(knee, limb(0.059, 0.055, 0.02), skin, [0, 0.012, 0.002])
    add(knee, ball(), sock, [0, -0.13, -0.014], [0.057, 0.12, 0.056])
    const foot = joint(knee, 0, -0.42)
    add(foot, ball(), boot, [0, -0.018, 0.05], [0.047, 0.044, 0.125])
    add(foot, ball(), boot, [0, 0.008, -0.01], [0.046, 0.05, 0.056])
    Object.assign(j, { [`arm${k}`]: arm, [`elbow${k}`]: elbow, [`thigh${k}`]: thigh, [`knee${k}`]: knee, [`foot${k}`]: foot })
  }
  return j
}

// ── Poses: plain numbers so any two can be blended ─────────────
const zero = {
  tLx: 0, tLz: 0, tRx: 0, tRz: 0, kL: 0, kR: 0, fL: 0, fR: 0,
  aLx: 0, aLz: 0, aRx: 0, aRz: 0, eLx: 0, eLz: 0, eRx: 0, eRz: 0,
  sx: 0, sy: 0, sz: 0, hx: 0, hy: 0, y: 0, rx: 0, rz: 0,
}
const keys = Object.keys(zero)
export const mix = (a, b, t) => {
  if (t <= 0) return a
  if (t >= 1) return b
  const o = {}
  for (const k of keys) o[k] = a[k] + (b[k] - a[k]) * t
  return o
}
export const pose = (p) => ({ ...zero, ...p })

export function applyPose(j, p) {
  j.root.position.y = p.y
  j.root.rotation.x = p.rx
  j.root.rotation.z = p.rz
  j.spine.rotation.set(p.sx, p.sy, p.sz)
  j.head.rotation.set(p.hx, p.hy, 0)
  j.thighL.rotation.set(p.tLx, 0, p.tLz)
  j.thighR.rotation.set(p.tRx, 0, p.tRz)
  j.kneeL.rotation.x = p.kL
  j.kneeR.rotation.x = p.kR
  j.footL.rotation.x = p.fL
  j.footR.rotation.x = p.fR
  j.armL.rotation.set(p.aLx, 0, p.aLz)
  j.armR.rotation.set(p.aRx, 0, p.aRz)
  j.elbowL.rotation.set(p.eLx, 0, p.eLz)
  j.elbowR.rotation.set(p.eRx, 0, p.eRz)
}

const { sin, cos, max, abs } = Math
export const poses = {
  idle: (t, seed = 0) => {
    const b = sin(t * 1.7 + seed)
    return pose({
      tLz: 0.1, tRz: -0.1, aLz: 0.2, aRz: -0.2, aLx: 0.04 + b * 0.02, aRx: 0.04 - b * 0.02,
      eLx: -0.3, eRx: -0.3, sx: 0.02 + b * 0.012, hy: sin(t * 0.5 + seed * 3) * 0.22, hx: 0.02,
    })
  },
  folded: (t) => {
    const b = sin(t * 1.6) * 0.012
    return pose({
      tLz: 0.12, tRz: -0.12, aLx: -0.7 + b, aLz: -0.06, eLx: -0.3, eLz: -1.62,
      aRx: -0.95 + b, aRz: 0.06, eRx: -0.3, eRz: 1.56, sx: -0.03 + b, hx: 0.03, hy: sin(t * 0.45) * 0.08,
    })
  },
  handsOnHips: (t, seed = 0) => pose({
    ...poses.idle(t, seed), aLx: 0.3, aLz: 0.72, eLx: -0.35, eLz: -1.45, aRx: 0.3, aRz: -0.72, eRx: -0.35, eRz: 1.45,
  }),
  ready: (t, seed = 0) => {
    const b = sin(t * 4 + seed)
    return pose({
      y: -0.1 + b * 0.012, tLx: -0.62, tRx: -0.62, tLz: 0.24, tRz: -0.24, kL: 0.95, kR: 0.95, fL: -0.33, fR: -0.33,
      sx: 0.36, hx: -0.25, aLx: -0.3, aRx: -0.3, aLz: 0.75 + b * 0.05, aRz: -0.75 - b * 0.05, eLx: -0.7, eRx: -0.7,
    })
  },
  run: (f) => pose({
    tLx: -0.22 - 0.78 * sin(f), kL: 0.3 + 1.15 * max(0, cos(f)), fL: 0.25 * sin(f),
    tRx: -0.22 + 0.78 * sin(f), kR: 0.3 + 1.15 * max(0, -cos(f)), fR: -0.25 * sin(f),
    aLx: 0.8 * sin(f), aRx: -0.8 * sin(f), aLz: 0.24, aRz: -0.24, eLx: -1.4, eRx: -1.4,
    sx: 0.22, sy: -0.16 * sin(f), hx: -0.12, y: -0.05 + 0.06 * abs(cos(f)),
  }),
  // k: 0 wind-up, 0.5 contact, 1 follow-through (right foot)
  kick: (k) => pose({
    tRx: THREE.MathUtils.lerp(0.85, -1.25, smooth(k, 0.15, 0.95)), kR: 1.5 * (1 - smooth(k, 0.2, 0.55)) + 0.1, fR: 0.5,
    tLx: -0.12, kL: 0.28, tLz: 0.08, sx: -0.1 + 0.3 * k, sy: 0.3 - 0.6 * k,
    aLx: -0.7 + 1.2 * k, aLz: 1.0, eLx: -0.4, aRx: 0.6 - 1.1 * k, aRz: -0.7, eRx: -0.5, y: -0.03,
  }),
  slide: () => pose({
    rx: -1.12, y: 0.06, tRx: -0.35, kR: 0.05, tLx: -0.95, kL: 1.7, sx: 0.55, hx: 0.2,
    aLx: 0.7, aLz: 0.8, aRx: -0.5, aRz: -1.1, eLx: -0.3, eRx: -0.4,
  }),
  juggle: (u, left) => {
    const lift = Math.pow(cos(u * Math.PI), 2)
    const up = { a: -0.3 - 1.0 * lift, k: 0.5 + 0.55 * lift }
    return pose({
      tLx: left ? up.a : -0.08, kL: left ? up.k : 0.16, tRx: left ? -0.08 : up.a, kR: left ? 0.16 : up.k,
      aLz: 0.85, aRz: -0.85, aLx: -0.25, aRx: -0.25, eLx: -0.6, eRx: -0.6, sx: 0.06, hx: 0.22, y: -0.01,
    })
  },
  dive: () => pose({
    rz: -1.32, aLx: -2.7, aRx: -2.9, aLz: 0.2, aRz: -0.2, eLx: -0.1, eRx: -0.1,
    tLx: -0.5, kL: 0.8, tRx: 0.15, kR: 0.25, sz: -0.12,
  }),
  // Holding a defender off: lean into him, that arm back, the other out for balance.
  shield: (f, side) => {
    const r = poses.run(f)
    return pose({
      ...r, sz: -side * 0.3, sx: 0.3, sy: side * 0.25,
      ...(side > 0 ? { aLx: 0.35, aLz: 1.05, eLx: -0.5, aRx: -0.5, aRz: -0.75, eRx: -0.7 } : { aRx: 0.35, aRz: -1.05, eRx: -0.5, aLx: -0.5, aLz: 0.75, eLx: -0.7 }),
    })
  },
  // Defender leaning in and pulling.
  press: (f, side) => pose({
    ...poses.run(f), sz: -side * 0.34, sx: 0.42,
    ...(side > 0 ? { aLx: -0.9, aLz: 0.75, eLx: -0.3 } : { aRx: -0.9, aRz: -0.75, eRx: -0.3 }),
  }),
  // Sole on the ball, body square, arms wide.
  soleOnBall: (t) => pose({
    tRx: -0.72, kR: 0.85, fR: 0.1, tLx: -0.2, kL: 0.34, tLz: 0.1, sx: 0.2, sy: 0.15,
    aLx: -0.15, aLz: 0.85, aRx: 0.1, aRz: -0.7, eLx: -0.45, eRx: -0.6, y: -0.05 + Math.sin(t * 5) * 0.006, hx: 0.15,
  }),
  // A sharp cut to one side with the outside foot.
  cut: (side) => pose({
    y: -0.13, sz: side * 0.3, sx: 0.3,
    tLx: -0.45, tRx: -0.45, kL: 0.75, kR: 0.75, tLz: side > 0 ? 0.62 : 0.12, tRz: side > 0 ? -0.12 : -0.62,
    aLx: -0.2, aRx: -0.2, aLz: 1.05, aRz: -1.05, eLx: -0.4, eRx: -0.4,
  }),
  // Defender stretching a leg for the ball and missing.
  stretch: (side) => pose({
    y: -0.3, sx: 0.42, sz: -side * 0.16, hx: -0.1,
    ...(side > 0 ? { tLx: -1.12, tLz: 0.4, kL: 0.12, tRx: 0.05, kR: 1.25 } : { tRx: -1.12, tRz: -0.4, kR: 0.12, tLx: 0.05, kL: 1.25 }),
    aLx: -0.4, aLz: 1.1, aRx: 0.5, aRz: -1, eLx: -0.3, eRx: -0.3,
  }),
  // Up on hands and knees after a missed slide.
  allFours: () => pose({
    y: -0.45, rx: 0, sx: 1.22, hx: -0.7, tLx: -0.15, kL: 1.7, tRx: 0.1, kR: 1.5, fL: 0.6, fR: 0.6,
    aLx: -1.25, aRx: -1.25, aLz: 0.12, aRz: -0.12,
  }),
  // Both heels flick the ball up behind him and over.
  heelFlick: (k) => {
    const up = Math.sin(Math.PI * k)
    return pose({
      y: 0.2 * up, sx: 0.34, hx: -0.15, tLx: 0.12 * up, tRx: 0.3 * up - 0.1, kL: 0.3 + 1.15 * up, kR: 0.3 + 1.6 * up,
      fL: 0.4, fR: 0.4, aLx: -1.3 * up, aRx: -1.3 * up, aLz: 0.65, aRz: -0.65, eLx: -1.5 * up - 0.3, eRx: -1.5 * up - 0.3,
    })
  },
  // Defender watching the ball go over his head.
  watch: (t) => pose({
    ...poses.idle(t), sx: -0.12, hx: -0.62, hy: 0, aLx: -0.7, aLz: 0.75, eLx: -0.5, aRx: -0.1, aRz: -0.55, tLz: 0.2, tRz: -0.2, tLx: -0.2, kL: 0.3,
  }),
  // Feet taken away, arms out to break the fall.
  trip: () => pose({
    rx: 0.55, sx: 0.35, hx: -0.5, tLx: 0.5, kL: 0.7, tRx: -0.35, kR: 0.9, y: 0.12,
    aLx: -1.7, aRx: -1.9, aLz: 0.6, aRz: -0.6, eLx: -0.4, eRx: -0.4,
  }),
  fallen: (t) => pose({
    rx: 1.43, y: 0.17, sx: -0.14, hx: -0.55 + Math.sin(t * 2) * 0.03, tLx: 0.05, kL: 0.2, tRx: -0.25, kR: 0.95,
    tLz: 0.12, tRz: -0.16, aLx: -2.35, aRx: -2.2, aLz: 0.45, aRz: -0.5, eLx: -0.9, eRx: -1, fL: 0.7, fR: 0.7,
  }),
  kneel: () => pose({
    y: -0.44, sx: 0.32, tLx: -1.35, kL: 1.45, fL: 0, tRx: 0.05, kR: 1.55, fR: 0.5, aLx: -0.75, eLx: -0.5, aLz: 0.12, aRx: -0.3, eRx: -0.5, aRz: -0.2,
  }),
  // Tackler left lying on his side with his legs in the air.
  onSide: (t) => pose({
    rx: -1.36, rz: 0.0, y: 0.16, sx: 0.2, sz: 0.3, hx: 0.5, tLx: -0.55, kL: 0.8 + Math.sin(t * 2) * 0.05, tRx: -0.2, kR: 0.35,
    aLx: 0.5, aLz: 0.9, eLx: -0.6, aRx: -0.9, aRz: -0.4, eRx: -0.9,
  }),
  // "What, me?" both palms out.
  protest: (t) => pose({ ...poses.idle(t), aLx: -0.6, aRx: -0.6, aLz: 0.75, aRz: -0.75, eLx: -0.9, eRx: -0.9, hx: -0.05 }),
  // Referee: straight arm at the spot, whistle to the mouth.
  pointing: (t) => pose({ ...poses.idle(t), hy: 0, aRx: -1.3, aRz: -0.08, eRx: 0, aLx: -1.05, aLz: -0.1, eLx: -1.95, eLz: -0.35 }),
  // Feet apart behind the ball, still, breathing in.
  stance: (t) => {
    const b = Math.sin(t * 2.2) * 0.02
    return pose({ y: -0.035, tLz: 0.27, tRz: -0.27, aLz: 0.24 + b, aRz: -0.24 - b, eLx: -0.12, eRx: -0.12, sx: -0.03 + b, hx: 0.06 })
  },
  // Running away after the goal, left arm out to the crowd.
  armOut: (f) => pose({ ...poses.run(f), sx: 0.06, sy: 0.12, aLx: -0.35, aLz: 1.45, eLx: -0.12, aRx: 0.35, aRz: -0.3, eRx: -0.8, hy: 0.35 }),
  handsUp: () => pose({
    aLx: -2.85, aRx: -2.85, aLz: -0.05, aRz: 0.05, eLx: -0.75, eRx: -0.75, tLx: 0.12, kL: 0.55, tRx: -0.12, kR: 0.3, sx: -0.08, hx: 0.1, tLz: 0.08, tRz: -0.08,
  }),
  // The jump-and-turn celebration. air: 0 crouch, 1 top of the jump.
  leap: (air) => pose({
    tLx: -0.35 * air - 0.5 * (1 - air), tRx: -0.15 * air - 0.5 * (1 - air), kL: 0.95 - 0.25 * air, kR: 0.95 - 0.1 * air,
    tLz: 0.14, tRz: -0.14, aLx: -2.55 * air + 0.6 * (1 - air), aRx: -2.55 * air + 0.6 * (1 - air),
    aLz: 0.3, aRz: -0.3, eLx: -0.7, eRx: -0.7, sx: 0.3 * (1 - air) - 0.08 * air, hx: -0.1,
  }),
  // Landing: feet wide, chest out, both arms thrown down and back.
  landed: (t) => {
    const b = Math.sin(t * 3) * 0.014
    return pose({
      y: -0.085, tLz: 0.43, tRz: -0.43, tLx: -0.05, tRx: -0.05, kL: 0.1, kR: 0.1,
      aLx: 0.42, aRx: 0.42, aLz: 0.5 + b, aRz: -0.5 - b, eLx: -0.12, eRx: -0.12, sx: -0.05 + b, hx: 0.16,
    })
  },
}
