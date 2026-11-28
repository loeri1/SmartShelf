const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { buildExports } = require('../../scripts/postman-exports.cjs');
const source = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../postman/SmartShelf.postman_collection.json'), 'utf8'));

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
