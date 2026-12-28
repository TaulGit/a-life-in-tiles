import test from 'node:test'
import assert from 'node:assert/strict'
import {vault,fresh} from '../src/save.js'
import {dateKey} from '../src/life.js'
import {play} from '../tools/pilot.mjs'
globalThis.OFFLINE=false
const error=code=>Object.assign(Error(code),{code})
function fixture(get=async()=>({value:null,version:0,source:'cloud'})){
 const messages=[],events={},writes=[],submit=[]
 const sdk={context:{user:{id:1}},on:(k,fn)=>{events[k]=fn;return ()=>{}},storage:{get,set:async x=>{writes.push(x);return {ok:true,version:1}}},leaderboard:{
  submit:async v=>{submit.push(v);if(submit.length===1)throw error('PERMISSION_DENIED');return {targets:[{effect:'NO_CHANGE'}],replayUntil:123,reuseAfter:456}},
  getTop:async()=>({projection:{status:'DELAYED'},items:[]}),
  getMyValue:async()=>({valueState:'AVAILABLE',member:{value:1530},projection:{status:'PENDING'}})
 }}
 globalThis.GameSDK={init:async()=>sdk,isPlatformSDKError:e=>!!e?.code}
 const v=vault(m=>messages.push(m),m=>messages.push(m))
 return {v,sdk,messages,writes,events,submit}
}
test('No blind writes on failed read, pending mirror, unknown save version or missing data',async()=>{
 for(const read of [async()=>{throw error('STORAGE_READ_UNAVAILABLE')},async()=>({source:'local',value:null,version:0}),async()=>({value:{saveVersion:7}}),async()=>({version:0})]){
  const {v,writes}=fixture(read)
  const profile=await v.boot()
  v.save(profile,null,true);await v.flush()
  assert.equal(writes.length,0)
 }
})
test('A cloud response after the deadline cannot relabel or overwrite a temporary session',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const read=Promise.withResolvers()
 const {v,writes}=fixture(()=>read.promise)
 const pending=v.boot()
 await Promise.resolve()
 t.mock.timers.tick(7501)
 const tmp=await pending
 assert.match(v.status,/本局有效/)
 read.resolve({source:'cloud',value:{...fresh(),best:900},version:1})
 await new Promise(resolve=>setImmediate(resolve))
 assert.match(v.status,/本局有效/)
 v.save(tmp,null,true);await v.flush()
 assert.equal(writes.length,0)
})
test('Coalesced cloud writes stay in user scope; identity switch cancels pending data',async()=>{
 const {v,writes,sdk,events}=fixture()
 const data=await v.boot()
 const s=play(71)
 for(let i=0;i<25;i++){data.played=i;v.save(data,s)}
 await v.flush()
 assert.equal(writes.length,1)
 assert.equal(writes[0].scope,'user');assert.equal(writes[0].value.played,24)
 assert.ok(writes[0].saveMeta.progress.includes('90'))
 v.save(data,s);sdk.context.user={id:3};events['context.update']()
 await v.flush();assert.equal(writes.length,1)
})
test('A pending save is not confirmed. Rate limiting does not loop or erase play state.',async()=>{
 const {v,sdk}=fixture();await v.boot()
 sdk.storage.set=async()=>({ok:true,outcome:'pending'})
 v.save(fresh(),blankGame());await v.flush();assert.equal(v.status,'等待上传')
 let n=0
 sdk.storage.set=async()=>{n++;throw error('STORAGE_RATE_LIMITED')}
 v.save(fresh(),blankGame());await v.flush()
 assert.equal(n,1);assert.ok(v.status.includes('频繁'))
 function blankGame(){return {daily:false,tiles:[]}}
})
test('User-triggered retry preserves one id; max NO_CHANGE and delayed projection never resubmit',async()=>{
 const {v,submit}=fixture();await v.boot()
 const t=v.result(play(dateKey()))
 assert.match(await v.submit(t),/重试/);t.wait=0
 assert.match(await v.submit(t),/保留/);await v.submit(t)
 assert.equal(submit.length,2);assert.deepEqual(submit[0],submit[1])
 assert.equal(t.replayUntil,123);assert.equal(t.reuseAfter,456)
 const page=await v.ranking()
 assert.match(page.note,/计算中/);assert.ok(page.hint.includes('更新中'))
})
test('Expired and unknown submissions stop, pending materialization is read-only',async()=>{
 for(const c of ['LEADERBOARD_SESSION_DEADLINE_EXPIRED','timeout','LEADERBOARD_MATERIALIZATION_PENDING']){
  const {v,sdk}=fixture();await v.boot()
  let n=0
  sdk.leaderboard.submit=async()=>{n++;throw error(c)}
  const t=v.result(play(dateKey()))
  await v.submit(t);await v.submit(t);assert.equal(n,1)
  assert.ok(t.done)
 }
})
test('Reopening the result while a score is pending or after midnight never sends a second request',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-28T15:59:59Z')})
 const {v,sdk}=fixture();await v.boot()
 const first=v.result(play(dateKey())),late=v.result(play(dateKey()))
 const ack=Promise.withResolvers()
 let calls=0
 sdk.leaderboard.submit=()=>{calls++;return ack.promise}
 const one=v.submit(first),two=v.submit(first)
 assert.equal(calls,1)
 ack.resolve({targets:[{effect:'NO_CHANGE'}]})
 await Promise.all([one,two])
 t.mock.timers.tick(1200)
 assert.match(await v.submit(late),/已跨日/)
 assert.equal(calls,1)
})
