// Each handcrafted miniature is packed into one indexed mesh, including its trim.
// Dimensions in plots. The sea is at -0.25. +z is the front of a house.
import * as T from 'three'
import { random } from './life.js'
const palette=new Map(),geometry=new Map()
const ink='#244266', beam='#955337',roof='#e55435',cream='#fff2c8',glass='#285673',fir='#298665',gold='#ffbe37'
const up=new T.Vector3(0,1,0)
function color(c){
 if(!palette.has(c))palette.set(c,new T.Color(c))
 return palette.get(c)
}
function base(key,f){
 if(!geometry.has(key))geometry.set(key,f())
 return geometry.get(key)
}
class Kit{
 constructor(){this.p=[];this.n=[];this.c=[];this.i=[];this.frame=new T.Matrix4()}
 nest(x,y,z,ry,s,fn){
  const old=this.frame
  this.frame=old.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeRotationY(ry)).scale(new T.Vector3(s,s,s))
  fn();this.frame=old
 }
 add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,q=null){
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),q||new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(w,h,d)).premultiply(this.frame)
  const norm=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3(),k=color(c)
  const j=this.p.length/3, a=g.attributes
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i).applyMatrix4(m)
   this.p.push(v.x,v.y,v.z)
   v.fromBufferAttribute(a.normal,i).applyMatrix3(norm).normalize()
   this.n.push(v.x,v.y,v.z)
   this.c.push(k.r,k.g,k.b)
  }
  if(g.index){for(let x of g.index.array)this.i.push(j+x)}
  else for(let i=0;i<a.position.count;i++)this.i.push(j+i)
 }
 box(...a){this.add(base('cube',()=>new T.BoxGeometry()),...a)}
 ball(c,x,y,z,r,h=r,d=r,detail=0){this.add(base('ball'+detail,()=>new T.IcosahedronGeometry(1,detail)),c,x,y,z,r,h,d,0,x*11)}
 pole(c,x,y,z,r,h,rt=r,n=10,rx=0,ry=0,rz=0){
  const ratio=rt/r
  this.add(base('pole'+ratio+'_'+n,()=>new T.CylinderGeometry(ratio,1,1,n)),c,x,y,z,r,h,r,rx,ry,rz)
 }
 rod(c,a,b,r){
  const dir=new T.Vector3(...b).sub(new T.Vector3(...a))
  const len=dir.length()
  this.add(base('rod',()=>new T.CylinderGeometry(1,1,1,6)),c,...a.map((n,i)=>(n+b[i])/2),r,len,r,0,0,0,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
 }
 finish(){
  const g=new T.BufferGeometry()
  for(const [k,array] of [['position',this.p],['normal',this.n],['color',this.c]])g.setAttribute(k,new T.Float32BufferAttribute(array,3))
  g.setIndex(this.i);g.computeBoundingSphere();return g
 }
}
function windowPane(b,x,y,z,w=.104,h=.124){
 b.box(beam,x,y,z,w+.023,h+.025,.025)
 b.box(glass,x,y,z+.013,w,h,.015)
 b.box('#ffdf82',x+.012,y+.01,z+.024,w*.57,h*.72,.01)
 b.box(cream,x,y,z+.033,.012,h,.009)
 b.box(cream,x,y-h*.56,z+.02,w+.046,.018,.05)
}
function shop(b,top=roof,wall=cream,kind=0,high=0){
 const h=.33+high
 b.box('#c48051',0,.034,0,.59,.072,.48)
 b.box(wall,0,h/2+.04,0,.56,h,.45)
 b.box(beam,0,h+.042,0,.585,.032,.46)
 for(const x of [-.267,.267])for(const z of [-.217,.217])b.box('#c18156',x,h/2+.034,z,.03,h,.032)
 b.box(beam,-.053,.16,.236,.134,.247,.037)
 b.box('#387872',-.053,.152,.255,.104,.217,.012)
 b.ball(gold,-.024,.155,.27,.013)
 b.box('#f6cc8e',-.05,.036,.285,.19,.047,.093)
 windowPane(b,.151,.212,.229)
 windowPane(b,-.191,.212,.229,.065,.1)
 for(const sign of [-1,1])b.nest(sign*.282,0,0,sign*Math.PI/2,1,()=>{windowPane(b,-.09,.22,0);windowPane(b,.09,.22,0)})
 if(high)for(const x of [-.15,.15])windowPane(b,x,.418,.228,.109,.101)
 // A steep pitched roof with a cedar ridge and individual tile battens.
 b.box(wall,0,h+.05,0,.376,.376,.442,0,0,Math.PI/4)
 for(const j of [-1,1]){
  b.box(top,j*.17,h+.162,0,.457,.053,.574,0,0,-j*.694)
  for(let i=0;i<4;i++)b.box(top,j*(.074+i*.078),h+.282-i*.065,0,.022,.032,.588,0,0,-j*.694)
  for(let k of [-1,1])b.box(cream,j*.17,h+.147,k*.287,.455,.038,.029,0,0,-j*.694)
 }
 b.box(top,0,h+.315,0,.052,.044,.627)
 b.box(beam,-.175,h+.239,-.12,.074,.223,.077)
 b.box(cream,-.175,h+.35,-.12,.092,.044,.091)
 if(kind===1){
  for(let i=-3;i<=3;i++){
   const c=i%2?top:cream
   b.box(c,i*.078,.328,.322,.08,.027,.205,.32)
   b.pole(c,i*.078,.282,.413,.04,.055,.04,8,Math.PI/2)
  }
  b.box(beam,0,.097,.39,.49,.115,.114)
  for(let i=-2;i<=2;i++)b.ball(gold,i*.09,.168,.388,.058,.043,.05)
 }else if(kind===2){
  b.box(cream,0,h+.27,.29,.24,.23,.035)
  b.box(top,0,h+.28,.32,.16,.053,.025)
  b.box(top,0,h+.28,.32,.053,.16,.025)
 }else{
  b.pole(ink,0,h+.133,.235,.05,.04,.05,12,Math.PI/2)
  b.pole(gold,0,h+.133,.26,.032,.035,.032,12,Math.PI/2)
 }
}
function tree(b,x,z,s=1,fruit=false,tint='#6ebd47'){
 b.nest(x,0,z,x+z,s,()=>{
  b.pole(beam,0,.124,0,.034,.26,.022,7)
  b.ball(fir,0,.262,0,.141,.12,.128)
  b.ball(tint,0,.324,0,.148,.163,.137,1)
  b.ball('#a1d846',-.045,.395,.035,.099,.107,.097)
  if(fruit)for(const [x,y,z] of [[-.1,.315,.079],[.045,.376,.114],[.121,.289,.031],[-.06,.42,-.07]])b.ball('#ff841c',x,y,z,.042)
 })
}
function pine(b,x,z,size=1){
 b.nest(x,0,z,0,size,()=>{
  b.pole(beam,0,.1,0,.032,.204)
  for(let i=0;i<3;i++)b.pole(['#227967','#339664','#72b652'][i],0,.22+i*.104,0,.144-.025*i,.227,0,7)
 })
}
function boat(b,sails=true){
 b.pole(beam,0,.052,0,.178,.10,.22,8)
 b.box(beam,0,.058,0,.54,.095,.253)
 for(const j of [-1,1]){
  b.box(beam,j*.28,.077,0,.13,.063,.18,0,Math.PI/4)
  b.box(cream,0,.115,j*.126,.535,.028,.021)
  b.box('#de5937',0,.065,j*.126,.536,.028,.021)
 }
 if(!sails)return
 b.pole(beam,0,.371,0,.013,.61)
 for(let i=0;i<9;i++){
  const w=.254-i*.026
  b.box(i===2||i===3?'#ef5736':cream,w*.5+.01,.192+i*.048,.028*Math.sin(.38*i),w,.049,.028)
  if(i<7)b.box('#fff3cc',-w*.39-.025,.18+i*.042,-.021,w*.72,.044,.028)
 }
 b.box(roof,-.076,.658,0,.15,.077,.018)
}
function tower(b,paint=roof,wind=false){
 const h=wind?.49:.76
 b.pole(cream,0,h/2,0,.205,h,.127,12)
 if(!wind){
  for(const j of [1,3])b.pole(paint,0,(j+.5)*h/5,0,.211-j*.0156,h/5,.211-(j+1)*.0156,12)
  b.pole(ink,0,h+.015,0,.182,.047,.182,12)
  b.pole('#ffde63',0,h+.121,0,.118,.18,.118,8)
  for(let i=0;i<8;i++)b.pole(ink,.118*Math.cos(i*.785),h+.131,.118*Math.sin(i*.785),.011,.19)
  b.pole(paint,0,h+.274,0,.174,.143,0,12)
  b.ball(gold,0,h+.345,0,.031)
 }else b.pole(paint,0,h+.112,0,.213,.244,0,12)
 b.box(beam,0,.12,.184,.102,.21,.035)
 b.box(ink,.096,.321,.139,.05,.093,.02,0,.46)
}
function balloon(b,y,c){
 b.box(beam,0,y,0,.142,.117,.14)
 for(let x of [-.06,.06])for(let z of [-.06,.06])b.rod(ink,[x,y,z],[x*2,y+.256,z*2],.007)
 b.pole(c,0,y+.33,0,.072,.255,.244,12)
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5
  b.ball(i%2?c:cream,.131*Math.cos(a),y+.488,.131*Math.sin(a),.146,.254,.146,1)
 }
 b.pole(gold,0,y+.74,0,.048,.029)
}
function starscope(b){
 b.pole(cream,0,.174,0,.292,.345,.292,14)
 for(let i=0;i<8;i++)b.nest(0,0,0,i*Math.PI/4,1,()=>windowPane(b,0,.181,.287,.067,.145))
 b.ball('#d3e6ea',0,.32,0,.29,.312,.29,1)
 b.pole('#4698b5',0,.337,0,.314,.066,.314,16)
 b.rod(ink,[0,.501,0],[.315,.76,.159],.075)
 b.rod(gold,[.24,.701,.12],[.36,.791,.18],.095)
 b.rod('#99e1ef',[.36,.791,.18],[.37,.8,.185],.079)
}
function meadow(b,c,rows=3){
 for(let i=0;i<rows;i++)for(let j=0;j<4;j++){
  const x=(j-1.5)*.169,z=i*.175-.075
  b.pole(fir,x,.075,z,.014,.15)
  b.ball(i%2?'#fff1c3':c,x,.162+.023*Math.sin(j*2+i),z,.068,.071,.066)
  b.ball('#e0792b',x,.172,z+.054,.031)
 }
}
function feature(b,id,combo){
 // A combination is a special landmark, not just a name change.
 if(combo===0||combo===8){
  b.nest(-.142,0,-.166,.06,.7,()=>shop(b,combo===8?'#e95249':'#437d99',cream,combo===8?2:0))
  b.nest(.09,.01,.2,-.2,.89,()=>boat(b))
 }else if(combo===9||combo===10||id===5&&combo<0){
  starscope(b)
  if(combo>=0)b.nest(-.3,0,.22,.8,.55,()=>shop(b,combo===9?roof:'#2f98a6'))
 }else if(combo===12||combo===13||id===7&&combo<0){
  b.nest(-.04,.003,-.09,0,1,()=>balloon(b,combo===13?.34:.18,combo===12?roof:combo===13?'#74bd5d':'#219bc3'))
  if(combo===13)meadow(b,gold,3)
  else tree(b,.3,.25,.73)
 }else if(combo===4||combo===5||id===2&&combo<0){
  for(let z of [-.207,.192])for(let x of [-.21,.197])tree(b,x,z,1.21-x*.38,true)
  if(combo>=0)b.nest(-.12,0,-.23,0,.81,()=>tower(b,combo===4?roof:'#3a8dad',true))
  else b.box(beam,.03,.052,.331,.18,.105,.13)
 }else if(combo===11||id===6&&combo<0){
  pine(b,-.279,-.12,1.41);pine(b,.291,-.212,1.14)
  if(combo===11){
   b.box(beam,0,.235,-.073,.63,.43,.054)
   b.box('#fff9ec',0,.235,-.044,.6,.39,.024)
   b.ball(gold,.129,.302,-.014,.07,.07,.014)
   for(let i of [-1,1])b.pole('#7cb775',i*.103,.145,-.018,.119,.205,0,5)
  }else{
   b.box('#ff9845',0,.091,.09,.374,.374,.442,0,0,Math.PI/4)
   b.box(ink,0,.084,.322,.179,.179,.022,0,0,Math.PI/4)
  }
  b.ball('#ee7041',.292,.057,.242,.07,.12,.07)
 }else if(id===4&&combo<0){
  b.pole('#279fbd',0,.014,0,.368,.031,.37,12)
  boat(b)
 }else if(id===12&&combo<0){
  tree(b,-.27,-.261,1.12,false,'#ff908c')
  meadow(b,gold)
  b.box('#efefe1',0,.118,-.29,.652,.084,.05)
 }else if(id===16){
  b.nest(-.083,0,.035,0,.83,()=>shop(b))
  tree(b,.312,.269,.85);tree(b,-.31,-.282,1.22)
  b.nest(.21,0,-.216,0,.72,()=>tower(b))
 }else{
  let c=['#c06a37','#f29332','#e8ba4c','#eea326','#3ba3bf','#447acc','#268d7e','#479cd5','#ad5d81','#ee7768','#df493a','#5d70ba','#86bb54','#298d7a','#49b7a1','#75bb67'][id]
  if(combo>=0)c=['','#d88549','#f47933','#894969','','','#d95754','#ec5346','','','','','','','#d14563','#479b8d'][combo]||roof
  const store=[1,3,9,15].includes(id)||[2,6,14].includes(combo)
  b.nest(-.045,0,-.042,0,.923,()=>shop(b,c,id===10?'#ffda99':cream,store?1:id===14?2:0,combo>=0?.166:0))
  if(combo===1||combo===3)b.nest(.262,0,-.111,0,.75,()=>tower(b,c,true))
  if(id===0){for(let i=0;i<3;i++)b.pole('#b97745',.311,.041+i*.062,.093,.044,.389,.044,7,Math.PI/2)}
  else if(id===13||combo===7){b.pole(beam,.26,.151,.278,.027,.29);b.box(roof,.26,.294,.278,.153,.118,.16);b.box(cream,.26,.302,.363,.101,.02,.012)}
  else if(id===8){b.box(beam,.304,.151,.19,.15,.305,.115);for(let i=0;i<4;i++)b.box([cream,roof,fir,gold][i],.26+i*.029,.218,.208,.027,.11,.089)}
  else if(id===10||combo===14){for(let i of [-1,1]){b.box(ink,i*.209,.133,.333,.125,.241,.124); b.pole(gold,i*.209,.131,.411,.041,.015,.041,10,Math.PI/2)}}
  else if(id===11||combo===15){
   b.box(ink,-.04,.617,.028,.317,.21,.198)
   b.pole(cream,0,.607,.119,.093,.104,.093,10,Math.PI/2)
   b.pole(glass,0,.607,.174,.067,.033,.067,10,Math.PI/2)
  }else tree(b,.322,.139,.905,false,id===9?'#ff99ab':'#80c456')
  tree(b,-.332,-.257,.78)
 }
}
export function tileGeometry(id,combo,pos,season){
 const b=new Kit(), r=random(pos*13+77), snow=season===3
 const rim=snow?'#b5d7e3':'#79a74a', grass=['#a8da6c','#9bd65c','#e6bc62','#ecf6f3'][season]
 const stripe=['#f6b044','#47aece','#ea7660','#4eb689','#ffe896'][id>>2]
 b.box('#7b735e',0,-.235,0,.974,.195,.974)
 b.box('#d8ab77',0,-.153,0,.982,.115,.982)
 b.box(rim,0,-.069,0,.994,.086,.994)
 b.box(grass,0,-.019,0,.998,.054,.998)
 for(let a=0;a<4;a++){
  b.nest(0,0,0,a*Math.PI/2,1,()=>{
   b.box(stripe,0,.014,.444,.825,.018,.075)
   b.box('#ffefbd',0,.016,.478,.88,.017,.02)
   for(let j=0;j<4;j++){
    let h=.1+r()*.11
    b.box(j%2?'#c59868':'#b88c6f',j*.24-.37,-.1-h*.5,.477,.197,h,.051+r()*.04)
   }
   for(let j=0;j<3;j++){
    b.ball(j===1?(snow?'#82a3c3':cream):['#84b740','#58ac59','#df6d26','#699b93'][season],-.31+r()*.13,.038,.331+r()*.065,.034,.036+r()*.04,.033)
   }
  })
 }
 feature(b,id,combo)
 if(snow){
  for(let k=0;k<4;k++)b.ball('#f8ffff',-.356,.036,.285-.19*k,.092,.038,.075)
 }
 if(combo>=0){
  b.pole(beam,-.363,.257,.34,.013,.51)
  b.box('#fff1ae',-.279,.449,.34,.169,.115,.024)
  b.box('#ee692e',-.286,.45,.356,.063,.063,.025,0,0,.785)
 }
 return b.finish()
}
export function buildObject(kind){
 const b=new Kit()
 if(kind==='boat')boat(b)
 if(kind==='rotor'){
  b.pole(gold,0,0,0,.033,.041,.033,9,Math.PI/2)
  for(let a of [0,1.57,3.14,4.71]){
   b.rod(beam,[0,0,0],[Math.cos(a)*.225,Math.sin(a)*.225,0],.011)
   b.box(cream,Math.cos(a)*.155,Math.sin(a)*.155,.002,.155,.055,.017,0,0,a)
  }
 }
 if(kind==='rock'){
  b.ball('#699691',0,-.128,0,.373,.218,.273)
  b.ball('#abc584',-.089,-.07,0,.164,.129,.177)
  b.ball('#65868a',.352,-.139,-.226,.136,.205,.134)
 }
 if(kind==='islet'){
  b.ball('#b7986b',0,-.12,0,.674,.28,.498,1)
  b.ball('#a5cc5b',0,.026,0,.592,.165,.443,1)
  b.nest(0,.135,0,0,1.24,()=>tower(b))
  pine(b,-.33,.079,.83)
 }
 if(kind==='gull'){
  for(const j of [-1,1]){
   b.box('#fffef5',j*.067,0,0,.146,.027,.071,0,0,j*.41)
   b.box(ink,j*.153,.022,0,.063,.016,.039,0,0,-j*.31)
  }
  b.ball(cream,0,-.026,0,.045,.041,.087)
  b.ball(gold,0,-.026,.085,.014,.017,.023)
 }
 if(kind.startsWith('visitor')){
  const shade=['#e45837','#4b86b7','#f1a53e','#bf77af'][+kind.slice(-1)]
  b.pole(shade,0,.068,0,.047,.103,.029)
  b.ball('#ffd7a5',0,.136,.005,.051,.057,.052)
  b.ball('#483842',0,.169,-.009,.06,.041,.055)
  b.pole(cream,0,.188,0,.084,.015,.084,10)
  b.pole(shade,0,.203,0,.052,.035,.041,8)
  for(let x of [-.022,.022])b.ball(ink,x,.137,.05,.006,.008,.006)
 }
 if(kind==='hero'){
  b.pole(gold,0,.092,0,.065,.131,.041)
  b.ball('#f8bc88',0,.198,.009,.074,.078,.069,1)
  b.ball('#563942',0,.234,-.013,.085,.069,.087,1)
  b.box(roof,0,.145,0,.127,.028,.124)
  b.box(roof,-.073,.145,-.054,.097,.026,.033,0,-.3,.26)
  for(let x of [-.032,.032]){
   b.ball(ink,x,.201,.067,.008,.012,.009)
   b.box(ink,x,.028,0,.034,.047,.044)
  }
 }
 return b.finish()
}
