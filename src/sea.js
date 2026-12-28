import * as T from 'three'
import {random,openCells,season} from './life.js'
import {tileGeometry,buildObject} from './models.js'
import {Lookout} from './lookout.js'
export const xyz=p=>[p%5-2,Math.floor(p/5)-2]
const point=new T.Vector3()
const waterVert=`
 varying vec2 wp;
 void main(){
  vec4 world=modelMatrix * vec4(position,1.);
  wp=world.xz;
  gl_Position=projectionMatrix*viewMatrix*world;
 }`
const waterFrag=`
 varying vec2 wp;
 uniform float clock,photo;
 uniform vec3 haze;
 uniform sampler2D land;
 uniform vec3 nearC,farC,sky;
 float hash(vec2 uv){return fract(sin(dot(mod(uv,91.),vec2(41.13,53.17)))*9447.17);}
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
 }
 void main(){
  vec2 p=wp;
  float t=clock;
  float w=noise(p*1.9+vec2(t*.12,-t*.06));
  float n=noise(p*.75-vec2(t*.075,t*.07));
  float z=noise(p*vec2(4.,7.)+w+t*.15);
  float shore=texture2D(land,(p+5.+vec2(w-.5,z-.5)*.13)/10.).r;
  float grad=smoothstep(.5,7.,length(p+vec2(1.8,1.8))+.9*n);
  vec3 c=mix(nearC,farC,grad*.92);
  c+=.023*(smoothstep(.32,.38,w)+smoothstep(.6,.64,n)-.8);
  c+=nearC*.14*smoothstep(.08,.96,shore);
  float line=abs(fract(shore*1.95-t*.27+w*.25)-.53);
  c=mix(c,sky,.39*smoothstep(.16,.42,shore)*(1.-smoothstep(.015,.067,line)));
  c=mix(c,sky,smoothstep(.883,.969,shore)*.63);
  c*=1.-.32*smoothstep(.989,1.,shore);
  float a=noise(p*vec2(2.,4.)+t*.077+n*.95);
  c+=sky*(.055*smoothstep(.67,.74,a)+.072*smoothstep(.809,.869,z));
  vec2 d=vec2(1.3,4.5);
  vec2 q=mat2(.79,.61,-.61,.79)*p*d+vec2(t*.14,n*.76+sin(t*.79+w)*.4);
  vec2 f=fract(q)-.5;
  float glitter=smoothstep(.81,.99,sin(hash(floor(q))*85.+t*1.85));
  c+=sky*.79*glitter*(1.-smoothstep(.06,.25,length(f*vec2(1.,1.73))));
  if(photo>.5){
   float dist=length(p);
   c=mix(c,haze,smoothstep(11.,48.,dist));
   float reflected=abs(dot(p,vec2(.55,-.83)));
   float away=smoothstep(.0,6.,dot(-p,vec2(.83,.55)));
   c+=vec3(1.,.74,.31)*away*(1.-smoothstep(.0,1.75+dist*.07,reflected))*.6*smoothstep(.41,.72,z);
  }
  gl_FragColor=vec4(c,1.);
 }`
