import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { colors } from './colors'

// Body parts, used by the shader to pick a colour.
const SHIRT = 0
const SKIN = 1
const HAIR = 2
const TROUSERS = 3
const SHOES = 4
const SHOULDER = 1.36

// One supporter: legs, shoes, body, bent arms, hands, neck, head, hair, eyes.
function person() {
  const parts = []
  const put = (geo, part, arm = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo
    const n = g.attributes.position.count
    g.deleteAttribute('uv')
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(new Float32Array(n).fill(part), 1))
    g.setAttribute('aArm', new THREE.Float32BufferAttribute(new Float32Array(n).fill(arm), 1))
    parts.push(g)
  }
  const tube = (r1, r0, from, to, sides = 5) => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const d = b.clone().sub(a)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
    return new THREE.CylinderGeometry(r1, r0, d.length(), sides, 1, true).applyQuaternion(q).translate(...a.add(b).multiplyScalar(0.5).toArray())
  }
  const blob = (r, s, p, w = 7, h = 5) => new THREE.SphereGeometry(r, w, h).scale(...s).translate(...p)
  for (const s of [-1, 1]) {
    put(tube(0.095, 0.075, [s * 0.1, 0.06, 0], [s * 0.095, 0.46, 0.02]).rotateY(0), TROUSERS)
    put(tube(0.11, 0.09, [s * 0.095, 0.46, 0.02], [s * 0.09, 0.88, 0]), TROUSERS)
    put(new THREE.BoxGeometry(0.1, 0.08, 0.25).translate(s * 0.1, 0.04, 0.05), SHOES)
    const x = s * 0.225
    put(tube(0.058, 0.068, [x, SHOULDER + 0.02, 0], [x + s * 0.035, 1.09, -0.01]), SHIRT, s)
    put(tube(0.045, 0.034, [x + s * 0.035, 1.1, -0.01], [x + s * 0.02, 0.86, 0.09], 4), SKIN, s)
    put(blob(0.048, [0.8, 1.25, 0.8], [x + s * 0.02, 0.82, 0.105], 4, 2), SKIN, s)
    put(new THREE.PlaneGeometry(0.026, 0.03).translate(s * 0.042, 1.625, 0.109), HAIR)
  }
  const body = new THREE.LatheGeometry(
    [[0.15, 0.82], [0.165, 0.95], [0.185, 1.18], [0.215, 1.34], [0.15, 1.43], [0.0, 1.46]].map(([x, y]) => new THREE.Vector2(x, y)), 7)
  put(body.scale(1.05, 1, 0.66), SHIRT)
  put(tube(0.05, 0.06, [0, 1.42, 0], [0, 1.52, 0.005]), SKIN)
  put(blob(0.108, [0.92, 1.2, 1], [0, 1.61, 0], 7, 5), SKIN)
  put(new THREE.SphereGeometry(0.119, 7, 3, 0, Math.PI * 2, 0, 1.45).scale(0.95, 1.18, 1).rotateX(-0.42).translate(0, 1.625, -0.008), HAIR)
  return mergeGeometries(parts)
}

