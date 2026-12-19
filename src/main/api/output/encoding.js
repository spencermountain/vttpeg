//https://developer.mozilla.org/en-US/docs/Web/API/WebVTT_API/Web_Video_Text_Tracks_Format#cue_payload

// the tags WebVTT allows in cue text, eg <i> </v> <c.loud> <v Bob> <lang en> - and karaoke timestamps <00:01.000>
const isTag = /<\/?(?:c|i|b|u|v|lang|ruby|rt)(?:[.\s][^<>]*)?>|<(?:\d+:)?\d{2}:\d{2}\.\d{3}>/g

// WebVTT cue text only requires escaping these three characters -
// quotes and apostrophes are intentionally left as-is
const escape = function (txt) {
  return txt
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// escape the text, but write real cue tags back out as tags
const encode = function (txt) {
  let out = ''
  let last = 0
  for (const m of txt.matchAll(isTag)) {
    out += escape(txt.slice(last, m.index)) + m[0]
    last = m.index + m[0].length
  }
  return out + escape(txt.slice(last))
}

export default encode