const themes=[
 [0x4ddbcc,0x158dcc,0xeffff6,0xffefd3,0xc7edff],
 [0x26cecb,0x087dc5,0xfffce4,0xffeda8,0xe2f8ff],
 [0xf4bc8d,0x716ba6,0xffefd0,0xffc071,0xffe7dd],
 [0x669fca,0x233f77,0xb4e7ff,0xffdbbb,0xc1d2ff]
]
function seaMaterial(){
 const water=document.createElement('canvas')
 water.width=water.height=256
 const ctx=water.getContext('2d')
 const tex=new T.CanvasTexture(water)
 tex.flipY=false
 const uniforms={land:{value:tex},clock:{value:0},photo:{value:0},haze:{value:new T.Color()}}
 for(let key of ['nearC','farC','sky'])uniforms[key]={value:new T.Color()}
 const material=new T.ShaderMaterial({uniforms,vertexShader:waterVert,fragmentShader:waterFrag})
 return {material,uniforms,update:(s)=>{
  ctx.fillStyle='black';ctx.fillRect(0,0,256,256)
  ctx.fillStyle='white'
  for(let r=20;r>=0;r--){
   ctx.globalAlpha=r<3?.84:.057
   for(let p=0;p<25;p++)if(s.board[p]>=0){
    const [x,z]=xyz(p)
    ctx.beginPath();ctx.roundRect(128+x*25.6-12.8-r,128+z*25.6-12.8-r,25.6+2*r,25.6+2*r,r+.1);ctx.fill()
   }
  }
  ctx.globalAlpha=1;tex.needsUpdate=true
 }}
}
function markerGeometry(){
 const shape=new T.Shape()
 shape.moveTo(-.42,-.47);shape.lineTo(.42,-.47);shape.lineTo(.47,-.42);shape.lineTo(.47,.42);shape.lineTo(.42,.47);shape.lineTo(-.42,.47);shape.lineTo(-.47,.42);shape.lineTo(-.47,-.42);shape.closePath()
 const hole=new T.Path()
 hole.moveTo(-.434,-.434);hole.lineTo(-.434,.434);hole.lineTo(.434,.434);hole.lineTo(.434,-.434);hole.closePath()
 shape.holes.push(hole)
 return new T.ShapeGeometry(shape).rotateX(-Math.PI/2)
}
export class Sea{
 constructor(canvas){
  const small=innerWidth<=680
  this.gl=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'})
  const gl=this.gl
  gl.shadowMap.enabled=true
  gl.shadowMap.type=T.PCFSoftShadowMap
  gl.shadowMap.autoUpdate=false
  gl.setPixelRatio(Math.min(small?2:1.6,devicePixelRatio))
  this.scene=new T.Scene()
  this.cam=new T.OrthographicCamera(-5,5,5,-5,.1,120)
  this.sun=new T.DirectionalLight(0xffefd5,2.22)
  this.sun.position.set(-4,8,3)
  this.sun.castShadow=true
  const sh=this.sun.shadow
  sh.mapSize.set(1024,1024)
  Object.assign(sh.camera,{left:-4,right:4,bottom:-4,top:4,near:.2,far:19})
  sh.camera.updateProjectionMatrix()
  sh.normalBias=.013;sh.bias=-.00027
  this.sky=new T.HemisphereLight(0xe4f5ff,0xffc892,1.81)
  this.scene.add(this.sky,this.sun)
  this.sea=seaMaterial()
  const sea=new T.Mesh(new T.PlaneGeometry(120,120),this.sea.material)
  sea.rotation.x=-Math.PI/2;sea.position.y=-.255;this.scene.add(sea)
  this.mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
  this.cache={}
  this.decor=[]
  const r=random(612)
  for(let i=0;i<26;i++){
   const kind=i===0?'islet':i<4?'boat':i<9?'gull':'rock'
   const m=this.object(kind)
   this.scene.add(m)
   const a=i*2.427+1.17, radius=3.78+r()*2.99
   m.position.set(Math.sin(a)*radius,-.25,Math.cos(a)*radius)
   m.scale.setScalar((i===0?1.12:i<4?.86:i<9?.715:.77)*(.63+.61*r()))
   this.decor.push({m,kind,i,a})
  }
  this.plots=new Map()
  this.blades=[]
  this.hero=this.object('hero')
  this.scene.add(this.hero)
  this.light=new T.MeshBasicMaterial({color:0xfffbda,opacity:.73,transparent:true,depthWrite:false})
  this.wash=new T.MeshBasicMaterial({color:0xf5f7c5,opacity:.18,transparent:true,depthWrite:false})
  this.best=new T.MeshBasicMaterial({color:0xffcf47,opacity:.66,transparent:true,depthWrite:false})
  const geom=markerGeometry(),floor=new T.PlaneGeometry(.92,.92).rotateX(-Math.PI/2)
  this.spots=Array.from({length:25},(_,p)=>{
   const node=new T.Group(),[x,z]=xyz(p)
   node.position.set(x,-.026,z)
   const ring=new T.Mesh(geom,this.light),face=new T.Mesh(floor,this.wash)
   node.add(ring,face);this.scene.add(node)
   return {node,face}
  })
  this.tour=new Lookout(this);this.viewing=false;this.target=0;this.angle=0;this.s=0;this.focus=-1;this.snap=true
 }
 object(name){
  this.cache[name]??=buildObject(name)
  return new T.Mesh(this.cache[name],this.mat)
 }
 set(s,{play=true,animate=false}={}){
  this.state=s
  this.s=season(s)
  this.open=play?openCells(s):[]
  this.spots.forEach(({node},i)=>{node.visible=this.open.includes(i)})
  const theme=themes[this.s],u=this.sea.uniforms
  ;['nearC','farC','sky'].forEach((key,i)=>u[key].value.setHex(theme[i],T.LinearSRGBColorSpace))
  this.sun.color.setHex(theme[3]);this.sky.color.setHex(theme[4])
  this.sun.intensity=[2.12,2.33,1.98,1.69][this.s]
  this.sky.intensity=[1.91,1.97,2.04,1.84][this.s]
  this.sea.update(s)
  for(let p=0;p<25;p++){
   const tile=s.tiles.find(t=>t.pos===p),id=s.board[p],combo=tile?.combos[0]??-1
   const prev=this.plots.get(p)
   const signature=[id,combo,this.s].join()
   if(prev&&prev.name===signature)continue
   if(prev){
    this.scene.remove(prev);prev.geometry.dispose();this.plots.delete(p)
    this.blades=this.blades.filter(a=>a.parent!==prev)
   }
   if(id<0)continue
   const obj=new T.Mesh(tileGeometry(id,combo,p,this.s),this.mat)
   obj.castShadow=obj.receiveShadow=true;obj.name=signature
   const [x,z]=xyz(p);obj.position.set(x,0,z)
   this.scene.add(obj);this.plots.set(p,obj)
   if([4,5,1,3].includes(combo)){
    const blade=this.object('rotor')
    if([4,5].includes(combo))blade.position.set(-.12,.395,-.069)
    else blade.position.set(.262,.361,.042)
    obj.add(blade);this.blades.push(blade)
   }
  }
  this.birth=animate?{p:s.last?.pos,t:-1}:null
  const [x,z]=xyz(s.tiles.at(-1)?.pos??12)
  this.hero.position.set(x-.23,.032,z+.359)
  this.gl.shadowMap.needsUpdate=true
 }
 resize(w,h){
  this.gl.setSize(w,h,false);this.w=w;this.h=h;this.snap=true
 }
 draw(time,area,fast=false){
  const {left,top,width,height}=area
  const snap=fast||this.snap
  this.snap=false
  this.angle+=snap?this.target-this.angle:(this.target-this.angle)*.161
  if(Math.abs(this.target-this.angle)<.001)this.angle=this.target
  const a=.62+this.angle*Math.PI/2,el=.812
  const c=Math.cos(a),sn=Math.sin(a),k=Math.sin(el)
  const ext=[...this.plots.keys(),...this.open]
  let lx=5,hx=-5,ly=5,hy=-5
  for(let p of ext){
   const [x,z]=xyz(p)
   const u=c*x-sn*z,v=k*(sn*x+c*z)
   lx=Math.min(lx,u-.71);hx=Math.max(hx,u+.71)
   ly=Math.min(ly,v-(this.plots.has(p)?1.01:.52));hy=Math.max(hy,v+.72)
  }
  const scale=Math.min(width/Math.max(4,hx-lx+.42),height/Math.max(3.9,hy-ly+.25))
  this.scale=snap?scale:T.MathUtils.lerp(this.scale,scale,.21)
  const midX=(lx+hx)/2,midY=(ly+hy)/2
  this.cx=snap?midX:T.MathUtils.lerp(this.cx,midX,.24)
  this.cy=snap?midY:T.MathUtils.lerp(this.cy,midY,.24)
  const x=this.cx-(left+width/2)/this.scale,y=this.cy-(top+height/2)/this.scale
  const camera=this.cam
  Object.assign(camera,{left:x,right:x+this.w/this.scale,top:-y,bottom:-y-this.h/this.scale})
  camera.position.set(22*sn,22*Math.tan(el),22*c);camera.lookAt(0,0,0)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  const t=time*.001
  this.sea.uniforms.clock.value=t
  this.light.opacity=.715+.17*Math.sin(t*3.1)
  for(let i of this.open)this.spots[i].face.material=i===this.focus?this.best:this.wash
  let lift=0
  if(this.birth&&this.plots.has(this.birth.p)){
   if(this.birth.t<0)this.birth.t=time
   let u=fast?1:Math.min(1,(time-this.birth.t)/520)
   const m=this.plots.get(this.birth.p)
   lift=-.87*Math.exp(-u*6.1)*Math.cos(u*8.05)
   m.position.y=u>=1?0:lift
   if(u>=1)this.birth=null
   this.gl.shadowMap.needsUpdate=true
  }
  this.hero.position.y=.036+.017*Math.abs(Math.sin(t*3.5))+lift
  this.hero.rotation.y=a+Math.sin(t*1.16)*.4
  this.hero.rotation.z=.072*Math.sin(t*3.5)
  for(const blade of this.blades)blade.rotation.z=t*.97
  for(const {m,kind,i,a:phase} of this.decor){
   if(kind==='rock')continue
   if(kind==='boat'){
    const v=t*.066+phase,r=3.98+i*.39
    m.position.set(Math.sin(v)*r,-.241+Math.cos(i+t*2)*.024,Math.cos(v)*r)
    m.rotation.y=v;m.rotation.x=.06*Math.sin(i+t*1.84)
   }
   if(kind==='gull'){
    const v=t*.29+i*.18
    const r=3.22+.49*Math.sin(i*89)
    m.position.set(Math.sin(v)*r,1.971+.18*Math.cos(t*1.3+i),Math.cos(v)*r)
    m.rotation.y=v+Math.PI/2;m.rotation.z=.21*Math.sin(t*3.82+i)
   }
  }
  if(this.viewing)this.tour.draw(time)
  else this.gl.render(this.scene,camera)
 }
 project(p){
  const [x,z]=xyz(p)
  point.set(x,this.plots.has(p)?.22:.019,z).project(this.cam)
  return [(1+point.x)*this.w*.5,(1-point.y)*this.h*.5]
 }
}
export class Flat{
 constructor(canvas){
  canvas.hidden=true;this.scale=60;this.target=0
  document.body.classList.add('flat')
 }
 set(s,{play=true}={}){
  this.state=s;this.open=play?openCells(s):[];document.body.dataset.sky=season(s)
 }
 resize(){}
 draw(time,area){
  this.area=area;this.scale=Math.min(area.width,area.height)*.187
 }
 project(p){
  let [x,z]=xyz(p)
  for(let i=0;i<(this.target%4+4)%4;i++)[x,z]=[-z,x]
  const {left,top,width,height}=this.area
  return [left+width*.5+x*this.scale,top+height*.5+z*this.scale]
 }
}
