import * as T from 'three'
import {random} from './life.js'
const light=[
 [0x117ad0,0x8bdbf4,0xfff5d2,0xffffd2],
 [0x0065b9,0x69cdf0,0xfff1c9,0xfff7ae],
 [0x433473,0xfb8d73,0xffd79b,0xffe881],
 [0x0c1346,0x484d9e,0xc6e5fd,0xe2fcff]
]
const vert=`varying vec3 ray;
void main(){
 ray=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 gl_Position.z=gl_Position.w*.999998;
}`
const frag=`
varying vec3 ray;
uniform vec3 zenith,low,haze,disc;
uniform float t,night;
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.11369,.13787,.1117));
 v+=dot(v,v.yzx+19.19);
 return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
void main(){
 vec3 n=normalize(ray);
 float h=max(0.,n.y);
 vec2 p=n.xz/(h+.13);
 vec3 c=mix(low,zenith,smoothstep(.04,.61,h));
 float d=distance(n,normalize(vec3(-.83,.143,-.55)));
 float g=clamp(1.-d/.64,0.,1.);
 float cumulus=noise(p*1.42+vec2(t*.008,0.))*.60+
  noise(p*3.4+vec2(t*.018,0.))*.25+noise(p*7.+t*.022)*.15;
 float puff=smoothstep(.51,.526,cumulus)*smoothstep(.012,.16,h);
 vec3 clouds=mix(haze,vec3(1.,1.,.99),smoothstep(.495,.675,cumulus));
 c=mix(c,clouds,puff*(.85-night*.62));
 vec2 s=(n.xz/(h+.5))*74.;
 vec2 f=fract(s)-.5;
 float stars=smoothstep(.965,.984,hash(floor(s)))*(1.-smoothstep(.019,.089,length(f)));
 c+=night*stars*(.77+.23*sin(t*2.4+s.x*14.22))*smoothstep(.04,.16,h);
 c=mix(c,haze,1.-smoothstep(0.,.139,h));
 c+=disc*pow(g,4.)*.41;
 c=mix(c,disc,1.-smoothstep(.049,.052,d));
 gl_FragColor=vec4(c,1.);
}`
function sky(){
 const uniforms={t:{value:0},night:{value:0}}
 for(const key of ['zenith','low','haze','disc'])uniforms[key]={value:new T.Color()}
 const m=new T.Mesh(new T.SphereGeometry(35,36,24),new T.ShaderMaterial({
  vertexShader:vert,fragmentShader:frag,uniforms,side:T.BackSide,depthWrite:false
 }))
 m.renderOrder=20
 return m
}
export class Lookout{
 constructor(world){
  this.world=world
  this.cam=new T.PerspectiveCamera(48,1,.04,140)
  this.sky=sky()
  this.world.scene.add(this.sky)
  this.sky.visible=false
  this.people=[]
  const r=random(12)
  for(let j=0;j<8;j++){
   const m=world.object('visitor'+(j%4))
   m.visible=false
   world.scene.add(m)
   this.people.push({m,j,r:r()})
  }
 }
 start(){
  const w=this.world
  this.step=w.s
  this.sky.visible=true
  this.rotate=true;this.angle=.80;this.pitch=.207;this.zoom=1;this.last=0
  const uni=this.sky.material.uniforms
  ;['zenith','low','haze','disc'].forEach((k,i)=>uni[k].value.setHex(light[w.s][i],T.LinearSRGBColorSpace))
  uni.night.value=w.s===3?1:0
  w.sea.uniforms.haze.value.copy(uni.haze.value)
  w.sea.uniforms.photo.value=1
  for(let spot of w.spots)spot.node.visible=false
  for(const {m,kind,i} of w.decor)if(kind==='islet'||kind==='rock'&&i%2===0)m.visible=false
  const roads=[]
  for(let p of w.plots.keys()){
   let x=p%5-2,z=Math.floor(p/5)-2
   if(w.plots.has(p+1)&&x!==2)roads.push([x+.5,z-.47,0,.94])
   if(w.plots.has(p+5))roads.push([x-.47,z+.5,.94,0])
  }
  this.roads=roads
  const ext=[...w.plots.keys()].map(p=>Math.hypot(p%5-2,Math.floor(p/5)-2))
  this.span=Math.max(...ext)+.84
 }
 stop(){
  this.sky.visible=false
  for(const {m} of this.people)m.visible=false
  for(let spot of this.world.open)this.world.spots[spot].node.visible=true
  for(const {m} of this.world.decor)m.visible=true
  this.world.sea.uniforms.photo.value=0
 }
 turn(dx,dy){
  this.rotate=false
  this.angle-=dx*.008
  this.pitch=T.MathUtils.clamp(this.pitch+dy*.005,.104,1.28)
 }
 magnify(z){this.zoom=T.MathUtils.clamp(this.zoom*z,.63,2.85)}
 draw(time){
  const {scene,w,h,gl}=this.world
  const t=time/1000
  if(this.rotate&&this.last)this.angle+=Math.min(.067,t-this.last)*.129
  this.last=t
  const {cam,angle,pitch,zoom}=this
  cam.aspect=w/h
  cam.fov=cam.aspect<.85?57:49
  let range=Math.max(this.span*2.03/Math.min(1,cam.aspect),this.span*1.78,4.7)+.16
  cam.zoom=zoom;cam.updateProjectionMatrix()
  const y=this.span*.055+.135
  cam.position.set(Math.sin(angle)*Math.cos(pitch)*range,y+Math.sin(pitch)*range,Math.cos(angle)*Math.cos(pitch)*range)
  cam.lookAt(0,y,0)
  this.sky.position.copy(cam.position)
  this.sky.material.uniforms.t.value=t
  for(const {m,j,r} of this.people){
   if(j>=this.roads.length*.46){m.visible=false;continue}
   const [x,z,dx,dz]=this.roads[Math.floor(this.roads.length*r)]
   m.visible=true
   const u=t*(.69+r*.54)+j*1.271
   const pos=.5+Math.sin(u)*.472
   m.position.set(x+pos*dx,.027+Math.abs(Math.sin(t*8+j))*.009,z+pos*dz)
   m.rotation.y=Math.atan2(dx,dz)+(Math.cos(u)<0?Math.PI:0)
   m.rotation.z=.116*Math.sin(t*8+j)
  }
  gl.render(scene,cam)
 }
}
