// Stop only the API tracked by the launcher; keep the database and website running.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),file=path.join(root,'tmp/runtime-pids.json');
if(fs.existsSync(file)){
 const records=JSON.parse(fs.readFileSync(file,'utf8'));
 for(const entry of records.filter(e=>e.name==='api')){
  if(!Number.isInteger(entry.id)||!entry.executable||!entry.startedAt)throw Error('Invalid launch record');
  const result=spawnSync('powershell.exe',['-NoProfile','-Command',`$p=Get-Process -Id ${entry.id} -ErrorAction SilentlyContinue; if($p){@{path=$p.Path;started=([DateTimeOffset]$p.StartTime.ToUniversalTime()).ToUnixTimeMilliseconds()} | ConvertTo-Json -Compress}`],{encoding:'utf8',windowsHide:true});
  if(result.status!==0)throw Error('Could not verify API process. No process stopped.');
  if(result.stdout.trim()){
   const actual=JSON.parse(result.stdout);
   if(actual.path?.toLowerCase()!==entry.executable.toLowerCase()||Math.abs(actual.started-entry.startedAt)>=15000)throw Error('Process identity changed; no process stopped.');
   process.kill(entry.id);console.log('Stopped the launcher API only. MySQL and website were left running.');
  }
 }
 fs.writeFileSync(file,JSON.stringify(records.filter(e=>e.name!=='api'),null,2));
}
console.log('In the VS Code terminal at the SmartShelf root, prepare PATH, then run npm run start:dev.');
