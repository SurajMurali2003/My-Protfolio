import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { aimAt, goTo, journey, onAim } from '../lib/journey'
import { sendMessage } from '../lib/sendMessage'
import { sound } from '../lib/sound'
import { abilities, about, certifications, education, fallWords, interests, jobs, links, moreSkills, person, player, playerFacts, projects, sections, skills } from '../data/portfolio'

function Stop({ id, children }) {
  const { side } = sections.find((s) => s.id === id)
  return (
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-title`} className={`stop ${side}`}>
      <div>{children}</div>
    </section>
  )
}

// Shows a logo once its file is in public/logos. Until then it takes no space.
function Logo({ src, name, className = 'h-11' }) {
  const [ok, setOk] = useState(true)
  if (!src || !ok) return null
  return <img src={src} alt={`${name} logo`} onError={() => setOk(false)} className={`w-auto max-w-40 rounded-[3px] bg-white object-contain p-1.5 ${className}`} />
}

// Resume download, dressed as a player card.
function PlayerInfo() {
  return (
    <a className="player-info" href={person.resume} download>
      <span className="display player-info-number">{player.number}</span>
      <span>
        <b>Player info</b>
        <small>Download resume</small>
      </span>
    </a>
  )
}

const corners = [
  ['topLeft', 'Top left'],
  ['topRight', 'Top right'],
  ['lowLeft', 'Bottom left'],
  ['lowRight', 'Bottom right'],
]
function AimPicker({ disabled }) {
  const [aim, setAim] = useState(journey.aim)
  useEffect(() => onAim(setAim), [])
  return (
    <fieldset className="aim" disabled={disabled}>
      <legend>Aim your shot</legend>
      <div className="aim-goal">
        {corners.map(([id, label]) => (
          <label key={id}>
            <input
              type="radio"
              name="corner"
              aria-label={label}
              checked={aim === id}
              onChange={() => {
                aimAt(id)
                sound.receive()
              }}
            />
            <span />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const Title = ({ id, children }) => (
  <h2 id={`${id}-title`} className="display text-5xl min-[900px]:text-7xl">
    {children}
  </h2>
)

function Home() {
  return (
    <Stop id="home">
      <h1 id="home-title" className="display text-[clamp(2.9rem,6vw,6.2rem)]">
        {person.headline}
      </h1>
      <p className="caption mt-7">
        <span className="display text-4xl">{player.number}</span>
        <span className="px-4 py-2.5">
          <span className="display block text-3xl">{person.fullName}</span>
          <span className="block font-medium">{person.role}, {person.experience}</span>
        </span>
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <a href="#projects" className="button solid" onClick={(e) => { e.preventDefault(); goTo('projects') }}>
          See my projects
        </a>
        <a href="#contact" className="button line" onClick={(e) => { e.preventDefault(); goTo('contact') }}>
          Contact me
        </a>
        <PlayerInfo />
      </div>
      <p className="mt-8 text-chalk/85">Scroll to kick off.</p>
    </Stop>
  )
}

function About() {
  return (
    <Stop id="about">
      <Title id="about">About me</Title>
      <div className="mt-7 space-y-4 text-lg leading-relaxed">
        {about.map((p) => <p key={p}>{p}</p>)}
      </div>
      <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-4">
        {playerFacts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-chalk/85">{k}</dt>
            <dd className="display mt-1 text-3xl text-sun">{v}</dd>
          </div>
        ))}
      </dl>
    </Stop>
  )
}

function Work() {
  return (
    <Stop id="work">
      <Title id="work">Work experience</Title>
      <ol className="mt-9 space-y-9">
        {jobs.map((j) => (
          <li key={j.role}>
            <div className="flex items-center gap-4">
              <Logo src={j.logo} name={j.company} className="h-14" />
              <div>
                <h3 className="text-2xl font-semibold">{j.role}</h3>
                <p className="mt-1 text-sun">{j.company}, {j.dates}</p>
              </div>
            </div>
            <p className="mt-2 max-w-[52ch] leading-relaxed">{j.text}</p>
            {j.results && (
              <dl className="mt-4 flex flex-wrap gap-x-9 gap-y-3">
                {j.results.map(([n, t]) => (
                  <div key={t} className="flex flex-col-reverse">
                    <dt className="text-chalk/85">{t}</dt>
                    <dd className="display text-4xl text-sun">{n}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ol>
    </Stop>
  )
}

function Projects() {
  const list = useRef()
  useEffect(() => {
    // The project crossing the middle of the screen gets the pass on the pitch.
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (journey.project = Number(e.target.dataset.index))),
      { rootMargin: '-48% 0px -48% 0px' },
    )
    list.current.querySelectorAll('li').forEach((li) => seen.observe(li))
    return () => seen.disconnect()
  }, [])
  const pick = (i) => {
    journey.project = i
  }
  return (
    <Stop id="projects">
      <Title id="projects">Projects</Title>
      <ul ref={list} className="mt-6">
        {projects.map((p, i) => (
          <li
            key={p.name}
            data-index={i}
            onPointerEnter={() => pick(i)}
            onFocus={() => pick(i)}
            className="border-t border-chalk/30 py-9 last:pb-0"
          >
            <Logo src={p.logo} name={p.logoName} className="mb-4 h-12" />
            <h3 className="display text-4xl">{p.name}</h3>
            <p className="mt-3 max-w-[46ch] text-lg leading-relaxed">{p.text}</p>
            <p className="mt-2 text-sun">{p.tech}</p>
            {p.href && (
              <a className="link mt-3 inline-block py-1.5" href={p.href} target="_blank" rel="noreferrer">
                Open {p.name}
              </a>
            )}
          </li>
        ))}
      </ul>
    </Stop>
  )
}

function Skills() {
  return (
    <Stop id="skills">
      <Title id="skills">Skills</Title>
      <dl className="mt-7">
        {skills.map((s) => (
          <div key={s.name} className="grid grid-cols-[8rem_1fr] items-baseline gap-4 border-t border-chalk/30 py-4">
            <dt className="text-xl font-semibold">{s.name}</dt>
            <dd className="leading-relaxed">{s.text}</dd>
          </div>
        ))}
      </dl>
      <dl className="mt-3 space-y-2 border-t border-chalk/30 pt-4">
        {moreSkills.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[8rem_1fr] items-baseline gap-4">
            <dt className="text-sun">{k}</dt>
            <dd className="leading-relaxed">{v}</dd>
          </div>
        ))}
      </dl>
      <h3 className="display mt-10 text-4xl">Education and certifications</h3>
      <p className="mt-4 text-xl font-semibold">{education.degree}</p>
      <p className="mt-0.5 mb-4">{education.school}, {education.note}</p>
      <ul>
        {certifications.map((c) => (
          <li key={c.name} className="flex items-center gap-4 border-t border-chalk/30 py-4">
            <Logo src={c.logo} name={c.by} className="h-14" />
            <div>
              <p className="text-xl font-semibold">{c.name}</p>
              <p className="mt-0.5"><span className="font-semibold text-sun">{c.by}</span>{c.note && `, ${c.note}`}</p>
            </div>
          </li>
        ))}
      </ul>
    </Stop>
  )
}

function Interests() {
  return (
    <Stop id="interests">
      <Title id="interests">Off the pitch</Title>
      <ul className="mt-8 space-y-7">
        {interests.map((s) => (
          <li key={s.name} className="flex items-center gap-5">
            <img src={s.sticker} alt="" width="96" height="96" className="sticker" />
            <div>
              <h3 className="display text-3xl text-sun min-[900px]:text-4xl">{s.name}</h3>
              <p className="mt-2 text-lg leading-snug">{s.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </Stop>
  )
}

// One short caption at the player's feet for each defender he beats.
function Abilities() {
  const [now, setNow] = useState(-1)
  useEffect(() => {
    journey.onAbility = setNow
    return () => (journey.onAbility = null)
  }, [])
  return (
    <ul className="abilities">
      {abilities.map((a, i) => (
        <li key={a.title} className={i === now ? 'show' : ''}>
          <strong className="display">{a.title}</strong>
          <span>{a.text}</span>
        </li>
      ))}
    </ul>
  )
}

// Appear while the ball is in the air. The same facts are listed at the end of Skills.
function FlightCards() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    journey.onFlight = setShow
    return () => (journey.onFlight = null)
  }, [])
  return (
    <div className={`flight ${show ? 'show' : ''}`} aria-hidden="true">
      {certifications.map((c) => (
        <div key={c.name} className="cert">
          <div className="cert-by">
            <Logo src={c.logo} name={c.by} className="h-12" />
            <span className="display">{c.by}</span>
          </div>
          <p className="cert-name">{c.name}</p>
          <span className="cert-stamp">Certified</span>
        </div>
      ))}
    </div>
  )
}

function Contact() {
<<<<<<< HEAD
  const [state, setState] = useState('ready') // ready, sending, shooting, goal, failed
=======
  const [state, setState] = useState('ready') // ready, shooting, goal
  const [mailState, setMailState] = useState('') // sending, sent, failed
>>>>>>> 3ce5152 (Deply-2)
  const [banner, setBanner] = useState(false)
  const [mail, setMail] = useState('')
  const [replyTo, setReplyTo] = useState('')
  const sent = useRef('')
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
<<<<<<< HEAD
  const busy = state === 'sending' || state === 'shooting'
=======
  const busy = state === 'shooting'
>>>>>>> 3ce5152 (Deply-2)

  const shoot = () => {
    let done = false
    const score = () => {
      if (done) return
      done = true
      setState('goal')
      window.dispatchEvent(new Event('goal'))
      setBanner(true)
      later(() => setBanner(false), 1500)
    }
    setState('shooting')
    goTo('contact', 0.5)
    if (journey.ready) {
      journey.onGoal = score
      later(() => (journey.shoot = true), 250)
      later(score, 7000)
    } else score()
  }

<<<<<<< HEAD
  // The message is sent first. He only scores if it really went out.
  const send = async (e) => {
=======
  // The shot starts straight away. The message is sent in the background,
  // so a slow or failed email never holds up the goal.
  const send = (e) => {
>>>>>>> 3ce5152 (Deply-2)
    e.preventDefault()
    if (busy) return
    const f = Object.fromEntries(new FormData(e.currentTarget))
    document.activeElement?.blur()
<<<<<<< HEAD
    const id = [f.name, f.email, f.message].join('\n')
    // A second shot with the same message is just for fun, so it is not sent twice.
    if (id !== sent.current) {
      setState('sending')
      try {
        await sendMessage({ name: f.name, email: f.email, message: f.message, honey: f._honey })
      } catch (error) {
        console.warn('Contact form:', error.message)
        setMail(`mailto:${person.email}?subject=${encodeURIComponent(`Message from ${f.name}`)}&body=${encodeURIComponent(`${f.message}\n\n${f.name}\n${f.email}`)}`)
        setState('failed')
        return
      }
      sent.current = id
      setReplyTo(f.email)
    }
    shoot()
=======
    shoot()

    const id = [f.name, f.email, f.message].join('\n')
    if (id === sent.current) return // already sent, or on its way: this shot is just for fun
    sent.current = id
    setReplyTo(f.email)
    setMail(`mailto:${person.email}?subject=${encodeURIComponent(`Message from ${f.name}`)}&body=${encodeURIComponent(`${f.message}\n\n${f.name}\n${f.email}`)}`)
    setMailState('sending')
    sendMessage({ name: f.name, email: f.email, message: f.message, honey: f._honey })
      .then(() => sent.current === id && setMailState('sent'))
      .catch((error) => {
        console.warn('Contact form:', error.message)
        if (sent.current !== id) return
        sent.current = '' // lets the next shot try again
        setMailState('failed')
      })
>>>>>>> 3ce5152 (Deply-2)
  }
  const again = () => {
    journey.resetShot = true
    setState('ready')
  }
  return (
    <Stop id="contact">
      {banner && createPortal(<div className="goal-banner" aria-hidden="true"><span className="display">GOAL!</span></div>, document.body)}
      <Title id="contact">Contact me</Title>
      <p className="mt-4 text-lg leading-relaxed">Penalty! Write your message, pick your corner, then shoot. It’s only you and the keeper. I’m open to work and open for projects.</p>
      <form onSubmit={send} className="mt-7 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block">Your name</span>
            <input className="field" name="name" autoComplete="name" required />
          </label>
          <label className="block">
            <span className="mb-1.5 block">Your email</span>
            <input className="field" name="email" type="email" autoComplete="email" required />
          </label>
        </div>
        <input name="_honey" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <label className="block">
          <span className="mb-1.5 block">Message</span>
          <textarea className="field" name="message" rows={3} required data-lenis-prevent />
        </label>
        <div className="flex flex-wrap items-end gap-4">
          <AimPicker disabled={busy || state === 'goal'} />
          {state === 'goal' ? (
            <button key="again" type="button" className="button line" onClick={again}>Shoot again</button>
          ) : (
<<<<<<< HEAD
            <button key="shoot" type="submit" className="button solid" disabled={busy}>{state === 'sending' ? 'Sending' : 'Shoot'}</button>
=======
            <button key="shoot" type="submit" className="button solid" disabled={busy}>Shoot</button>
>>>>>>> 3ce5152 (Deply-2)
          )}
          <PlayerInfo />
        </div>
        <p role="status" className="min-h-6">
<<<<<<< HEAD
          {state === 'goal' && `Goal! Your message is sent. I’ll reply to ${replyTo}.`}
          {state === 'failed' && (
            <>Your message didn’t send. Try again, or <a className="link" href={mail}>send it from your email app</a>.</>
=======
          {((state === 'shooting' && mailState) || (state === 'goal' && mailState === 'sending')) && 'Sending your message.'}
          {state === 'goal' && mailState === 'sent' && `Goal! Your message is sent. I’ll reply to ${replyTo}.`}
          {state === 'goal' && mailState === 'failed' && (
            <>Goal! But your message didn’t send. Shoot again to retry, or <a className="link" href={mail}>send it from your email app</a>.</>
>>>>>>> 3ce5152 (Deply-2)
          )}
        </p>
      </form>
      <ul className="flex flex-wrap gap-x-7 gap-y-1">
        <li><a className="link inline-block py-2" href={`mailto:${person.email}`}>{person.email}</a></li>
        <li><a className="link inline-block py-2" href={person.phoneLink}>{person.phone}</a></li>
        {links.map((l) => (
          <li key={l.label}><a className="link inline-block py-2" href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>
        ))}
      </ul>
    </Stop>
  )
}

function FallWords() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    journey.onFall = setShow
    return () => (journey.onFall = null)
  }, [])
  return <div className={`joiner ${show ? 'show' : ''}`} aria-hidden="true"><span className="display">{fallWords}</span></div>
}

export default function Sections() {
  return (
    <>
    <Abilities />
    <FlightCards />
    <FallWords />
    <main className="relative z-10">
      <Home />
      <About />
      <Work />
      <Projects />
      <Skills />
      <Interests />
      <Contact />
    </main>
    </>
  )
}
