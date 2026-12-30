#!/usr/bin/env node
/** R408 发布前硬校验：deploy / github-pages 两个产物的五个核心文件必须各自带 ?v=<sha256-12>。
 *  背景：R407 因「先同步 deploy，后跑 _deploy_gh_pages.js 加签」，
 *  主链 core URL 无哈希 → SW 缓存优先在新旧版本交替时返回旧 JS → 打卡逻辑错配。
 *  用法：node _check_deploy_stamps.js   （失败 exit 1，阻止继续发布） */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const DIR = __dirname;
const CORE = ['app_core.css', 'app_img_store.js', 'app_persist.js', 'app_store.js', 'app_core.js'];
let bad = 0;
for (const sub of ['deploy', 'github-pages']) {
  const dir = path.join(DIR, sub);
  const idxPath = path.join(dir, 'index.html');
  if (!fs.existsSync(idxPath)) { console.log('FAIL ' + sub + '/index.html 不存在'); bad++; continue; }
  const html = fs.readFileSync(idxPath, 'utf8');
  for (const f of CORE) {
    const file = path.join(dir, f);
    const esc = f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = html.match(new RegExp('\\./' + esc + '\\?v=([0-9a-zA-Z]{12})'));
    if (!m) { console.log('FAIL ' + sub + ': ./' + f + ' 缺少 ?v= 内容哈希'); bad++; continue; }
    if (!fs.existsSync(file)) { console.log('FAIL ' + sub + ': ' + f + ' 文件不存在'); bad++; continue; }
    const sha = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 12);
    if (sha !== m[1]) {
      console.log('FAIL ' + sub + ': ' + f + ' 哈希不符 index=' + m[1] + ' file=' + sha);
      bad++;
    } else {
      console.log('OK   ' + sub + ': ./' + f + '?v=' + sha);
    }
  }
}
console.log(bad ? ('STAMP CHECK FAIL: ' + bad) : 'STAMP CHECK PASS: 10/10');
process.exit(bad ? 1 : 0);
