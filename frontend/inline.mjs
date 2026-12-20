// Produce one HTML file that can be opened directly from a Windows folder.
import {readFileSync, writeFileSync} from 'node:fs'
const read = name => readFileSync('portable/' + name, 'utf8')
const html = read('index.html')
  .replace(/<script [^>]*src="\/([^"]+)"[^>]*><\/script>/, (_,name) =>
    '<script type="module">' + read(name).replace(/<\/script/gi, '<\\/script') + '</script>')
  .replace(/<link rel="stylesheet" [^>]*href="\/([^"]+)"[^>]*>/, (_,name) =>
    '<style>' + read(name) + '</style>')
if (!html.includes('<style>') || !html.includes('<script type="module">')) throw Error('Could not inline build')
writeFileSync('portable/PaperLens.html',html)
