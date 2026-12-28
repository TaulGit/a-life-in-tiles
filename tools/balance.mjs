import {play} from './pilot.mjs'
import {ending,score} from '../src/life.js'
import {finals} from '../src/book.js'
let endings=Array(16).fill(0), first=[]
for(const style of ['random','greedy','mixed','0','1','2','3']){
 let nums=[],wish=0,combo=0,top=0
 const count=Number(process.argv[2]||256)
 for(let i=1;i<=count;i++){
  const s=play(i,style),e=ending(s)
  nums.push(score(s));endings[e]++;first[e]??=[i,style];wish+=s.earned.length;combo+=s.found.length;top+=Number(e>=12)
 }
 nums.sort((a,b)=>a-b)
 console.log(style,'P10/50/90',...[.1,.5,.9].map(p=>nums[Math.floor(count*p)]),'wishes',(wish/count).toFixed(2),'combos',(combo/count).toFixed(2),'mastery',top)
}
console.table(finals.map(([name],i)=>({name,count:endings[i],example:first[i]?.join('/')})))
