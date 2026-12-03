const {timingSafeEqual}=require('node:crypto');
const {emptyState,validateState,payloadOf}=require('../lib/state');

let database,ready;
function authorized(header,secret){
 if(typeof header!=='string'||!header.startsWith('Bearer '))return false;
 const supplied=Buffer.from(header.slice(7)),expected=Buffer.from(secret);
 return supplied.length===expected.length&&timingSafeEqual(supplied,expected);
}
function getDatabase(){
 const url=process.env.DATABASE_URL||process.env.POSTGRES_URL;
 if(!url)return null;
 if(!database)database=require('@neondatabase/serverless').neon(url);
 return database;
}
async function initialize(sql){
 if(!ready)ready=(async()=>{
  await sql`CREATE TABLE IF NOT EXISTS debate_bracket_state (id SMALLINT PRIMARY KEY CHECK (id = 1), revision BIGINT NOT NULL DEFAULT 0, payload JSONB NOT NULL)`;
  await sql`INSERT INTO debate_bracket_state (id, revision, payload) VALUES (1, 0, ${JSON.stringify(emptyState())}::jsonb) ON CONFLICT (id) DO NOTHING`;
 })().catch(error=>{ready=null;throw error});
 await ready;
}
function send(res,status,body){res.status(status).json(body)}

module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'&&req.method!=='PUT')return send(res,405,{error:'Method not allowed'});
 const secret=process.env.BRACKET_ACCESS_KEY;
 if(!secret)return send(res,503,{error:'尚未配置 BRACKET_ACCESS_KEY 访问口令'});
 if(!authorized(req.headers.authorization,secret))return send(res,401,{error:'访问口令不正确'});
 const sql=getDatabase();
 if(!sql)return send(res,503,{error:'尚未连接数据库，请配置 DATABASE_URL'});
 try{
  await initialize(sql);
  if(req.method==='GET'){
   const [row]=await sql`SELECT revision, payload FROM debate_bracket_state WHERE id = 1`;
   const payload=typeof row.payload==='string'?JSON.parse(row.payload):row.payload;
   return send(res,200,{...payload,revision:Number(row.revision)});
  }
  const input=typeof req.body==='string'?JSON.parse(req.body):req.body;
  if(Buffer.byteLength(JSON.stringify(input??null))>10_000_000)return send(res,413,{error:'数据文件超过 10 MB'});
  const error=validateState(input);
  if(error)return send(res,400,{error});
  const payload=payloadOf(input);
  const updated=await sql`UPDATE debate_bracket_state SET revision = revision + 1, payload = ${JSON.stringify(payload)}::jsonb WHERE id = 1 AND revision = ${input.revision} RETURNING revision`;
  if(updated.length)return send(res,200,{...payload,revision:Number(updated[0].revision)});
  const [current]=await sql`SELECT revision, payload FROM debate_bracket_state WHERE id = 1`;
  return send(res,409,{error:'数据已被其他窗口更新，请刷新页面',current:{...(typeof current.payload==='string'?JSON.parse(current.payload):current.payload),revision:Number(current.revision)}});
 }catch(error){console.error('Shared state request failed:',error);return send(res,500,{error:'共享数据库暂时不可用，请稍后重试'})}
};
