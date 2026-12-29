import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { colors } from './colors'
import { createCrowd } from './crowd'
import { GOAL, HALF_L, HALF_W } from './plan'

export function seeded(seed) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const canvas = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}
const asTexture = (c) => {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function glowTexture() {
  const [c, g] = canvas(128, 128)
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.15, 'rgba(255,255,255,.55)')
  r.addColorStop(0.45, 'rgba(255,255,255,.1)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

function pitch(group) {
  // Grass blades: a tile of tiny strokes, repeated.
  const [c, g] = canvas(512, 512)
  const rnd = seeded(77)
  g.fillStyle = '#d9d9d9'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 15000; i++) {
    const l = 165 + rnd() * 90
    g.strokeStyle = `rgba(${l},${l},${l * 0.92},.55)`
    const x = rnd() * 512
    const y = rnd() * 512
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (rnd() - 0.5) * 5, y - 4 - rnd() * 9)
    g.stroke()
  }
  const grass = asTexture(c)
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping
  const bands = 20
  const size = (HALF_L * 2) / bands
  for (let i = -2; i < bands + 2; i++) {
    const geo = new THREE.PlaneGeometry(HALF_W * 2 + 14, size)
    const uv = geo.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 41, uv.getY(k) * 2.6)
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: grass, color: i % 2 ? colors.grassA : colors.grassB, roughness: 0.95 }))
    m.rotation.x = -Math.PI / 2
    m.position.z = -HALF_L + (i + 0.5) * size
    m.receiveShadow = true
    group.add(m)
  }

  const parts = []
  const W = 0.13
  const flat = (geo, x, z) => parts.push(geo.toNonIndexed().rotateX(-Math.PI / 2).translate(x, 0, z))
  const bar = (x, z, w, l) => flat(new THREE.PlaneGeometry(w, l), x, z)
  const arc = (x, z, r, from = 0, len = Math.PI * 2) => flat(new THREE.RingGeometry(r - W / 2, r + W / 2, 96, 1, from, len), x, z)
  bar(0, 0, HALF_W * 2, W)
  for (const s of [-1, 1]) {
    bar(s * HALF_W, 0, W, HALF_L * 2)
    bar(0, s * HALF_L, HALF_W * 2, W)
    for (const [w, d] of [[40.3, 16.5], [18.3, 5.5]]) {
      bar(0, s * (HALF_L - d), w, W)
      bar(-w / 2, s * (HALF_L - d / 2), W, d)
      bar(w / 2, s * (HALF_L - d / 2), W, d)
    }
    flat(new THREE.CircleGeometry(0.17, 24), 0, s * (HALF_L - 11))
    const a = Math.acos(5.5 / 9.15)
    arc(0, s * (HALF_L - 11), 9.15, s > 0 ? Math.PI / 2 - a : -Math.PI / 2 - a, 2 * a)
  }
  arc(0, 0, 9.15)
  flat(new THREE.CircleGeometry(0.17, 24), 0, 0)
  const lines = new THREE.Mesh(
    mergeGeometries(parts),
    new THREE.MeshStandardMaterial({ color: '#f4f6ee', roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
  )
  lines.position.y = 0.006
  lines.receiveShadow = true
  group.add(lines)
}

function net(w, h, nx, ny) {
  const [c, g] = canvas(64, 64)
  g.strokeStyle = '#fff'
  g.lineWidth = 6
  g.strokeRect(0, 0, 64, 64)
  const t = asTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(w / 0.17, h / 0.17)
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h, nx, ny),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }),
  )
}

function goal(group, end) {
  const g = new THREE.Group()
  const post = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 })
  const tube = (len) => new THREE.CylinderGeometry(0.06, 0.06, len, 16)
  const put = (geo, x, y, z, rz = 0) => {
    const m = new THREE.Mesh(geo, post)
    m.position.set(x, y, z)
    m.rotation.z = rz
    m.castShadow = true
    g.add(m)
  }
  put(tube(GOAL.h), -GOAL.w / 2, GOAL.h / 2, 0)
  put(tube(GOAL.h), GOAL.w / 2, GOAL.h / 2, 0)
  put(tube(GOAL.w + 0.12), 0, GOAL.h, 0, Math.PI / 2)
  const back = net(GOAL.w, GOAL.h, 36, 14)
  back.position.set(0, GOAL.h / 2, -GOAL.depth)
  const top = net(GOAL.w, GOAL.depth, 1, 1)
  top.rotation.x = -Math.PI / 2
  top.position.set(0, GOAL.h, -GOAL.depth / 2)
  g.add(back, top)
  for (const s of [-1, 1]) {
    const side = net(GOAL.depth, GOAL.h, 1, 1)
    side.rotation.y = Math.PI / 2
    side.position.set((s * GOAL.w) / 2, GOAL.h / 2, -GOAL.depth / 2)
    g.add(side)
  }
  g.position.z = end * HALF_L
  if (end > 0) g.rotation.y = Math.PI
  group.add(g)
  return back
}

