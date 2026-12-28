import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vttpeg from '../../src/index.js'
import inspect from './unwrap.js'

const pattern = process.argv[2] ?? './**/*.{vtt,srt,SRT,VTT}'
const root = fileURLToPath(new URL('./examples/', import.meta.url))
const sampleSize = 5

// Search below the selected folder even for a short pattern like ./movies/*.vtt
const recursive = (glob) => {
  if (glob.includes('**') || !path.basename(glob).includes('*')) {
    return glob
  }
  return path.dirname(glob) + '/**/' + path.basename(glob)
}

const groups = new Map()
const report = (name, example) => {
  if (!groups.has(name)) {
    groups.set(name, { count: 0, samples: [] })
  }
  const group = groups.get(name)
  group.count += 1
  // Reservoir sampling keeps memory bounded and gives later files an equal chance.
  const slot = group.count <= sampleSize ? group.count - 1 : Math.floor(Math.random() * group.count)
  if (slot < sampleSize) {
    group.samples[slot] = example()
  }
}

let files = 0
let cues = 0
let failed = 0
for (const file of fs.globSync(recursive(pattern), { cwd: root })) {
  const filename = path.resolve(root, file)
  if (!/\.(vtt|srt)$/i.test(file) || !fs.statSync(filename).isFile()) {
    continue
  }
  let doc
  try {
    doc = vttpeg(fs.readFileSync(filename, 'utf8'))
  } catch (err) {
    failed += 1
    report('Read or parse error', () => `${file}  ${err.message}`)
    continue
  }
  files += 1
  cues += doc.json().length
  inspect(doc, file, report)
}

console.log(`\n${files} files parsed, ${failed} failed, ${cues} cues`)
if (!files) {
  console.error(`No subtitles parsed for ${pattern} under ${root}`)
  process.exitCode = 1
}
groups.forEach(({ count, samples }, name) => {
  console.log(`\n${name} (${count})`)
  samples.forEach(sample => console.log(sample))
})
