const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const id=s=>{const h=crypto.createHash('sha256').update('modular/'+s).digest('hex');return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;};
const clone=value=>structuredClone(value);
function build(){
 const source=JSON.parse(fs.readFileSync(path.join(root,'postman/SmartShelf.postman_collection.json')));
 const guided=require('./postman-guided.cjs').buildGuided(source),steps=guided.item.flatMap(f=>f.item);
 const collection=clone(guided);collection.info={name:'SmartShelf - Organized Website Modules',schema:'https://schema.getpostman.com/json/collection/v2.0.0/collection.json',_postman_id:id('collection'),description:'Every implemented backend endpoint, grouped by website function. Run login first. For each module, run its guided demo in order; GET verification requests make changes visible. Reference requests require the displayed IDs and valid workflow state. Do not Run Collection indiscriminately: references are alternatives, not a single sequence. Modules without all five methods explain the supported operations.'};
 collection.event=[];collection.variable.push({key:'today',value:'',type:'string'},{key:'newUserPassword',value:'',type:'string'});
 collection.item=[];
 const capabilities=[
 ['Overview','GET only: calculated dashboard; no editable dashboard record.'],
 ['Products','POST, GET, PUT, PATCH, DELETE. PATCH is the Lab 05 /v1 route; it changes the same products table.'],
 ['Suppliers','POST, GET, PUT, PATCH, DELETE. PATCH is the Lab 05 /v1 route; it changes the same suppliers table.'],
 ['Categories and locations','POST and GET only; no update/delete endpoints currently implemented.'],
 ['Inventory and stock movements','GET balances/history; POST intake, sale, stock-out, adjustment and transfer. History is retained; corrections use new movements.'],
 ['Sales','POST and GET; recorded sale history has no edit/delete endpoint.'],
 ['Barcode scanner','GET barcode lookup. Intake/sale actions use the inventory endpoints.'],
 ['Purchase orders and receiving','POST, GET, PUT, PATCH, DELETE for draft orders; submission/approval are PATCH, receiving is POST. Received orders cannot be deleted.'],
 ['Inventory audits','POST create/post, GET list/details. Posted history has no edit/delete endpoint.'],
 ['Alerts and notifications','GET lists; POST scan/retry; PATCH acknowledgment. No DELETE/PUT endpoints. Scanning affects all active products.'],
 ['Reports','POST generate; GET list/download. No report edit/delete endpoints.'],
 ['Team','POST create, GET list, PATCH edit/deactivate. No PUT/DELETE; deactivate staff instead of deleting history.'],
 ['Settings','GET and PUT only. This edits global automation settings; review before sending.']
 ];
 const sections={};for(const [index,[name,description]] of capabilities.entries()){
  const f={id:id(name),name:String(index+1).padStart(2,'0')+' - '+name,description,item:[]};collection.item.push(f);sections[name]=f;
 }
 const login=clone(steps[0]);login.name='00 LOGIN - run first';
 collection.item.unshift({id:id('login'),name:'00 - Authentication - START HERE',description:'Run login first. It saves your token; do not repeat login halfway through a demo because it resets IDs.',item:[login,clone(steps[1])]});
 function request(name,method,url,body,status=200,script=[]){
  const item={id:id(name),name,request:{method,url:'{{baseUrl}}'+url,header:body?[{key:'Content-Type',value:'application/json',type:'text'}]:[],auth:{type:'bearer',bearer:[{key:'token',value:'{{token}}',type:'string'}]},...(body?{body:{mode:'raw',raw:JSON.stringify(body,null,2).replace(/"\{\{(\w+Id)\}\}"/g,'{{$1}}'),options:{raw:{language:'json'}}}}:{})},response:[],event:[{listen:'test',script:{type:'text/javascript',exec:[`pm.test('Expected HTTP ${status}',()=>pm.response.to.have.status(${status}));`,...script]}}]};return item;
 }
 const save=k=>[`if(pm.response.code<300)pm.collectionVariables.set('${k}',pm.response.json().id);`];
 const eq=(field,value)=>[`pm.test('${field} visibly changed',()=>pm.expect(pm.response.json().${field}).to.eql(${JSON.stringify(value)}));`];
 const supplier={name:'01 CREATED - DEMO SUPPLIER {{runId}}',contactPerson:'POST - original contact',phone:'09111111111',email:'supplier@example.test',address:'POST - original address',active:true};
 const supplierPut={...supplier,name:'02 PUT UPDATED - DEMO SUPPLIER {{runId}}',contactPerson:'PUT - changed contact',phone:'09222222222',address:'PUT - changed address'};
 function newRun(item){item.event.unshift({listen:'prerequest',script:{type:'text/javascript',exec:["pm.collectionVariables.set('runId',String(Date.now()));"]}});return item;}
 const supplierDemo=[newRun(request('01 POST - CREATE supplier - name starts 01 CREATED','POST','/suppliers',supplier,201,save('supplierId'))),request('02 GET - VERIFY original name and phone 09111111111','GET','/suppliers/{{supplierId}}',null,200,eq('phone','09111111111')),request('03 PUT - UPDATE name contact address phone','PUT','/suppliers/{{supplierId}}',supplierPut),request('04 GET - VERIFY PUT phone 09222222222','GET','/suppliers/{{supplierId}}',null,200,eq('phone','09222222222')),request('05 PATCH - UPDATE name and phone only','PATCH','/v1/suppliers/{{supplierId}}',{supplierName:'03 PATCH UPDATED - DEMO SUPPLIER {{runId}}',phone:'09333333333'},200,eq('phone','09333333333')),request('06 GET - VERIFY PATCH phone 09333333333 and preserved contact','GET','/suppliers/{{supplierId}}',null,200,[...eq('phone','09333333333'),...eq('contactPerson','PUT - changed contact')]),request('07 DELETE - REMOVE only this demo supplier','DELETE','/suppliers/{{supplierId}}'),request('08 GET - VERIFY deletion - EXPECTED 404','GET','/suppliers/{{supplierId}}',null,404)];
 sections.Suppliers.item.push({name:'A - GUIDED full CRUD - run 01 to 08',description:'Observe suppliers in phpMyAdmin after steps 01,03,05,07. Do not delete before you finish update checks.',item:supplierDemo});
 const product={name:'01 CREATED - DEMO PRODUCT {{runId}}',sku:'MOD-{{runId}}',barcode:'MODBC-{{runId}}',description:'POST - original description',unit:'piece',cost:10,price:20,reorderThreshold:0,targetStock:1,active:false,supplierIds:['{{supplierId}}']};
 const productPut={...product,name:'02 PUT UPDATED - DEMO PRODUCT {{runId}}',description:'PUT - changed description',cost:30,price:99};
 const productDemo=[newRun(request('00 SETUP - Create a dedicated supplier','POST','/suppliers',{name:'Product Demo Supplier {{runId}}'},201,save('supplierId'))),request('01 POST - CREATE product - price 20','POST','/products',product,201,save('productId')),request('02 GET - VERIFY price 20','GET','/products/{{productId}}',null,200,["pm.test('Price is 20',()=>pm.expect(Number(pm.response.json().price)).to.eql(20));"]),request('03 PUT - UPDATE name cost description and price 99','PUT','/products/{{productId}}',productPut),request('04 GET - VERIFY price 99','GET','/products/{{productId}}',null,200,["pm.test('PUT price is 99',()=>pm.expect(Number(pm.response.json().price)).to.eql(99));"]),request('05 PATCH - UPDATE name and price 149 only','PATCH','/v1/products/{{productId}}',{productName:'03 PATCH UPDATED - DEMO PRODUCT {{runId}}',unitPrice:149},200,["pm.test('PATCH price is 149',()=>pm.expect(Number(pm.response.json().unitPrice)).to.eql(149));"]),request('06 GET - VERIFY price 149 and preserved cost 30','GET','/products/{{productId}}',null,200,["pm.test('Price is 149',()=>pm.expect(Number(pm.response.json().price)).to.eql(149));","pm.test('Cost stays 30',()=>pm.expect(Number(pm.response.json().cost)).to.eql(30));"]),request('07 DELETE - REMOVE inactive demo product','DELETE','/products/{{productId}}'),request('08 GET - VERIFY deletion - EXPECTED 404','GET','/products/{{productId}}',null,404),request('09 CLEANUP - Delete its unused demo supplier','DELETE','/suppliers/{{supplierId}}')];
 sections.Products.item.push({name:'A - GUIDED full CRUD - run SETUP then 01 to 09',description:'In phpMyAdmin products: name changes 01 CREATED -> 02 PUT UPDATED -> 03 PATCH UPDATED; price changes 20 -> 99 -> 149. Inactive disposable product, safe to delete before history is added.',item:productDemo});
 const range=(from,to)=>steps.slice(from-1,to).map(clone);
 function scenario(section,name,items){items=items.map(clone);for(const [n,item] of items.entries())item.name=String(n+1).padStart(2,'0')+' '+item.request.method+' - '+item.name.replace(/^\d+ /,'');if(items.length)newRun(items[0]);sections[section].item.push({name,description:'Run these requests in order after login. Creates separate sample history. Earlier setup creates the IDs used by later requests. Do not run reference alternatives at the same time.',item:items});}
 scenario('Inventory and stock movements','A - GUIDED setup then all movement kinds',[...range(15,22),...range(23,29),request('Stock OUT 2 units','POST','/inventory/movements',{productId:'{{productId}}',locationId:'{{locationId}}',kind:'stock_out',quantity:2,reason:'VISIBLE DEMO - remove 2 damaged units',idempotencyKey:'module-out-{{runId}}'},201),request('Manager adjustment ADD 5 units','POST','/inventory/movements',{productId:'{{productId}}',locationId:'{{locationId}}',kind:'adjustment',quantity:5,reason:'VISIBLE DEMO - add 5 found units',idempotencyKey:'module-adjust-{{runId}}'},201),request('Read final warehouse balance - 15 units','GET','/inventory/balances?locationId={{locationId}}',null,200,["const b=pm.response.json().items.find(b=>b.product.id===Number(pm.collectionVariables.get('productId')));pm.test('12 - 2 + 5 = 15',()=>pm.expect(b.quantity).to.eql(15));"])]);
 scenario('Sales','A - GUIDED setup then sale and read sales',[...range(15,21),steps[22],steps[24],steps[29]].map(clone));
 scenario('Inventory audits','A - GUIDED setup intake transfer and physical count',[...range(15,21),steps[22],steps[26],...range(31,34)].map(clone));
 scenario('Purchase orders and receiving','A - GUIDED setup then draft submit approve receive',[...range(15,21),...range(35,44)]);
 scenario('Purchase orders and receiving','A - GUIDED draft create read update DELETE',[...range(15,21),...range(35,38),request('Read changed draft','GET','/purchase-orders/{{orderId}}'),request('Delete DRAFT order only','DELETE','/purchase-orders/{{orderId}}'),request('Confirm draft removed - expected 404','GET','/purchase-orders/{{orderId}}',null,404)]);
 scenario('Team','A - GUIDED create read PATCH deactivate',[request('Create demo clerk','POST','/users',{name:'01 CREATED - DEMO STAFF {{runId}}',email:'module-clerk-{{runId}}@example.test',password:'{{newUserPassword}}',role:'clerk'},201,save('userId')),request('Read team list','GET','/users'),request('PATCH name and deactivate sample','PATCH','/users/{{userId}}',{name:'02 PATCH UPDATED - INACTIVE DEMO STAFF {{runId}}',active:false}),request('Read updated team list','GET','/users')]);
 scenario('Reports','A - GUIDED generate list and download valuation',[request('Generate valuation for today','POST','/reports',{kind:'valuation',from:'{{today}}',to:'{{today}}'},201,save('reportId')),request('List generated reports','GET','/reports'),request('Download saved report','GET','/reports/{{reportId}}/download')]);
 function sectionFor(route){const p=route.replace(/^\/v1/,'');
  if(p.startsWith('/auth'))return null;if(p.includes('/products/barcode'))return 'Barcode scanner';
  if(p.startsWith('/products'))return 'Products';if(p.startsWith('/suppliers'))return 'Suppliers';
  if(p.startsWith('/categories')||p.startsWith('/locations'))return 'Categories and locations';
  if(p.startsWith('/purchase-order'))return 'Purchase orders and receiving';if(p.startsWith('/audits'))return 'Inventory audits';
  if(p.startsWith('/sales'))return 'Sales';if(p.startsWith('/inventory')||p.startsWith('/stock-movements'))return 'Inventory and stock movements';
  if(p.startsWith('/alerts')||p.startsWith('/notifications'))return 'Alerts and notifications';
  if(p.startsWith('/reports'))return 'Reports';if(p.startsWith('/users'))return 'Team';if(p.startsWith('/settings'))return 'Settings';if(p.startsWith('/dashboard'))return 'Overview';throw Error('Unmapped '+route);
 }
 const refs=source.item.filter(f=>f.name.startsWith('Reference')).flatMap(f=>f.item);
 let coverage=2;
 for(const original of refs){const route=original.name.slice(original.name.indexOf(' ')+1),section=sectionFor(route);if(!section)continue;
  const item=clone(original),method=item.request.method;
  item.request.description=`${method} ${route}. Run this module's setup/POST first or set its IDs to records you intend to test. These are reference alternatives; workflow state, permissions and existing history affect success. See the module description for unsupported methods.`;
  if(item.request.body?.raw){let text=item.request.body.raw;
   if(method==='PUT'||method==='PATCH')text=text.replace(/Postman Product/g,'VISIBLE UPDATED PRODUCT').replace(/Postman Supplier/g,'VISIBLE UPDATED SUPPLIER').replace(/Postman Clerk/g,'VISIBLE UPDATED STAFF');
   item.request.body.raw=text;
  }
  const resource=route.replace(/^\/v1/,'').slice(1);
  const saves={products:'productId',suppliers:'supplierId',users:'userId',audits:'auditId',reports:'reportId','purchase-orders':'orderId',locations:'locationId'}[resource];
  if(method==='POST'&&saves){const key=route.startsWith('/v1/')?{products:'productId',suppliers:'supplierId',users:'userId','purchase-orders':'purchaseOrderId'}[resource]:'id';item.event[0].script.exec.push(`if(pm.response.code<300)pm.collectionVariables.set('${saves}',pm.response.json().${key||'id'});`);}
  const parent=sections[section];let group=parent.item.find(i=>i.name===`B - ${method} reference endpoints`);if(!group){group={name:`B - ${method} reference endpoints`,item:[]};parent.item.push(group);}group.item.push(item);coverage++;
 }
 if(coverage!==73)throw Error('Expected all 73 endpoints; found '+coverage);
 for(const f of Object.values(sections))f.item.sort((a,b)=>{const order=['POST','GET','PUT','PATCH','DELETE'];return (a.name.startsWith('A -')?-1:order.indexOf(a.name.split(' ')[2]))-(b.name.startsWith('A -')?-1:order.indexOf(b.name.split(' ')[2]));});
 // Prepare dates and tokens explicitly rather than depending on imported auth inheritance.
 function finalize(items,prefix='') {for(const item of items){item.id=id(prefix+'/'+item.name);if(item.item){finalize(item.item,prefix+'/'+item.name);continue;}
  const r=item.request;r.url=typeof r.url==='string'?r.url:r.url.raw;
  if(r.auth?.type!=='noauth'){
   r.auth={type:'bearer',bearer:[{key:'token',value:'{{token}}',type:'string'}]};
   item.event??=[];item.event.unshift({listen:'prerequest',script:{type:'text/javascript',exec:["const t=pm.collectionVariables.get('token');if(!t)throw new Error('Send 00 LOGIN first');pm.variables.set('token',t);pm.request.headers.upsert({key:'Authorization',value:'Bearer '+t});","if(!pm.collectionVariables.get('runId'))pm.collectionVariables.set('runId',String(Date.now()));","pm.collectionVariables.set('today',new Date(Date.now()+8*60*60*1000).toISOString().slice(0,10));",...Array.from(new Set((r.url+(r.body?.raw||'')).match(/\{\{\w+Id\}\}/g)||[])).map(v=>`if(!pm.collectionVariables.get('${v.slice(2,-2)}'))throw new Error('Missing ${v.slice(2,-2)}: run this module setup and create request first');`)]}});
  }
 }}finalize(collection.item);
 return {collection,capabilities};
}
function write(){const {collection,capabilities}=build();const dest=path.join(root,'postman/SmartShelf_ORGANIZED_MODULES.postman_collection.json');fs.writeFileSync(dest,JSON.stringify(collection,null,2));
 if(process.argv.includes('--private')){const cfg=require('dotenv').parse(fs.readFileSync(path.join(root,'backend/.env')));const p=clone(collection);p.info.name='SmartShelf - PRIVATE Organized Website Modules';p.info._postman_id=id('private');p.info.description+=' PRIVATE: contains your login credentials. Select No Environment. Never upload this copy.';
  for(const v of p.variable)if(v.key==='newUserPassword')v.value=crypto.randomBytes(12).toString('base64url');
  function privateItems(items){for(const i of items){if(i.item)privateItems(i.item);else{i.request.url=i.request.url.replace('{{baseUrl}}','http://127.0.0.1:'+cfg.PORT+'/api');if(i.request.url.endsWith('/auth/login'))i.request.body.raw=JSON.stringify({email:cfg.INITIAL_MANAGER_EMAIL,password:cfg.INITIAL_MANAGER_PASSWORD},null,2);}}}privateItems(p.item);
  fs.mkdirSync(path.join(root,'tmp/postman-local'),{recursive:true});fs.writeFileSync(path.join(root,'tmp/postman-local/SmartShelf_ORGANIZED_PRIVATE.postman_collection.json'),JSON.stringify(p,null,2),{mode:0o600});
 }
 fs.writeFileSync(path.join(root,'postman/MODULE-METHODS.md'),'# Website module methods\n\nAll 73 backend endpoints are included. Full CRUD examples are in Products and Suppliers. Run a chosen module guided folder in order; reference folders are alternatives, not a collection-wide run. A selected update/delete requires its earlier setup or a deliberately selected record ID.\n\n'+capabilities.map(([n,d])=>'## '+n+'\n\n'+d).join('\n\n')+'\n\nVisible supplier changes: name 01 CREATED -> 02 PUT UPDATED -> 03 PATCH UPDATED; phone 09111111111 -> 09222222222 -> 09333333333. Visible product changes: name follows the same sequence; price 20 -> 99 -> 149. Refresh phpMyAdmin after each mutation and filter by the saved ID. DELETE is followed by GET expecting 404.\n');
 console.log('Generated organized collection covering all 73 endpoints and visible CRUD examples.');
}
module.exports={build,write};if(require.main===module)write();
