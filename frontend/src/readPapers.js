import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?raw'

GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([worker], { type:'text/javascript' }))

// Some exam PDFs draw question numbers, body text and scores in separate
// columns. Reassemble items by baseline and ignore diagonal watermarks.
function lines(items) {
  const runs = items.filter(item => item.str?.trim() && Math.abs(item.transform[1]) < Math.abs(item.transform[0]) * 0.35)
  runs.sort((a,b) => b.transform[5] - a.transform[5])
  const groups = []
  for (const run of runs) {
    const last = groups.at(-1)
    if (!last || last[0].transform[5] - run.transform[5] > Math.max(2, run.height * 0.36)) groups.push([run])
    else last.push(run)
  }
  return groups.map(group => {
    group.sort((a,b) => a.transform[4] - b.transform[4])
    let line = '', end = 0
    for (const item of group) {
      if (line && item.transform[4] - end > item.height * 0.13) line += ' '
      line += item.str
      end = item.transform[4] + item.width
    }
    return line.trim()
  }).join('\n')
}

async function scan(page, reader) {
  const base = page.getViewport({ scale:1 })
  const viewport = page.getViewport({ scale: Math.min(3, 2300 / Math.max(base.width, base.height)) })
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  try {
    await page.render({canvasContext:canvas.getContext('2d'), viewport}).promise
    const {data} = await reader.recognize(canvas)
    return data.text
  } finally {
    canvas.width = canvas.height = 0
  }
}

export async function readPapers(files, progress, signal, forceOCR) {
  const papers = []
  let reader, task, totalPages = 0
  const cancel = () => { task?.destroy(); reader?.terminate() }
  signal.addEventListener('abort', cancel)
  try {
    for (const file of files) {
      signal.throwIfAborted()
      progress('Opening ' + file.name)
      const data = new Uint8Array(await file.arrayBuffer())
      signal.throwIfAborted()
      task = getDocument({data, isEvalSupported:false, useSystemFonts:true, useWasm:false})
      const pdf = await task.promise.catch(err => {
        console.error(err.message)
        throw Error(file.name + (err.name === 'PasswordException' ? ' is locked. Use an unlocked copy.' : ' could not be opened. Select a valid PDF.'))
      })
      try {
        totalPages += pdf.numPages
        if (totalPages > 150) throw Error('Limit each analysis to 150 pages. Split the batch and try again.')
        const pages = [], warnings = [], scans = [], blank = []
        for (let i = 1; i <= pdf.numPages; i++) {
          signal.throwIfAborted()
          const label = file.name + ' · page ' + i + ' of ' + pdf.numPages
          progress('Reading ' + label)
          const page = await pdf.getPage(i)
          let text = lines((await page.getTextContent()).items)
          if (forceOCR || (text.match(/[a-z]/ig)?.length || 0) < 24 && !/\?|^\s*\d+[.)]/m.test(text)) {
            progress('Recognising English text · ' + label)
            if (!reader) reader = await (await import('./ocr')).makeReader()
            signal.throwIfAborted()
            text = await scan(page,reader)
            scans.push(i)
          }
          page.cleanup()
          if (!/[a-z]{2}/i.test(text)) blank.push(i)
          pages.push(text)
        }
        if (blank.length === pages.length) throw Error(file.name + ' has no readable English text. Try a clearer scan or paste the questions.')
        if (scans.length) warnings.push(file.name + ' — English OCR on pages ' + scans.join(', ') + '. Verify the text below.')
        if (blank.length) warnings.push(file.name + ' — no readable text on pages ' + blank.join(', ') + '.')
        if (papers.some(p => p.pages.join('\n') === pages.join('\n'))) throw Error(file.name + ' duplicates another paper. Remove the copy to avoid double counting.')
        papers.push({ name:file.name, pages, warnings })
      } finally {
        await task.destroy()
        task = undefined
      }
    }
    return papers
  } finally {
    signal.removeEventListener('abort',cancel)
    await reader?.terminate()
  }
}
