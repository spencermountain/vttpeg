<div align="center">
  <div><b>vttpeg</b></div>
  <!-- <img src="https://user-images.githubusercontent.com/399657/68222691-6597f180-ffb9-11e9-8a32-a7f38aa8bded.png"/> -->
  <div>manipulate subtitles in vtt format</div>
  <div><code>npm install vttpeg</code></div>
  <div align="center">
    <sub>
      by
      <a href="https://github.com/spencermountain">Spencer Kelly</a> 
    </sub>
  </div>
  <img height="25px" src="https://user-images.githubusercontent.com/399657/68221824-09809d80-ffb8-11e9-9ef0-6ed3574b0ce8.png"/>
</div>

<div align="center">
  <div>
    <a href="https://npmjs.org/package/vttpeg">
    <img src="https://img.shields.io/npm/v/vttpeg.svg?style=flat-square" />
  </a>
  <a href="https://bundlephobia.com/result?p=vttpeg">
    <img src="https://img.shields.io/bundlephobia/min/vttpeg" />
  </a>
  </div>
</div>

<!-- spacer -->
<img height="15px" src="https://user-images.githubusercontent.com/399657/68221862-17ceb980-ffb8-11e9-87d4-7b30b6488f16.png"/>

<!-- spacer -->
<img height="50px" src="https://user-images.githubusercontent.com/399657/68221862-17ceb980-ffb8-11e9-87d4-7b30b6488f16.png"/>


