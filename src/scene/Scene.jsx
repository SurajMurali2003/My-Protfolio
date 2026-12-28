import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { aimAt, journey, reducedMotion } from '../lib/journey'
import { sound } from '../lib/sound'
import { createMatch } from './match'
import { GOAL } from './plan'

function Match() {
  const { gl, scene } = useThree()
  const setDpr = useThree((s) => s.setDpr)
  const frames = useRef({ n: 0, time: 0, dpr: Math.min(window.devicePixelRatio, 1.6) })
  const match = useMemo(() => createMatch({ small: window.innerWidth < 900 }), [])
  const key = useRef()
  const rim = useRef()
  const time = useRef(0)
  const last = useRef(0)

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    scene.environmentIntensity = 0.32
    journey.ready = true
    return () => {
      journey.ready = false
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])

  // Clicking the goal itself also picks a corner.
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    const ray = new THREE.Raycaster()
    const mouth = new THREE.Plane(new THREE.Vector3(0, 0, 1), -GOAL.z)
    const hit = new THREE.Vector3()
    const corner = (e) => {
      if (journey.pos < 5.9 || journey.shotT >= 0 || e.target.closest?.('.stop > div, header')) return null
      const box = gl.domElement.getBoundingClientRect()
      ray.setFromCamera({ x: ((e.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((e.clientY - box.top) / box.height) * 2 }, camera)
      if (!ray.ray.intersectPlane(mouth, hit)) return null
      if (Math.abs(hit.x) > GOAL.w / 2 + 0.4 || hit.y < -0.2 || hit.y > GOAL.h + 0.4) return null
      return (hit.y > GOAL.h / 2 ? 'top' : 'low') + (hit.x < 0 ? 'Left' : 'Right')
    }
    const click = (e) => {
      const c = corner(e)
      if (!c) return
      aimAt(c)
      sound.receive()
    }
    const over = (e) => (document.documentElement.style.cursor = corner(e) ? 'crosshair' : '')
    window.addEventListener('click', click)
    window.addEventListener('pointermove', over)
    return () => {
      window.removeEventListener('click', click)
      window.removeEventListener('pointermove', over)
      document.documentElement.style.cursor = ''
    }
  }, [camera, gl])

  useFrame(({ camera, size, pointer }, delta) => {
    const dt = Math.min(delta, 0.1)
    time.current += dt
    // If this device is struggling, draw a little less sharp instead of slower.
    const f = frames.current
    f.n++
    f.time += dt
    if (f.n === 45) {
      if (f.time / 45 > 0.024 && f.dpr > 0.8 && time.current > 3) {
        f.dpr = Math.max(0.8, f.dpr - 0.2)
        setDpr(f.dpr)
      }
      f.n = 0
      f.time = 0
    }
    const before = journey.pos
    journey.pos = reducedMotion ? journey.target : THREE.MathUtils.damp(journey.pos, journey.target, 4.5, dt)
    if (Math.abs(journey.pos - journey.target) < 0.0004) journey.pos = journey.target
    journey.speed = THREE.MathUtils.damp(journey.speed, Math.abs(journey.pos - before) / Math.max(dt, 0.001), 6, dt)
    sound.crowd(journey.speed)
    const nearest = Math.round(journey.pos)
    if (nearest !== last.current && Math.abs(journey.pos - nearest) < 0.05) {
      last.current = nearest
    }

    match.update(time.current, dt)
    const look = match.moveCamera(camera, size, pointer, dt)

    // The key light stays on the camera's side so faces are always bright.
    const on = 0.25 + 0.75 * journey.lights
    const cx = camera.position.x - look.x
    const cz = camera.position.z - look.z
    const l = Math.hypot(cx, cz) || 1
    key.current.position.set(look.x + (cx / l) * 14 + (cz / l) * 9, 21, look.z + (cz / l) * 14 - (cx / l) * 9)
    key.current.target.position.copy(look)
    key.current.target.updateMatrixWorld()
    key.current.intensity = 2.7 * on
    rim.current.position.set(18, 9, 60).add(look)
    rim.current.target.position.copy(look)
    rim.current.target.updateMatrixWorld()
  }, -1)

  return (
    <>
      <primitive object={match.group} />
      <directionalLight
        ref={key}
        color="#fff6e6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-13}
        shadow-camera-right={13}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-camera-near={2}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight ref={rim} color="#ff8a3c" intensity={2.4} />
      <hemisphereLight args={['#b9b2ff', '#3d7a3a', 0.75]} />
    </>
  )
}

export default function Scene() {
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 1.6]}
      camera={{ fov: 38, near: 0.2, far: 420 }}
      eventSource={document.getElementById('root')}
      eventPrefix="client"
    >
      <fog attach="fog" args={['#4b2f6b', 55, 260]} />
      <Match />
    </Canvas>
  )
}
