// Ball and body sounds are generated here. The stadium is in public/sounds.
let ctx, master, crowdGain, crowdFilter, noiseBuffer
let wanted = true // what the visitor chose: sound is on until they turn it off
let on = false // true only while the browser is really playing

const players = new Set() // told when the sound really starts

// Browsers keep a page silent until the first tap, click or key press.
// Try at once, then again on every touch until it is allowed.
function wake() {
  if (!wanted || document.hidden) return
  if (!ctx) build()
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
}

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  ctx.onstatechange = () => {
    on = wanted && ctx.state === 'running'
    if (on) players.forEach((fn) => fn())
    master.gain.setTargetAtTime(on ? 0.85 : 0, ctx.currentTime, 0.2)
  }
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const d = noiseBuffer.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

  crowdGain = ctx.createGain()
  crowdGain.gain.value = 0.42
  crowdFilter = ctx.createBiquadFilter()
  crowdFilter.type = 'lowpass'
  crowdFilter.frequency.value = 5200
  crowdFilter.connect(crowdGain).connect(master)
  load()
}

// The stadium. Replace any of these files with your own recording, same name.
const files = { crowd: '/sounds/crowd.mp3', goal: '/sounds/goal.mp3', siu: '/sounds/siu.mp3', ooh: '/sounds/ooh.mp3' }
const clips = {}
function load() {
  for (const [name, url] of Object.entries(files)) {
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((clip) => {
        clips[name] = clip
        if (name === 'crowd') {
          const s = ctx.createBufferSource()
          s.buffer = clip
          s.loop = true
          // Skip the quarter second of overlap at each end so the loop has no gap.
          s.loopStart = 0.25
          s.loopEnd = clip.duration - 0.25
          s.connect(crowdFilter)
          s.start(0, 0.25)
        }
      })
      .catch(() => {})
  }
}
function clip(name, volume) {
  if (!clips[name]) return
  const s = ctx.createBufferSource()
  const g = ctx.createGain()
  g.gain.value = volume
  s.buffer = clips[name]
  s.connect(g).connect(master)
  s.start()
}

function burst(from, to, length, volume, delay = 0) {
  const t = ctx.currentTime + delay
  const s = ctx.createBufferSource()
  s.buffer = noiseBuffer
  s.loop = true
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.Q.value = 0.7
  f.frequency.setValueAtTime(from, t)
  f.frequency.exponentialRampToValueAtTime(to, t + length)
  const g = ctx.createGain()
  g.gain.setValueAtTime(volume, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  s.connect(f).connect(g).connect(master)
  s.start(t, Math.random() * 3)
  s.stop(t + length)
}

// A short pitched hit: how low, how long and how loud give each touch its character.
function thud(from, to, length, volume, delay = 0) {
  const t = ctx.currentTime + delay
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + length * 0.7)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(volume, t + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + length + 0.02)
}

// Whistle blasts as [start, length] pairs.
function blow(blasts, volume) {
  blasts.forEach(([at, len]) => {
      const t = ctx.currentTime + at
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(volume, t + 0.02)
      g.gain.setValueAtTime(volume, t + len - 0.05)
      g.gain.exponentialRampToValueAtTime(0.0001, t + len)
      g.connect(master)
      ;[2350, 2480].forEach((f) => {
        const o = ctx.createOscillator()
        const pea = ctx.createOscillator()
        const depth = ctx.createGain()
        o.type = 'triangle'
        o.frequency.value = f
        pea.frequency.value = 34
        depth.gain.value = 110
        pea.connect(depth).connect(o.frequency)
        o.connect(g)
        o.start(t)
        pea.start(t)
        o.stop(t + len)
        pea.stop(t + len)
      })
    })
}

let lastPeep = -1
let foot = false
let beat = 0
let roarUntil = 0

