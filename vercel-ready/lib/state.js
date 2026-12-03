const emptyState=()=>({players:[],matches:{},nextId:1,manualSlots:[],blockedSlots:[],settings:{}});

function validateState(input){
 if(!input||!Number.isSafeInteger(input.revision)||input.revision<0)return '数据版本无效';
 if(!Array.isArray(input.players)||!input.matches||Array.isArray(input.matches)||typeof input.matches!=='object'||!Number.isInteger(input.nextId)||input.nextId<1||input.nextId>10000||!Array.isArray(input.manualSlots)||!Array.isArray(input.blockedSlots)||!input.settings||Array.isArray(input.settings)||typeof input.settings!=='object')return '数据格式不正确';
 if(input.players.length>9999)return '选手数量已达上限';
 const ids=new Set();
 for(const player of input.players){if(!player||!/^\d{4}$/.test(player.id)||ids.has(player.id))return '选手 ID 无效或重复';ids.add(player.id)}
 for(const pair of Object.values(input.matches))if(!Array.isArray(pair)||pair.length>2||pair.some(id=>!ids.has(id)))return '对阵包含不存在的选手或人数不正确';
 if(input.manualSlots.some(x=>typeof x!=='string')||input.blockedSlots.some(x=>typeof x!=='string'))return '时段格式不正确';
 return null;
}

function payloadOf(input){return {players:input.players,matches:input.matches,nextId:input.nextId,manualSlots:input.manualSlots,blockedSlots:input.blockedSlots,settings:input.settings}}

module.exports={emptyState,validateState,payloadOf};
