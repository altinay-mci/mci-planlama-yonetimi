import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
const windows = process.platform === 'win32';
const pnpm = windows ? 'pnpm.cmd' : 'pnpm';
function run(args) {
  const result = spawnSync(pnpm, args, { stdio: 'inherit', shell: windows });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
if (!existsSync('.env')) { console.error('Önce SQL kurulumu ve .env bağlantı ayarlarını tamamlayın. README.md dosyasına bakın.'); process.exit(1); }
run(['--filter','@mci/core','build']);
run(['--filter','@mci/api','build']);
const api = spawn(process.execPath,['--watch','--watch-path=apps/api/dist','--watch-path=packages/core/dist','apps/api/dist/main.js'],{stdio:'inherit'});
const web = spawn(pnpm,['--filter','@mci/web','dev'],{stdio:'inherit',shell:windows});
const compiler = spawn(pnpm,['--filter','@mci/api','exec','tsc','--watch','--preserveWatchOutput'],{stdio:'inherit',shell:windows});
let stopping=false;
function stop() {
  if(stopping)return;
  stopping=true;
  for(const child of [api,web,compiler]){
    if(!child.pid)continue;
    if(windows)spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore'});
    else child.kill();
  }
}
process.on('SIGINT',stop); process.on('SIGTERM',stop);
api.on('exit',code=>{ if(code&&!stopping){stop();process.exitCode=code;} });
