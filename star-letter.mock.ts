// The built-in preview daemon keeps a mock for the lifetime of this process.
const values=new Map()
let version=0
export default {
 'storage.get':async({key})=>values.get(key)??{value:null,version:0,source:'cloud'},
 'storage.set':async({key,value})=>{
  values.set(key,{value,version:++version,source:'cloud'})
  return {ok:true,version}
 }
}
