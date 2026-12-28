import { cards,suits } from './book.js'
const icons={
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 music:'M9 18V6l11-3v13 M9 10l11-3 M9 18a3.5 2.6 0 1 1-7 0 3.5 2.6 0 1 1 7 0M20 16a3.5 2.6 0 1 1-7 0 3.5 2.6 0 1 1 7 0',
 mute:'M4 9h4l5-5v16l-5-5H4zM17 9l5 6m0-6-5 6',
 back:'m14 5-7 7 7 7',next:'m9 5 7 7-7 7',
 x:'M6 6l12 12m0-12L6 18',menu:'M4 6h16M4 12h16M4 18h16',
 flag:'M5 21V4c6-4 9 4 16 0l-1 10c-6 4-10-4-15 0',
 sail:'M3 16h18l-3 5H6zM11 13H4l7-11zm3 0V5l6 8z',
 trophy:'M7 4h10v7a5 5 0 0 1-10 0zM7 6H3q0 7 4 7M17 6h4q0 7-4 7M12 16v4m-5 1h10',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18m-14 5 3 3 6-5',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9l4 1m6 0 4-1',
 album:'M4 4h16v16H4zM3 9h2m-2 6h2m2 2 4-5 2 2 2-3 3 5M9 8h1',
 retry:'M3 10a9 9 0 1 1 1 7m-1-7h6m-6 0V4',undo:'M9 5l-6 5 6 5m-6-5h10q8 0 8 10',
 left:'M7 5l-5 5 5 4m-5-4q20-6 20 3 0 5-12 4',right:'M17 5l5 5-5 4m5-4Q2 4 2 13q0 5 12 4',
 help:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 14m0 3v.1',
 star:'m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1z',
 money:'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M12 8l4 4-4 4-4-4z',
 compass:'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M8 16l2-6 6-2-2 6-6 2zm2-6 4 4',
 pen:'m5 15 12-12 4 4-12 12-6 2 2-6zM5 15l4 4M14 6l4 4',
 heart:'M12 20C-6 10 6-1 12 7c6-8 18 3 0 13Z',
 check:'m5 11 5 5L20 5',
 home:'M2 11 12 3l10 8m-17-2v12h14V9m-9 12v-8h4v8',
 swap:'M3 8h17l-4-4M21 16H4l4 4',
 mail:'M3 5h18v14H3zM3 6l9 7 9-7',
 lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4m-4 5v1',
 time:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 6v6l4 2',
 branch:'M5 20V4m-3 3 3-3 3 3M5 18Q7 11 19 8m-4-3 5 2-2 5',
 zoom:'M2 11a8 8 0 1 0 16 0 8 8 0 1 0-16 0m14 6 5 5M10 7v8m-4-4h8',
}
export const icon=name=>'<svg class="i '+name+'" aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'
export const sym=k=>icon(['money','compass','pen','heart'][k])
export const $=id=>document.getElementById(id)
export function btn(a,label,cls='',glyph='',disabled=false,hint=''){
 return '<button type="button" data-a="'+a+'" class="'+cls+'" '+(disabled?'disabled ':'')+(hint?'aria-label="'+hint+'" title="'+hint+'"':'')+'>'+(glyph?icon(glyph):'')+label+'</button>'
}
export const round=(a,ico,hint,disabled=false)=>btn(a,'','round',ico,disabled,hint)
export const mem=id=>'<i aria-label="'+cards[id].name+'" class="mem" style="background-position:'+((id%4)*100/3)+'% '+((id>>2)*100/3)+'%"></i>'
export const face=k=>'<i class="face" style="background-position:'+((k%2)*100)+'% '+((k>>1)*100)+'%"></i>'
export const suitStyle=k=>'style="--t:'+suits[k].color+';--i:'+suits[k].ink+'"'
export const heading=(small,name)=>'<div class="eyebrow">'+small+'</div><h2>'+name+'</h2>'
export const escaped=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function stats(s){
 return '<div class="stats">'+s.stats.map((v,i)=>'<span '+suitStyle(i)+'>'+sym(i)+'<span>'+suits[i].name+'</span><b>'+v+'</b></span>').join('')+'</div>'
}
export function pop(message){
 const toast=$('toast')
 toast.textContent=message;toast.classList.add('show')
 clearTimeout(pop.timer);pop.timer=setTimeout(()=>toast.classList.remove('show'),2750)
}
export function burst(x,y,text,big){
 const group=document.createElement('div')
 group.className='burst'+(big?' prize':'')
 group.style.left=x+'px';group.style.top=y+'px'
 group.innerHTML='<span>'+text+'</span>'
 for(let n=0;n<(big?24:10);n++){
  const a=Math.random()*Math.PI*2,r=(big?145:89)*(.4+Math.random()*.62)
  const el=document.createElement('i')
  el.style.setProperty('--x',Math.cos(a)*r+'px')
  el.style.setProperty('--y',Math.sin(a)*r+'px')
  group.append(el)
 }
 $('fly').append(group);setTimeout(()=>group.remove(),1740)
}
