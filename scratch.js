import vttpeg from './src/main/index.js'
import fs from 'fs'
import path from 'path'

const inputFile = '/Users/spencer/Desktop/10.Things.I.Hate.About.You.1999.vtt'
let txt = fs.readFileSync(inputFile, 'utf8')
const vtt = vttpeg(txt)
// vtt.normalize()
// vtt.lint({ verbose: true })
// let scenes = vtt.scenes()
// console.log(vtt.json())
// console.log(vtt.out())
// console.log(vtt.stats())
console.log(vtt.text())
console.log(vtt.dialogue())
