import {blank, phase, hand, preview, move, wishSet, openCells, random,progress} from '../src/life.js'
import {cards,wishes} from '../src/book.js'
export function play(seed,style='mixed',daily=true){
 const s=blank(seed,daily), rand=random(seed+71)
 const k=+style
 while(phase(s)!=='end'){
  const pick=a=>a.sort((a,b)=>b.w-a.w)[0].code
  if(phase(s)==='wish'){
   const opts=wishSet(s)
   const ix=opts.findIndex(id=>id===k)
   move(s,76+(ix>=0?ix:Math.floor(rand()*3)))
  }else if(phase(s)==='letter'){
   move(s,79+(Number.isNaN(k)?Math.floor(rand()*2):[Number(k!==1),Number(k!==0),Number(k!==3),Number(k!==2)][s.replies.length]))
  }else{
   const list=[]
   const g=s.goals.at(-1)
   for(let [j,c] of hand(s).entries())for(let p of openCells(s)){
    const t=preview(s,c,p)
    const bonus=t.combos.filter(x=>!s.found.includes(x)).length
    let w=rand()
    if(style!=='random'){
     w+=t.total+bonus*4
     if(cards[c].suit===k)w+=13+(!s.board.includes(c)?6:0)
     if(style==='mixed'&&progress(s)<wishes[g.id].need){
      const f=g.id
      w+=f<4?t.gain[f]*1.5:f===4?!s.tiles.slice(g.start).some(t=>cards[t.card].suit===cards[c].suit)*6:f===5?t.combos.length*4:f===6?t.same*4:f===7?(p%5===0||p%5===4||p<5||p>19)*4:t.rule*4
     }
    }
    list.push({code:j*25+p,w})
   }
   if(style==='mixed'&&s.rerolls&&list.every(x=>x.w<6)&&s.tiles.length>2)move(s,75)
   else move(s,pick(list))
  }
 }
 return s
}
