import { cards,suits,chapters,partners,pairs,ages,wishes,buffs,finals,endingHints,correspondence,mailRoutes,routeFor,lastLetter } from './book.js'
import { blank,branch,age,season,phase,wishSet,hand,preview,progress,score,rating,move,run,imprint,loadRun,rewind,explain,deltaText,recap,dateKey,ending } from './life.js'
import { Sea,Flat } from './sea.js'
import { vault } from './save.js'
import { volume,unlock,fx } from './sound.js'
import { $,icon,sym,btn,round,mem,face,heading,stats,suitStyle,escaped,pop,burst } from './ui.js'

const game=$('game'),plots=$('plots'),veil=$('veil'),paper=$('paper')
let data,scene,s,chosen=-1,focus=-1,review=null,states=[],closeAction=null,modal='',ticket=null,locked=false
let area,frame=0,prev=0,watch=0,drag=null,menuScroll=0,readPage=0,lastHint='',displayed=false
let playClock=0
const storage=vault(t=>{
 for(const el of [$('saved'),$('menuSave')])if(el)el.textContent=t
},pop)
const turnAgo=()=>s.tiles.length%6===0?6:s.tiles.length%6
const slot=()=>s.daily?'daily':'normal'
const shown=()=>!game.hidden
const active=()=>shown()&&!review&&!scene.viewing&&phase(s)==='play'
const ready=()=>active()&&veil.hidden&&!locked
const visible=()=>shown()&&!document.hidden
const headline=()=>s.daily?'每日同岛':'第'+['一','二','三','四'][season(s)]+'章 · '+chapters[season(s)]
const restartLabel=()=>review?'返回相册':'回到首页'
function record(force=false){
 if(!data)return
 const time=Date.now()
 if(playClock&&shown()&&!document.hidden)data.played+=Math.max(0,time-playClock)
 playClock=shown()&&!document.hidden?time:0
 storage.save(data,s,force)
}
function sync(force=false){
 data[slot()]=imprint(s)
 record(force)
}
function hide(){
 veil.hidden=true;modal='';closeAction=null;paper.innerHTML=''
}
function dialog(id,html,back=null,extra=''){
 modal=id;closeAction=back
 paper.className=extra
 paper.innerHTML=(back?round('close','x','关闭'):'')+html
 veil.hidden=false
 paper.scrollTop=0;paper.focus({preventScroll:true})
}
function confirmAction(title,desc,label,action,cancel){
 confirmAction.go=action
 dialog('confirm',heading('岔路口',title)+'<p>'+desc+'</p>'+btn('yes',label,'gold wide')+btn('close','先等等','link wide'),cancel)
}
function toolsMenu(){
 $('title-tools').innerHTML=round('sound',data.sound?'music':'mute',data.sound?'关闭声音':'打开声音')+round('help','help','玩法说明')
}
function title(){
 if(scene?.viewing)stopTour()
 if(shown()&&!review&&s)record(true)
 locked=false;hide();game.hidden=true;$('title').hidden=false
 review=null;chosen=-1;focus=-1;playClock=0;ticket=null;s=null
 cancelAnimationFrame(frame)
 $('ambient').innerHTML='';delete $('ambient').dataset.k;plots.innerHTML='';$('fly').innerHTML=''
 toolsMenu()
 const cont=data.normal?loadRun(data.normal):null
 const label=!cont?'开始人生':'继续 · '+age(cont)+' 岁'
 const start=btn('start',label+icon('next'),'gold large','sail')
 $('launch').innerHTML=`<div class="start">${start}</div><div class="below">${btn('daily','每日同岛','cream','calendar')}${btn('album','人生相册','cream','album')}${btn('guide','图鉴','cream','book')}</div><div id="saved">${storage.status}</div>`
}
function intro(daily){
 const existing=data[daily?'daily':'normal']
 if(existing&&(!daily||existing.seed===dateKey()))return enter(loadRun(existing))
 if(!daily)return freshLife(false)
 dialog('daily',heading('全岛同题 · 每天换新','每日同岛')+
  '<p>今天每个人都会拿到相同的牌序。心愿会随你的选择改变，试试哪种拼法能攒下更多回忆。</p><div class="note">每点属性 10 分 · 每个心愿 100 分<br>每种新组合 40 分 · 只记当日最高</div>'+
  btn('goDaily','挑战今天的岛','gold wide','calendar')+
  btn('ranks','今日排行榜','link wide','trophy'),title)
}
function freshLife(daily){
 const seed=daily?dateKey():crypto.getRandomValues(new Uint32Array(1))[0]
 enter(blank(seed,daily));sync()
}
function enter(next,watchMode=false){
 hide();s=next;ticket=null;lastHint='';locked=false;chosen=focus=-1
 if(watchMode)review={original:next,at:24}
 else review=null
 if(!scene){
  try{scene=new Sea($('world'))}
  catch(e){scene=new Flat($('world'))}
 }
 $('title').hidden=true;game.hidden=false
 playClock=Date.now();scene.target=0;scene.snap=true
 redraw(false)
 resize();cancelAnimationFrame(frame);prev=0;frame=requestAnimationFrame(loop)
 if(!watchMode)openPhase()
}
function fallback(ev){
 if(scene?.viewing)stopTour()
 ev.preventDefault()
 scene=new Flat($('world'))
 if(shown()){redraw(false);resize()}
 pop('已切换为平面小岛')
}
$('world').addEventListener('webglcontextlost',fallback)
function currentWish(){
 const g=s.goals.at(-1)
 if(!g)return ''
 const w=wishes[g.id],num=Math.min(progress(s,g),w.need)
 return `<button class="wishline" data-a="progress">${icon('flag')}<span>${w.desc}</span><b>${num}/${w.need}</b><i><em style="width:${100*num/w.need}%"></em></i>${num>=w.need?icon('check'):icon('next')}</button>`
}
function redraw(animate,keepSlider=false){
 const k=season(s)
 game.dataset.season=k
 game.className=review?'review':''
 $('hud').innerHTML=`<div class="bar">${btn('timeline',face(k)+`<span class="what"><small>${headline()}</small><strong>${age(s)} <em>岁</em></strong></span>`,'age') }
 ${btn('progress',`<span class="score">${icon('star')} ${score(s)}</span><small>回忆分</small>`,'total')}
 ${round('menu','menu','菜单')}</div>${stats(s)}`
 $('wishbar').innerHTML=review?'':currentWish()
 $('ambient').className='weather k'+k
 if($('ambient').dataset.k!==String(k)){
  $('ambient').dataset.k=k
  $('ambient').innerHTML=Array.from({length:k===3?34:k===1?7:13},(_,i)=>`<i style="left:${i*37%101}%;animation-delay:-${i*1.89%11}s;animation-duration:${8+i%7}s"></i>`).join('')
 }
 scene.set(s,{play:active(),animate})
 scene.focus=-1
 controls();if(!keepSlider)deck();makePlots();layout()
}
function controls(){
 $('dock').innerHTML=round('left','left','左转小岛')+
  (review?btn('overview','相册','nav','album'):btn('timeline','年表','nav','book'))+
  (scene.tour?btn('tour','观景','nav','zoom'):'')+
  (review?btn('readEnd','看结局','nav','mail'):btn('guide','图鉴','nav','album'))+round('right','right','右转小岛')
}
function previewHint(c){
 const opts=scene.open.map(p=>preview(s,c,p))
 const links=Array.from(new Set(opts.flatMap(t=>t.combos)))
 if(links.length)return icon('star')+' 金色格可拼出'+links.map(i=>pairs[i].name).join('、')
 return '搭档　'+partners[c].map(i=>cards[i].name).join(' / ')
}
function deck(){
 const tray=$('tray')
 if(review){
  const n=s.tiles.length
  const tile=s.tiles.at(-1)
  tray.innerHTML=`<div class="film"><div class="row"><strong>${age(s)} 岁 · ${tile?tile.combos.length?pairs[tile.combos[0]].name:cards[tile.card].name:'那年夏天'}</strong><small>${n} / 24</small></div>
  <input aria-label="回到哪一年" type="range" min="0" max="24" value="${n}" id="seek">
  <div class="row labels"><span>18 岁</span><span>36 岁</span><span>54 岁</span><span>72 岁</span><span>90 岁</span></div>
  ${btn('branch','如果当时…','gold wide','branch')}</div>`
  return
 }
 if(!active()){tray.innerHTML='';return}
 const available=hand(s)
 const remain=6-s.tiles.length%6
 let hint=lastHint||(s.tiles.length===0?'选一张牌，拼到小屋旁边':s.tiles.length===1?'看看哪两张牌能拼出新建筑':'同色相邻 +1，搭档相邻 +4')
 if(chosen>=0)hint=previewHint(available[chosen])
 if(focus>=0&&chosen>=0)hint=explain(preview(s,available[chosen],focus))
 tray.innerHTML=`<div class="deck"><div class="row readout"><strong>${chosen<0?'这三年，想做什么？':'点一个带数字的格子'}</strong><small>本章还剩 ${remain} 步</small></div>
 <div class="hint">${hint}</div>
 <div class="cards">${available.map((c,j)=>{
  const card=cards[c],suit=suits[card.suit],canCombo=scene.open.some(p=>preview(s,c,p).combos.length)
  return `<button data-a="select:${j}" data-hand="${j}" class="card ${j===chosen?'picked':''}" aria-pressed="${j===chosen}" ${suitStyle(card.suit)}>
   <span class="kind">${sym(card.suit)}${suit.name} +2</span>${mem(c)}
   <span class="caption"><b>${card.name}</b><small>${suit.short} +2</small></span>
   ${canCombo?'<i class="spark">'+icon('star')+'</i>':''}
  </button>`
 }).join('')}</div>
 <div class="row lower">${btn('undo','撤回','plain','undo',!canUndo())}
 ${btn('help','玩法','plain','help')}${btn('redraw','换牌 ×'+s.rerolls,'plain','swap',s.rerolls<=0)}</div></div>`
}
function canUndo(){
 return active()&&s.log.length>0&&s.log.at(-1)<=75
}
function makePlots(){
 states=[]
 const current=chosen>=0&&active()?hand(s)[chosen]:-1
 const canPlay=scene.open
 const nodes=new Map([...plots.children].map(el=>[Number(el.dataset.p),el]))
 const keys=new Set()
 for(let p=0;p<25;p++){
  const id=s.board[p],valid=canPlay.includes(p)
  if(id<0&&!valid)continue
  keys.add(p)
  const tip=valid&&current>=0?preview(s,current,p):null
  const best=tip&&tip.combos.length
  const el=nodes.get(p)||document.createElement('button')
  el.dataset.p=p;el.dataset.a='plot:'+p
  el.className='plot '+(valid?'free ':'occupied ')+(best?'special ':'')+(p===focus?'aim ':'')+(id>=0&&current>=0&&partners[current].includes(id)?'mate':'')
  if(valid){
   el.innerHTML=tip?(best?icon('star'):'')+'+'+tip.total:'<span>+</span>'
   el.setAttribute('aria-label',tip?'放置，'+explain(tip):'空地，先选一张经历牌')
  }else{
   el.innerHTML=id===16?icon('home'):mem(id)
   el.setAttribute('aria-label',id===16?'海边小屋':cards[id].name)
  }
  if(!nodes.has(p))plots.append(el)
  states.push([p,el])
 }
 for(let [p,el] of nodes)if(!keys.has(p))el.remove()
}
function layout(){
 area=$('area').getBoundingClientRect()
}
function resize(){
 if(!shown())return
 scene.resize(innerWidth,innerHeight)
 layout();displayed=false
}
function paint(t,instant=false){
 scene.draw(t,area,instant)
 if(scene.viewing)return
 for(const [pos,el] of states){
  const [x,y]=scene.project(pos)
  const xy='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%)'
  if(el.style.transform!==xy)el.style.transform=xy
 }
 const w=Math.round(scene.scale)
 if(w!==watch||!displayed){
  plots.style.setProperty('--unit',w+'px')
  watch=w;displayed=true
 }
}
function loop(t){
 if(!shown())return
 frame=requestAnimationFrame(loop)
 if(!visible())return
 if(t-prev>(veil.hidden?1000/46:1000/13)||!displayed){paint(t);prev=t}
}
window.addEventListener('resize',resize)
function select(j){
 if(!ready())return
 chosen=chosen===j?-1:j;focus=-1;scene.focus=-1;lastHint=''
 deck();makePlots()
}
function aim(p,dragging=false){
 if(focus===p)return
 focus=p;scene.focus=p
 for(const [i,el] of states)el.classList.toggle('aim',i===p)
 const line=document.querySelector('.hint')
 if(chosen>=0&&line){
  const c=hand(s)[chosen]
  line.innerHTML=p<0?previewHint(c):explain(preview(s,c,p))
 }
}
function place(p){
 if(!ready())return
 if(chosen<0){pop('先选一张经历牌');return}
 if(!scene.open.includes(p))return
 const xy=scene.project(p)
 const g=s.goals.at(-1),done=progress(s,g)>=wishes[g.id].need
 move(s,chosen*25+p)
 const t=s.last
 const combo=t.combos.map(i=>pairs[i].name).join(' · ')
 lastHint=(combo?combo+'　':'')+deltaText(t)
 if(!done&&progress(s,g)>=wishes[g.id].need)lastHint='心愿达成！　'+lastHint
 burst(...xy,(combo||cards[t.card].name)+' +'+t.total,!!combo)
 fx(combo?'pair':'pop')
 chosen=focus=-1;sync()
 redraw(true)
 if(phase(s)!=='play'){
  locked=true
  setTimeout(()=>{locked=false;openPhase()},combo?1120:760)
 }
}
function openPhase(){
 if(!shown()||review)return
 switch(phase(s)){
 case 'wish':return chooseWish()
 case 'letter':return letter()
 case 'end':return conclude()
 default:hide()
 }
}
function chooseWish(){
 const k=season(s)
 const prevGoal=s.goals.at(-1)
 const has=prevGoal&&s.earned.includes(prevGoal.id)
 const intro=k===0?'我回到海岛，身上只剩一把老屋的钥匙。接下来的十八年，我想先试试……':
  ['','我活到了十八岁时觉得很遥远的年纪。想试的事，反而更多了。','开始有人叫我老师。可我自己，还有那么多东西想学。','风还是从那边吹来。要是现在才开始，会不会刚刚好？'][k]
 dialog('wish',`<div class="chapter">${face(k)}<div>${heading(ages[k]+' 岁 · '+headline(),k?'再许一个心愿':'十八岁的心愿')}</div></div>
 ${k?'<div class="note">'+(has?'上章心愿达成　+100 分 · '+buffs[prevGoal.id]+' +1':'上章心愿差一点 · 换个方向试试')+'</div>':''}
 <p>${intro}</p><div class="choices">${wishSet(s).map((id,j)=>{
  const w=wishes[id]
  return btn('wish:'+j,`<span class="badge">${id<4?sym(id):icon(['compass','star','home','sail','flag'][id-4])}</span>
  <span><b>${w.name}</b><small>${w.desc} ${w.need} ${id<4?'点':id===4||id===5?'种':id===6?'条':id===7?'格':'次'}</small></span>${icon('next')}`,'choice')
 }).join('')}</div><div class="foot">完成心愿得 100 分${k<3?'，下一章起还会获得加成':''}</div>
 <div class="row">${btn('home','首页','link','home')}${btn('help','玩法说明','link','help')}</div>`)
}
function letter(){
 const k=season(s),m=correspondence(s,k)
 dialog('letter',`<div class="airmail"></div><div class="stamp friend">${face(k===0?routeFor(s):3)}</div>${heading(age(s)+' 岁 · '+m.who,m.title)}
 <p class="story">${typeof m.body==='string'?m.body:m.body(s)}</p>
 <div class="choices">${m.options.map(([label,bonus],j)=>btn('reply:'+j,'<span><b>'+label+'</b><small>'+bonus+'</small></span>'+icon('next'),'choice')).join('')}</div>`)
}
function reply(j){
 const m=correspondence(s,season(s))
 move(s,79+j);sync();fx('stamp')
 lastHint=m.options[j][1]
 redraw(false)
 dialog('answer',`<div class="airmail"></div>${heading(age(s)+' 岁 · 回信',m.options[j][0])}
 <p class="story">${m.options[j][2]}</p><div class="note">${m.options[j][1]}</div>
 ${btn('close','继续生活','gold wide','sail')}`,hide)
}
function conclude(){
 const e=ending(s)
 const print=imprint(s)
 const signature=JSON.stringify(print)
 const old=data.album.findIndex(o=>JSON.stringify(o)===signature)
 if(old>=0)data.album.splice(old,1)
 data.album.unshift(print)
 data.album.length=Math.min(data.album.length,64)
 if(!data.ends.includes(e))data.ends.push(e)
 for(let n of s.found)if(!data.combos.includes(n))data.combos.push(n)
 data.best=Math.max(data.best,score(s))
 data[slot()]=null
 ticket=s.daily&&s.seed===dateKey()&&storage.canRank()?storage.result(s):null
 review={original:s,at:24}
 record(true);fx('pair')
 redraw(false)
 readEnd()
}
function comparison(v){
 if(!v.parent)return ''
 const old=loadRun(v.parent),diff=score(v)-score(old)
 const changed=v.tiles.filter((t,i)=>t.card!==old.tiles[i].card||t.pos!==old.tiles[i].pos).length
   +v.goals.filter((g,i)=>g.id!==old.goals[i].id).length
   +v.replies.filter((r,i)=>r!==old.replies[i]).length
 return '<div class="entry compare"><b>'+ages[v.parent.k]+' 岁的岔路 · '+changed+' 次不同选择</b>'+
 '<small>那一次　'+finals[ending(old)][0]+' · '+score(old)+' 分　来信人 '+mailRoutes[routeFor(old)]+'</small>'+
 '<small>这一次　'+finals[ending(v)][0]+' · '+(diff>=0?'+':'')+diff+' 分　来信人 '+mailRoutes[routeFor(v)]+'</small></div>'
}
function readEnd(){
 const v=review.original
 const {end:e,fact}=recap(v)
 const f=finals[e]
 const stars=Array.from({length:5},(_,i)=>'<span class="'+(rating(v)>i?'earned':'')+'">'+icon('star')+'</span>').join('')
 const prompt=ticket?btn('submit',ticket.done?ticket.note:ticket.sending?'提交中…':'提交当日成绩','cream wide','trophy',ticket.done||ticket.sending):
  v.daily&&v.seed===dateKey()&&storage.canRank()?'':v.daily?'<div class="foot">此局仅保留相册记录</div>':''
 const submit=v.daily?prompt+btn('ranks','今日排行榜','link wide','trophy'):''
 dialog('end',`<div class="chapter closing">${face(3)}<div>${heading('90 岁 · '+(v.daily?'每日同岛':'我的一生'),f[0])}<div class="stars">${stars}<b>${score(v)} 分</b></div></div></div>
 ${stats(v)}<p class="story">${fact}</p><p>${f[1]}${lastLetter(v)}</p>
 <div class="note">心愿 ${v.earned.length}/4　·　组合 ${v.found.length}/16　·　结局 ${data.ends.length}/16</div>
 ${comparison(v)}${submit}${btn('inspect','回望这座岛','gold wide','time')}
 <div class="row">${btn('branch','如果当时…','link','branch')}${btn('home','回到首页','link','home')}</div>`,()=>seek(24))
}
function seek(n,slider=false){
 hide()
 review.at=n
 s=rewind(review.original,n)
 if(!slider)redraw(false)
 else{
  redraw(false,true)
  const tile=s.tiles.at(-1)
  const film=$('tray').firstElementChild
  film.querySelector('strong').textContent=age(s)+' 岁 · '+(tile?tile.combos.length?pairs[tile.combos[0]].name:cards[tile.card].name:'那年夏天')
  film.querySelector('small').textContent=n+' / 24'
 }
}
function branches(){
 const v=review.original
 dialog('branch',heading('如果当时','你想从几岁重新选？')+
  '<p>海风会把当年的牌再送来一次。这座岛会留在相册，新分支记作普通人生。</p><div class="choices">'+
  ages.map((a,j)=>btn('fork:'+j,face(j)+'<span><b>'+a+' 岁 · '+chapters[j]+'</b><small>从「'+wishes[v.goals[j].id].name+'」前重新选择</small></span>'+icon('next'),'choice')).join('')+
  '</div>',hide)
}
function fork(k){
 const current=review.original
 const go=()=>{
  enter(branch(current,k));sync(true)
 }
 if(data.normal)confirmAction('替换进行中的人生？','当前普通人生还没有结局。改写将替换这局进度，相册和每日同岛不受影响。','从 '+ages[k]+' 岁开始',go,branches)
 else go()
}
function album(){
 let list=data.album.map((o,i)=>{
  const v=loadRun(o),e=ending(v)
  return btn('life:'+i,face(3)+'<span><b>'+finals[e][0]+'</b><small>'+(o.daily?'每日同岛':v.parent?ages[v.parent.k]+' 岁分支':'普通人生')+' · '+score(v)+' 分 · '+v.found.length+' 种组合</small></span>'+icon('next'),'choice')
 }).join('')
 if(!list)list='<div class="empty">'+mem(11)+'<p>第一张照片还在路上。把 24 段经历拼完，就能在这里重访你的岛。</p></div>'
 dialog('album',heading('收录最近 64 座小岛','人生相册')+'<div class="note">最高 '+data.best+' 分　·　结局 '+data.ends.length+'/16</div><div class="choices">'+list+'</div>',title)
 paper.scrollTop=menuScroll
}
function guide(page=readPage,back=hide){
 guide.back=back;readPage=page
 let html=heading('岛屿手册','我的图鉴')+'<div class="tabs">'+['经历','组合','结局'].map((t,i)=>btn('tab:'+i,t,i===page?'on':'')).join('')+'</div>'
 if(page===0){
  html+='<p>每张牌基础 +2，满足下面的条件再 +2。每相邻一张同色牌，额外 +1。</p>'
  html+=suits.map((k,i)=>`<div class="entry" ${suitStyle(i)}><b>${sym(i)} ${k.name}</b><small>${k.rule}</small>
   <div class="row">${cards.slice(i*4,i*4+4).map(c=>'<div>'+mem(c.id)+'<small>'+c.name+'</small></div>').join('')}</div></div>`).join('')
 }else if(page===1){
  const found=new Set([...data.combos,...s?.found||[]])
  html+='<p>把两张搭档牌拼在一起，双方各 +2。每局首次发现一种组合，再赚 40 分。每个格子可以触发两种组合。</p><b>已发现　'+found.size+' / 16</b>'
  html+=pairs.map(p=>`<div class="pairrow">${mem(p.a)}+${mem(p.b)}<span><b>${found.has(p.id)?p.name:'未发现'}</b><small>${cards[p.a].name} × ${cards[p.b].name}</small></span>${found.has(p.id)?icon('check'):icon('lock')}</div>`).join('')
 }else{
  html+='<p>已收集 '+data.ends.length+' / 16。先判定组合与均衡，再看专精、单项领先，最后取最高两项。</p>'
  html+=finals.map(([name,desc],i)=>{
   const have=data.ends.includes(i)
   return '<div class="entry"><b>'+(have?icon('check'):icon('lock'))+' '+(i+1)+'. '+(have?name:'未解锁')+'</b><small>'+endingHints[i]+'</small>'+(have?'<p>'+desc+'</p>':'')+'</div>'
  }).join('')
 }
 dialog('guide',html,back)
}
function help(back){
 dialog('help',heading('岛屿手册','关于游戏')+
 '<p>18 岁，你带着一把老屋钥匙回到海岛。把每三年的选择拼成一块地，收发四封信，看看 90 岁会成为谁。没有淘汰，16 种结局都值得一试。</p>'+
 '<div class="how">'+mem(0)+'<strong>+</strong>'+mem(4)+icon('next')+'<b>造船厂</b></div>'+
 '<h3>操作说明</h3><p>选心愿，再点一张经历牌，点亮格放下。也可以直接拖动。格上的数字是本次属性总收益，带星的是组合。只有共边才算相邻。</p>'+
 '<p>每张牌 +2，达成牌面条件再 +2。每个同色邻居 +1。搭档配对时两种属性各 +2，同一搭档同一步只算一次。每章能换两次手牌。</p>'+
 '<p>每章六步，来信奖励也计入心愿。第一张牌决定谁会写信给你。完成心愿会给后续章节加成。点建筑读故事，用圆箭头转岛，在年表看回信。结局后可以拖动时间轴，回去改写人生。</p>'+
 '<p>每点属性 10 分，每个心愿 100 分，每种组合 40 分。五星要 2940 分，分数不影响通关。</p>'+
 '<small>键盘　1–3 选牌 · 方向键选格 · 回车放下 · Q / E 转岛 · Esc 返回</small>'+
 btn('close','知道了','gold wide'),back)
}
function timeline(){
 const items=s.tiles.map((t,j)=>{
  const m=correspondence(s,Math.floor(j/6)),replyId=s.replies[Math.floor(j/6)]
  const mail=j%6===2&&replyId!==undefined?'<div class="entry mailrow"><b>'+icon('mail')+' '+(21+3*j)+' 岁　'+m.options[replyId][0]+'</b><p>'+m.options[replyId][2]+'</p></div>':''
  return btn('history:'+t.pos,mem(t.card)+'<span><small>'+(18+3*j)+' 岁 · '+deltaText(t)+'</small><b>'+cards[t.card].name+(t.combos.length?' · '+t.combos.map(id=>pairs[id].name).join('、'):'')+'</b></span>'+icon('next'),'choice')+mail
 })
 dialog('timeline',heading(headline(),'岛上年表')+'<div class="choices">'+items.reverse().join('')+'</div><div class="note">18 岁那年，我用一把旧钥匙打开了海边小屋。</div>',hide)
}
function historyTile(p,back=hide){
 const j=s.tiles.findIndex(t=>t.pos===p)
 if(j<0)return dialog('house',heading('一切从这里开始','海边的小屋')+'<p>推开旧窗，海风把桌上的地图吹到了脚边。地图很小，空白却很多。</p><div class="note">小屋能为生计牌提供一个邻居，不算作任何颜色。</div>'+btn('close','继续','gold wide'),back)
 const t=s.tiles[j],c=cards[t.card]
 dialog('memory',`<div class="chapter">${mem(c.id)}<div>${heading((18+3*j)+' 岁 · '+deltaText(t),c.name)}</div></div>
 <p class="story">${c[t.again?'again':'first']}</p>
 ${t.combos.map(i=>'<h3>'+pairs[i].name+'</h3><p>'+pairs[i].story+'</p>').join('')}
 <div class="note">${explain(t)}</div>
 <p>搭档　${partners[c.id].map(i=>cards[i].name).join('、')}</p>
 ${btn('close','合上这一页','gold wide')}`,back)
}
function details(){
 dialog('progress',heading(headline(),'我的心愿')+
  '<div class="choices">'+s.goals.map((g,i)=>{
   const w=wishes[g.id]
   return `<div class="entry"><b>${chapters[i]} · ${w.name}　${Math.min(w.need,progress(s,g))} / ${w.need}</b><small>${w.desc}</small>
    <small>${i===3?'达成可获得 100 分':(g.done===undefined?'完成后，下一章起':s.earned.includes(g.id)?'已生效，':'未达成，错过加成 · ')+buffs[g.id]+' +1'}</small></div>`
  }).join('')+'</div><div class="note">属性 '+s.stats.reduce((x,y)=>x+y,0)+' × 10　心愿 '+s.earned.length+' × 100<br>组合 '+s.found.length+' × 40　＝ '+score(s)+' 分</div>'+
  btn('close','继续','gold wide'),hide)
}
function menu(){
 const opt=review?'':btn('reset','重新开始','link','retry')
 dialog('menu',heading(headline(),age(s)+' 岁的岛')+'<div class="foot" id="menuSave">'+storage.status+'</div>'+
 btn('close','继续','gold wide','sail')+btn('sound',data.sound?'关闭声音':'打开声音','cream wide',data.sound?'music':'mute')+btn('help','关于游戏和操作','cream wide','help')+
 (s.daily?btn('ranks','今日排行榜','cream wide','trophy'):'')+btn('home',restartLabel(),'cream wide','home')+opt,hide)
}
async function rankings(back){
 dialog('ranks',heading('每日同岛 · 最高分','今日排行榜')+'<p id="rankbody">正在读榜…</p>',back)
 const out=$('rankbody'),r=await storage.ranking()
 if(!$('rankbody')||$('rankbody')!==out)return
 out.innerHTML='<span class="foot">'+escaped(r.hint||'')+'</span>'+(r.items||[]).map(x=>'<span class="row rank"><b>'+x.rank+'</b><span>'+escaped(x.player?.displayName||'岛民')+'</span><b>'+Number(x.value)+'</b></span>').join('')+'<span class="note">'+escaped(r.note)+'</span>'
}
function handle(a){
 if(!data||locked)return
 const [action,value]=a.split(':'),n=Number(value)
 fx('tap')
 switch(action){
  case 'tour':return startTour()
  case 'exitTour':return stopTour()
  case 'zoomIn':return scene.tour.magnify(1.22)
  case 'zoomOut':return scene.tour.magnify(.82)
  case 'auto':scene.tour.rotate=!scene.tour.rotate;return tourLabel()
  case 'clear':$('look').classList.add('bare');return
  case 'start':return intro(false)
  case 'daily':return intro(true)
  case 'goDaily':return freshLife(true)
  case 'sound':data.sound=!data.sound;volume(data.sound);unlock();record();return shown()?menu():toolsMenu()
  case 'album':menuScroll=0;return album()
  case 'overview':title();return album()
  case 'life':menuScroll=paper.scrollTop;return enter(loadRun(data.album[n]),true)
  case 'home':{const goAlbum=review&&modal==='menu';title();if(goAlbum)album();return}
  case 'guide':return guide(0,hide)
  case 'tab':return guide(n,guide.back)
  case 'help':return help(modal==='wish'?chooseWish:modal==='menu'?menu:hide)
  case 'menu':return menu()
  case 'close':return closeAction?.()
  case 'yes':return confirmAction.go?.()
  case 'wish':move(s,76+n);hide();lastHint='';sync();redraw(false);return
  case 'reply':return reply(n)
  case 'select':return select(n)
  case 'left':case 'right':scene.target+=action==='right'?1:-1;aim(-1);fx('turn');return
  case 'timeline':return timeline()
  case 'history':return historyTile(n,timeline)
  case 'progress':return details()
  case 'plot':return s.board[n]===-1?place(n):historyTile(n)
  case 'redraw':if(ready()&&s.rerolls){
   move(s,75);sync();chosen=focus=-1;lastHint='换了一手新牌';redraw(false);fx('page')
  }return
  case 'undo':if(canUndo()){
   s=loadRun({...imprint(s),log:s.log.slice(0,-1)});sync();chosen=focus=-1;lastHint='已退回上一步';redraw(false)
  }return
  case 'reset':return confirmAction('重新开始这段人生？','这局的选择会被清除，已经完成的人生会保留在相册里。','重新开始',()=>freshLife(s.daily),menu)
  case 'branch':return branches()
  case 'fork':return fork(n)
  case 'readEnd':return readEnd()
  case 'inspect':return seek(24)
  case 'submit':{
   const el=paper.querySelector('[data-a=submit]'),current=ticket
   el.disabled=true;el.textContent='提交中…'
   storage.submit(current).then(note=>{if(current===ticket){pop(note);if(modal==='end')readEnd()}})
   return
  }
  case 'ranks':return rankings(modal==='menu'?menu:modal==='end'?readEnd:()=>intro(true))
 }
}
// A moving plot can drift between touchend and the synthesized click. Lock a
// tap to the plot under the finger; consume only that tap's compatibility click.
let fingerPlot=null,touchEnd=null
plots.addEventListener('pointerdown',e=>{
 const el=e.target.closest('[data-p]')
 if(e.isPrimary&&e.pointerType!=='mouse'&&el&&veil.hidden&&!locked){
  fingerPlot={id:e.pointerId,x:e.clientX,y:e.clientY,action:el.dataset.a}
  el.setPointerCapture(e.pointerId)
 }
})
plots.addEventListener('pointercancel',()=>{fingerPlot=null})
plots.addEventListener('pointerup',e=>{
 const f=fingerPlot
 if(!f||f.id!==e.pointerId)return
 fingerPlot=null;touchEnd={x:e.clientX,y:e.clientY,t:e.timeStamp}
 if(Math.hypot(e.clientX-f.x,e.clientY-f.y)<17&&veil.hidden)handle(f.action)
})
document.addEventListener('click',e=>{
 if(touchEnd&&e.detail&&e.timeStamp-touchEnd.t<560&&Math.hypot(e.clientX-touchEnd.x,e.clientY-touchEnd.y)<12){
  touchEnd=null;return
 }
 const el=e.target.closest('button[data-a]')
 if(el&&!el.disabled&&!drag?.moved&&(veil.hidden||veil.contains(el)))handle(el.dataset.a)
 else if(e.target===veil&&!locked)closeAction?.()
})
document.addEventListener('input',e=>{if(e.target.id==='seek')seek(+e.target.value,true)})
document.addEventListener('pointerdown',e=>{
 unlock()
 const el=e.target.closest('[data-hand]')
 if(!el||!ready()||drag||!e.isPrimary||e.button!==0)return
 drag={el,j:Number(el.dataset.hand),id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
})
function dragTarget(x,y){
 const dists=scene.open.map(p=>{
  const [a,b]=scene.project(p)
  return {p,d:Math.hypot(x-a,y-b)}
 }).sort((a,b)=>a.d-b.d)
 return dists[0]?.d<Math.max(26,scene.scale*.62)?dists[0].p:-1
}
document.addEventListener('pointermove',e=>{
 if(!ready())return
 if(drag&&e.pointerId===drag.id){
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return
  if(!drag.moved){
   drag.moved=true
   if(chosen!==drag.j)select(drag.j)
   drag.ghost=document.createElement('div')
   drag.ghost.className='ghost';drag.ghost.innerHTML=mem(hand(s)[chosen])
   game.append(drag.ghost)
  }
  drag.ghost.style.transform='translate('+(e.clientX-29)+'px,'+(e.clientY-77)+'px)'
  aim(dragTarget(e.clientX,e.clientY),true)
 }else if(chosen>=0&&e.pointerType==='mouse'){
  const el=e.target.closest('.free')
  aim(el?Number(el.dataset.p):-1)
 }
})
function release(e){
 if(!drag||drag.id!==e.pointerId)return
 const d=drag;drag=null
 if(!d.moved)return
 d.ghost.remove()
 const dest=dragTarget(e.clientX,e.clientY)
 if(e.type==='pointerup'&&ready()&&dest>=0)place(dest)
 else aim(-1)
 const stop=ev=>{ev.stopImmediatePropagation();ev.preventDefault()}
 document.addEventListener('click',stop,{capture:true,once:true})
 setTimeout(()=>document.removeEventListener('click',stop,true),90)
}
document.addEventListener('pointerup',release)
document.addEventListener('pointercancel',release)
document.addEventListener('keydown',e=>{
 if(!data||e.repeat||locked)return
 unlock()
 const k=e.key.toLowerCase()
 if(k==='escape'){
  if(scene?.viewing)return stopTour()
  if(!veil.hidden)return closeAction?.()
  if(shown())return chosen>=0?select(chosen):menu()
 }
 if(!shown()||!veil.hidden||scene.viewing)return
 if(k==='q'||k==='e')return handle(k==='q'?'left':'right')
 if(!ready())return
 if('123'.includes(k)&&k.length===1)return select(+k-1)
 if(k==='enter'&&focus>=0){e.preventDefault();place(focus)}
 if(k.startsWith('arrow')){
  e.preventDefault()
  if(chosen<0)select(0)
  const [x,y]=scene.project(focus<0?12:focus)
  const [dx,dy]=({arrowup:[0,-1],arrowdown:[0,1],arrowright:[1,0],arrowleft:[-1,0]})[k]
  const choices=scene.open.map(p=>{
   let [u,v]=scene.project(p);u-=x;v-=y
   const d=u*dx+v*dy
   return {p,cost:d<=0?9999:Math.hypot(u,v)+Math.abs(u*dy-v*dx)*1.32}
  }).sort((a,b)=>a.cost-b.cost)
  aim(choices[0].cost<9999?choices[0].p:scene.open[(scene.open.indexOf(focus)+1)%scene.open.length])
 }
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(playClock)data.played+=Math.max(0,Date.now()-playClock);playClock=0;storage.flush()}
 else if(shown())playClock=Date.now()
})
addEventListener('pagehide',()=>storage.flush())
storage.boot().then(v=>{data=v;volume(data.sound);title()})

