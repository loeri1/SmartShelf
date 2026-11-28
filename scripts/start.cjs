const fs = require("node:fs");
const path = require("node:path");
const net = require("node:net");
const { spawn, spawnSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
process.chdir(root);
const node = process.execPath,
  record = path.join(root, "tmp/runtime-pids.json");
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const portOpen = (port) =>
  new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    socket.setTimeout(500);
    socket.on("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.on("error", () => resolve(false));
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
  });
async function main() {
  if (fs.existsSync(record))
    throw new Error("A launch record exists. Run Stop-SmartShelf.cmd first.");
  if (!fs.existsSync("backend/.env"))
    throw new Error(
      "Create backend/.env from the template and configure MySQL and your manager account.",
    );
  const config = require('dotenv').parse(fs.readFileSync('backend/.env'));
  async function availablePort(preferred) {
    if (!Number.isInteger(preferred) || preferred < 1024 || preferred > 65515)
      throw new Error('Configure a port between 1024 and 65515.');
    for (let port = preferred; port < preferred + 20; port++)
      if (!(await portOpen(port))) return port;
    throw new Error(`No available port near ${preferred}.`);
  }
  const apiPort = await availablePort(Number(config.PORT || 3001));
  let webPort = await availablePort(Number(config.WEB_PORT || 5173));
  if (webPort === apiPort) webPort = await availablePort(webPort + 1);
  const apiUrl = `http://127.0.0.1:${apiPort}`;
  const webUrl = `http://127.0.0.1:${webPort}`;
  fs.mkdirSync("tmp", { recursive: true });
  const npm = path.join(root, "tmp/package/bin/npm-cli.js");
  const env = {
    ...process.env,
    PORT: String(apiPort),
    WEB_PORT: String(webPort),
    SMARTSHELF_API_URL: apiUrl,
    FRONTEND_ORIGIN: webUrl,
    PATH:
      path.dirname(node) +
      ";" +
      path.join(root, "tmp") +
      ";" +
      process.env.PATH,
  };
  const build = fs.existsSync(npm)
    ? spawnSync(node, [npm, "run", "build"], {
        cwd: root,
        env,
        stdio: "inherit",
        windowsHide: true,
      })
    : spawnSync("npm.cmd", ["run", "build"], {
        cwd: root,
        env,
        stdio: "inherit",
        windowsHide: true,
        shell: true,
      });
  if (build.status !== 0)
    throw new Error(
      "Build failed. Install dependencies using npm ci, then try again.",
    );
  const running = [];
  function launch(name, exe, args, cwd) {
    const out = fs.openSync(path.join(root, "tmp", name + ".out.log"), "a"),
      err = fs.openSync(path.join(root, "tmp", name + ".err.log"), "a");
    const child = spawn(exe, args, {
      cwd,
      env,
      detached: true,
      windowsHide: true,
      stdio: ["ignore", out, err],
    });
    child.on("error", (e) => console.error(name + ": " + e.message));
    child.on('exit', (code) => {
      if(code) console.error(`${name} exited with code ${code}. See tmp/${name}.err.log.`);
    });
    child.unref();
    running.push({
      id: child.pid,
      executable: exe,
      name,
      startedAt: Date.now(),
    });
    fs.closeSync(out);
    fs.closeSync(err);
  }
  try {
    const mysql = path.join(
      root,
      "tmp/mysql/mysql-8.4.13-winx64/bin/mysqld.exe",
    );
    if (
      config.DB_PORT === "13306" &&
      fs.existsSync(mysql) &&
      !(await portOpen(13306))
    ) {
      launch(
        "mysql",
        mysql,
        [
          `--basedir=${path.join(root, "tmp/mysql/mysql-8.4.13-winx64")}`,
          `--datadir=${path.join(root, "tmp/mysql-data")}`,
          "--bind-address=127.0.0.1",
          "--port=13306",
          "--mysqlx=OFF",
          "--console",
        ],
        root,
      );
      for (let i = 0; i < 30 && !(await portOpen(13306)); i++) await pause(500);
    }
    launch(
      "api",
      node,
      [path.join(root, "backend/dist/main.js")],
      path.join(root, "backend"),
    );
    launch(
      "web",
      node,
      [
        path.join(root, "node_modules/vite/bin/vite.js"),
        "--host",
        "127.0.0.1",
        "--port",
        String(webPort),
        "--strictPort",
      ],
      path.join(root, "frontend"),
    );
    fs.writeFileSync(record, JSON.stringify(running, null, 2));
    let ready = false;
    for (let i = 0; i < 240; i++) {
      try {
        const [a, b] = await Promise.all([
          fetch(`${apiUrl}/api/docs-json`),
          fetch(webUrl),
        ]);
        if (a.ok && b.ok) {
          ready = true;
          break;
        }
      } catch {}
      await pause(500);
    }
    if (!ready)
      throw new Error(
        "Readiness check failed. See tmp/api.err.log and tmp/web.err.log.",
      );
    const postmanEnvironment = require('./configure-postman.cjs').writePostmanEnvironment(`${apiUrl}/api`);
    console.log(`Private Postman environment refreshed: ${postmanEnvironment}`);
    console.log(
      `\nSmartShelf: ${webUrl}\nAPI docs: ${apiUrl}/api/docs\nSign in using INITIAL_MANAGER_EMAIL and INITIAL_MANAGER_PASSWORD from backend/.env.\nStop with Stop-SmartShelf.cmd.`,
    );
  } catch (e) {
    for (const entry of running)
      try {
        process.kill(entry.id);
      } catch {}
    if (fs.existsSync(record)) fs.unlinkSync(record);
    throw e;
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
