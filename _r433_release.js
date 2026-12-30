#!/usr/bin/env node
/* R433-P1-7：单命令原子发布（构建 → 签名 → 同步 → 指纹校验 → 回滚点） */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = __dirname;
const VER = process.env.APP_VERSION || 'R433';
function run(cmd, args) {
  console.log('$ ' + cmd + ' ' + args.join(' '));
  execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
}
function sha(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 12);
}
try {
  run('node', ['build_standalone.js']);
  run('node', ['build_standalone.js', '--ghpages']);
  run('node', ['_r433_precompress.js']);
  const env = Object.assign({}, process.env, { APP_VERSION: VER });
  execFileSync('node', ['_deploy_gh_pages.js'], { cwd: ROOT, stdio: 'inherit', env });
  const stamp = sha(path.join(ROOT, 'github-pages/index.html'));
  const bak = path.join('/tmp', 'deploy_' + VER + '_' + Date.now());
  if (fs.existsSync(path.join(ROOT, 'deploy'))) fs.renameSync(path.join(ROOT, 'deploy'), bak);
  fs.cpSync(path.join(ROOT, 'github-pages'), path.join(ROOT, 'deploy'), { recursive: true });
  run('node', ['_check_deploy_stamps.js']);
  console.log('R433 release prepared. rollback point: ' + bak + '  build=' + stamp);
  console.log('Next: call workbuddy_sites_deploy with directory=' + path.join(ROOT, 'deploy'));
} catch (e) {
  console.error('R433 release failed:', e && e.message);
  process.exit(1);
}
