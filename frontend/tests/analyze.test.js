import {test} from 'node:test'
import assert from 'node:assert/strict'
import {analyze, questionsFrom, syllabusList} from '../src/analyze.js'
const paper = (text,name='exam.pdf') => ({name,pages:[text]})

test('counts distinct questions, not repeated words or a title',()=>{
  const data=analyze([paper('Database Systems\n1. Explain SQL using SQL.\n2. What are joins?')],'SQL, joins, database systems')
  assert.deepEqual(data.topics.map(t=>t.frequency),[1,1])
  assert.deepEqual(data.coverage_gaps,['database systems'])
  assert.equal(data.common_topics.length,0)
})
test('combines word forms and acronyms but not arbitrary substrings',()=>{
  const data=analyze([paper('1. Describe TCP.\n2. Explain stacks.\n3. Define JavaScript.')],'Transmission Control Protocol (TCP), stack, Java')
  assert.deepEqual(data.coverage_gaps,['Java'])
  assert.equal(data.matched,2)
})
test('preserves alternatives, table layouts, wrapped phrases and page provenance',()=>{
  const p={name:'test',pages:['PART A\n1. How does gender\nbias affect work?\n11. (a) Discuss bias.\nOr','(b) Explain tolerance.\n12. a Explain equality. L1 2 16']}
  const rows=questionsFrom(p)
  assert.equal(rows.length,4)
  assert.equal(rows[0].question,'How does gender bias affect work?')
  assert.equal(rows[2].page,2)
  assert.equal(rows[3].question,'Explain equality.')
})
test('matches actual names and common questions across distinct papers only',()=>{
  const a=paper('1. Define tolerance.\n2. Define tolerance.\n3. Explain pluralism.','A-2024.pdf')
  const b=paper('1) Define tolerance?\n2) Why is justice needed?','B-2025.pdf')
  const d=analyze([a,b],'tolerance, pluralism, justice')
  assert.deepEqual(d.common_topics.map(t=>t.frequency),[3])
  assert.deepEqual(d.common_questions.map(q=>q.appears_in),[[a.name,b.name]])
  assert.equal(d.topics[0].score,100)
  assert.deepEqual(d.yearwise_trends.map(t=>t.count),[2,1])
})
test('combines years and ignores curriculum regulation date',()=>{
  const a=paper('Regulations 2021\nExaminations November 2025\n1. Define probability.','R2021.pdf')
  const b=paper('1. Explain probability.','test2025.pdf')
  const c=paper('Regulations 2021\n1. Define probability.','undated.pdf')
  const d=analyze([a,b,c],'probability')
  assert.deepEqual(d.yearwise_trends.map(t=>[t.year,t.count]),[['2025',2],['Paper 3',1]])
})
test('GE3791 recognizes aliases and explicit syllabus overrides them',()=>{
  const p=paper('GE 3791\n1. Explain secular values.\n2. Define gender-based violence.')
  const d=analyze([p])
  assert.equal(d.course,true)
  assert.equal(d.matched,2)
  assert.deepEqual(analyze([p],'secularism').coverage_gaps,['secularism'])
})
test('reports unmatched terms and no invented hits',()=>{
  const d=analyze([paper('1. Explain data science.')],'History, HISTORY, History')
  assert.deepEqual(d.topics,[])
  assert.deepEqual(d.coverage_gaps,['History'])
  assert.equal(d.yearwise_trends[0].count,0)
})
test('discovers natural topics and leaves unchecked gaps empty',()=>{
  const d=analyze([paper('1. What is binary search?\n2. Explain binary search with examples.')])
  assert.equal(d.topics[0].name,'Binary search')
  assert.equal(d.topics[0].frequency,2)
  assert.equal(d.checked,0)
})
test('reads the end of long papers',()=>{
  const p=paper('1. Explain '+'networks '.repeat(4000)+'.\n2. Define topology.')
  assert.equal(analyze([p],'topology').topics[0].frequency,1)
})
test('invalid inputs are actionable',()=>{
  assert.throws(()=>analyze([]),/Select/)
  assert.throws(()=>analyze([paper('PART A\nAnswer all questions')]),/No exam/)
  assert.throws(()=>syllabusList('x'.repeat(101)),/short syllabus/)
})
