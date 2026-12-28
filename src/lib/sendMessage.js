import { person } from '../data/portfolio'

// Sends the contact form to Suraj's inbox through FormSubmit, so no backend is needed.
// The very first message triggers a one-time activation email to that inbox.
const ENDPOINT = `https://formsubmit.co/ajax/${person.formTarget}`

export async function sendMessage({ name, email, message, honey }) {
  const stop = new AbortController()
<<<<<<< HEAD
  const timer = setTimeout(() => stop.abort(), 20000)
=======
  const timer = setTimeout(() => stop.abort(), 12000)
>>>>>>> 3ce5152 (Deply-2)
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name,
        email,
        message,
        _replyto: email, // Reply in Gmail goes straight to the visitor
        _subject: `Portfolio message from ${name}`,
        _template: 'table',
        _honey: honey, // hidden field: only bots fill it in
      }),
      signal: stop.signal,
    })
    const data = await response.json()
    if (!response.ok || String(data.success) !== 'true') throw new Error(data.message || 'Not sent')
  } finally {
    clearTimeout(timer)
  }
}