function boards(group, words) {
  // Each board is 4.3 wide and carries one skill.
  const strip = (list, len, x, z, ry) => {
    const [c, g] = canvas(list.length * 264, 64)
    list.forEach((t, i) => {
      g.fillStyle = [colors.night, colors.sun, '#f6f3ff', '#0d7f86'][i % 4]
      g.fillRect(i * 264, 0, 265, 64)
      g.fillStyle = [colors.sun, colors.night, colors.night, '#f6f3ff'][i % 4]
      let size = 44
      do g.font = `700 ${size}px "Saira Variable", sans-serif`
      while (g.measureText(t).width > 236 && (size -= 2) > 14)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(t, (i + 0.5) * 264, 35)
    })
    const t = asTexture(c)
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1.05, 0.15), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25 }))
    m.position.set(x, 0.52, z)
    m.rotation.y = ry
    group.add(m)
  }
  let n = 0
  const take = (count) => Array.from({ length: count }, () => words.around[n++ % words.around.length])
  for (const s of [-1, 1]) {
    strip(words.goal, 39, s * 19.5, -57.5, 0)
    strip(take(9), 39, s * -19.5, 57.5, Math.PI)
    strip(take(13), 57, -39, s * -28.5, Math.PI / 2)
    strip(take(13), 57, 39, s * 28.5, -Math.PI / 2)
  }
}
function stands(group, { crowdSize, banners, signs, small }) {
  const concrete = new THREE.MeshStandardMaterial({ color: '#3b3870', roughness: 0.9 })
  const roofMat = new THREE.MeshStandardMaterial({ color: '#232050', roughness: 0.7, side: THREE.DoubleSide })
  const rows = 17
  const rnd = seeded(913)
  // Each stand is built facing +z from its front edge, then turned into place.
  const sidesList = [
    { len: 78, pos: [0, -60], ry: 0 },
    { len: 78, pos: [0, 60], ry: Math.PI },
    { len: 114, pos: [-42, 0], ry: Math.PI / 2 },
    { len: 114, pos: [42, 0], ry: -Math.PI / 2 },
  ]
  for (const s of sidesList) {
    const g = new THREE.Group()
    g.position.set(s.pos[0], 0, s.pos[1])
    g.rotation.y = s.ry
    g.updateMatrixWorld()
    const steps = []
    for (let r = 0; r < rows; r++) {
      const h = 1.4 + r * 0.62
      steps.push(new THREE.BoxGeometry(s.len, h, 0.95).translate(0, h / 2, -r * 0.95 - 0.47))
    }
    g.add(new THREE.Mesh(mergeGeometries(steps), concrete))
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(s.len, 20), roofMat)
    wall.position.set(0, 10, -rows * 0.95 - 0.2)
    const roof = new THREE.Mesh(new THREE.BoxGeometry(s.len, 0.4, 15), roofMat)
    roof.position.set(0, 19, -rows * 0.95 + 6.6)
    roof.rotation.x = -0.09
    const strip = new THREE.Mesh(new THREE.BoxGeometry(s.len - 2, 0.35, 0.3), new THREE.MeshBasicMaterial({ color: '#fff3d0', toneMapped: false }))
    strip.position.set(0, 18.2, -rows * 0.95 + 14)
    g.add(wall, roof, strip)
    s.group = g
    group.add(g)
  }

  return createCrowd(sidesList, { rows, size: crowdSize, rnd, banners, signs, small })
}

// Big screen on each end stand.
function bigScreen(group, z) {
  const [c, g] = canvas(1024, 512)
  const t = asTexture(c)
  const holder = new THREE.Group()
  const m = new THREE.Mesh(new THREE.PlaneGeometry(17, 8.5), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false }))
  const back = new THREE.Mesh(new THREE.BoxGeometry(17.8, 9.3, 0.5), new THREE.MeshStandardMaterial({ color: '#14123a' }))
  back.position.z = -0.3
  holder.add(m, back)
  holder.position.set(0, 15.5, z)
  holder.rotation.y = z > 0 ? Math.PI : 0
  group.add(holder)
  return { ctx: g, texture: t, holder }
}

