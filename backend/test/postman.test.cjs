const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { buildExports } = require('../../scripts/postman-exports.cjs');
const source = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../postman/SmartShelf.postman_collection.json'), 'utf8'));

test('Guided collection has 20+ distinct endpoints and matches its generator', () => {
  const generated = require('../../scripts/postman-guided.cjs').buildGuided(source);
  const saved = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../postman/SmartShelf_COMPLETE_Ordered_Testing.postman_collection.json'), 'utf8'));
  assert.deepEqual(saved, generated);
  const steps = saved.item.flatMap(f => f.item);
  const endpoints = new Set(steps.map(i => i.request.method+' '+i.request.url.raw.split('?')[0].replace(/\{\{(?!baseUrl)[^}]+\}\}/g, ':id')));
  assert.equal(steps.length, 51);
  assert.equal(endpoints.size, 35);
  for(const step of steps){
    const publicRequest=step.name.startsWith('01 ')||step.name.startsWith('47 ');
    assert.equal(step.request.auth.type,publicRequest?'noauth':'bearer');
    if(!publicRequest)assert.ok(step.event.some(e=>e.listen==='prerequest'&&e.script.exec.some(line=>line.includes('headers.upsert'))));
  }
  const beforeMe=steps[1].event.find(e=>e.listen==='prerequest').script.exec.join('\n');
  assert.throws(()=>vm.runInNewContext(beforeMe,{pm:{collectionVariables:{get:()=>''}}}),/Login as manager/);
  const local=new Map(),headers=new Map();
  vm.runInNewContext(beforeMe,{pm:{collectionVariables:{get:()=> 'test-token'},variables:{set:(k,v)=>local.set(k,v)},request:{headers:{upsert:h=>headers.set(h.key,h.value)}}}});
  assert.equal(local.get('token'),'test-token');
  assert.equal(headers.get('Authorization'),'Bearer test-token');
  const methods = new Set(steps.map(i => i.request.method));
  for (const method of ['GET','POST','PUT','PATCH','DELETE']) assert.ok(methods.has(method));
});

test('Postman exports preserve the workflow, authorization, and deletion safeguards', () => {
  const { demo, compatible, connection } = buildExports(source);
  assert.equal(connection.item.length, 2);
  assert.equal(demo.item[0].item.length, 11);
  assert.equal(compatible.item.length, source.item.length);
  assert.equal(demo.auth.type, 'bearer');
  const steps = demo.item[0].item;
  for (const name of ['04 Create product', '06 Update product']) {
    const item = steps.find(i => i.name === name);
    const body = item.request.body.raw.replace(/\{\{[^}]+\}\}/g, '1');
    assert.equal(JSON.parse(body).active, false, 'Alert scanning must not attach history to disposable CRUD products');
  }
  assert.equal(steps[0].request.auth.type, 'noauth');
  assert.equal(steps[9].request.auth.type, 'noauth');
  const variables = new Map([['runId', 'old']]);
  const pm = { info: { requestName: '03 Create supplier' }, collectionVariables: { get: k => variables.get(k), set: (k, v) => variables.set(k, v) } };
  for (const event of demo.event || []) if (event.listen === 'prerequest') vm.runInNewContext(event.script.exec.join('\n'), { pm, Date, Intl });
  assert.notEqual(variables.get('runId'), 'old', 'Each new workflow must use fresh unique sample identifiers');
  for (const item of steps) assert.equal(typeof item.request.url.raw, 'string');
  for (const [suffix, expected] of [['Compatible', compatible], ['Fixed_CRUD_Demo', demo], ['Connection_Test', connection]]) {
    const saved = JSON.parse(fs.readFileSync(path.resolve(__dirname, `../../postman/SmartShelf_${suffix}.postman_collection.json`), 'utf8'));
    assert.deepEqual(saved, expected, `${suffix} export is stale; run node scripts/postman-exports.cjs`);
  }
});