Subtitles come in a wide variety of formats, but the only format supported by web browsers is **[VTT](https://en.wikipedia.org/wiki/WebVTT)**.


The VTT format is kinda cool - you can edit them in a text editor.

They look like this:
```vtt
WEBVTT

00:00:00.000 --> 00:00:00.000
It was the best of times, 

00:00:01.000 --> 00:00:02.000
it was the worst of times...
```

They can be added to a webpage like this:
```html
<video controls src="myVideo.mp4">
  <track default kind="captions" src="mySubtitles.vtt" srclang="en" />
</video>
```


There are some gotchas with the VTT format - 
* webvtt tracks aren't writable
* sometimes the timestamps are shifted by an annoying few seconds
* some 3rd party services add cruft to the vtt file
* sometimes the subtitles are not in the correct order
* variety of styles for line breaks and other formatting
* variety of styles for pacing and lumping of dialogue
* variety of styles for describing non-dialogue sounds

This library helps you easily manipulate VTT files in Node.js and the browser.

It's small, dependency-light, ships with **TypeScript types**, and works as both an ESM/CommonJS module and a command-line tool.

The parser is okay, but not perfect. It supports attributes and labels for cues, and ignores notes and styling blocks.

**SRT** files can be read directly, too - the format is detected from the content, and the output is always VTT:
```js
const vtt = vttpeg(fs.readFileSync('./mySubtitle.srt', 'utf8'))
vtt.format // 'srt'
vtt.out() // a valid .vtt file
```
Cue counters, `{\an8}`-style position tags, `<font>` tags and SRT coordinates are dropped along the way, since VTT has no place for them. `<i>`, `<b>` and `<u>` are kept.

### JS API
`npm install vttpeg`

```js
import vttpeg from 'vttpeg'
import fs from 'fs'

const txt = fs.readFileSync('mySubtitle.vtt', 'utf8')
const vtt = vttpeg(txt)

// look for any issues in the subtitle
vtt.lint()

// clean it up, then nudge every cue 5s later
vtt.normalize().shift(5)

// write the result to a new vtt file
fs.writeFileSync('./newSubtitle.vtt', vtt.out())
```

Methods like `.normalize()` and `.shift()` change the document in place. Use `.clone()` to keep the current version while you try different edits.

```js
const cleaned = vttpeg(txt).normalize()
const early = cleaned.clone().shift(-2)
const late = cleaned.clone().shift(2)
// cleaned still has its normalized timings
```

Each copy has its own cues and text lines. It keeps the input format, timestamp style and original input for diffs. You can also clone a `Cues` collection, for example `vtt.dialogue().clone()`.

### API

| method | returns | description |
|---|---|---|
| `vttpeg(text)` | `Vtt` | parse a `.vtt` string into a document |
| `.clone()` | `Vtt` | make an independent copy including edits so far |
| `.lint(opts?)` | `string[]` | list possible problems (overlaps, empty/long cues, bad times) |
| `.isValid()` | `boolean` | `true` when there are no lint errors |
| `.normalize(opts?)` | `Vtt` | strip tags/cruft and fix overlaps *(chainable)* |
| `.shift(seconds)` | `Vtt` | move every cue forwards or backwards - times clamp at `0:00` *(chainable)* |
| `.minDuration(seconds)` | `Vtt` | slow down cues that flash by too fast *(chainable)* |
| `.maxDuration(seconds)` | `Vtt` | speed up cues that linger too long *(chainable)* |
| `.scenes(opts?)` | `Cues[]` | split into groups of cues separated by silent gaps |
| `.dialogue()` | `Cues` | keep only cues that look like spoken dialogue |
| `.stats()` | `Stats` | cue count, total/shortest/longest/average durations |
| `.duration()` | `number` | total spoken duration, in seconds |
| `.text()` | `string` | render as readable plaintext |
| `.out(opts?)` | `string` | render back to a valid `.vtt` file |
| `.json()` | `Cue[]` | the raw parsed cues |
| `.diffHtml()` | `string` | an html diff of the original input against the current output |
| `.diffCli()` | - | print a coloured diff of the original input against the current output |

A `Cue` (from `.json()`) looks like:
```js
{
  startTime: 645.68,        // seconds
  endTime: 647.39,          // seconds
  text: ["It's good..."],
  label: '1',               // optional - cue identifier
  attributes: 'line:90%'    // optional - trailing cue settings
}
```

### Normalize
`normalize()` tidies up a subtitle file. By default it removes XML/HTML tags, voice tags, language tags, cue settings, music/sound cues, notes, and inline timestamps, trims whitespace, sorts out-of-order cues, and fixes overlapping cues. Every step is a flag you can turn off:

```js
vtt.normalize({
  stripXml: true,           // <i>, <b>, ... tags
  stripVoice: true,         // <v Bob>... voice tags
  stripLang: true,          // <lang en>... language tags
  stripStyle: true,         // cue settings (align/position/line)
  stripMusic: true,         // ♪ ... ♪ music-note lines
  stripSfx: true,           // whole-line [SOUND] / (SOUND) effect cues
  stripSpeakerLabels: false,// leading "[JOHN] " / "(NARRATOR): " labels (default off)
  stripInlineSfx: false,    // [SOUND] / (SOUND) cues mid-line (default off)
  stripWhitespace: true,    // trim each line, drop blank lines
  stripNotes: true,         // cue identifiers / NOTE labels
  stripMetadata: true,      // JSON metadata lines
  stripUndisplayed: true,   // cues with no displayable duration
  sortCues: true,           // sort cues by start-time
  fixOverlaps: true         // clamp overlapping cue times
})
```

`stripSpeakerLabels` is off by default; turn it on to remove SDH speaker tags:
```js
let v = vttpeg(`WEBVTT

00:00:01.000 --> 00:00:02.000
[JOHN] I'm leaving.
`)
v.normalize({ stripSpeakerLabels: true })
console.log(v.text())
// I'm leaving.
```

`stripInlineSfx` (off by default) removes sfx markup `[..]` / `(..)` mid-line:
```js
let v = vttpeg(`WEBVTT

00:00:01.000 --> 00:00:02.000
I'm fine. [SNIFFLES] Really.
`)
v.normalize({ stripInlineSfx: true })
console.log(v.text())
// I'm fine. Really.
```

```js
let input = `WEBVTT

00:10.845 --> 00:17.845
<i>-♪ The Mighty Boosh ♪
-♪ Come with us to the Mighty Boosh ♪</i>

00:23.965 --> 00:26.195
[ELECTRONIC SQUELCHES, HUMMING]

00:34.204 --> 00:39.278
-What the hell are you wearing?
-This is the mirror ball suit.

00:39.564 --> 00:40.554
[SIGHING]
`
let vtt = vttpeg(input)
vtt.normalize()
console.log(vtt.out())

//
// WEBVTT
// 
// 00:34.204 --> 00:39.278
// -What the hell are you wearing?
// -This is the mirror ball suit.
// 
```
Two-speaker line-breaks are kept intact, and the empty music/sound-effect cues are dropped. Timestamps keep the style they came in with — this file used the compact `mm:ss.ttt` form, so the output does too (pass `vtt.out({ showZeroHours: true })` to force the full `hh:mm:ss.ttt` form).

### Plaintext Output
```js
let input = `WEBVTT
1
00:16.500 --> 00:18.500
When the moon <00:17.500>hits your eye

1
00:00:18.500 --> 00:00:20.500
Like a <00:19.000>big-a <00:19.500>pizza <00:20.000>pie

1
00:00:20.500 --> 00:00:21.500
That's <00:00:21.000>amore
`
let vtt = vttpeg(input)
vtt.normalize()
console.log(vtt.text())
// When the moon hits your eye
// Like a big-a pizza pie
// That's amore
```

### Scenes & Stats
`scenes()` groups cues into scenes by looking for silent gaps (default: 2 seconds), and `stats()` gives you a quick summary of a file:
```js
let vtt = vttpeg(txt)
vtt.normalize()

let scenes = vtt.scenes({ minGap: 3 }) // => Cues[]
console.log(`${scenes.length} scenes`)

console.log(vtt.stats())
// {
//   cue_count: 412,
//   duration_seconds: 1284.5,
//   duration: '00:21:24',
//   shortest_cue_seconds: 0.4,
//   longest_cue_seconds: 6.2,
//   average_cue_seconds: 3.1,
//   ...
// }
```

### Reading pace
Adjust how long cues stay on screen, in seconds. `minDuration()` slows down cues that flash by too quickly (handy for slower readers), and `maxDuration()` reins in cues that hang around too long.

```js
let vtt = vttpeg(txt)

vtt.minDuration(2)   // every cue stays up for at least 2s
vtt.maxDuration(6)   // ...and no longer than 6s
```

`minDuration` only ever extends a cue's *end* time, and only into the gap before the next cue — it never overlaps the next subtitle. If a cue already butts up against the next one, there's no room to grow, so it's left unchanged (it'll just extend as far as it can, otherwise). `maxDuration` simply trims the end time, which always leaves a larger gap.