export const sound = {
  // Called once when the page opens. Returns a clean-up function.
  start() {
    // The sound button decides for itself, so a tap on it must not start the sound first.
    const touch = (e) => !e.target.closest?.('[data-sound]') && wake()
    // No sound from a tab or phone screen that is not being looked at.
    const look = () => (document.hidden ? ctx?.suspend() : wake())
    const gestures = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']
    gestures.forEach((g) => window.addEventListener(g, touch, { passive: true }))
    document.addEventListener('visibilitychange', look)
    wake()
    return () => {
      gestures.forEach((g) => window.removeEventListener(g, touch))
      document.removeEventListener('visibilitychange', look)
    }
  },
  playing: () => ctx?.state === 'running',
  onPlay(fn) {
    players.add(fn)
    return () => players.delete(fn)
  },
  toggle() {
    wanted = !wanted
    wake()
    on = wanted && ctx?.state === 'running'
    if (ctx) master.gain.setTargetAtTime(on ? 0.85 : 0, ctx.currentTime, 0.2)
    return wanted
  },
  // The crowd gets louder as you move up the pitch faster.
  crowd(speed) {
    if (!on || ctx.currentTime < roarUntil) return
    const s = Math.min(1, speed)
    crowdGain.gain.setTargetAtTime(0.42 + s * 0.3, ctx.currentTime, 0.4)
    crowdFilter.frequency.setTargetAtTime(5200 + s * 4000, ctx.currentTime, 0.4)
  },
  // Header menu hover
  // A quick referee's whistle, never more than about three a second.
  peep() {
    if (!on || ctx.currentTime - lastPeep < 0.3) return
    lastPeep = ctx.currentTime
    blow([[0, 0.17]], 0.045)
  },
  // Taking the ball under control: soft and low, with a short brush of grass.
  take() {
    if (!on) return
    thud(130, 62, 0.16, 0.5)
    burst(700, 260, 0.16, 0.22, 0.02)
  },
  // Each dribble touch: a quick light tap, left and right foot slightly different.
  dribble() {
    if (!on) return
    foot = !foot
    thud(foot ? 330 : 275, foot ? 190 : 150, 0.055, 0.3)
    burst(2600, 1700, 0.03, 0.12)
  },
  // Shoulder to shoulder with a defender: bodies bump, boots scuff the grass.
  tackle() {
    if (!on) return
    thud(120, 52, 0.16, 0.7)
    thud(95, 45, 0.14, 0.45, 0.09)
    burst(2400, 900, 0.2, 0.28, 0.04)
  },
  // A sliding defender: one long scrape of grass.
  slide() {
    if (!on) return
    burst(4200, 700, 0.6, 0.55)
    thud(90, 40, 0.25, 0.5, 0.12)
  },
  // The foul: slide, a hard clip on the ankle, and the crowd reacts.
  foul() {
    if (!on) return
    burst(4600, 800, 0.5, 0.6)
    thud(260, 70, 0.12, 0.95, 0.05)
    clip('ooh', 0.9)
  },
  // Landing on the grass.
  fall() {
    if (!on) return
    thud(85, 32, 0.32, 0.95)
    thud(110, 45, 0.18, 0.5, 0.13)
    burst(900, 300, 0.25, 0.3)
  },
  // Pass to a teammate: clean, higher knock and the ball fizzing over the grass.
  pass() {
    if (!on) return
    thud(430, 165, 0.1, 0.55)
    burst(1900, 3600, 0.34, 0.13, 0.03)
  },
  // The teammate stops it: two muffled bumps.
  receive() {
    if (!on) return
    thud(185, 105, 0.08, 0.4)
    thud(150, 90, 0.07, 0.2, 0.1)
  },
  // Long ball: deep boot, then air rushing as it climbs.
  longBall() {
    if (!on) return
    thud(240, 48, 0.24, 0.85)
    burst(400, 2200, 1.1, 0.2, 0.05)
  },
  // Keepy-uppies: round, bouncy notes.
  juggle() {
    if (!on) return
    beat = (beat + 1) % 4
    thud([392, 440, 494, 587][beat], [330, 370, 415, 494][beat], 0.13, 0.26)
  },
  // The shot: the heaviest hit, with a crack and a fast rush of air.
  shoot() {
    if (!on) return
    thud(190, 32, 0.42, 1.1)
    burst(5200, 900, 0.09, 0.95)
    burst(900, 4200, 0.6, 0.3, 0.04)
  },
  // Landing the celebration: feet hit the grass and the stadium shouts with him.
  landing() {
    if (!on) return
    thud(110, 34, 0.4, 1)
    clip('siu', 1)
  },
  whistle() {
    if (on) blow([[0, 0.16], [0.24, 0.55]], 0.07)
  },
  goal() {
    if (!on) return
    const t = ctx.currentTime
    burst(5200, 1800, 0.35, 0.3)
    clip('goal', 1)
    roarUntil = t + 5
    crowdGain.gain.setTargetAtTime(0.7, t, 0.2)
    crowdFilter.frequency.setTargetAtTime(12000, t, 0.15)
  },
}
