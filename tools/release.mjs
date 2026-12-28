import {execFileSync,spawnSync} from 'node:child_process'
import {writeFileSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
const cfg=JSON.parse(readFileSync('star-letter.json','utf8'))
const files=['trailer.mp4','01.jpg','02.jpg','03.jpg','04.jpg','05.jpg','06.jpg','07.jpg']
const file=f=>'media/'+f
const digest=b=>createHash('sha256').update(b).digest('hex')
const opt={windowsHide:true,timeout:130000,maxBuffer:64*1024*1024}
const type=i=>i===0?'video':'image'
function cli(...args){
 const out=spawnSync('star-letter',args.map(String),{...opt,encoding:'utf8'})
 let result
 try{result=JSON.parse(out.stdout.trim())}catch{throw Error('CLI error '+(out.error?.message||out.stderr?.slice(0,220)))}
 if(!result.ok)throw Error(result.code+' '+(result.message||result.hint||''))
 return result.data
}
function details(){
 const d=cli('game','detail',cfg.gameId)
 assert.equal(d.title,cfg.title)
 return d
}
function get(url){
 assert.equal(new URL(url).protocol,'https:')
 return execFileSync('curl',['-fsSL','--retry','2','--max-time','50',url],opt)
}
function match(path,url){
 const buf=get(url)
 assert.equal(digest(readFileSync(path)),digest(buf),path+' differs')
 return buf.length
}
async function image(path,w,h){
 const meta=await sharp(path).metadata()
 assert.equal(meta.width,w);assert.equal(meta.height,h)
 assert.equal(meta.format,path.endsWith('.png')?'png':'jpeg')
 assert.ok(statSync(path).size<5e6)
}
function clip(path,w,h){
 const out=spawnSync(ffmpeg.path,['-hide_banner','-nostats','-xerror','-i',path,'-af','volumedetect','-f','null','-','-progress','pipe:1'],{...opt,encoding:'utf8'})
 assert.equal(out.status,0,out.stderr?.slice(-400))
 assert.match(out.stderr,new RegExp('Video: h264.*yuv420p.*'+w+'x'+h+'.*30 fps'))
 assert.match(out.stderr,/Audio: aac/)
 const frames=Number([...out.stdout.matchAll(/frame=(\d+)/g)].at(-1)[1])
 const time=Number([...out.stdout.matchAll(/out_time_us=(\d+)/g)].at(-1)[1])/1e6
 const volume=Number(out.stderr.match(/mean_volume: ([-.\d]+)/)[1])
 const peak=Number(out.stderr.match(/max_volume: ([-.\d]+)/)[1])
 const bytes=statSync(path).size
 console.log(path,{frames,time,bytes,volume,peak})
 assert.ok(volume>-43&&volume<-7&&peak<0)
 assert.ok(bytes<100000000&&frames>600&&time<60&&Math.abs(time-frames/30)<.075)
}
async function local(){
 assert.equal(cfg.screen,2)
 await image(cfg.cover,1600,900);await image(cfg.entryIcon,768,768)
 for(const f of files.slice(1))await image(file(f),1024,556)
 clip('media/trailer.mp4',1024,556)
 clip('media/portrait.mp4',810,1440)
 assert.ok(files.length<=8)
 console.log('Cover, icon, seven screenshots, two gameplay videos passed.')
}
async function upload(){
 await local()
 const d=details()
 const saved=d.promoMedia||[]
 if(saved.length){
  assert.equal(saved.length,cfg.promoMedia.length,'Protect existing store media')
  for(const [i,m] of saved.entries())assert.equal(m.url,cfg.promoMedia[i].url)
 }
 for(const [i,f] of files.entries()){
  if(cfg.promoMedia[i]){
   assert.equal(type(i),cfg.promoMedia[i].type)
   match(file(f),cfg.promoMedia[i].url)
   continue
  }
  const res=cli('upload',file(f))
  assert.ok(res.cdnUrl?.startsWith('https://'))
  cfg.promoMedia.push({type:type(i),url:res.cdnUrl})
  writeFileSync('star-letter.json',JSON.stringify(cfg,null,2)+'\n')
  console.log('Uploaded',f)
 }
}
async function verify(){
 const d=details()
 assert.equal(d.gameId,cfg.gameId)
 assert.equal(d.displayStatus,'draft');assert.ok(!d.liveVersionId&&!d.firstPublishTime)
 for(const k of ['summary','description','controls','priceType','visibility','screen','gameType'])assert.equal(d[k],cfg[k],k)
 for(const k of ['tags','gameCategory'])assert.deepEqual([...d[k]].sort(),[...cfg[k]].sort(),k)
 assert.deepEqual(d.activities.map(x=>x.activityId),cfg.activityIds)
 const activity=cli('activity','detail',cfg.activityIds[0])
 const cap=d.capabilityDeclaration.capabilities
 assert.ok(cap.storage.enabled&&cap.leaderboard.enabled)
 assert.deepEqual(cap.leaderboard.boards,['daily_island'])
 const board=cli('leaderboard','board','get','daily_island','--gameId',cfg.gameId)
 assert.equal(board.preview,true);assert.equal(board.reducer,'MAX');assert.deepEqual(board.selectedViewCodes,['daily'])
 assert.equal(d.promoMedia.length,files.length)
 const media=[]
 for(const [i,m] of d.promoMedia.entries()){
  assert.equal(m.type,type(i));assert.equal(m.url,cfg.promoMedia[i].url)
  media.push([files[i],m.type,match(file(files[i]),m.url)])
 }
 match(cfg.cover,d.cover)
 const url=new URL(d.entryIcon.startsWith('http')?d.entryIcon:'/'+d.entryIcon,d.cover)
 const icon=await sharp(get(url.href)).metadata()
 assert.ok(icon.width===480&&icon.height===480&&icon.format==='png')
 const root=new URL('.',d.gameFile)
 const runtime={}
 for(const f of readdirSync('dist',{recursive:true})){
  const posix=f.replaceAll('\\','/')
  if(!statSync('dist/'+f).isFile())continue
  runtime[posix]=match('dist/'+f,posix==='index.html'?d.gameFile:new URL(posix,root).href)
 }
 console.log(JSON.stringify({gameId:d.gameId,status:d.displayStatus,live:d.liveVersionId,title:d.title,
   activity:activity.name,activityStatus:activity.activityStatus,board:board.boardCode,media,icon:[icon.width,icon.height],runtime,
   assets:Array.isArray(d.assets)?d.assets.length:Object.keys(d.assets||{}).length
 },null,2))
}
const mode=process.argv[2]
if(mode==='upload')await upload()
else if(mode==='verify')await verify()
else if(mode==='check')await local()
else throw Error('check | upload | verify')
