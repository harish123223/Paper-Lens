import { useState, useRef } from 'react'
import { Upload, FileText, X, BookOpen, ChevronRight, ShieldCheck, ClipboardList } from 'lucide-react'

const example = `GE3791 • Human Values and Ethics • Practice paper
PART A
1. How can equality and justice guide a college election?
2. Explain the value of tolerance in a diverse classroom.
3. Define secularism and give an example.
4. Compare inductive and deductive reasoning.
5. How can a hiring panel reduce gender bias?
PART B
6. (a) Explain how scientific temper can help us judge an online claim.
Or
(b) How can scientists improve transparency when publishing research?
7. Describe a workplace policy that promotes equality and prevents gender bias.`

export default function UploadPage({ onAnalyze, error, clearError }) {
  const [files,setFiles] = useState([])
  const [syllabus,setSyllabus] = useState('')
  const [text,setText] = useState('')
  const [paste,setPaste] = useState(false)
  const [forceOCR,setForceOCR] = useState(false)
  const [drag,setDrag] = useState(false)
  const [warning,setWarning] = useState('')
  const input = useRef(null)
  const ready = paste ? !!text.trim() : files.length > 0
  const clear = () => { setWarning(''); clearError() }

  function addFiles(list) {
    clear()
    const next = [...files], ignored = []
    for (const f of list) {
      if (!/\.pdf$/i.test(f.name) || !f.size || f.size > 50*1024**2) ignored.push(f.name+' (choose a PDF up to 50 MB)')
      else if (next.some(item => item.name === f.name)) ignored.push(f.name+' (duplicate name)')
      else if (next.length >= 12 || next.reduce((s,x) => s+x.size,0)+f.size > 200*1024**2) ignored.push(f.name+' (batch limit)')
      else next.push(f)
    }
    if (ignored.length) setWarning('Skipped '+ignored.join(', '))
    setFiles(next)
  }

  const field = 'w-full bg-black/10 border border-white/15 rounded-xl px-4 py-3 text-sm text-white/90 placeholder-white/40 focus:outline-none focus:border-orange-400'
  return <div className="min-h-screen">
    <header className="px-5 md:px-10 py-5 flex items-center justify-between border-b border-white/10">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-orange-500 orange-glow"><BookOpen size={21}/></div>
        <span className="font-display font-bold text-xl">Paper<span className="text-orange-400">Lens</span></span>
      </div>
      <span className="text-xs text-white/70 flex gap-2 items-center"><ShieldCheck size={16} className="text-teal-300"/>On-device analysis</span>
    </header>
    <main className="max-w-[680px] mx-auto px-5 py-8 md:py-10 animate-fade-up">
      <div className="text-center mb-7">
        <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight">Decode your <span className="text-orange-400">past papers</span></h1>
        <p className="text-white/70 mt-3 mx-auto max-w-md">Find recurring topics, check your syllabus and build a study plan from the questions on each paper.</p>
      </div>
      <div className="glass-card p-4 sm:p-6">
        <div className="grid grid-cols-2 bg-black/15 rounded-xl p-1 mb-4">
          {['Upload PDFs','Paste text'].map((name,i) => {
            const Icon = i ? ClipboardList : FileText
            return <button key={name} aria-pressed={paste===!!i} className={'flex justify-center items-center gap-2 py-2 rounded-lg text-sm font-medium '+(paste===!!i?'bg-white/10 text-white':'text-white/60')} onClick={() => {clear();setPaste(!!i)}}>
              <Icon size={16}/>{name}
            </button>
          })}
        </div>
        {paste ? <textarea aria-label="Paper text" rows={8} className={field} maxLength={300000} value={text} onChange={e=>{clear();setText(e.target.value)}} placeholder="Paste numbered exam questions here, one per line."/>
        : <>
          <input type="file" ref={input} multiple accept=".pdf,application/pdf" className="hidden" onChange={e=>{addFiles(e.target.files);e.target.value=''}}/>
          <button className={'w-full border-2 border-dashed rounded-xl py-7 px-3 transition-colors hover:border-orange-400 '+(drag?'border-orange-400 bg-orange-400/10':'border-white/20')}
            onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)}
            onDrop={e=>{e.preventDefault();setDrag(false);addFiles(e.dataTransfer.files)}} onClick={()=>input.current.click()}>
            <Upload className="mx-auto text-orange-400 mb-3" size={28}/>
            <span className="block font-medium">Drop PDFs here or <span className="text-orange-400">browse files</span></span>
            <span className="block text-xs text-white/60 mt-1">Up to 12 papers · 50 MB each · 200 MB and 150 pages total</span>
          </button>
          {files.map(f=><div key={f.name} className="flex mt-2 gap-3 items-center bg-white/5 px-3 py-2 rounded-xl">
            <FileText size={16} className="text-orange-400 shrink-0"/><span className="truncate text-sm flex-1">{f.name}</span>
            <button aria-label={'Remove '+f.name} className="p-1 hover:text-orange-400" onClick={()=>{clear();setFiles(files.filter(x=>x!==f))}}><X size={16}/></button>
          </div>)}
          <label className="flex mt-3 gap-2 text-xs text-white/70 items-center cursor-pointer"><input type="checkbox" className="accent-orange-500" checked={forceOCR} onChange={e=>{clear();setForceOCR(e.target.checked)}}/>Force English OCR on every page (slower). Scans are detected automatically.</label>
        </>}
        <label htmlFor="syllabus" className="block mt-5 mb-2 text-sm font-medium">Syllabus topics <span className="text-white/60 font-normal">· optional</span></label>
        <textarea id="syllabus" value={syllabus} maxLength={12000} rows={2} onChange={e=>{clear();setSyllabus(e.target.value)}} className={field} placeholder="Separate topics with commas or new lines"/>
        <p className="text-xs text-white/60 mt-1 mb-5">Leave blank to discover phrases or auto-detect GE3791 Human Values and Ethics.</p>
        {(warning || error) && <p role="alert" className="text-amber-200 bg-amber-400/10 p-3 rounded-lg text-sm mb-4">{warning || error}</p>}
        <button disabled={!ready} onClick={()=>onAnalyze(paste?[]:files,syllabus,text,forceOCR)} className="flex gap-2 items-center justify-center bg-orange-400 hover:bg-orange-300 text-[#080d3d] disabled:bg-white/10 disabled:text-white/50 rounded-xl w-full py-3.5 font-bold">
          Analyze {paste?'paper':files.length?files.length+' paper'+(files.length===1?'':'s'):'papers'} <ChevronRight size={17}/>
        </button>
      </div>
      <div className="text-center text-sm text-white/60 mt-5">No PDF handy? <button className="text-orange-400 underline underline-offset-4" onClick={()=>{setText(example);setPaste(true);setSyllabus('');clear()}}>Try a GE3791 sample</button></div>
    </main>
  </div>
}