function supporterMaterial(uniforms) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aPart, aArm, aHold;
        varying float vPart, vSeed;
        uniform float uTime, uJoy;
        mat3 turnX(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
        mat3 turnZ(float a){ float c = cos(a), s = sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float seed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.98, 78.23))) * 43758.5);
        vSeed = seed; vPart = aPart;
        float mood = fract(seed * 13.7);
        float beat = uTime * (3.2 + seed * 2.6) + seed * 40.;
        float party = smoothstep(.25, .85, uJoy);
        // Some wave, some clap, some stand and watch. Everybody goes up for a goal.
        float lift = mood < .22 ? 2.65 + .22 * sin(beat) : mood < .5 ? 1.15 + .1 * sin(beat * 2.) : .12 + .06 * sin(beat * .4);
        float splay = mood < .22 ? .3 + .22 * sin(beat * 1.3) : mood < .5 ? -.3 - .17 * sin(beat * 2.) : .1;
        lift = mix(lift, 2.75 + .25 * sin(beat * 1.7), party);
        splay = mix(splay, .38 + .2 * sin(beat), party);
        lift = mix(lift, 2.95, aHold);
        splay = mix(splay, .12, aHold);
        mat3 armTurn = abs(aArm) > .5 ? turnZ(aArm * splay) * turnX(-lift) : mat3(1.);
        objectNormal = armTurn * objectNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        if (abs(aArm) > .5) {
          vec3 pivot = vec3(aArm * .225, ${SHOULDER.toFixed(2)}, 0.);
          transformed = armTurn * (transformed - pivot) + pivot;
        } else if (transformed.y > .9) {
          transformed.x += sin(beat * .5) * .035 * (transformed.y - .9);
        }
        transformed.y += abs(sin(beat)) * uJoy * .42 * (1. - aHold * .8);`)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPart, vSeed;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float tone = fract(vSeed * 7.3);
        float pick = fract(vSeed * 23.1);
        vec3 skin = mix(vec3(.13,.055,.03), vec3(.66,.4,.26), tone);
        vec3 hair = pick < .75 ? vec3(.018,.013,.011) : pick < .92 ? vec3(.09,.04,.018) : vec3(.35,.33,.32);
        vec3 legs = pick < .4 ? vec3(.025,.04,.1) : pick < .7 ? vec3(.02,.02,.025) : pick < .88 ? vec3(.1,.15,.27) : vec3(.33,.26,.17);
        vec3 shoes = tone < .5 ? vec3(.7) : vec3(.03);
        if (vPart > 3.5) diffuseColor.rgb = shoes;
        else if (vPart > 2.5) diffuseColor.rgb = legs;
        else if (vPart > 1.5) diffuseColor.rgb = hair;
        else if (vPart > .5) diffuseColor.rgb = skin;`)
  }
  return m
}