### CLI usage
accepts a file, directory, or glob pattern
```bash
npm install -g vttpeg

vttpeg --validate --shift=10 './subtitles/*.vtt'

vttpeg --normalize --lint ./mySubtitle.vtt
```

| flag | description |
|---|---|
| `--lint` | print any lint warnings for each file |
| `--validate` | report whether each file is valid |
| `--shift=<seconds>` | shift every timestamp (negative shifts earlier) |
| `--append=<suffix>` | suffix for the written file (default `.new`) |
| `--overwrite` | rewrite the file in place instead of appending a suffix |
| `--normalize` | cleanup possible issues in the file |
| `--interactive`, `-i` | review a diff and confirm each file before overwriting |

When a transformation is applied (e.g. `--shift`), the result is written to a new file with the `--append` suffix unless `--overwrite` is given:
```bash
vttpeg --shift=-5 --append=_shift './mySubtitle.vtt'  # writes mySubtitle_shift.vtt

vttpeg --shift=10 --overwrite './mySubtitle.vtt'      # rewrites the file in place
```

`.srt` files are accepted too. The result is always written as `.vtt` beside the original, so the `.srt` file itself is never changed:
```bash
vttpeg --normalize './mySubtitle.srt'              # writes mySubtitle.new.vtt
vttpeg --normalize --overwrite './mySubtitle.srt'  # writes mySubtitle.vtt
```

### Interactive mode
Got a whole directory of subtitles you'd like to clean up, but don't want to do it blindly? `--interactive` walks through the matched files one at a time. For each file it applies your transforms, prints a coloured diff of what would change, and waits for a `y`/`n` before overwriting it in place. Files that wouldn't change are skipped automatically.
```bash
vttpeg --normalize --interactive './subtitles/*.vtt'
```
```
./subtitles/ep01.vtt
  WEBVTT
  00:00:10.845 --> 00:00:17.845
  -<i>Hello there</i>
  +Hello there
  write these changes? (y/N) y
  ✓ saved
```
It works alongside the other transforms too — e.g. `vttpeg --shift=2 --normalize -i './subs/*.vtt'`. (Interactive always overwrites in place, so `--append`/`--overwrite` are ignored.)

---

### Info
subtitle formats other than VTT and SRT can be converted into VTT format with [ffmpeg](https://www.ffmpeg.org/):
```bash
ffmpeg -i "mySubtitle.ass" "output.vtt"
```

you can extract vtt subtitles from some video files (`mkv/mov/webm/etc`) with:
```bash
ffmpeg './myVideo.mkv' -map 0:s:0 'mySubtitle.vtt'
```



MIT
