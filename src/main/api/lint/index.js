 

const defaultOpts = {
  silent: true,
  verbose: false,
  maxLength: 100,
  allowOverlap: false,
}

// find suspicious entries in the vtt file
const lint = (cues, opts = {}) => {
  opts = { ...defaultOpts, ...opts }

  const errors = []
  if (cues.length === 0) {
    errors.push(`No cues found`)
  }
  for (let i = 0; i < cues.length; i += 1) {
    const cue = cues[i]
    let hasError = false
    // isFinite also catches NaN, from an unparseable timestamp
    if (!Number.isFinite(cue.startTime) || cue.startTime < 0) {
      errors.push(`Invalid start time for entry ${i}`)
      hasError = true
    }
    if (!Number.isFinite(cue.endTime) || cue.endTime < 0) {
      errors.push(`Invalid end time for entry ${i}`)
      hasError = true
    }
    if (!opts.allowOverlap && cue.startTime >= cue.endTime) {
      errors.push(`StartTime is not before EndTime for entry ${i}`)
      hasError = true
    }
    if (cue.text.length === 0) {
      errors.push(`Text is empty for entry ${i}`)
      hasError = true
    }
    // flag any single line longer than maxLength characters
    const longestLine = cue.text.reduce((max, line) => Math.max(max, line.length), 0)
    if (longestLine > opts.maxLength) {
      errors.push(`Text is too long for entry ${i}`)
      hasError = true
    }
    // check for overlapping cues
    const nextCue = cues[i + 1]
    if (nextCue && cue.endTime > nextCue.startTime) {
      errors.push(`Overlapping cues for entry ${i}`)
      hasError = true
    }
    if (opts.verbose && hasError) {
      console.warn(`Error for entry ${i}: ${cue.text}`)
      console.warn(cue)
      console.warn('--------------------------------')
    }
  }
  if (errors.length > 0) {
    if (!opts.silent) {
      console.log(`Lint errors: `)
      console.log(errors)
    }
  } else {
    if (!opts.silent) {
      console.log('No lint errors found')
    }
  }
  return errors
}
export default lint
