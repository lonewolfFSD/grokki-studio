const { spawnSync } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const dnsFixPath = path.join(__dirname, 'github_dns_fix.js').replace(/\\/g, '/');
const existingNodeOpts = process.env.NODE_OPTIONS ? `${process.env.NODE_OPTIONS} ` : '';
const publishEnv = {
  ...process.env,
  NODE_OPTIONS: `${existingNodeOpts}--require "${dnsFixPath}"`.trim(),
};

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

console.log('[Release] Building frontend bundle...');
const buildRes = spawnSync(npmCmd, ['run', 'build'], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: isWin,
  env: process.env,
});
if (buildRes.status !== 0) {
  process.exit(buildRes.status || 1);
}

console.log('[Release] Packaging Windows NSIS installer & publishing to GitHub Releases...');
const pubRes = spawnSync(
  npxCmd,
  [
    'electron-builder',
    '--win',
    'nsis',
    '--publish',
    'always',
    '-c.electronDist=node_modules/electron/dist',
  ],
  {
    cwd: rootDir,
    stdio: 'inherit',
    shell: isWin,
    env: publishEnv,
  }
);
process.exit(pubRes.status ?? 1);
