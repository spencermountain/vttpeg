import parseCue from './parseCue.js'

// an srt timing line, eg  00:00:01,000 --> 00:00:03,500
// stricter than a bare '-->' so xml comments and cue text don't match
const isTiming = /^(?:\d+:)?\d{1,2}:\d{2}[,.]\d{1,3}\s*-->\s*(?:\d+:)?\d{1,2}:\d{2}[,.]\d{1,3}/
const isCounter = /^\d+$/

const isSrt = function (lines) {
  return lines.some((line) => isTiming.test(line.trim()))
}

// srt markup that has no meaning in vtt, and would otherwise show as literal text
const clean = function (line) {
  return (
    line
      // ASS-style overrides, eg {\an8} {\pos(10,20)}
      .replace(/\{\\[^}]*\}/g, '')
      // brace-style formatting, eg {i}hello{/i}
      .replace(/\{(\/?[ibu])\}/gi, '<$1>')
      // <font color="..">, which vtt has no tag for
      .replace(/<\/?font[^>]*>/gi, '')
      .trim()
  )
}

// Parse SRT content into the same cue structure as a vtt file
const parseSrt = function (lines) {
  const cues = []
  let current = null
  // loose lines seen after a blank line - either the next cue's counter,
  // or more text for the current cue (sloppy files put blank lines mid-cue)
  let pending = []
  let afterBlank = false

  const flush = () => {
    if (current) {
      current.text.push(...pending)
    }
    pending = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) {
      afterBlank = true
      continue
    }
    if (isTiming.test(line)) {
      // the line directly above a timing line is the cue counter - not text
      if (pending.length > 0) {
        if (isCounter.test(pending[pending.length - 1])) {
          pending.pop()
        }
      } else if (current && current.text.length > 0) {
        // some files skip the blank line between cues
        if (isCounter.test(current.text[current.text.length - 1])) {
          current.text.pop()
        }
      }
      flush()
      if (current) {
        cues.push(current)
      }
      current = parseCue(line)
      // srt coordinates (X1:40 X2:600 ..) are not vtt cue settings
      delete current.attributes
      afterBlank = false
      continue
    }
    // junk before the first cue
    if (!current) {
      continue
    }
    const text = clean(line)
    if (!text) {
      continue
    }
    if (afterBlank) {
      pending.push(text)
    } else {
      current.text.push(text)
    }
  }
  flush()
  if (current) {
    cues.push(current)
  }
  // srt timestamps always carry the hours field
  return { cues, hasHours: true, format: 'srt' }
}

export { isSrt, parseSrt }
