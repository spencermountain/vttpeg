import lint from './api/lint/index.js'
import normalize from './api/normalize/index.js'
import { toText, toVtt, debug } from './api/output/index.js'
import shift from './api/shift/index.js'
import { minDuration, maxDuration } from './api/duration/index.js'
import stats from './api/output/stats.js'
import getDialogue from './api/dialogue/index.js'

class Cues {
  constructor(cues, showHours = true) {
    this.cues = cues
    // remember the file's timestamp style, so out() doesn't reformat them
    this.showHours = showHours
  }
  clone() {
    const cues = this.cues.map(cue => ({ ...cue, text: [...cue.text] }))
    return new Cues(cues, this.showHours)
  }
  // warnings about possible vtt problems
  lint(opts = {}) {
    return lint(this.cues, opts)
  }
  dialogue() {
    const dialogue = getDialogue(this.cues)
    return new Cues(dialogue, this.showHours)
  }
  isValid() {
    const errors = lint(this.cues, { silent: true })
    return errors.length === 0
  }
  // changes to modify cues
  normalize(opts = {}) {
    this.cues = normalize(this.cues, opts)
    return this
  }
  stats() {
    return stats(this.cues)
  }
  duration() {
    return stats(this.cues).duration_seconds
  }
  shift(time) {
    this.cues = shift(this.cues, time)
    return this
  }
  // slow down cues that flash by too quickly
  minDuration(seconds) {
    this.cues = minDuration(this.cues, seconds)
    return this
  }
  // speed up cues that hang around too long
  maxDuration(seconds) {
    this.cues = maxDuration(this.cues, seconds)
    return this
  }
  // readable plaintext
  text() {
    return toText(this.cues)
  }
  // produce a new vtt file
  out(opts = {}) {
    // default to the file's own timestamp style; an explicit opt still wins
    return toVtt(this.cues, { showZeroHours: this.showHours, ...opts })
  }
  debug() {
    debug(this.cues)
    return this
  }
  json() {
    return this.cues
  }
}

export default Cues
