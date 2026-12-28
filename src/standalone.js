// Bundled only into the independent file:// edition.
const name='island:standalone:v1'
export function read(){return JSON.parse(localStorage.getItem(name)||'null')}
export function write(v){localStorage.setItem(name,JSON.stringify(v))}
