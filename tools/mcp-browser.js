// Starts one of the browser MCP servers listed in .mcp.json: node tools/mcp-browser.js devtools|playwright
// On a normal computer they open your own Chrome. In a Claude Code cloud session they use the browser installed there,
// without a window. Versions are pinned so the tools do not change by themselves.
const { spawn } = require('child_process'), fs = require('fs');
const CLOUD = '/opt/pw-browsers/chromium', cloud = fs.existsSync(CLOUD);
const SERVERS = {
  devtools: ['chrome-devtools-mcp@1.17.0', '--isolated', '--no-usage-statistics', '--no-performance-crux',
    ...(cloud ? ['--headless', '--executablePath', CLOUD, '--chromeArg=--no-sandbox'] : [])],
  playwright: ['@playwright/mcp@0.0.88', '--isolated',
    ...(cloud ? ['--headless', '--executable-path', CLOUD, '--no-sandbox'] : [])],
};
const args = SERVERS[process.argv[2]];
if (!args) { console.error('Use: node tools/mcp-browser.js devtools|playwright'); process.exit(1); }
const child = spawn('npx', ['-y', ...args], { stdio: 'inherit', shell: process.platform === 'win32' });
child.on('error', e => { console.error(e.message); process.exit(1); });
child.on('exit', code => process.exit(code ?? 1));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => child.kill(s));
