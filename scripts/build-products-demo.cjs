const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const {collection:master}=require('./build-modular-postman.cjs').build();
const c=structuredClone(master),demo=master.item.find(f=>f.name==='02 - Products').item.find(f=>f.name.startsWith('A -'));
c.info={...c.info,name:'SmartShelf - Products ONLY - Start to Finish',_postman_id:'4e98eb9d-90c1-42ad-a350-6abef94473a2',description:'Run the entire single folder: login, connection check, setup, POST/GET/PUT/PATCH/DELETE and cleanup. No reference alternatives. One iteration. Expected final GET 404 is a passing deletion check.'};
const steps=structuredClone([...master.item[0].item,...demo.item]);
const labels=['LOGIN as manager','GET current user','SETUP create dedicated supplier','POST create product - price 20','GET verify price 20','PUT update product - price 99','GET verify price 99','PATCH update name and price 149','GET verify price 149 and cost 30','DELETE demo product','GET confirm deletion - expected 404','CLEANUP delete dedicated supplier'];
steps.forEach((item,i)=>{item.name=String(i+1).padStart(2,'0')+' '+labels[i];const h=crypto.createHash('md5').update(c.info._postman_id+item.name).digest('hex');item.id=`${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;
 // Run each listener as one script with isolated blocks, as Postman does.
 item.event=['prerequest','test'].map(listen=>({listen,script:{type:'text/javascript',exec:item.event.filter(e=>e.listen===listen).flatMap(e=>['{',...e.script.exec,'}'])}})).filter(e=>e.script.exec.length);
});
c.item=[{name:'Products demo - run ALL 12 requests',id:'51aec0b0-fd60-4de6-b95b-b9ae8f41fa62',item:steps}];
fs.writeFileSync(path.join(root,'postman/SmartShelf_PRODUCTS_ONLY.postman_collection.json'),JSON.stringify(c,null,2));
if(process.argv.includes('--private')){const cfg=require('dotenv').parse(fs.readFileSync(path.join(root,'backend/.env')));c.info.name='SmartShelf - PRIVATE Products ONLY - Start to Finish';c.info._postman_id='e1b96a97-38aa-4f75-a5a1-8dd34d438987';
 c.info.description+=' Private credentials included. Select No Environment; keep this file local.';
 for(const i of steps){i.request.url=i.request.url.replace('{{baseUrl}}','http://127.0.0.1:'+cfg.PORT+'/api');if(i.request.url.endsWith('/auth/login'))i.request.body.raw=JSON.stringify({email:cfg.INITIAL_MANAGER_EMAIL,password:cfg.INITIAL_MANAGER_PASSWORD},null,2);}
 fs.writeFileSync(path.join(root,'tmp/postman-local/SmartShelf_PRODUCTS_ONLY_PRIVATE.postman_collection.json'),JSON.stringify(c,null,2),{mode:0o600});
}
console.log('Generated Products-only collection: login plus complete 12-request demonstration.');
