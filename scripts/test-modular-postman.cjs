const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
require('dotenv').config({path:path.resolve(__dirname,'../backend/.env')});
async function main(){
 if(!process.env.TEST_API_URL)throw Error('Set TEST_API_URL to a dedicated test backend.');
 const {collection:c}=require('./build-modular-postman.cjs').build();
 let total=0;
 for(const module of c.item.slice(1))for(const demo of module.item.filter(i=>i.name.startsWith('A -'))){
  const vars=new Map(c.variable.map(v=>[v.key,v.value]));
  const env=new Map([['baseUrl',process.env.TEST_API_URL],['email',process.env.INITIAL_MANAGER_EMAIL],['password',process.env.INITIAL_MANAGER_PASSWORD],['newUserPassword',require('node:crypto').randomBytes(12).toString('base64url')]]);
  const interpolate=s=>s.replace(/\{\{([^}]+)\}\}/g,(_,k)=>{const v=env.has(k)?env.get(k):vars.get(k);assert.notEqual(v,undefined,'Missing '+k);return String(v);});
  for(const item of [c.item[0].item[0],...demo.item]){
   const headers={},local=new Map();const pm={collectionVariables:{get:k=>vars.get(k),set:(k,v)=>vars.set(k,v)},variables:{set:(k,v)=>local.set(k,v)},request:{headers:{upsert:h=>headers[h.key]=h.value}},test:(_n,fn)=>fn(),expect:v=>({to:{eql:x=>assert.deepEqual(v,x)}})};
   for(const e of item.event||[])if(e.listen==='prerequest')vm.runInNewContext(e.script.exec.join('\n'),{pm,Date,Intl});
   for(const h of item.request.header||[])headers[h.key]=interpolate(h.value);
   if(item.request.auth?.type==='bearer')headers.Authorization='Bearer '+local.get('token');
   const r=await fetch(interpolate(item.request.url),{method:item.request.method,headers,...(item.request.body?{body:interpolate(item.request.body.raw)}:{})});
   const data=await r.json();pm.response={code:r.status,json:()=>data,to:{have:{status:s=>assert.equal(r.status,s,item.name+' '+JSON.stringify(data))}}};
   for(const e of item.event||[])if(e.listen==='test')vm.runInNewContext(e.script.exec.join('\n'),{pm});total++;
  }
  console.log(module.name+': '+demo.item.length+' guided requests PASS');
 }
 console.log(total+' total requests including separate module logins passed. Reference alternatives were not run blindly.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
