const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {validateState,emptyState}=require('../lib/state');

const source=fs.readFileSync(path.join(__dirname,'../api/state.js'),'utf8');
function makeHandler(store,env={BRACKET_ACCESS_KEY:'secret',DATABASE_URL:'postgres://example'}){
 const sql=async(strings,...values)=>{
  const statement=strings.join('?').trim();
  if(statement.startsWith('CREATE TABLE'))return [];
  if(statement.startsWith('INSERT INTO')){if(!store.row)store.row={revision:0,payload:JSON.parse(values[0])};return []}
  if(statement.startsWith('SELECT revision'))return [{revision:store.row.revision,payload:store.row.payload}];
  if(statement.startsWith('UPDATE debate_bracket_state')){
   if(store.row.revision!==values[1])return [];
   store.row={revision:store.row.revision+1,payload:JSON.parse(values[0])};
   return [{revision:store.row.revision}];
  }
  throw Error(`Unexpected query: ${statement}`);
 };
 const module={exports:{}};
 vm.runInNewContext(source,{module,Buffer,process:{env},console,require:name=>name==='@neondatabase/serverless'?{neon:()=>sql}:name==='../lib/state'?require('../lib/state'):require(name)});
 return module.exports;
}
async function request(handler,method,body,key='secret'){
 const res={headers:{},setHeader(name,value){this.headers[name]=value},status(code){this.code=code;return this},json(value){this.body=value;return this}};
 await handler({method,body,headers:{authorization:key?`Bearer ${key}`:''}},res);
 return res;
}

test('shared API requires an access key and database configuration',async()=>{
 const store={};
 assert.equal((await request(makeHandler(store,{DATABASE_URL:'postgres://example'}),'GET')).code,503);
 assert.equal((await request(makeHandler(store,{BRACKET_ACCESS_KEY:'secret'}),'GET')).code,503);
 assert.equal((await request(makeHandler(store),'GET',undefined,'wrong')).code,401);
 assert.equal(store.row,undefined);
});

test('shared API persists state and rejects stale writes',async()=>{
 const store={},first=makeHandler(store),second=makeHandler(store);
 const initial=await request(first,'GET');
 assert.equal(initial.code,200);
 assert.deepEqual(initial.body.players,[]);
 const update={...emptyState(),revision:0,nextId:2,players:[{id:'0001',name:'甲',grade:'7',school:'甲校',times:'1月1日上午',special:'否',high:'否',fruit:'否'}]};
 const saved=await request(first,'PUT',update);
 assert.equal(saved.code,200);
 assert.equal(saved.body.revision,1);
 const readElsewhere=await request(second,'GET');
 assert.equal(readElsewhere.body.players[0].name,'甲');
 assert.equal((await request(second,'PUT',update)).code,409);
 assert.equal(store.row.revision,1);
 assert.equal(readElsewhere.headers['Cache-Control'],'no-store');
});

test('invalid players and match references are rejected',async()=>{
 const handler=makeHandler({});
 await request(handler,'GET');
 const invalid={...emptyState(),revision:0,nextId:2,players:[{id:'0001'}],matches:{'2027-01-01|09:00':['0002']}};
 assert.equal(validateState(invalid),'对阵包含不存在的选手或人数不正确');
 assert.equal((await request(handler,'PUT',invalid)).code,400);
});
