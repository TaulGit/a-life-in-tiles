import { cards, suits, wishes, pairs, letters, buffs } from './book.js'
export const HOME = 12
export const LAND = 16
export const edges=Array.from({length:25},(_,i)=>[i%5?i-1:-1,i%5<4?i+1:-1,i-5,i+5].filter(j=>j>=0&&j<25))
export const isRim=p=>edges[p].length<4
export const age=s=>18+3*s.tiles.length
export const season=s=>Math.min(3,Math.floor(s.tiles.length/6))
export const dateKey=(now=Date.now())=>Number(new Date(now+28800000).toISOString().slice(0,10).replaceAll('-',''))
export function random(seed){
 let x=seed|0
 return ()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
function pick(n,r,excluded=[]){
 const a=Array.from({length:n},(_,i)=>i).filter(i=>!excluded.includes(i))
 for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
export function blank(seed,daily=false){
 const board=Array(25).fill(-1)
 board[HOME]=LAND
 return {seed,daily,log:[],board,tiles:[],stats:[0,0,0,0],replies:[],goals:[],rerolls:2,roll:0,found:[],links:0,good:0,earned:[],last:null}
}
export function phase(s){
 if(s.tiles.length===24)return 'end'
 if(s.goals.length===season(s))return 'wish'
 if(s.tiles.length%6===3 && s.replies.length===season(s))return 'letter'
 return 'play'
}
export function wishSet(s){
 const i=season(s)
 const r=random((s.seed*43+i*3517+19813)|0)
 const singles=pick(4,r,s.goals.map(g=>g.id))
 const rimSlots=s.board.filter((id,p)=>id<0&&isRim(p)).length
 const others=pick(9,r,[0,1,2,3,...s.goals.map(g=>g.id),...(i===0||rimSlots<4?[7]:[])])
 return [singles[0],...others,...singles.slice(1)].slice(0,3)
}
export function hand(s){
 // Draws are indexed by age and reroll, never by prior selections.
 const n=s.tiles.length
 if(!s.daily&&!s.dailyDeck&&!s.roll&&n===0)return [0,9,12]
 if(!s.daily&&!s.dailyDeck&&!s.roll&&n===1)return [4,3,2]
 let r=random((s.seed*83+Math.imul(n,541333)+s.roll*73447)|0)
 return pick(4,r).slice(0,3).map(k=>k*4+Math.floor(r()*4))
}
export function openCells(s){
 let list=[]
 for(let p=0;p<25;p++)if(s.board[p]===-1&&edges[p].some(x=>s.board[x]>=0))list.push(p)
 return list
}
const connections=Array.from({length:16},(_,a)=>Array.from({length:17},(_,b)=>pairs.find(p=>p.a===a&&p.b===b||p.a===b&&p.b===a)))
export function preview(s,card,pos){
 const k=card>>2, isles=edges[pos].filter(x=>s.board[x]>=0)
 let same=0,diff=0,combos=[],near=[]
 for(let p of isles){
  const other=s.board[p]
  if(other===LAND)continue
  if((other>>2)===k)same++
  else diff++
  const link=connections[card][other]
  if(link){
   if(!combos.includes(link.id))combos.push(link.id)
   near.push(p)
  }
 }
 const rim=isRim(pos)
 const rule=[isles.length>=2,rim,diff>0,pos%5===2||Math.floor(pos/5)===2][k]
 const matches=[k===0,k===1,k===2,k===3,diff>0,combos.length>0,same>0,rim,rule]
 const active=s.earned.filter(id=>matches[id])
 const gain=[0,0,0,0]
 gain[k]=2+(rule?2:0)+same+active.length
 for(const id of combos){
  const pair=pairs[id]
  gain[pair.a>>2]+=2;gain[pair.b>>2]+=2
 }
 return {pos,card,rule,active,same,gain,near,combos,total:gain[0]+gain[1]+gain[2]+gain[3]}
}
export function progress(s,g=s.goals.at(-1)){
 if(!g)return 0
 const id=g.id
 if(g.done!==undefined)return g.done
 if(id<4)return s.stats[id]-g.base
 const items=s.tiles.slice(g.start)
 if(id===4)return new Set(items.map(t=>t.card>>2)).size
 if(id===5)return new Set(items.flatMap(t=>t.combos)).size
 if(id===6)return s.links-g.base
 if(id===7)return items.filter(t=>isRim(t.pos)).length
 return s.good-g.base
}
export const score=s=>s.stats.reduce((a,b)=>a+b,0)*10+s.earned.length*100+s.found.length*40
export const rating=s=>[1300,1680,2050,2490,2940].filter(x=>score(s)>=x).length
export function ending(s){
 const sorted=[0,1,2,3].sort((a,b)=>s.stats[b]-s.stats[a])
 const [a,b,,d]=sorted
 if(s.found.length>=9&&s.earned.length===4)return 11
 if(s.stats[a]-s.stats[d]<=9)return 10
 if(s.stats[a]>=60&&cards.slice(a*4,a*4+4).every(c=>s.board.includes(c.id)))return a+12
 if(s.stats[a]>=1.5*s.stats[b])return a
 return 4+['01','02','03','12','13','23'].indexOf([a,b].sort().join(''))
}
// A tiny event log is the single source of truth for saves, timelines and branches.
// 0..74: hand slot * 25 + plot; 75: redraw; 76..78: wish; 79..80: reply.
export function move(s,code){
 if(!Number.isInteger(code)||code<0||code>80)throw Error('未知动作')
 const st=phase(s)
 const i=season(s)
 if(st==='wish'&&code>=76&&code<=78){
  const id=wishSet(s)[code-76]
  s.goals.push({id,start:s.tiles.length,base:id<4?s.stats[id]:id===6?s.links:s.good})
  s.last=null
 }else if(st==='letter'&&code>=79){
  const reply=code-79
  const [, , ,k,n]=letters[i].options[reply]
  s.replies.push(reply);s.stats[k]+=n
  s.last=null
 }else if(st==='play'&&code===75&&s.rerolls>0){
  s.roll++;s.rerolls--;s.last=null
 }else if(st==='play'&&code<75&&openCells(s).includes(code%25)){
  const p=code%25, c=hand(s)[Math.floor(code/25)],t=preview(s,c,p)
  t.again=s.board.includes(c)
  t.fresh=t.combos.filter(id=>!s.found.includes(id))
  t.index=s.log.length
  s.stats=s.stats.map((v,k)=>v+t.gain[k])
  s.found.push(...t.fresh)
  s.links+=t.same
  s.good+=Number(t.rule)
  s.board[p]=c
  s.last=t
  s.tiles.push(t)
  s.roll=0
  if(s.tiles.length%6===0){
   const g=s.goals.at(-1)
   g.done=progress(s,g)
   if(g.done>=wishes[g.id].need)s.earned.push(g.id)
   s.rerolls=2
  }
 }else throw Error('不符合当前进度的操作')
 s.log.push(code)
 return s
}
export function run(seed,daily,log,dailyDeck=false){
 if(!Number.isInteger(seed)||seed<0||seed>4294967295||!Array.isArray(log)||log.length>40)throw Error('航海记录无法读取')
 const s=blank(seed,!!daily)
 if(dailyDeck)s.dailyDeck=true
 for(const ev of log)move(s,ev)
 return s
}
export const snapshot=s=>({seed:s.seed,daily:s.daily,...(s.dailyDeck?{dailyDeck:true}:{}),log:[...s.log]})
export const imprint=s=>s.parent?{...snapshot(s),parent:s.parent}:snapshot(s)
export function loadRun(o){
 const s=run(o.seed,o.daily,o.log,o.dailyDeck)
 if(o.parent){
  const {seed,daily,dailyDeck,log,k}=o.parent
  const ancestor=run(seed,daily,log,dailyDeck)
  if(seed!==s.seed||phase(ancestor)!=='end'||!Number.isInteger(k)||k<0||k>3)throw Error('分支记录不完整')
  s.parent={...snapshot(ancestor),k}
 }
 return s
}
export function branch(s,k){
 if(phase(s)!=='end'||!Number.isInteger(k)||k<0||k>3)throw Error('尚未完成人生')
 const copy=rewind(s,k*6)
 copy.daily=false
 if(s.daily||s.dailyDeck)copy.dailyDeck=true
 copy.parent={...snapshot(s),k}
 return copy
}
export function rewind(s,n){
 const end=n>=s.tiles.length?s.log.length:(n===0?0:s.tiles[n-1].index+1)
 return run(s.seed,s.daily,s.log.slice(0,end),s.dailyDeck)
}
export function explain(t){
 let lines=[suits[t.card>>2].name+' +2']
 if(t.rule)lines.push(suits[t.card>>2].short+' +2')
 if(t.same)lines.push('同色相邻 +'+t.same)
 if(t.active.length)lines.push('心愿加成 +'+t.active.length)
 for(let id of t.combos)lines.push(pairs[id].name+' +4')
 return lines.join(' · ')
}
export const deltaText=t=>t.gain.map((n,i)=>n?suits[i].name+' +'+n:'').filter(Boolean).join('　')
export function recap(s){
 const end=ending(s)
 const top=s.stats.indexOf(Math.max(...s.stats))
 const fav=s.tiles.filter(t=>t.card>>2===top).sort((a,b)=>b.total-a.total)[0]||s.tiles[0]
 const link=s.tiles.find(t=>t.combos.length)
 const fact=link?('我还记得'+(18+3*s.tiles.indexOf(link))+'岁那年，'+pairs[link.combos[0]].story):('我记得第一次'+cards[s.tiles[0].card].name+'。'+cards[s.tiles[0].card].first)
 return {end,top,fav,fact}
}
