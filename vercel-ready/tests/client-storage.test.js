const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const appPath=path.join(__dirname,'../app.js');
const source=fs.readFileSync(fs.existsSync(appPath)?appPath:path.join(__dirname,'../public/app.js'),'utf8');
function browser(storageMode,fetcher){
 const elements=new Map(),local=new Map(),session=new Map();
 function element(selector){if(!elements.has(selector))elements.set(selector,{value:'',textContent:'',innerHTML:'',hidden:true,scrollLeft:0,scrollTop:0,classList:{toggle(){}},addEventListener(){},querySelectorAll(){return []},click(){}});return elements.get(selector)}
 const document={documentElement:{dataset:{storage:storageMode}},querySelector:element,querySelectorAll(){return []}};
 const context={document,location:{protocol:'https:'},localStorage:{getItem:key=>local.get(key)||null,setItem:(key,value)=>local.set(key,value)},sessionStorage:{getItem:key=>session.get(key)||null,setItem:(key,value)=>session.set(key,value),removeItem:key=>session.delete(key)},fetch:fetcher,XlsxLite:{read:async()=>[],write:async()=>({}),download(){}},setTimeout:()=>0,clearTimeout(){},console,alert(){},confirm:()=>true,Blob};
 vm.runInNewContext(source,context);
 return {element,local,session};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('shared deployment asks for a key and sends it on saves',async()=>{
 const requests=[];
 const fetcher=async(url,options={})=>{
  requests.push({url,options});
  const authorization=options.headers?.authorization;
  if(authorization!=='Bearer secret')return {status:401,ok:false,json:async()=>({error:'访问口令不正确'})};
  if(options.method==='PUT')return {status:200,ok:true,json:async()=>({revision:1})};
  return {status:200,ok:true,json:async()=>({revision:0,players:[],matches:{},nextId:1,manualSlots:[],blockedSlots:[],settings:{}})};
 };
 const b=browser(undefined,fetcher);
 await tick();
 assert.equal(b.element('#accessGate').hidden,false);
 assert.equal(b.element('#accessKeyField').hidden,false);
 b.element('#accessKey').value='secret';
 b.element('#accessForm').onsubmit({preventDefault(){}});
 await tick();
 assert.equal(b.element('#accessGate').hidden,true);
 assert.equal(b.element('#storageMode').textContent,'数据由服务器共享保存');
 b.element('#generateTableBtn').onclick();
 await tick();
 assert(requests.some(x=>x.options.method==='PUT'&&x.options.headers.authorization==='Bearer secret'));
 assert.equal(b.session.get('debate-bracket-access-key'),'secret');
});

test('explicit static deployment keeps browser storage without calling API',()=>{
 let calls=0;
 const b=browser('local',async()=>{calls++;throw Error('unexpected network request')});
 assert.equal(calls,0);
 assert.equal(b.element('#statTotal').textContent,0);
});
