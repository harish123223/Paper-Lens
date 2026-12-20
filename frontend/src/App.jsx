import { useState, useRef } from 'react'
import UploadPage from './components/UploadPage'
import Dashboard from './components/Dashboard'
import LoadingScreen from './components/LoadingScreen'
import { analyze } from './analyze'

export default function App() {
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState('')
  const [reset, setReset] = useState(0)
  const active = useRef(null)

  function cancel(message) {
    active.current?.abort()
    active.current = null
    setProgress('')
    setError(message)
  }

  async function handleAnalyze(files, syllabus, text, forceOCR) {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    setError('')
    setProgress('Preparing your papers…')
    const update = msg => { if (!controller.signal.aborted) setProgress(msg) }
    const timer = setTimeout(() => {
      if (active.current === controller) cancel('Analysis took over 5 minutes. Try fewer pages or paste the text.')
    }, 300000)
    try {
      const papers = files.length
        ? await (await import('./readPapers')).readPapers(files, update, controller.signal, forceOCR)
        : [{name:'Pasted paper', pages:[text]}]
      controller.signal.throwIfAborted()
      setResults(analyze(papers, syllabus))
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message || 'Could not read the paper. Try pasting the questions.')
    } finally {
      clearTimeout(timer)
      if (active.current === controller) {
        active.current = null
        setProgress('')
        window.scrollTo(0,0)
      }
    }
  }

  function back(clear) {
    if (clear) setReset(r => r+1)
    setResults(null)
    setError('')
    window.scrollTo(0,0)
  }

  return <>
    <div hidden={!!progress || !!results}>
      <UploadPage key={reset} onAnalyze={handleAnalyze} error={error} clearError={() => setError('')} />
    </div>
    {progress && <LoadingScreen progress={progress} onCancel={() => cancel('Analysis cancelled. You can edit your selection and retry.')} />}
    {results && <Dashboard data={results} onReset={() => back(true)} onEdit={() => back(false)} />}
  </>
}
