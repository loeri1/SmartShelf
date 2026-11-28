const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('Organized collection covers every backend endpoint and all five methods in editable resource demos',()=>{
 const {collection:c}=require('../../scripts/build-modular-postman.cjs').build();
 const saved=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../postman/SmartShelf_ORGANIZED_MODULES.postman_collection.json')));
 assert.deepEqual(saved,c,'Regenerate the modular collection');
 const refs=new Set(['POST /auth/login','GET /auth/me']);
 function visit(items){for(const i of items){if(i.item)visit(i.item);else if(/^(GET|POST|PUT|PATCH|DELETE) \//.test(i.name))refs.add(i.name);}}
 visit(c.item);
 assert.ok(!JSON.stringify(c).includes('Intl.'),'Postman sandbox does not provide Intl');
 const routes=require('../../docs/endpoint-inventory.json');
 assert.equal(refs.size,routes.length);for(const r of routes)assert.ok(refs.has(r.method+' '+r.path),'Missing '+r.method+' '+r.path);
 for(const section of ['Products','Suppliers']){const demo=c.item.find(f=>f.name.endsWith(' - '+section)).item[0];const methods=new Set(demo.item.map(i=>i.request.method));for(const m of ['POST','GET','PUT','PATCH','DELETE'])assert.ok(methods.has(m));}
});
