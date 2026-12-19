import fs from 'node:fs'
import path from 'node:path'

const getFiles = (input) => {
  let files = [input]
  const stat = fs.statSync(input, { throwIfNoEntry: false })
  if (stat?.isDirectory()) {
    files = fs.readdirSync(input).map(file => path.join(input, file))
  } else if (!stat) {
    if (!fs.globSync) {
      console.error(`No such file or directory: ${input}. Glob patterns require Node.js 22 or newer.`)
      process.exit(1)
    }
    files = fs.globSync(input)
    if (!files.length) {
      console.error(`No such file or directory: ${input}`)
      process.exit(1)
    }
  }
  files = files.filter(file =>
    /\.(vtt|srt)$/i.test(file) && !path.basename(file).startsWith('.') && fs.statSync(file).isFile()
  )
  if (files.length === 0) {
    console.error(`No files found for input: ${input}`)
    process.exit(1)
  }
  return files
}

export default getFiles
