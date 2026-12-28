// Classify each break within a cue. Keep ambiguous cases separate for review.
const classify = (before, after) => {
  if (before.includes('\uFFFD') || after.includes('\uFFFD')) {
    return 'Review – possible encoding issue'
  }
  if (/^(?:[-–—]|>>|<v[ .])/i.test(after)) {
    return 'Keep – speaker marker'
  }
  if (/^(?:[[(♪♫♬]|[A-Z][A-Z ]+:)/.test(after)) {
    return 'Review – possible caption or speaker label'
  }
  if (/[.!?…]["’”']?$/.test(before)) {
    return 'Review – sentence ending'
  }
  if (/^\p{Ll}/u.test(after)) {
    return 'Join – lowercase continuation'
  }
  return 'Review – other'
}

const inspect = (doc, file, report) => {
  doc.json().forEach(({ text, startTime }) => {
    for (let i = 1; i < text.length; i += 1) {
      const before = text[i - 1]
      const after = text[i]
      report(classify(before, after), () => `${file} @ ${startTime}s  ${before} ↵ ${after}`)
    }
  })
}

export default inspect
