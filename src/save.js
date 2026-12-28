import {age,dateKey,loadRun,phase,score} from './life.js'
const key='save:island'
const boardCode='daily_island'
const app=()=>globalThis.GameSDK
export const fresh=()=>({saveVersion:1,normal:null,daily:null,album:[],ends:[],combos:[],best:0,sound:true,played:0})
export function restore(data){
 if(data===null)return fresh()
 // Missing or future versions must never be treated as an empty cloud slot.
 if(!data||data.saveVersion!==1)throw Error('存档版本不兼容')
 const v={...fresh(),...data}
 for(const a of [v.normal,v.daily])if(a)loadRun(a)
 if(!Array.isArray(v.album)||v.album.length>64)throw Error('相册损坏')
 for(const a of v.album)if(phase(loadRun(a))!=='end')throw Error('缺失结局')
 for(const a of [v.ends,v.combos])if(!Array.isArray(a)||a.some(i=>!Number.isInteger(i)||i<0||i>15))throw Error('图鉴损坏')
 if(!Number.isSafeInteger(v.played)||v.played<0)throw Error('时间损坏')
 return v
}
const code=e=>app()?.isPlatformSDKError?.(e)?e.code:'OTHER'
const messages={
 STORAGE_REQUIRE_LOGIN:'登录后才能云存档',
 STORAGE_WRITE_LOCK_HELD:'另一设备正在存档',
 STORAGE_WRITE_GENERATION_STALE:'此存档已在别处更新',
 STORAGE_CONFLICT:'存档有变化，请重新进入',
 STORAGE_VALUE_TOO_LARGE:'存档过大',
 STORAGE_QUOTA_EXCEEDED:'云空间已满',
 STORAGE_READ_UNAVAILABLE:'暂时读不到云存档',
 STORAGE_RATE_LIMITED:'保存太频繁，请稍候',
 PERMISSION_DENIED:'暂未授权',
 CAPABILITY_UNAVAILABLE:'平台暂不可用'
}
export function vault(status,notice){
 let sdk,readable=false,loaded=false,writer=false,dirty=null,timer,previous=0,off
 let text='读取存档中',offlineStore=null,owner,revoked=false
 const set=t=>{text=t;status(t)}
 const same=()=>!revoked&&sdk?.context.user?.id===owner
 const profile=async()=>{
  if(OFFLINE){
   offlineStore=await import('./standalone.js')
   return restore(offlineStore.read())
  }
  sdk=await app().init()
  if(revoked)throw Error('初始化超时')
  owner=sdk.context.user?.id
  off=sdk.on('context.update',()=>{
   if(!same()){
    revoked=true;readable=false;dirty=null;set('身份已变更')
    notice('账号发生变化，已暂停同步。请重新打开游戏。')
   }
  })
  if(!owner)return fresh()
  const {value,source,version}=await sdk.storage.get({key,scope:'user'})
  if(!same()||source==='local'||(value===null&&version!==0))throw Error('读档状态未确认')
  return restore(value)
 }
 async function boot(){
  let timerId
  try{
   const data=await Promise.race([profile(),new Promise((_,reject)=>{timerId=setTimeout(()=>reject(Error('timeout')),7500)})])
   // Only the winning read can activate persistence or change the session label.
   if(!same())throw Error('身份已变更')
   loaded=true
   readable=OFFLINE||!!owner
   set(OFFLINE?'本机存档':owner?'云存档已连接':'访客 · 本局有效')
   return data
  }catch(e){
   revoked=true;readable=false;off?.();off=null
   set((messages[code(e)]||'未读取存档')+' · 本局有效')
   return fresh()
  }finally{clearTimeout(timerId)}
 }
 async function flush(){
  clearTimeout(timer)
  if(!readable||!loaded||writer||!dirty||!same())return
  const {value,saveMeta}=dirty
  dirty=null;writer=true;previous=Date.now()
  try{
   if(OFFLINE){offlineStore.write(value);set('已存本机');return}
   const r=await sdk.storage.set({key,value,scope:'user',saveMeta})
   if(!same())return
   if(r.outcome==='superseded'){
    readable=false;dirty=null;set('另一设备已接管')
   }else if(r.outcome==='pending')set('等待上传')
   else if(r.ok)set('已存云端')
   else throw Error('write failed')
  }catch(e){
   if(!same())return
   const c=code(e)
   if(['STORAGE_WRITE_LOCK_HELD','STORAGE_WRITE_GENERATION_STALE','STORAGE_CONFLICT','STORAGE_REQUIRE_LOGIN'].includes(c))readable=false
   const message=messages[c]||'保存失败'
   set(message);notice(message+'，本局可以继续')
  }finally{
   writer=false
   if(dirty&&readable)queue()
  }
 }
 function queue(){
  clearTimeout(timer)
  timer=setTimeout(flush,Math.max(170,previous+1150-Date.now()))
 }
 function save(data,s,force=false){
  if(!readable||!loaded||!same())return
  dirty={value:JSON.parse(JSON.stringify(data)),saveMeta:{
    label:s?.daily?'每日同岛':'把一生拼成岛',
    progress:s?age(s)+' 岁 · '+s.tiles.length+'/24':data.ends.length+' 种结局',
    gameVersion:'1.0.0',playedTime:Math.round(data.played)
  }}
  set('保存中')
  if(OFFLINE||force&&Date.now()-previous>=1150)flush()
  else queue()
 }
 const canRank=()=>!!(sdk?.leaderboard&&owner&&same()&&loaded)
 async function ranking(){
  if(!canRank())return {note:'请在神游内登录并使用已开启的排行榜。'}
  try{
   const sel={boardCode,viewCode:'daily',window:'CURRENT'}
   const page=await sdk.leaderboard.getTop({...sel,boardKind:'PLAYER_VALUE',limit:10})
   if(!same())return {note:'账号已切换'}
   const mine=await sdk.leaderboard.getMyValue(sel)
   if(!same())return {note:'账号已切换'}
   let note='本期还未提交'
   if(mine.valueState==='AVAILABLE'){
    const rank=mine.projection?.value?.rank
    note='我的最高分 '+mine.member.value+' · '+(mine.projection?.status==='PENDING'?'排名计算中':rank==null?'未进入展示范围':'第 '+rank+' 名')
   }else if(mine.valueState==='DETAIL_EXPIRED')note='成绩已过展示期'
   const state=page.projection.status
   return {note,items:state==='READY'?page.items:[],hint:state==='DELAYED'?'榜单更新中，请稍后查看':state==='EMPTY'?'今天还没有人上榜':''}
  }catch(e){return {note:messages[code(e)]||'暂时无法查看，稍后再来吧'}}
 }
 function result(s){
  const bytes=crypto.getRandomValues(new Uint32Array(3))
  return {id:'island_'+Array.from(bytes,n=>n.toString(36)).join('_'),day:s.seed,payload:{type:'numeric',value:score(s)},attempts:0,until:Date.now()+180000,done:false,sending:false,wait:0}
 }
 async function submit(ticket){
  if(!canRank())return '请在神游中登录后提交'
  if(ticket.done)return ticket.note
  if(ticket.sending)return '提交中…'
  const finish=note=>{ticket.done=true;ticket.note=note;return note}
  if(ticket.day!==dateKey())return finish('已跨日，本局只保留相册记录')
  if(ticket.wait>Date.now())return '请稍等再试'
  if(Date.now()>ticket.until||ticket.attempts>=3)return finish('本局已过提交时限')
  ticket.attempts++;ticket.sending=true
  try{
   const res=await sdk.leaderboard.submit({boardCode,submissionId:ticket.id,payload:ticket.payload})
   if(!same())return finish('账号已切换')
   ticket.replayUntil=res.replayUntil;ticket.reuseAfter=res.reuseAfter
   return finish(res.targets?.[0]?.effect==='NO_CHANGE'?'已处理，保留今日最高分':'已提交，名次以榜单为准')
  }catch(e){
   const c=code(e)
   if(c==='LEADERBOARD_MATERIALIZATION_PENDING')return finish('成绩已记录，榜单更新中')
   if(['PERMISSION_DENIED','CAPABILITY_UNAVAILABLE'].includes(c)&&ticket.attempts<3){
    ticket.wait=Date.now()+Math.max(1000,Number(e.retryAfterMs)||0)
    return messages[c]+'，稍后可重试'
   }
   return finish('本次未确认提交，可查看榜单或再玩一局')
  }finally{
   ticket.sending=false
  }
 }
 return {boot,save,flush,canRank,ranking,submit,result,get status(){return text},close(){off?.()}}
}