export function drawPlayerCard({ ctx: g, texture }, { name, role, number, photo }) {
  g.fillStyle = colors.night
  g.fillRect(0, 0, 1024, 512)
  g.fillStyle = colors.sun
  g.fillRect(0, 0, 420, 512)
  if (photo) {
    const s = Math.max(420 / photo.width, 512 / photo.height)
    const w = 420 / s
    const h = 512 / s
    g.drawImage(photo, (photo.width - w) / 2, (photo.height - h) * 0.25, w, h, 0, 0, 420, 512)
  } else {
    g.fillStyle = colors.night
    g.font = '700 340px "Saira Variable", sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(number, 210, 275)
  }
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  g.fillStyle = '#ffffff'
  g.font = '700 150px "Saira Variable", sans-serif'
  g.fillText(name, 465, 265, 520)
  g.fillStyle = colors.sun
  g.font = '600 58px "Saira Variable", sans-serif'
  g.fillText(role, 468, 350, 520)
  texture.needsUpdate = true
}
export function drawWords({ ctx: g, texture }, text, hot) {
  g.fillStyle = hot ? colors.sun : colors.night
  g.fillRect(0, 0, 1024, 512)
  g.fillStyle = hot ? colors.night : '#ffffff'
  g.font = `700 ${hot ? 320 : 120}px "Saira Variable", sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 512, 275, 960)
  texture.needsUpdate = true
}

function sky(group) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 vP;
        void main(){
          vec3 d = normalize(vP);
          vec3 top = vec3(.018,.014,.09), mid = vec3(.16,.06,.27), low = vec3(1.,.33,.13);
          float h = max(0., d.y);
          vec3 c = mix(mix(low, mid, smoothstep(.03,.3,h)), top, smoothstep(.22,.75,h));
          float s = max(0., dot(d, normalize(vec3(.35,.17,1.))));
          c += vec3(1.,.5,.12) * (pow(s, 22.) * .8);
          gl_FragColor = vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  group.add(m)
}

export function createStadium({ words, crowdSize, banners, signs, small }) {
  const group = new THREE.Group()
  sky(group)
  pitch(group)
  goal(group, 1)
  const netMesh = goal(group, -1)
  boards(group, words)
  const crowd = stands(group, { crowdSize, banners, signs, small })
  const homeScreen = bigScreen(group, 62)
  const goalScreen = bigScreen(group, -62)
  const glow = glowTexture()
  const lamps = []
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#fff2cf', blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }))
        s.position.set(x * (40 + k * 2.6), 27, z * (61 - k * 2.6))
        s.scale.setScalar(13)
        lamps.push(s)
        group.add(s)
      }
  return { group, netMesh, crowd, homeScreen, goalScreen, lamps }
}

// Classic 32-panel ball in the team colours.
export function createBall() {
  const phi = (1 + Math.sqrt(5)) / 2
  const pent = []
  for (const a of [-1, 1]) for (const b of [-phi, phi]) pent.push([0, a, b], [a, b, 0], [b, 0, a])
  const q = 1 / phi
  const hex = []
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      for (const c of [-1, 1]) hex.push([a, b, c])
      hex.push([a * q, 0, b * phi], [0, a * phi, b * q], [a * phi, b * q, 0])
    }
  const norm = (l) => l.map((p) => { const d = Math.hypot(...p); return p.map((n) => n / d) })
  const P = norm(pent)
  const H = norm(hex)
  const W = 768
  const [c, g] = canvas(W, W / 2)
  const img = g.createImageData(W, W / 2)
  for (let y = 0; y < W / 2; y++)
    for (let x = 0; x < W; x++) {
      const th = ((y + 0.5) / (W / 2)) * Math.PI
      const ph = ((x + 0.5) / W) * Math.PI * 2
      const d = [-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)]
      let one = -9
      let two = -9
      let isPent = false
      const test = (list, w, pentagon) => {
        for (const p of list) {
          const a = -Math.acos(Math.min(1, d[0] * p[0] + d[1] * p[1] + d[2] * p[2])) + w
          if (a > one) { two = one; one = a; isPent = pentagon } else if (a > two) two = a
        }
      }
      test(P, 0, true)
      test(H, 0.058, false)
      const seam = one - two < 0.028
      const col = seam ? [120, 116, 150] : isPent ? [34, 28, 96] : [252, 250, 246]
      const i = (y * W + x) * 4
      img.data.set([...col, 255], i)
    }
  g.putImageData(img, 0, 0)
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.125, 40, 30), new THREE.MeshStandardMaterial({ map: asTexture(c), roughness: 0.35 }))
  m.castShadow = true
  return m
}
