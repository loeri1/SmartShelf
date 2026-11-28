const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

// Keep every import derived from the same requests and scripts, without private values.
function buildExports(source) {
  const compatible = structuredClone(source);
  compatible.info.name = 'SmartShelf - Compatible complete collection';
  function normalize(items, prefix = '') {
    for (const item of items) {
      const key = prefix + '/' + item.name;
      item.id = createHash('sha256').update(key).digest('hex').slice(0, 32);
      if (item.item) normalize(item.item, key);
      if (typeof item.request?.url === 'string') {
        const raw = item.request.url;
        const [host, ...parts] = raw.split('/');
        item.request.url = { raw, host: [host], path: parts };
      }
    }
  }
  normalize(compatible.item);
  const folder = compatible.item.find(i => i.name.startsWith('START HERE'));
  if (!folder || folder.item.length !== 11) throw new Error('Expected the 11-step CRUD workflow');
  const demo = structuredClone(compatible);
  demo.info.name = 'SmartShelf - Fixed CRUD Demo';
  demo.info.description = 'Run 01 through 11 in order. Inactive sample products avoid scheduled alerts; existing history is preserved.';
  demo.item = [structuredClone(folder)];
  for (const variable of demo.variable || []) if (variable.key !== 'baseUrl') variable.value = '';
  const connection = structuredClone(demo);
  connection.info.name = 'SmartShelf - Connection Test';
  connection.item = structuredClone(folder.item.slice(0, 2));
  return { compatible, demo, connection };
}
function writeExports(source, directory = path.resolve(__dirname, '../postman')) {
  fs.writeFileSync(path.join(directory, 'SmartShelf_COMPLETE_Ordered_Testing.postman_collection.json'), JSON.stringify(require('./postman-guided.cjs').buildGuided(source), null, 2));
  const exports = buildExports(source);
  for (const [name, collection] of Object.entries(exports)) {
    const suffix = { compatible: 'Compatible', demo: 'Fixed_CRUD_Demo', connection: 'Connection_Test' }[name];
    fs.writeFileSync(path.join(directory, `SmartShelf_${suffix}.postman_collection.json`), JSON.stringify(collection, null, 2));
  }
}
module.exports = { buildExports, writeExports };
if (require.main === module) writeExports(JSON.parse(fs.readFileSync(path.resolve(__dirname, '../postman/SmartShelf.postman_collection.json'), 'utf8')));
