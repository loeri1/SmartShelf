const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, ".."),
  record = path.join(root, "tmp/runtime-pids.json");
if (!fs.existsSync(record)) {
  console.log("No launcher-owned processes recorded.");
  process.exit(0);
}
const entries = JSON.parse(fs.readFileSync(record, "utf8"));
for (const entry of [...entries].reverse()) {
  if (!Number.isInteger(entry.id) || !entry.executable || !entry.startedAt)
    continue;
  const script = `$p=Get-Process -Id ${entry.id} -ErrorAction SilentlyContinue; if($p){@{path=$p.Path;started=([DateTimeOffset]$p.StartTime.ToUniversalTime()).ToUnixTimeMilliseconds()} | ConvertTo-Json -Compress}`;
  const check = spawnSync(
    "powershell.exe",
    ["-NoProfile", "-Command", script],
    { encoding: "utf8", windowsHide: true },
  );
  try {
    const actual = JSON.parse(check.stdout);
    if (
      actual.path.toLowerCase() === entry.executable.toLowerCase() &&
      Math.abs(actual.started - entry.startedAt) < 15000
    ) {
      process.kill(entry.id);
      console.log("Stopped " + entry.name + ".");
    } else console.log("Skipped " + entry.name + ": process identity changed.");
  } catch {}
}
fs.unlinkSync(record);
