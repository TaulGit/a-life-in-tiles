import {cues as settings} from './cues.js'
const music=new Audio(OFFLINE?TRACK:new URL('assets/shore.mp3',document.currentScript?.src||document.baseURI).href)
music.loop=true;music.volume=.34;music.preload='none'
let active=true,ready=false,ctx
export function volume(on){
 active=on
 if(!active||document.hidden)music.pause()
 else if(ready)music.play().catch(()=>{})
}
export function unlock(){
 if(!active)return
 if(!ready||music.paused){ready=true;volume(true)}
 try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
}
// Brief physical UI cues. The soundtrack is the recorded instrumental in assets.
export function fx(which='tap'){
 if(!active||!ctx||document.hidden)return
 const [start,end,duration,gain]=settings[which]||settings.tap
 const now=ctx.currentTime
 const source=ctx.createOscillator(),vol=ctx.createGain()
 source.type=which==='stamp'?'triangle':'sine'
 source.frequency.setValueAtTime(start,now)
 source.frequency.exponentialRampToValueAtTime(end,now+duration*.71)
 vol.gain.setValueAtTime(.0001,now)
 vol.gain.exponentialRampToValueAtTime(gain,now+.009)
 vol.gain.exponentialRampToValueAtTime(.0001,now+duration)
 source.connect(vol).connect(ctx.destination);source.start(now);source.stop(now+duration)
}
document.addEventListener('visibilitychange',()=>volume(active))
