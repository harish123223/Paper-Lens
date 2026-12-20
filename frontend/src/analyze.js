import {courseTerms,isEthics} from './course.js'
// Source references are kept throughout the pipeline. Each question contributes
// at most one hit to a given topic, even when its name is repeated in the text.
const numbered = /^(?:(?:q(?:uestion)?\s*\.?\s*)?\(?\d{1,3}\s*(?:[.):\-](?!\d)|\([a-h]\))\s*(?:\(?[a-h]\)\s*)?|q\s*\d{1,3}\s+|\(?[a-h]\)\s*|\([ivx]{1,4}\)\s*)/i
const prompt = /^(?:what|which|when|why|how|where|who|is|are|can|give|write|state|solve|find|calculate|differentiate|define|derive|describe|discuss|design|illustrate|identify|enumerate|explain|list|compare|contrast|distinguish|draw|show|construct|prove|compute|evaluate|demonstrate|implement|determine|outline|analy[sz]e|mention|classify|justify|summari[sz]e|develop|obtain|sketch|trace|name|briefly)\b/i
const boilerplate = /^(?:page\s+\d|\d+\s*(?:of|\/)\s*\d+$|(?:part|section|unit)\s*[-–:]?\s*[a-z0-9]+\b|answer\s+(?:any|all|the following|each)|attempt\s+|choose\s+|time\s*[:\-]|(?:max(?:imum)?\.?|total)\s*marks|instructions?\b|reg(?:ister)?\.?\s*no|roll\s*no|course code|subject code|(?:\(?or\)?|p\.?t\.?o\.?)$|\d+\s*[x×*]\s*\d+\s*=|(?:https?:\/\/|www\.)|end of (?:the )?(?:paper|exam))/i

function tidy(s) {
  return s.normalize('NFKC').replace(/\s+/g, ' ').trim()
    .replace(/(?:\s*[(\[]\s*\d{1,2}\s*(?:marks?)?\s*[)\]]|\s+\d{1,2}\s+marks?)\s*$/i, '').trim()
}

export function questionsFrom(paper) {
  const rows = []
  paper.pages.forEach((text, index) => {
    let current = null
    for (let raw of text.replace(/\?\s+(?=\d{1,3}[.)]\s|[A-Z][a-z]+\s)/g, '?\n').split(/\r?\n/)) {
      raw = tidy(raw).replace(/\s+L[1-6]\s+\d+\s+\d+$/i,'').replace(/^([abi] )+(?=[A-Z])/, '')
      if (raw === "i") continue
      raw = raw.replace(/^i (?![A-Z])/, "")
      if (!raw || !/\p{L}/u.test(raw)) continue
      if (boilerplate.test(raw)) { current = null; continue }
      const line = raw.replace(numbered, '').trim().replace(/^([abi] )+(?=[A-Z])/, '')
      const marked = line !== raw
      if (!line || boilerplate.test(line)) continue
      const start = marked || prompt.test(line)
      if (!start && current && !/[.?!]$/.test(current.question)) {
        current.question = current.question + (current.question.endsWith('-') ? '' : ' ') + line
      } else if (start || line.endsWith('?')) {
        current = { question: line, page: index + 1, paper: paper.name }
        rows.push(current)
      }
    }
  })
  return rows.filter(q => /\p{L}{2}/u.test(q.question))
}