// The photo view uses the same meshes and season; its camera never changes a turn.
const fingers=new Map()
let dragged=false
const look=$('look')
function startTour(){
 if(!scene.tour)return
 scene.viewing=true;scene.tour.start()
 game.classList.add('camera')
 look.hidden=false;look.className=''
 look.innerHTML=`<div id="phototitle"><b>${age(s)} 岁 · ${chapters[season(s)]}</b><span>滑动转动视角 · 双指缩放</span></div>
 <div id="lens">${round('zoomOut','minus','拉远')}${round('zoomIn','plus','拉近')}${btn('auto','暂停环绕','nav')}${btn('clear','隐藏界面','nav')}</div>
 ${round('exitTour','x','退出观景')}`
}
function stopTour(){
 scene.tour.stop();scene.viewing=false;look.hidden=true
 fingers.clear();game.classList.remove('camera')
 layout()
}
function tourLabel(){look.querySelector('[data-a=auto]').textContent=scene.tour.rotate?'暂停环绕':'自动环绕'}
look.addEventListener('pointerdown',e=>{
 if(e.target.closest('button'))return
 dragged=false;fingers.set(e.pointerId,[e.clientX,e.clientY]);look.setPointerCapture(e.pointerId)
})
look.addEventListener('pointermove',e=>{
 const id=e.pointerId,pos=fingers.get(id)
 if(!pos)return
 const x=e.clientX,y=e.clientY
 if(!dragged&&Math.hypot(x-pos[0],y-pos[1])<4)return
 dragged=true
 if(fingers.size===1){scene.tour.turn(x-pos[0],y-pos[1]);tourLabel()}
 else{
  const [a,b]=[...fingers.entries()].find(([k])=>k!==id)[1]
  scene.tour.magnify(Math.hypot(a-x,b-y)/Math.max(1,Math.hypot(a-pos[0],b-pos[1])))
 }
 fingers.set(id,[x,y])
})
look.addEventListener('pointerup',e=>{
 if(!dragged&&fingers.size===1&&look.classList.contains('bare'))look.classList.remove('bare')
 fingers.delete(e.pointerId)
})
look.addEventListener('pointercancel',e=>fingers.delete(e.pointerId))
look.addEventListener('wheel',e=>{e.preventDefault();scene.tour.magnify(Math.exp(-e.deltaY*.001))},{passive:false})
