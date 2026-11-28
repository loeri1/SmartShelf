const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
function stableId(value) {
  const h=createHash('sha256').update('smartshelf-guided/'+value).digest('hex');
  return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;
}
function buildGuided(source) {
  const collection = structuredClone(source);
  collection.info = { name: 'SmartShelf - COMPLETE Ordered Testing', schema: source.info.schema,
    description: 'Run ALL folders once, from 01 to the last request, with manager credentials. IDs and JWT are saved automatically. Uses new PMTEST records; stock/order history is retained and the sample product is archived at the end. Never run against real shop data. Expected 400/401/404/409 responses are deliberate passing checks. Restart at request 01 for a fresh run.' };
  collection.variable = [{key:'baseUrl',value:'http://127.0.0.1:3001/api'}, ...['token','runId','supplierId','productId','barcode','categoryId','locationId','destinationId','orderId','orderItemId','auditId','deleteSupplierId','deleteProductId'].map(key=>({key,value:''}))];
  collection.event = [];
  collection.item = [];
  let number = 0;
  function folder(name) { const f={name,item:[]};collection.item.push(f);return f.item; }
  function add(items, title, method, route, body, status=200, script=[], noauth=false) {
    const raw='{{baseUrl}}'+route;
    const [pathname,query]=route.slice(1).split('?');
    const item={name:`${String(++number).padStart(2,'0')} ${title}`,request:{method,
      url:{raw,host:['{{baseUrl}}'],path:pathname.split('/'),...(query?{query:query.split('&').map(q=>{const [key,value]=q.split('=');return {key,value};})}:{})},
      header:body?[{key:'Content-Type',value:'application/json'}]:[],
      auth:noauth?{type:'noauth'}:{type:'bearer',bearer:[{key:'token',value:'{{token}}',type:'string'}]},
      ...(body?{body:{mode:'raw',raw:JSON.stringify(body,null,2).replace(/"\{\{(\w+Id)\}\}"/g,'{{$1}}'),options:{raw:{language:'json'}}}}:{})},
      event:[{listen:'test',script:{type:'text/javascript',exec:[`pm.test('Expected HTTP ${status}',()=>pm.response.to.have.status(${status}));`, `if(pm.response.code!==${status} && pm.execution) pm.execution.setNextRequest(null);`,...script]}}]};
    if(!noauth) item.event.unshift({listen:'prerequest',script:{type:'text/javascript',exec:[
      "const savedToken=pm.collectionVariables.get('token');",
      "if(!savedToken) throw new Error('Send 01 Login as manager successfully first. A saved token is required.');",
      "pm.variables.set('token',savedToken);",
      "pm.request.headers.upsert({key:'Authorization',value:'Bearer '+savedToken});"
    ]}});
    items.push(item);return item;
  }
  const save=(key)=>[`if(pm.response.code<300) pm.collectionVariables.set('${key}',pm.response.json().id);`];
  const auth=folder('01 - START HERE - Login and connection');
  const login=add(auth,'Login as manager','POST','/auth/login',{email:'{{email}}',password:'{{password}}'},200,["if(pm.response.code===200){const token=pm.response.json().accessToken;pm.test('Login returned a token',()=>pm.expect(typeof token).to.eql('string'));if(!token)throw new Error('Login response is missing accessToken');pm.collectionVariables.set('token',token);}"],true);
  login.event.unshift({listen:'prerequest',script:{type:'text/javascript',exec:[...collection.variable.filter(v=>v.key!=='baseUrl').map(v=>`pm.collectionVariables.set('${v.key}','');`),"pm.collectionVariables.set('runId',String(Date.now()));"]}});
  add(auth,'Read current user','GET','/auth/me');
  const crud=folder('02 - Complete supplier and product CRUD');
  const supplier={name:'PMTEST Disposable Supplier {{runId}}',active:true};
  const disposable={name:'PMTEST Disposable Product {{runId}}',sku:'PMDEL-{{runId}}',barcode:'PMDELBC-{{runId}}',cost:10,price:20,reorderThreshold:0,targetStock:1,active:false,supplierIds:['{{deleteSupplierId}}']};
  add(crud,'Create disposable supplier','POST','/suppliers',supplier,201,save('deleteSupplierId'));
  add(crud,'List suppliers','GET','/suppliers');
  add(crud,'Read supplier','GET','/suppliers/{{deleteSupplierId}}');
  add(crud,'Update supplier','PUT','/suppliers/{{deleteSupplierId}}',{...supplier,name:'PMTEST Updated Supplier {{runId}}'});
  add(crud,'Create disposable product','POST','/products',disposable,201,save('deleteProductId'));
  add(crud,'List products','GET','/products');
  add(crud,'Read product','GET','/products/{{deleteProductId}}');
  add(crud,'Update product','PUT','/products/{{deleteProductId}}',{...disposable,name:'PMTEST Updated Product {{runId}}'});
  add(crud,'Delete unused product','DELETE','/products/{{deleteProductId}}');
  add(crud,'Confirm product deleted - expected 404','GET','/products/{{deleteProductId}}',null,404);
  add(crud,'Delete unused supplier','DELETE','/suppliers/{{deleteSupplierId}}');
  add(crud,'Confirm supplier deleted - expected 404','GET','/suppliers/{{deleteSupplierId}}',null,404);
  const setup=folder('03 - Create a separate inventory sample');
  add(setup,'Create inventory supplier','POST','/suppliers',{name:'PMTEST Inventory Supplier {{runId}}'},201,save('supplierId'));
  add(setup,'Create category','POST','/categories',{name:'PMTEST Category {{runId}}'},201,save('categoryId'));
  add(setup,'List categories','GET','/categories');
  add(setup,'Create warehouse','POST','/locations',{name:'PMTEST Warehouse {{runId}}',kind:'warehouse'},201,save('locationId'));
  add(setup,'Create store','POST','/locations',{name:'PMTEST Store {{runId}}',kind:'store'},201,save('destinationId'));
  add(setup,'List locations','GET','/locations');
  const product={name:'PMTEST Inventory Product {{runId}}',sku:'PMSTOCK-{{runId}}',barcode:'PMSTOCKBC-{{runId}}',cost:10,price:20,reorderThreshold:0,targetStock:1,active:true,categoryId:'{{categoryId}}',supplierIds:['{{supplierId}}']};
  add(setup,'Create inventory product','POST','/products',product,201,[...save('productId'),"if(pm.response.code===201) pm.collectionVariables.set('barcode',pm.response.json().barcode);"]);
  add(setup,'Find product by barcode','GET','/products/barcode/{{barcode}}');
  const inventory=folder('04 - Intake, sale, transfer and physical audit');
  const movement={productId:'{{productId}}',locationId:'{{locationId}}',kind:'intake',quantity:20,reason:'PMTEST initial intake',idempotencyKey:'pm-intake-{{runId}}'};
  add(inventory,'Receive 20 units','POST','/inventory/movements',movement,201);
  add(inventory,'Reject duplicate intake - expected 409','POST','/inventory/movements',movement,409);
  add(inventory,'Sell 3 units','POST','/inventory/movements',{...movement,kind:'sale',quantity:3,reason:'PMTEST sale',idempotencyKey:'pm-sale-{{runId}}'},201);
  add(inventory,'Reject overselling - expected 409','POST','/inventory/movements',{...movement,kind:'sale',quantity:999,idempotencyKey:'pm-oversell-{{runId}}'},409);
  add(inventory,'Transfer 5 units to store','POST','/inventory/transfers',{productId:'{{productId}}',sourceId:'{{locationId}}',destinationId:'{{destinationId}}',quantity:5,reason:'PMTEST transfer',idempotencyKey:'pm-transfer-{{runId}}'},201);
  add(inventory,'Read warehouse balances','GET','/inventory/balances?locationId={{locationId}}',null,200,["const balance=pm.response.json().items.find(b=>b.product.id===Number(pm.collectionVariables.get('productId')));", "pm.test('20 intake - 3 sale - 5 transfer = 12 units',()=>pm.expect(balance.quantity).to.eql(12));"]);
  add(inventory,'Read stock movements','GET','/inventory/movements?locationId={{locationId}}');
  add(inventory,'Read recorded sales - Lab 05','GET','/v1/sales');
  add(inventory,'Create store count of 4 units','POST','/audits',{locationId:'{{destinationId}}',reason:'PMTEST physical count',items:[{productId:'{{productId}}',counted:4}]},201,save('auditId'));
  add(inventory,'List audits','GET','/audits');
  add(inventory,'Read physical count','GET','/audits/{{auditId}}');
  add(inventory,'Post count adjustment','POST','/audits/{{auditId}}/post',{},201);
  const purchasing=folder('05 - Purchase order through completed receiving');
  const order={supplierId:'{{supplierId}}',locationId:'{{locationId}}',items:[{productId:'{{productId}}',quantity:10,unitCost:10}]};
  add(purchasing,'Create draft purchase order','POST','/purchase-orders',order,201,save('orderId'));
  add(purchasing,'List purchase orders','GET','/purchase-orders');
  add(purchasing,'Read order and save line ID','GET','/purchase-orders/{{orderId}}',null,200,["if(pm.response.code===200) pm.collectionVariables.set('orderItemId',pm.response.json().items[0].id);"]);
  add(purchasing,'Update draft order','PUT','/purchase-orders/{{orderId}}',order);
  add(purchasing,'Refresh saved order line after update','GET','/purchase-orders/{{orderId}}',null,200,["if(pm.response.code===200) pm.collectionVariables.set('orderItemId',pm.response.json().items[0].id);"]);
  add(purchasing,'Submit purchase order','PATCH','/purchase-orders/{{orderId}}/status',{status:'submitted'});
  add(purchasing,'Approve as manager','PATCH','/purchase-orders/{{orderId}}/status',{status:'approved'});
  add(purchasing,'Receive all 10 ordered units','POST','/purchase-orders/{{orderId}}/receipts',{idempotencyKey:'pm-receipt-{{runId}}',items:[{itemId:'{{orderItemId}}',quantity:10}]},201);
  add(purchasing,'Read receiving history','GET','/purchase-orders/{{orderId}}/receipts');
  add(purchasing,'Verify received status','GET','/purchase-orders/{{orderId}}',null,200,["pm.test('Order completed',()=>pm.expect(pm.response.json().status).to.eql('received'));"]);
  const end=folder('06 - Security checks and archive sample');
  add(end,'Read users as manager','GET','/users');
  add(end,'Read automation settings without changing them','GET','/settings');
  add(end,'Reject missing JWT - expected 401','GET','/products',null,401,[],true);
  add(end,'Reject invalid product - expected 400','POST','/products',{...product,cost:-1},400);
  add(end,'Protect product with history - expected 409','DELETE','/products/{{productId}}',null,409);
  add(end,'Archive inventory product and preserve history','PUT','/products/{{productId}}',{...product,active:false});
  add(end,'Verify sample archived','GET','/products/{{productId}}',null,200,["pm.test('Sample archived',()=>pm.expect(pm.response.json().active).to.eql(false));"]);
  collection.info._postman_id=stableId('collection');
  for(const variable of collection.variable) variable.type='string';
  for(const folder of collection.item){
    folder.id=stableId(folder.name);
    for(const item of folder.item){
      item.id=stableId(item.name);
      item.response=[];
      for(const header of item.request.header)header.type='text';
    }
  }
  return collection;
}
module.exports={buildGuided};
if(require.main===module){const root=path.resolve(__dirname,'..');const source=JSON.parse(fs.readFileSync(path.join(root,'postman/SmartShelf.postman_collection.json')));const c=buildGuided(source);fs.writeFileSync(path.join(root,'postman/SmartShelf_COMPLETE_Ordered_Testing.postman_collection.json'),JSON.stringify(c,null,2));console.log('Generated '+c.item.reduce((n,f)=>n+f.item.length,0)+' ordered requests.');}