function canonical(s) {
  return (s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\d]+(?:\+\+|#)?/gu) || [])
    .map(w => {
      if (w.endsWith('ies') && w.length > 4) return w.slice(0,-3) + 'y'
      if (/(ches|shes|xes|sses)$/.test(w)) return w.slice(0,-2)
      if (w.length > 3 && /[^siu]s$/.test(w)) return w.slice(0,-1)
      return w
    }).join(' ')
}

function aliases(label) {
  const match = label.match(/^(.+?)\s*\(([A-Z][A-Z0-9+#.-]{1,12})\)$/)
  return match ? [match[1], match[2]] : [label]
}

export function syllabusList(text) {
  const seen = new Set()
  const labels = []
  for (const raw of text.split(/[,;\n•]+/)) {
    const label = tidy(raw).replace(/^(?:unit\s*[ivx\d]+\s*[:\-–]|\d+[.)]|[-*])\s*/i, '')
    const key = canonical(label)
    if (!key || seen.has(key)) continue
    seen.add(key)
    labels.push(label)
  }
  if (labels.length > 120 || labels.some(t => t.length > 100))
    throw new Error('Use up to 120 short syllabus topics, separated by commas or new lines (100 characters each).')
  return labels
}

const filler = new Set(('a an the about of and or to in on by for at its their any as it is are be how do does you your we will can what why which when where who with from into under between using use used uses example examples following given suitable neat diagram two three four five one each different types short note notes briefly detail detailed main basic important various advantages disadvantages differences difference functions features working principle applications process steps concept purpose role need advantages methods also possible appropriate necessary through help mean meant term terms called marks').split(' '))

// Extract noun-like phrases between command words and connectors. Recurring
// individual terms also become candidates when their phrasing varies.
function infer(rows) {
  const phrases = new Map()
  const singles = new Map()
  function record(map, name, row) {
    const key = canonical(name)
    if (!key || (key.length < 3 && !/^[A-Z]{2}$/.test(name))) return
    if (!map.has(key)) map.set(key, { name, hits: new Set() })
    map.get(key).hits.add(row)
  }
  for (const row of rows) {
    let run = []
    function flush() {
      if (run.length && run.length <= 4) record(phrases, run.join(' '), row)
      run = []
    }
    for (const word of row.question.match(/[\p{L}\p{M}\d]+(?:\+\+|#)?|[,;:()/.?!]/gu) || []) {
      if (!/\p{L}/u.test(word) || filler.has(word.toLowerCase()) || prompt.test(word)) {
        flush()
      } else {
        run.push(word)
        record(singles, word, row)
      }
    }
    flush()
  }
  for (const [key, info] of singles) {
    if (info.hits.size >= 2 && !phrases.has(key)) phrases.set(key, info)
  }
  const candidates = [...phrases.entries()].sort((a,b) => b[1].hits.size - a[1].hits.size || b[0].length - a[0].length)
  const selected = []
  for (const [key, { name, hits }] of candidates) {
    if (selected.some(([k, v]) => (' '+k+' ').includes(' '+key+' ') && [...hits].every(r => v.has(r)))) continue
    selected.push([key, hits, name[0].toUpperCase() + name.slice(1)])
    if (selected.length >= 30) break
  }
  return selected.map(item => item[2])
}

function yearOf(paper, i) {
  const year = /(?:^|\D)((?:19|20)\d{2})(?!\d)/
  const header = paper.pages[0].split('\n').slice(0,12)
    .filter(s => !numbered.test(s) && !prompt.test(s) && !/regulation|syllabus/i.test(s))
  const exam = header.find(s => /exam|semester|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/i.test(s) && year.test(s))
  return exam?.match(year)[1] || paper.name.replace(/(?:regulations?|reg|r)[ _-]*\d{4}/ig,'').match(year)?.[1] ||
    header.join(' ').match(year)?.[1] || 'Paper ' + (i + 1)
}

const unique = list => [...new Set(list)]
export function analyze(papers, syllabus = '') {
  if (!papers.length) throw new Error('Select a PDF first.')
  const warnings = papers.flatMap(p => p.warnings || [])
  const rows = papers.flatMap(p => {
    const questions = questionsFrom(p)
    if (!questions.length) warnings.push(p.name + ' — no questions recognised. Check the text or use a numbered exam paper.')
    return questions
  })
  if (!rows.length) throw new Error('No exam questions recognised. Use a legible English paper with numbered questions, or paste the questions as text.')
  if (rows.length > 5000) throw new Error('More than 5,000 questions detected. Please analyse fewer papers together.')
  const custom = syllabusList(syllabus)
  const course = !custom.length && isEthics(papers)
  const labels = course ? Object.keys(courseTerms) : custom
  const gaps = [], topics = []
  const lines = rows.map(row => ' ' + canonical(row.question) + ' ')
  for (const name of labels.length ? labels : infer(rows)) {
    const keys = [...aliases(name), ...(course ? courseTerms[name] : [])].map(canonical).filter(Boolean).map(s => ' '+s+' ')
    const hits = rows.filter((_,i) => keys.some(key => lines[i].includes(key)))
    if (!hits.length) { if (labels.length) gaps.push(name); continue }
    const papers_found = unique(hits.map(h => h.paper))
    topics.push({ name, frequency: hits.length, papers_found, hits })
  }
  if (!topics.length && !labels.length) throw new Error('Could not infer topic names. Enter short syllabus topics and try again.')
  const peak = Math.max(1, ...topics.map(t => t.frequency))
  for (const t of topics) {
    t.score = Math.round(60 * t.frequency / peak + 40 * t.papers_found.length / papers.length)
    t.importance = t.score >= 75 ? 'High' : t.score >= 45 ? 'Medium' : 'Low'
  }
  topics.sort((a,b) => b.score - a.score || b.frequency - a.frequency || a.name.localeCompare(b.name))
  const labelsByQuestion = new Map()
  for (const topic of topics) for (const hit of topic.hits)
    if (!labelsByQuestion.has(hit)) labelsByQuestion.set(hit, topic.name)
  const groups = new Map()
  for (const row of rows) {
    const key = canonical(row.question)
    if (!groups.has(key)) groups.set(key, { topic: labelsByQuestion.get(row) || 'Other questions', question_pattern: row.question, appears_in: [] })
    const files = groups.get(key).appears_in
    if (!files.includes(row.paper)) files.push(row.paper)
  }
  const byYear = new Map()
  papers.forEach((p,i) => {
    const year = yearOf(p,i)
    if (!byYear.has(year)) byYear.set(year, [])
    byYear.get(year).push(p.name)
  })
  const trends = [...byYear].sort(([a],[b]) => a.localeCompare(b, 'en', { numeric:true })).map(([year, names]) => {
    const counts = topics.map(t => ({ name:t.name, n:t.hits.filter(q => names.includes(q.paper)).length }))
    const count = Math.max(0,...counts.map(c => c.n))
    return { year, count, top_topic:count ? counts.filter(c => c.n === count).map(c => c.name).join(', ') : 'No match', names }
  })
  const study_plan = []
  const block = Math.max(1, Math.ceil(topics.length / 14))
  for (let i=0; i<topics.length; i+=block) {
    const group = topics.slice(i,i+block)
    const priority = group[0].importance
    study_plan.push({ day:study_plan.length+1, topic:group.map(t=>t.name).join(', '),
      hours:({High:3, Medium:2, Low:1})[priority], priority })
  }
  if (!topics.length) warnings.push('None of the syllabus terms matched. Check spelling or clear the syllabus to discover phrases.')
  return {
    topics, yearwise_trends:trends, coverage_gaps:gaps, study_plan,
    common_topics:topics.filter(t => t.papers_found.length > 1),
    common_questions:[...groups.values()].filter(q => q.appears_in.length > 1),
    practice_questions:[...groups.values()].map(g => ({topic:g.topic, question:g.question_pattern, source:g.appears_in.join(', ')})),
    warnings, rows, course, checked:labels.length, paperCount:papers.length,
    matched:labelsByQuestion.size,
  }
}
