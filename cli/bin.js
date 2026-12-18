#!/usr/bin/env node
import vttpeg from '../src/index.js'
import { parseArgs } from 'node:util'
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline/promises'
import getFiles from './getFiles.js'

const options = {
  lint: { type: 'boolean' },
  validate: { type: 'boolean' },
  shift: { type: 'string' },
  overwrite: { type: 'boolean' },
  append: { type: 'string' },
  normalize: { type: 'boolean' },
  interactive: { type: 'boolean', short: 'i' },
  help: { type: 'boolean' },
  version: { type: 'boolean' }
}

// ask a yes/no question on the terminal
const confirm = async (question) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const answer = await rl.question(question)
  rl.close()
  return /^y(es)?$/i.test(answer.trim())
}

const parseCli = () => {
  const args = process.argv.slice(2)
  // parseArgs needs --shift=-2 for negative values
  for (let i = 0; i < args.length && args[i] !== '--'; i += 1) {
    if (args[i] === '--shift' && /^-[.0-9]/.test(args[i + 1])) {
      args.splice(i, 2, `--shift=${args[i + 1]}`)
    }
  }
  try {
    return parseArgs({ args, options, allowPositionals: true })
  } catch (err) {
    console.error(err.message)
    return process.exit(1)
  }
}

const { values: cli, positionals: [input] } = parseCli()

if (cli.version) {
  console.log(vttpeg.version)
  process.exit(0)
}

if (cli.help) {
  console.log(`
  Usage: vttpeg <file|directory|glob> [options]
  
  Options:
    --lint          lint the file
    --validate      validate the file
    --shift=<sec>   shift timestamps forward or backward
    --overwrite     overwrite the file
    --append=<text> output suffix (default .new)
    --normalize     cleanup possible issues in the file
    --interactive   review a diff and confirm each file before overwriting (-i)
    --help          show this help
    --version       show the version
  `)
  process.exit(0)
}

if (input === undefined || input === '') {
  console.error(`Usage: vttpeg <file|directory|glob> [options]`)
  console.error(`  try 'vttpeg --help' for more information`)
  process.exit(1)
}
if (cli.shift !== undefined) {
  if (!cli.shift.trim() || !Number.isFinite(Number(cli.shift))) {
    console.error('--shift requires a number of seconds')
    process.exit(1)
  }
  cli.shift = Number(cli.shift)
}
const files = getFiles(input)
console.log(`\n\nProcessing ${files.length} subtitle files...\n\n`)

// output is always vtt - so an .srt input is written beside itself as .vtt, never over itself
const vttPath = (file, suffix = '') => {
  const parsed = path.parse(file)
  // only slice-off the final extension - 'My.Show.S01E01.vtt' keeps its dots
  return path.join(parsed.dir, `${parsed.name}${suffix}.vtt`)
}

for (let i = 0; i < files.length; i += 1) {
  const txt = fs.readFileSync(files[i], 'utf8')
  const vtt = vttpeg(txt)
  if (cli.lint) {
    const lint = vtt.lint()
    if (lint.length > 0) {
      console.log(`Lint errors: ${files[i]}`)
      console.log(lint)
    } else {
      console.log(`No issues: ${files[i]}`)
    }
  }
  if (cli.shift) {
    vtt.shift(cli.shift)
  }
  if (cli.normalize) {
    vtt.normalize()
  }
  if (cli.validate) {
    if (!vtt.isValid()) {
      console.log(`Invalid file: ${files[i]}`)
      // process.exit(1)
    } else {
      console.log(`Valid file: ${files[i]}`)
    }
  }

  // interactive: show a diff and confirm before overwriting
  if (cli.interactive) {
    const output = vtt.out()
    // nothing would change on disk - skip it
    if (txt.trim() === output) {
      console.log(`\n${files[i]}\n  no changes`)
      continue
    }
    console.log(`\n${files[i]}`)
    vtt.diffCli() // prints a coloured diff of input vs output
    const yes = await confirm('  write these changes? (y/N) ')
    if (yes) {
      const target = vttPath(files[i])
      fs.writeFileSync(target, output)
      console.log(`  ✓ saved${target === files[i] ? '' : ` to ${target}`}`)
    } else {
      console.log(`  skipped`)
    }
    continue
  }

  // should we write a new file?
  if (cli.overwrite || cli.shift || cli.normalize) {
    const newFilename = vttPath(files[i], cli.overwrite ? '' : cli.append ?? '.new')
    const output = vtt.out()
    fs.writeFileSync(newFilename, output)
    console.log(`Written to: ${newFilename}`)
  }
}
