import { createWorker } from 'tesseract.js'
import worker from 'tesseract.js/dist/worker.min.js?raw'
import core from 'tesseract.js-core/tesseract-core-lstm.wasm.js?raw'
import language from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'

export async function makeReader() {
  // Tesseract 6 expects a directory. Serve the packaged language bytes
  // inside its dedicated worker instead, even under file://.
  const response = await fetch(language)
  if (!response.ok) throw Error('English OCR data could not be loaded. Try pasting text.')
  const model = await response.blob()
  const encoded = await new Promise((resolve,reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(model)
  })
  const loader = 'const loadResource=self.fetch.bind(self); self.fetch = async (url,...args) => String(url).endsWith("eng.traineddata.gz") ? new Response(Uint8Array.from(atob(' + JSON.stringify(encoded) + '), c => c.charCodeAt(0))) : loadResource(url,...args);'
  const url = URL.createObjectURL(new Blob([core, '\n', loader, '\n', worker], {type:'text/javascript'}))
  try {
    return await new Promise((resolve,reject) => {
      createWorker('eng', 1, {
        workerPath:url, workerBlobURL:false, cacheMethod:'none', langPath:'./',
        errorHandler: e => reject(new Error('OCR failed. Try pasting the questions. '+e))
      }).then(resolve,reject)
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}
