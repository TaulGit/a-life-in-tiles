// Mix the game's music with the same short input effects at the recorded taps.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import {cues} from '../src/cues.js'
const f=ffmpeg.path
const command=(...args)=>execFileSync(f,['-loglevel','error','-y',...args],{windowsHide:true})
const portrait=process.argv.includes('--portrait')
const name=portrait?'portrait':'trailer'
const src='.work/'+name
if(!existsSync(src+'.json'))execFileSync(process.execPath,['tools/capture.mjs',...(portrait?['--portrait']:[])],{stdio:'inherit',windowsHide:true})
const {frames,sounds}=JSON.parse(readFileSync(src+'.json','utf8'))
const rate=44100,duration=frames/30
const pcm=new Float32Array(Math.ceil(rate*duration))
for(let [at,cue] of sounds){
 if(!cues[cue])throw Error(cue)
 const [start,end,dur,gain]=cues[cue]
 let angle=0
 for(let i=0;i<dur*rate;i++){
  const t=i/rate
  const hz=start*(end/start)**Math.min(1,t/dur/.71)
  const env=t<.009?t/.009:Math.exp(-(t-.009)*6/(dur-.009))
  const n=Math.floor(at*rate)+i
  angle+=2*Math.PI*hz/rate
  if(n<pcm.length)pcm[n]+=Math.sin(angle)*env*gain
 }
}
writeFileSync(src+'.f32',new Uint8Array(pcm.buffer))
const out='media/'+name+'.mp4'
command('-i',src+'.mp4','-ss','8.6','-i','assets/shore.mp3','-f','f32le','-ar','44100','-ac','1','-i',src+'.f32',
 '-filter_complex','[1:a]volume=0.8[bed];[2:a]aformat=channel_layouts=stereo,volume=1.75[cue];[bed][cue]amix=inputs=2:duration=shortest,volume=3.5,afade=t=in:d=0.25,afade=t=out:st='+(duration-.88).toFixed(3)+':d=0.88[s]',
 '-map','0:v','-map','[s]','-codec:v','copy','-codec:a','aac','-b:a','160k','-movflags','+faststart','-t',String(duration),out)
console.log(out,frames,'frames /',duration,'seconds')
