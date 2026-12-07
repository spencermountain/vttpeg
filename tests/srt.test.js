// read SRT files directly - output is always vtt
import test from 'tape'
import vttpeg from '../src/index.js'

test('parses an srt file', (t) => {
  const srt = `1
00:00:01,000 --> 00:00:03,500
<i>Hello there.</i>

2
00:00:04,000 --> 00:00:06,000
- Tom & Jerry
- <b>Yes</b>
`
  const vtt = vttpeg(srt)
  t.equal(vtt.format, 'srt', 'detected as srt')
  t.deepEqual(vtt.json(), [
    { startTime: 1, endTime: 3.5, text: ['<i>Hello there.</i>'] },
    { startTime: 4, endTime: 6, text: ['- Tom & Jerry', '- <b>Yes</b>'] }
  ], 'cues parsed, counters dropped')
  t.equal(vtt.isValid(), true, 'is valid')
  t.equal(
    vtt.out(),
    `WEBVTT

00:00:01.000 --> 00:00:03.500
<i>Hello there.</i>

00:00:04.000 --> 00:00:06.000
- Tom &amp; Jerry
- <b>Yes</b>`,
    'written as vtt'
  )
  t.end()
})

test('vtt input reports its format', (t) => {
  t.equal(vttpeg('WEBVTT\n\n00:01.000 --> 00:02.000\nhi').format, 'vtt')
  t.end()
})

test('srt with windows line-endings and a byte-order-mark', (t) => {
  const srt = '﻿1\r\n00:00:01,000 --> 00:00:02,000\r\nfirst\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nsecond\r\n'
  t.deepEqual(vttpeg(srt).json().map((c) => c.text), [['first'], ['second']])
  t.end()
})

test('srt-only markup is removed', (t) => {
  const srt = `1
00:00:01,000 --> 00:00:02,000 X1:40 X2:600 Y1:20 Y2:50
{\\an8}Top <font color="#ff0000">red</font> line
{b}bold{/b}
`
  const vtt = vttpeg(srt)
  t.deepEqual(vtt.json(), [{ startTime: 1, endTime: 2, text: ['Top red line', '<b>bold</b>'] }])
  // and it survives a normalize
  t.equal(vtt.normalize().text(), 'Top red line\nbold')
  t.end()
})

test('a numeric cue is not mistaken for a counter', (t) => {
  const srt = `1
00:00:01,000 --> 00:00:02,000
4

2
00:00:03,000 --> 00:00:04,000
5
`
  t.deepEqual(vttpeg(srt).json().map((c) => c.text), [['4'], ['5']])
  t.end()
})

test('text after a blank line stays in its cue', (t) => {
  const srt = `1
00:00:01,000 --> 00:00:02,000
first para

second para

2
00:00:03,000 --> 00:00:04,000
next
`
  t.deepEqual(vttpeg(srt).json().map((c) => c.text), [['first para', 'second para'], ['next']])
  t.end()
})

test('srt cues with no blank line between them', (t) => {
  const srt = `1
00:00:01,000 --> 00:00:02,000
first
2
00:00:03,000 --> 00:00:04,000
second
`
  t.deepEqual(vttpeg(srt).json().map((c) => c.text), [['first'], ['second']])
  t.end()
})

test('short fractions are decimals', (t) => {
  const vtt = vttpeg('1\n00:00:10,5 --> 00:00:12,25\nhi\n')
  t.equal(vtt.json()[0].startTime, 10.5)
  t.equal(vtt.json()[0].endTime, 12.25)
  t.end()
})

test('cue tags survive a round-trip', (t) => {
  const txt = `WEBVTT

00:00:01.000 --> 00:00:02.000
<i>hi</i> &amp; <v Bob>yo</v> <c.loud>hey</c> <00:00:01.500>la

00:00:03.000 --> 00:00:04.000
I &lt;3 &lt;html&gt; and 1 &lt; 2`
  t.equal(vttpeg(txt).out(), txt, 'tags kept, loose brackets escaped')
  t.end()
})

test('normalize keeps a cue that opens with an override tag', (t) => {
  const vtt = vttpeg('WEBVTT\n\n00:01.000 --> 00:02.000\n{\\an8}Top line')
  t.equal(vtt.normalize().json().length, 1, 'not treated as json metadata')
  t.end()
})

test('lint flags an unparseable timestamp', (t) => {
  const vtt = vttpeg('WEBVTT\n\nbogus --> 00:02.000\nhi')
  t.equal(vtt.isValid(), false)
  t.end()
})
