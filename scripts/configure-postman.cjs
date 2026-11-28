const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dotenv = require('dotenv');

// Generated credentials stay in ignored tmp/, never in the public Postman template.
function writePostmanEnvironment(baseUrl) {
  const root = path.resolve(__dirname, '..');
  const config = dotenv.parse(fs.readFileSync(path.join(root, 'backend/.env')));
  if (!config.INITIAL_MANAGER_EMAIL || !config.INITIAL_MANAGER_PASSWORD)
    throw new Error('Set INITIAL_MANAGER_EMAIL and INITIAL_MANAGER_PASSWORD in backend/.env first.');
  const directory = path.join(root, 'tmp/postman-local');
  const file = path.join(directory, 'SmartShelf.private.postman_environment.json');
  let previous;
  try { previous = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  const existingPassword = previous?.values?.find(v => v.key === 'newUserPassword')?.value;
  const newUserPassword = typeof existingPassword === 'string' && existingPassword.length >= 12 && existingPassword.length <= 72
    ? existingPassword : crypto.randomBytes(18).toString('base64url');
  const environment = {
    name: 'SmartShelf LOCAL - configured credentials',
    values: [
      { key: 'baseUrl', value: baseUrl || `http://127.0.0.1:${config.PORT || 3001}/api`, enabled: true },
      { key: 'email', value: config.INITIAL_MANAGER_EMAIL, enabled: true },
      { key: 'password', value: config.INITIAL_MANAGER_PASSWORD, type: 'secret', enabled: true },
      { key: 'newUserPassword', value: newUserPassword, type: 'secret', enabled: true },
    ],
    _postman_variable_scope: 'environment',
  };
  // Do not add an environment token: it would shadow the collection token saved by Login.
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(environment, null, 2), { mode: 0o600 });
  return file;
}
module.exports = { writePostmanEnvironment };
if (require.main === module) {
  try {
    const file = writePostmanEnvironment();
    console.log(`Prepared private Postman environment: ${file}`);
    console.log('Import this file and postman/SmartShelf.postman_collection.json into Postman.');
    console.log('Select SmartShelf LOCAL - configured credentials, then send 01 Login.');
    console.log('The file contains login credentials. Keep it local and out of submissions.');
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