// Cloth that ripples. `pinned` keeps the pole side of a flag still.
function clothMaterial(map, uniforms, pinned) {
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.3 })
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime, uJoy;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float off = instanceMatrix[3].x + instanceMatrix[3].z;
        #else
          float off = 0.;
        #endif
        float ripple = sin(position.x * ${pinned ? '3.2' : '1.3'} - uTime * ${pinned ? '6.' : '2.6'} + off + position.y);
        transformed.z += ripple * ${pinned ? '.16 * uv.x' : '.1'} * (1. + uJoy);
        ${pinned ? 'transformed.y -= uv.x * .12;' : ''}`)
  }
  m.customProgramCacheKey = () => `cloth${pinned}`
  return m
}

function printed(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const styles = [
  [colors.kitRed, '#ffffff', colors.kitGreen],
  ['#ffffff', colors.kitRed, colors.kitGreen],
  [colors.kitGreen, '#ffffff', colors.kitRed],
  [colors.sun, colors.night, colors.kitRed],
]
// The four banners behind the goal share one clean look.
const headline = [colors.night, '#ffffff', colors.sun]
const detail = ['#ffffff', colors.night, colors.sun]
const words = (text, [back, ink, edge], border) => (g, w, h) => {
  g.fillStyle = back
  g.fillRect(0, 0, w, h)
  g.fillStyle = edge
  g.fillRect(0, 0, w, border)
  g.fillRect(0, h - border, w, border)
  g.fillStyle = ink
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const lines = text.split('\n')
  let s = (h * (lines.length > 1 ? 0.8 : 0.66)) / lines.length
  do g.font = `700 ${s}px "Saira Variable", sans-serif`
  while (lines.some((l) => g.measureText(l).width > w * 0.92) && (s -= 4) > 20)
  lines.forEach((l, i) => g.fillText(l, w / 2, h * 0.53 + (i - (lines.length - 1) / 2) * s * 1.05))
}

const ROW = 0.95
const RISE = 0.62
const floorAt = (r) => 1.4 + r * RISE
const BANNER = { w: 9.6, h: 2.3 }

// Adds the people, banners, signs and flags to every stand.
export function createCrowd(stands, { rows, size, rnd, banners, signs, small: phone }) {
  const uniforms = { uTime: { value: 0 }, uJoy: { value: 0.1 } }
  const body = person()
  const skinMat = supporterMaterial(uniforms)
  const shirts = [
    ...Array(5).fill(colors.kitRed), ...Array(3).fill(colors.kitGreen), '#f6f3ff', '#f6f3ff', colors.sun, '#23265e',
  ].map((c) => new THREE.Color(c))
  const visitors = [colors.awayBlue, colors.awayBlue, '#f6f3ff'].map((c) => new THREE.Color(c))

  const ready = new Map()
  const bannerMat = (text, look, w, h) => {
    const id = text + look[0] + w
    if (!ready.has(id)) ready.set(id, clothMaterial(printed(1024, Math.round((1024 * h) / w), words(text, look, Math.round((66 / w) * 2))), uniforms, false))
    return ready.get(id)
  }
  const signMats = signs.map((t, i) => new THREE.MeshLambertMaterial({ map: printed(256, 160, words(t, styles[(i + 1) % 4], 0)), side: THREE.DoubleSide }))
  const signGeo = new THREE.PlaneGeometry(1.15, 0.72)
  const flagTex = printed(256, 160, (g, w, h) => {
    g.fillStyle = colors.kitGreen
    g.fillRect(0, 0, w * 0.4, h)
    g.fillStyle = colors.kitRed
    g.fillRect(w * 0.4, 0, w, h)
  })
  const flagGeo = new THREE.PlaneGeometry(2.3, 1.45, 10, 2).translate(1.15, 0, 0)
  const flagMat = clothMaterial(flagTex, uniforms, true)
  const poleGeo = new THREE.CylinderGeometry(0.022, 0.022, 2.6, 5)
  const poleMat = new THREE.MeshLambertMaterial({ color: '#d8d4c8' })

  let total = 0
  for (const s of stands) for (let x = 0.5; x < s.len; x += 0.72) total += rows
  const keep = Math.min(0.94, size / total)

  const o = new THREE.Object3D()
  stands.forEach((s, si) => {
    const spots = []
    const step = 13
    const n = Math.floor(s.len / step)
    const list = si === 1 ? banners.home : banners.sides
    if (si === 0) {
      // Three tiers that read as one block, centred on the goal view.
      const { big, medium, small } = banners.goal
      if (phone) {
        // A tall, narrow block, so every word fits between the edges of a phone.
        const x = 0.3
        spots.push(
          { x, row: 6, text: big.replace(': ', ':\n'), look: headline, w: 10.6, h: 2.3 },
          { x: x - 2.7, row: 4, text: medium[0], look: detail, w: 5.2, h: 1.1 },
          { x: x + 2.7, row: 4, text: medium[2], look: detail, w: 5.2, h: 1.1 },
          { x: x - 2.2, row: 2, text: medium[1], look: styles[3], w: 6.2, h: 1.1 },
          { x: x + 3.2, row: 2, text: small[0], look: headline, w: 4.2, h: 1.1 },
          { x, row: 0, text: small[1], look: headline, w: 10.6, h: 1.2 },
        )
      } else {
      spots.push({ x: 2.1, row: 4, text: big, look: headline, w: 14.6, h: 2.2 })
      medium.forEach((text, k) => spots.push({ x: 2.1 + (k - 1) * 4.95, row: 2, text, look: k === 1 ? styles[3] : detail, w: 4.7, h: 1.25 }))
      spots.push({ x: -2.55, row: 0, text: small[0], look: headline, w: 5.3, h: 1.05 }, { x: 4.9, row: 0, text: small[1], look: headline, w: 9, h: 1.05 })
      }
      banners.goalSides.forEach((text, k) => spots.push({ x: [-23, -10.6, 15.6, 27.5][k], row: 2, text, look: styles[k % 4], ...BANNER }))
      banners.home.slice(0, 5).forEach((text, k) => (phone && k === 2) || spots.push({ x: (k - 2) * step, row: 10, text, look: styles[(k + 2) % 4], ...BANNER }))
    } else {
      for (let k = 0; k < n; k++) spots.push({ x: (k - (n - 1) / 2) * step, row: k % 2 ? 8 : 2, text: list[(k + (si === 3 ? 8 : 0)) % list.length], look: styles[k % 4], ...BANNER })
    }
    for (const b of spots) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h, 24, 3), bannerMat(b.text, b.look, b.w, b.h))
      m.position.set(b.x, floorAt(b.row) + 1.95 + b.h / 2, -b.row * ROW - 0.45 - 0.22)
      m.rotation.x = -0.22
      s.group.add(m)
    }

    const people = []
    const signAt = signs.map(() => [])
    const flagsAt = []
    for (let r = 0; r < rows; r++) {
      for (let x = -s.len / 2 + 0.5; x < s.len / 2; x += 0.72) {
        const roll = rnd()
        const holding = spots.some((b) => b.row === r && Math.abs(b.x - x) < b.w / 2)
        const behind = spots.some((b) => r > b.row && r < b.row + (b.h > 1.5 ? 4 : 2) && Math.abs(b.x - x) < b.w / 2)
        if (behind) continue // hidden by the banner
        if (!holding && (Math.abs(((x + 200) % 13) - 6.5) < 0.6 || roll > keep)) continue
        const p = { x: x + (rnd() - 0.5) * 0.14, y: floorAt(r), z: -r * ROW - 0.42, turn: holding ? 0 : (rnd() - 0.5) * 0.6, size: 0.93 + rnd() * 0.14, hold: holding ? 1 : 0, away: si === 2 && x > 28 }
        const extra = rnd()
        if (!holding && r > 0 && extra < 0.012) {
          p.hold = 1
          p.turn = 0
          signAt[Math.floor(rnd() * signs.length)].push([p.x, p.y + 2.3, p.z + 0.12])
        } else if (!holding && !p.away && extra > 0.991) {
          p.hold = 1
          flagsAt.push([p.x + 0.2, p.y + 2.5, p.z])
        }
        people.push(p)
      }
    }
    // One mesh per stand, so stands behind the camera cost nothing.
    const geo = body.clone()
    geo.setAttribute('aHold', new THREE.InstancedBufferAttribute(new Float32Array(people.map((p) => p.hold)), 1))
    const mesh = new THREE.InstancedMesh(geo, skinMat, people.length)
    people.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z)
      o.rotation.set(0, p.turn, 0)
      o.scale.setScalar(p.size)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
      const list = p.away ? visitors : shirts
      mesh.setColorAt(i, list[Math.floor(rnd() * list.length)])
    })
    mesh.computeBoundingSphere()
    s.group.add(mesh)

    const instanced = (g, m, list, y = 0) => {
      if (!list.length) return
      const im = new THREE.InstancedMesh(g, m, list.length)
      list.forEach((q, i) => {
        o.position.set(q[0], q[1] + y, q[2])
        o.rotation.set(0, 0, y ? 0 : (i % 3 - 1) * 0.07)
        o.scale.setScalar(1)
        o.updateMatrix()
        im.setMatrixAt(i, o.matrix)
      })
      im.computeBoundingSphere()
      s.group.add(im)
    }
    signAt.forEach((list, i) => instanced(signGeo, signMats[i], list))
    instanced(poleGeo, poleMat, flagsAt, 0.001)
    instanced(flagGeo, flagMat, flagsAt, 0.55)
  })
  return uniforms
}
