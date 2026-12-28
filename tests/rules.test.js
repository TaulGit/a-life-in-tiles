import test from 'node:test'
import assert from 'node:assert/strict'
import {blank,move,run,phase,openCells,edges,preview,hand,imprint,loadRun,branch,age,progress,wishSet,rewind,ending,score,dateKey} from '../src/life.js'
import {cards,partners,pairs,letters,correspondence,routeFor,lastLetter,finals,wishes} from '../src/book.js'
import {play} from '../tools/pilot.mjs'
import {restore,fresh} from '../src/save.js'

test('No gaps or row wrapping, only state-appropriate actions and legal draws',()=>{
 const s=blank(33)
 assert.deepEqual(openCells(s),[7,11,13,17])
 assert.ok(!edges[4].includes(5))
 assert.throws(()=>move(s,7))
 move(s,76)
 assert.throws(()=>move(s,0))
 move(s,75);move(s,75);assert.throws(()=>move(s,75))
 assert.throws(()=>move(s,12));assert.throws(()=>move(s,2.5))
})
test('Every illustration has two distinct combinations. Either order works; one combination cannot farm two copies at once.',()=>{
 for(const {id,a,b} of pairs){
  assert.notEqual(cards[a].suit,cards[b].suit)
  assert.equal(partners[a].length,2)
  assert.ok(partners[a].includes(b)&&partners[b].includes(a))
  for(const [c,d] of [[a,b],[b,a]]){
   const s=blank(88);s.board[6]=s.board[8]=c
   const t=preview(s,d,7)
   assert.deepEqual(t.combos,[id]);assert.equal(t.gain[c>>2],2)
   s.board[8]=partners[d].find(p=>p!==c)
   assert.equal(preview(s,d,7).combos.length,2)
  }
 }
})
test('All three opening memories get a partner in the following hand; all letter routes react to prior answers',()=>{
 let people=new Set()
 for(let j=0;j<3;j++){
  const s=run(17,false,[76,7+j*25])
  assert.ok(hand(s).some(c=>partners[s.tiles[0].card].includes(c)))
  people.add(routeFor(s))
  for(let k=0;k<4;k++){
   const m=correspondence(s,k)
   assert.ok(m.title&&m.who)
   for(let r=0;r<2;r++)assert.deepEqual(m.options[r].slice(3),letters[k].options[r].slice(3))
   if(k)assert.notEqual(m.body({...s,replies:[0,0,0]}),m.body({...s,replies:[1,1,1]}))
  }
  assert.ok(lastLetter({...s,replies:[0,0,0,1]}))
 }
 assert.equal(people.size,3)
})
test('Untrusted or future records cannot turn into a blank profile; optional fields migrate',()=>{
 assert.throws(()=>restore({saveVersion:2}))
 assert.throws(()=>restore({saveVersion:1,normal:{seed:4,log:[3]}}))
 assert.throws(()=>restore({saveVersion:1,normal:{seed:4,log:new Array(41).fill(1)}}))
 assert.throws(()=>restore({saveVersion:1,album:[imprint(blank(88))]}))
 assert.equal(restore({saveVersion:1}).best,0)
 assert.deepEqual(restore(null),fresh())
})
test('Daily deck resets at China midnight and depends only on date, turn and redraw',()=>{
 assert.equal(dateKey(Date.parse('2026-12-31T15:59:59Z')),20261231)
 assert.equal(dateKey(Date.parse('2026-12-31T16:00:00Z')),20270101)
 const a=run(20261228,true,[76,11]),b=run(20261228,true,[77,25+7])
 assert.deepEqual(hand(a),hand(b))
 assert.deepEqual(hand(move(a,75)),hand(move(b,75)))
})
test('Preview, score, chapter effect, undo and saved log agree through every phase in both modes',()=>{
 for(let i=0;i<54;i++){
  const v=play(i,'mixed',i%2===0),s=blank(v.seed,v.daily)
  for(const a of v.log){
   const before=imprint(s),st=phase(s)
   if(st==='wish'){
    const opts=wishSet(s)
    assert.equal(opts.length,3);assert.equal(new Set(opts).size,3)
    assert.ok(opts.every(id=>wishes[id]))
   }
   if(a<75){
    const expected=preview(s,hand(s)[Math.floor(a/25)],a%25)
    const prior=score(s),fresh=expected.combos.filter(c=>!s.found.includes(c)).length,awards=s.earned.length
    move(s,a)
    assert.equal(score(s)-prior,expected.total*10+40*fresh+(s.earned.length-awards)*100)
    assert.equal(s.last.total,expected.total)
    assert.ok(s.last.pos!==12)
   }else move(s,a)
   if(st==='play')assert.deepEqual(loadRun(before).log,s.log.slice(0,-1))
  }
  assert.equal(age(s),90);assert.equal(s.replies.length,4);assert.equal(s.goals.length,4)
  assert.equal(s.earned.length,s.goals.filter(g=>progress(s,g)>=wishes[g.id].need).length)
  assert.equal(openCells(s).length,0);assert.equal(phase(s),'end')
  assert.deepEqual(loadRun(JSON.parse(JSON.stringify(imprint(s)))),v)
  assert.throws(()=>move(s,79))
 }
})
test('At all four checkpoints the original hand and past are retained. Normal branches cannot post for a daily.',()=>{
 for(const daily of [false,true]){
  const v=play(20261228,'mixed',daily)
  const before=JSON.stringify(v)
  for(let k=0;k<4;k++){
   const f=branch(v,k)
   assert.equal(f.daily,false)
   assert.equal(phase(f),'wish')
   assert.deepEqual(wishSet(f),wishSet(rewind(v,k*6)))
   const tail=v.log.slice(f.log.length)
   for(const code of tail)move(f,code)
   const restored=loadRun(imprint(f))
   assert.deepEqual(restored.tiles,v.tiles)
   assert.equal(score(restored),score(v))
   assert.equal(ending(loadRun(restored.parent)),ending(v))
   const next=branch(restored,k)
   assert.equal(next.parent.parent,undefined)
  }
  assert.equal(JSON.stringify(v),before)
 }
})
test('All sixteen careers and sixteen partnerships are reachable',()=>{
 const ends=new Set(),combos=new Set()
 for(const mode of ['random','mixed','0','1','2','3'])for(let seed=1;seed<=75;seed++){
  const s=play(seed,mode)
  ends.add(ending(s))
  for(const id of s.found)combos.add(id)
 }
 assert.equal(ends.size,finals.length);assert.equal(combos.size,pairs.length)
})
