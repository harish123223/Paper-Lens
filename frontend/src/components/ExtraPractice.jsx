import {useState} from 'react'

const api = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')

export default function ExtraPractice({ topics }) {
  const [busy,setBusy] = useState(false)
  const [questions,setQuestions] = useState([])
  const [error,setError] = useState('')
  if (!api || !topics.length) return null
  const names = topics.slice(0,8).map(t => t.name)
  async function generate() {
    setBusy(true)
    setError('')
    try {
      const res = await fetch(api + '/practice', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({topics:names}), signal:AbortSignal.timeout(30000)
      })
      const data = await res.json()
      if (!res.ok || !Array.isArray(data.questions) || data.questions.length !== names.length ||
          !data.questions.every((q,i)=>q?.topic===names[i] && typeof q.question==='string' && q.question.trim())) throw Error()
      setQuestions(data.questions)
    } catch {
      setError('AI is unavailable. You can still practise using the original questions below.')
    } finally {
      setBusy(false)
    }
  }
  return <section className="glass-card p-5 mb-4 text-sm">
    <h3 className="font-bold">Extra AI practice</h3>
    <p className="text-white/70 my-2">Generate new questions by sending the top {names.length} topic names to Groq through the configured server. Your PDFs stay on your device.</p>
    <button className="text-orange-400 underline" onClick={generate} disabled={busy}>{busy?'Generating…':'Generate questions'}</button>
    {error && <p role="alert" className="text-yellow-300 mt-2">{error}</p>}
    {questions.map(q => <p key={q.topic} className="mt-3"><b>{q.topic}</b> · {q.question}</p>)}
  </section>
}
