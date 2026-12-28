// Film only the offline build, using public controls and real, replayable saves.
// Each cut begins with a prefix of the same completed legal run. No debug UI in dist.
import {browser} from './browser.mjs'
import {play} from './pilot.mjs'
import {imprint,run} from '../src/life.js'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
const portrait=process.argv.includes('--portrait')
const stills=process.argv.includes('--stills')
const name=portrait?'portrait':'trailer'
const picture=portrait?{width:405,height:720}:{width:1024,height:556}
const dpr=portrait?2:1
const url=pathToFileURL(resolve('release/把一生拼成岛.html')).href
const b=await browser()
const page=await b.newPage({viewport:picture,deviceScaleFactor:dpr,reducedMotion:'reduce'})
const errors=[],sounds=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
mkdirSync('.work',{recursive:true});mkdirSync('media',{recursive:true})
let frames=0,now=0,ff
const run28=play(28,'mixed',false)
assert.deepEqual(run28.log.slice(0,3),[76,7,2])
const f=ffmpeg.path
if(!stills){
 ff=spawn(f,['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','4','-preset','fast','-crf','17','-pix_fmt','yuv420p','.work/'+name+'.mp4'],{windowsHide:true,stdio:['pipe','inherit','inherit']})
}
const exit=ff&&once(ff,'exit')
async function step(ms){
 // Tick JS and CSS by video time, independent of the rendering machine's speed.
 await page.clock.runFor(ms)
 await page.evaluate(()=>{
  const t=performance.now()
  window.anim??=new WeakMap()
  for(const a of document.getAnimations()){
   if(!window.anim.has(a)){
    window.anim.set(a,t);a.pause()
   }
   a.currentTime=t-window.anim.get(a)
  }
  const ring=document.querySelector('#mark')
  if(ring){
   const t1=(t-Number(ring.dataset.from))/450
   if(t1>=1)ring.remove()
   else{
    ring.style.opacity=1-t1
    ring.style.transform='translate(-50%,-50%) scale('+(.28+t1*1.4)+')'
   }
  }
 })
}
async function take(ms){
 let n=Math.round(ms*.03)
 if(stills){
  await step(40);await step(Math.max(ms-40,1));return
 }
 for(let j=0;j<n;j++){
  const tick=Math.round((frames+1)*1000/30)
  await step(tick-now);now=tick
  const jpg=await page.screenshot({type:'jpeg',quality:93})
  if(!ff.stdin.write(jpg))await once(ff.stdin,'drain')
  frames++
 }
}
async function snap(n){
 if(portrait)return
 const jpg=await page.screenshot({type:'jpeg',quality:95})
 writeFileSync('media/0'+n+'.jpg',jpg)
}
async function tap(key,ring=true,sound='tap'){
 const xy=await page.evaluate(key=>{
  const btn=[...document.querySelectorAll('button')].find(e=>e.dataset.a===key&&e.offsetWidth&&!e.disabled)
  if(!btn)throw Error(key+' button missing')
  if(btn.closest('#paper'))btn.scrollIntoView({block:'nearest'})
  const r=btn.getBoundingClientRect()
  return [r.left+r.width/2,r.top+r.height/2]
 },key)
 const target=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.a,xy)
 assert.equal(target,key,'input '+key+' should be unobstructed')
 await page.mouse.click(...xy)
 if(ring&&!stills){
  sounds.push([frames/30,sound])
  await page.evaluate(([x,y])=>{
   document.getElementById('mark')?.remove()
   const el=document.createElement('div');el.id='mark';el.dataset.from=performance.now()
   el.style.cssText='position:absolute;pointer-events:none;z-index:70;width:42px;height:42px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 3px #ffd16a;left:'+x+'px;top:'+y+'px'
   document.body.append(el)
  },xy)
 }
}
async function cut(index){
 const life=imprint(run(28,false,run28.log.slice(0,index)))
 await page.evaluate(game=>localStorage.setItem('island:standalone:v1',JSON.stringify({saveVersion:1,normal:game,sound:false})),life)
 await page.reload({waitUntil:'load'})
 await step(34)
 await tap('start',false)
 await step(34);await step(350)
 await page.mouse.move(3,3)
 console.log(name,frames,'log',index,'age',18+run(28,false,life.log).tiles.length*3)
}
async function choose(i){
 const a=run28.log[i]
 assert.ok(a<75)
 await tap('select:'+Math.floor(a/25))
}
async function lay(i){
 const t=run28.tiles.find(t=>t.index===i)
 await tap('plot:'+t.pos,true,t.combos.length?'pair':'pop')
 await page.mouse.move(2,2)
}
try{
 const epoch=Date.parse('2026-12-25T04:00:00Z')
 await page.clock.install({time:epoch})
 await page.clock.pauseAt(epoch+1400)
 await page.goto(url)
 await step(20)
 await take(1300)
 await cut(0);await take(1350);await tap('wish:0');await take(650)
 await choose(1);await take(550);await lay(1);await take(750)
 await choose(2);await take(900);await snap(2)
 await lay(2);await take(1050)
 await cut(10);await choose(10);await take(800);await snap(1)
 await lay(10);await take(800);await tap('right',true,'turn');await take(1050)
 await cut(12);await take(1700);await snap(3);await tap('reply:1',true,'stamp');await take(1250)
 await cut(19);await choose(19);await take(800);await snap(4)
 await lay(19);await take(750)
 await cut(22);await tap('tour');await step(50);if(!portrait)await tap('zoomIn',false);await tap('clear',false)
 await take(850);await snap(5);await take(1250)
 await cut(23);await layAfterSelect(23);await take(690)
 await cut(29);await choose(29);await take(1000);await snap(6)
 await lay(29);await take(900)
 await cut(31);await layAfterSelect(31);await take(1260)
 assert.equal(await page.locator('#paper h2').textContent(),'造梦群岛主')
 await take(1860);await tap('inspect');await take(900);await snap(7)
 await tap('tour');await step(50);await tap('clear',false);await take(2050)
 assert.deepEqual(errors,[])
 if(ff){
  ff.stdin.end()
  const [code]=await exit;assert.equal(code,0)
  writeFileSync('.work/'+name+'.json',JSON.stringify({frames,sounds}))
  console.log(name,frames,'frames',frames/30,'seconds')
 }
}finally{
 await b.close()
 if(ff&&!ff.stdin.writableEnded)ff.stdin.end()
}
async function layAfterSelect(i){await choose(i);await take(530);await lay(i)}
