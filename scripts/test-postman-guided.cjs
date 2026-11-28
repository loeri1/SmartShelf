// Executes the saved collection's requests and scripts against a dedicated test API.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
require('dotenv').config({path:path.resolve(__dirname,'../backend/.env')});
async function main(){
 if(!process.env.TEST_API_URL)throw Error('Set TEST_API_URL to a dedicated test backend; this creates retained sample history.');
 const filename=process.env.POSTMAN_COLLECTION || 'postman/SmartShelf_COMPLETE_Ordered_Testing.postman_collection.json';
 const collection=JSON.parse(fs.readFileSync(path.resolve(__dirname,'..',filename)));
 const vars=new Map(collection.variable.map(v=>[v.key,v.value]));
 const env=new Map([['baseUrl',process.env.TEST_API_URL],['email',process.env.INITIAL_MANAGER_EMAIL],['password',process.env.INITIAL_MANAGER_PASSWORD]]);
 const interpolate=s=>s.replace(/\{\{([^}]+)\}\}/g,(_,k)=>{const v=env.has(k)?env.get(k):vars.get(k);assert.notEqual(v,undefined,'Missing variable '+k);return String(v);});
 let count=0;const endpoints=new Set();
 for(const folder of collection.item)for(const item of folder.item){
  const local=new Map(),headers={};
  const pm={variables:{set:(k,v)=>local.set(k,v)},request:{headers:{upsert:h=>{headers[h.key]=h.value;}}},collectionVariables:{get:k=>vars.get(k),set:(k,v)=>vars.set(k,v)},test:(_n,fn)=>fn(),expect:v=>({to:{eql:x=>assert.deepEqual(v,x)}})};
  for(const e of item.event||[])if(e.listen==='prerequest')vm.runInNewContext(e.script.exec.join('\n'),{pm,Date});
  const request=item.request;for(const h of request.header||[])headers[h.key]=interpolate(h.value);
  if(request.auth?.type==='bearer'){
    const bearer=request.auth.bearer.find(v=>v.key==='token').value;
    headers.Authorization='Bearer '+bearer.replace(/\{\{([^}]+)\}\}/g,(_,k)=>String(local.has(k)?local.get(k):env.has(k)?env.get(k):vars.get(k)||''));
  }
  const url=typeof request.url==='string'?request.url:request.url.raw;
  const response=await fetch(interpolate(url),{method:request.method,headers,...(request.body?{body:interpolate(request.body.raw)}:{})});
  const data=await response.json();
  pm.response={code:response.status,json:()=>data,to:{have:{status:expected=>assert.equal(response.status,expected,item.name+' '+JSON.stringify(data))}}};
  for(const e of item.event||[])if(e.listen==='test')vm.runInNewContext(e.script.exec.join('\n'),{pm});
  endpoints.add(request.method+' '+url.split('?')[0].replace(/\{\{(?!baseUrl)[^}]+\}\}/g,':id'));
  console.log(item.name+': '+response.status+' PASS');count++;
 }
 assert.ok(endpoints.size>=20);console.log(`${count} requests passed, ${endpoints.size} unique method/path endpoints. No tokens exported.`);
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
