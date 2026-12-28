import {build,transform} from 'esbuild'
import {readFileSync,mkdirSync,writeFileSync,copyFileSync,readdirSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
const embed=(path,mime)=>'data:'+mime+';base64,'+readFileSync(path).toString('base64')
for(let d of ['dist/assets','release'])mkdirSync(d,{recursive:true})
const html=read('index.html')
const css=(await transform(read('src/style.css'),{loader:'css',minify:true})).code
writeFileSync('dist/index.html',html.replaceAll('./dist/','./'))
writeFileSync('dist/style.css',css)
for(const name of readdirSync('assets'))copyFileSync('assets/'+name,'dist/assets/'+name)
for(const standalone of [false,true]){
 const result=await build({
  entryPoints:['src/main.js'],bundle:true,format:'iife',write:false,target:'es2020',minify:true,
  legalComments:'inline',charset:'utf8',define:{OFFLINE:String(standalone),TRACK:standalone?JSON.stringify(embed('assets/shore.mp3','audio/mpeg')):'""'}
 })
 const code='/*\n'+read('docs/three-LICENSE.txt').trim()+'\n*/\n'+result.outputFiles[0].text
 if(!standalone){
  if(code.includes('localStorage')||code.includes('island:standalone'))throw Error('Unwanted local persistence in platform build')
  writeFileSync('dist/app.js',code)
 }else{
  const style=css.replace(/url\(["']?(assets\/[\w.-]+\.webp)["']?\)/g,(m,url)=>'url('+embed(url,'image/webp')+')')
  const doc=html.replace(/<link rel="stylesheet".*?>/,()=>'<style>'+style+'</style>')
   .replace(/<script defer.*?<\/script>/g,'')
   .replace('</body>',()=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script></body>')
  if(doc.includes('url(assets/'))throw Error('Unembedded style asset')
  writeFileSync('release/把一生拼成岛.html',doc)
 }
}
console.log('Built platform folder and standalone edition')
