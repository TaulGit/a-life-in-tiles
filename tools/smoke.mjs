// Standalone edition only. No automation of player identity, platform or live boards.
import {browser} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {phase,loadRun,score,ending} from '../src/life.js'
import {finals} from '../src/book.js'
const b=await browser()
const url=pathToFileURL(resolve('release/把一生拼成岛.html')).href
const messages=[]
mkdirSync('.work',{recursive:true})
async function check(width,height,flat){
 const page=await b.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce',isMobile:true})
 page.setDefaultTimeout(5800)
 if(flat)await page.addInitScript(()=>{const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:f.call(this,type,...args)}})
 page.on('pageerror',e=>messages.push(e.message))
 page.on('console',e=>{if(e.type()==='error'&&!flat)messages.push(e.text().slice(0,200))})
 const sel=a=>page.locator('[data-a="'+a+'"]:visible').first()
 const tap=a=>sel(a).tap()
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('island:standalone:v1')))
 const point=async loc=>{
  const {x,y,width,height}=await loc.boundingBox()
  return [x+width/2,y+height/2]
 }
 const screen=async tag=>page.screenshot({path:'.work/'+tag+'-'+width+'.jpg',quality:91})
 const act=async()=>{
  if(await page.locator('#veil:visible').count()){
   if(await sel('wish:0').count())return tap('wish:0')
   if(await sel('reply:0').count())return tap('reply:0')
   if(await page.locator('#paper .gold[data-a="close"]:visible').count())return page.locator('#paper .gold[data-a="close"]').tap()
   if(await sel('inspect').count())return false
   throw Error('unexpected modal '+(await page.locator('#paper').innerText()).slice(0,80))
  }
  if(!(await page.locator('.card:visible').count()))return page.waitForTimeout(280)
  const i=await page.locator('.card').evaluateAll(a=>Math.max(0,a.findIndex(el=>el.querySelector('.spark'))))
  if(!await page.locator('.card.picked').count())await tap('select:'+i)
  const best=await page.locator('.free').evaluateAll(nodes=>nodes.sort((a,b)=>Number(b.textContent)-Number(a.textContent))[0]?.dataset.a)
  if(best){
   const age=await page.locator('.age').innerText()
   const picked=await page.locator('.card.picked').count()
   await tap(best)
   if((await page.locator('.age').innerText())===age){
    console.log('same turn',age,picked,best,await page.locator('.card.picked').count(),await page.locator('#toast').innerText())
    throw Error('Missed tap '+best)
   }
  }
 }
 try{
  await page.goto(url)
  await page.evaluate(()=>localStorage.setItem('island:standalone:v1',JSON.stringify({saveVersion:1,normal:{seed:2567069032,daily:false,log:[]}})))
  await page.reload()
  await tap('start');await tap('wish:0')
  await page.waitForTimeout(400)
  assert.equal(await page.locator('body.flat').count(),Number(flat))
  // Tap, redraw, and the first drag with genuine pointer movement.
  await tap('redraw');await tap('undo')
  const [x,y]=await point(sel('select:0')),[u,v]=await point(sel('plot:11'))
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(u,v,{steps:9});await page.mouse.up()
  await page.waitForTimeout(150)
  assert.equal(loadRun((await read()).normal).tiles.length,1)
  await tap('select:0')
  const dest=await page.locator('.free.special').first().getAttribute('data-a')
  await tap(dest)
  const early=loadRun((await read()).normal)
  assert.equal(early.found[0],0)
  await page.reload();await tap('start')
  assert.match(await page.locator('.age').innerText(),/24/)
  await tap('right')
  await page.waitForTimeout(880)
  await tap('timeline')
  await tap('history:'+early.tiles[1].pos);await tap('close');await tap('close')
  await tap('guide');await tap('tab:1');await tap('tab:2');await tap('close')
  if(!flat){
   await tap('tour');await tap('zoomIn');await tap('clear')
   await page.touchscreen.tap(width/2,height/2);await tap('exitTour')
  }
  for(let j=0;j<115;j++)if(await act()===false)break
  const profile=await read()
  assert.equal(profile.normal,null)
  assert.equal(profile.album.length,1)
  const original=loadRun(profile.album[0])
  assert.equal(phase(original),'end')
  assert.ok((await page.locator('#paper').innerText()).includes(finals[ending(original)][0]))
  await screen('end')
  await tap('inspect')
  await page.locator('#seek').evaluate(el=>{el.value=12;el.dispatchEvent(new Event('input',{bubbles:true}))})
  assert.match(await page.locator('.age').innerText(),/54/)
  await tap('branch');await tap('fork:3')
  await tap('wish:1')
  assert.equal(loadRun((await read()).normal).tiles.length,18)
  for(let j=0;j<55;j++)if(await act()===false)break
  const edited=await read()
  assert.equal(edited.album.length,2)
  assert.deepEqual(edited.album[1],profile.album[0])
  assert.match(await page.locator('#paper').innerText(),/72 岁的岔路/)
  assert.doesNotMatch(await page.locator('#paper').innerText(),/岔路 · 0 次/)
  await screen('branch')
  await tap('home');await tap('daily');await tap('goDaily')
  await tap('wish:2');await tap('select:1');await tap('plot:13')
  assert.equal(loadRun((await read()).daily).tiles.length,1)
  console.log(width+'x'+height,flat?'2D':'WebGL',score(original),finals[ending(original)][0],'replay / branch / daily OK')
 }catch(e){await screen('error');console.log('ERROR',messages,await page.locator('body').innerText().then(t=>t.slice(0,450)));throw e}
 finally{await page.close()}
}
try{
 const args=process.argv.slice(2)
 if(!args.length||args.includes('webgl'))await check(390,844,false)
 if(!args.length||args.includes('flat'))await check(320,568,true)
 assert.deepEqual(messages,[])
}finally{await b.close()}
