#!/usr/bin/env node
/**
 * _deploy_gh_pages.js —— 把「学习打卡站」部署 / 更新到 GitHub Pages
 *
 * 背景：R69 起站点托管在 GitHub Pages（永久免费、无到期日），
 *       线上地址 https://478736492-lang.github.io/nick-checkin/
 *
 * 用法（一条命令更新线上站点）：
 *   node _deploy_gh_pages.js
 *
 * 前置：先跑 `node build_standalone.js && node build_standalone.js --ghpages`
 *   · 默认模式产出自包含单文件（iPad file:// / 微信小程序用，约 12MB，图片全内联）；
 *   · --ghpages 模式产出 github-pages/index.html（约 3.4MB，gzip 后约 1MB）
 *     + github-pages/assets/ 27 张外置图片（按内容 sha1 寻址）——
 *     R132 起 Web 部署改用这一版：首屏只需下载 HTML，图片按需并行加载，
 *     彻底解决「16MB 单文件首屏极慢」的问题。
 *
 * 令牌来源（按优先级）：
 *   1) 环境变量 GH_TOKEN
 *   2) macOS 钥匙串（service=nick-checkin-deploy, account=github-pat）
 *   3) 本机凭据文件 ~/.nick-checkin.gh_token（chmod 600，进不了仓库）
 *      → 首次执行 ./_set_gh_token.sh <PAT> 存入一次，之后无需再输入
 *
 * 可选环境变量：
 *   GH_REPO     仓库名，默认 nick-checkin
 *   GH_OWNER    仓库拥有者，默认由令牌自动推断
 *   GH_DIR      待部署目录，默认 ./github-pages
 *   SKIP_SYNC=1 跳过「同步/校验部署目录」这一步
 *
 * 设计要点：
 *   1. 令牌不写入仓库内任何文件；可存钥匙串/本机凭据文件以复用，或仅用环境变量临时提供。
 *   2. R132：部署目录内容由 `build_standalone.js --ghpages` 生成，本脚本只做校验与上传，
 *      不再把自包含 standalone 覆盖过去（那正是线上慢的根因）。
 *   3. 用 git blob sha1 比对「本地内容」与「远端文件内容」：
 *      内容相同 → 跳过上传；内容不同 → 携带 sha 覆盖更新。
 *   4. assets/ 子目录支持：远端用 recursive tree 取指纹，REST contents API 按 path 上传，
 *      并按「index.html 实际引用清单」清理远端孤儿图（图片更新后旧内容寻址文件不再被引用）。
 *   5. 首次部署（空仓库无分支）自动省略 branch 参数完成首次提交。
 *   6. **大文件自动改道**：单请求体超过约 40MB 时，REST API 会被网关判为 400 malformed，
 *      此时自动切换到 git push（分块传输）通道。
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

// API 网关对单个请求体有隐式上限，超过会被判为
// 「400 We received a malformed request from your client」。
// R90 实测：api.github.com 接受 22.4MB 请求体（16MB 文件的 base64）均返回 201，
// 故把阈值定为 40MB，默认走稳定可达的 REST API 通道；
// 只有超过 40MB 才退化为 git push（部分网络环境 github.com:443 被代理拦截时该通道不可用）。
const MAX_JSON_BODY = 40 * 1024 * 1024;

const ROOT = __dirname;

// 令牌解析顺序：环境变量 GH_TOKEN → macOS 钥匙串 → 本机凭据文件
// 说明：脚本本身不落盘存储令牌；凭据文件位于 HOME（chmod 600），不进仓库、不会被部署。
const TOKEN_FILE = path.join(os.homedir(), '.nick-checkin.gh_token');
function resolveToken() {
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  if (process.platform === 'darwin') {
    try {
      const t = execFileSync('security',
        ['find-generic-password', '-a', 'github-pat', '-s', 'nick-checkin-deploy', '-w'],
        { stdio: ['pipe', 'pipe', 'pipe'] }).toString().trim();
      if (t) { console.log('🔑 已从 macOS 钥匙串读取 GitHub 令牌（无需再手动输入）'); return t; }
    } catch (e) { /* 钥匙串中尚未存入，继续往下尝试 */ }
  }
  try {
    const t = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
    if (t) { console.log('🔑 已从本机凭据文件读取令牌（' + TOKEN_FILE + '）'); return t; }
  } catch (e) { /* 文件不存在，按缺令牌处理 */ }
  return '';
}
const TOKEN = resolveToken();
const REPO = process.env.GH_REPO || 'nick-checkin';
const DIR = path.resolve(process.env.GH_DIR || path.join(ROOT, 'github-pages'));
const BASE = 'https://api.github.com';

if (!TOKEN) {
  console.error('❌ 未找到 GitHub 令牌，二选一：\n' +
    '   ① 一次性存入钥匙串（推荐，之后长期复用）：./_set_gh_token.sh <PAT>\n' +
    '   ② 临时用环境变量：GH_TOKEN=<你的 GitHub 令牌> node _deploy_gh_pages.js');
  process.exit(1);
}

const headers = {
  Authorization: 'Bearer ' + TOKEN,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'learning-checkin-deploy'
};

async function api(method, url, body, _attempt = 0) {
  const opts = { method, headers: Object.assign({}, headers) };
  if (body) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  const MAX_RETRY = 4;
  let res, text;
  try {
    res = await fetch(url, opts);
    text = await res.text();
  } catch (e) {
    // 网络层瞬时失败（fetch failed / TLS 握手超时 / 超时），重试
    if (_attempt < MAX_RETRY) {
      const wait = 2000 * Math.pow(2, _attempt);
      console.log('⚠️  网络瞬时失败（' + (e && e.message ? e.message : e).slice(0, 80) + '），' + wait + 'ms 后重试（' + (_attempt + 1) + '/' + MAX_RETRY + '）');
      await new Promise(r => setTimeout(r, wait));
      return api(method, url, body, _attempt + 1);
    }
    throw e;
  }
  let json; try { json = JSON.parse(text); } catch (e) { json = { _raw: text }; }
  if (!res.ok) {
    // 5xx / 限流可重试；4xx 属永久错误不重试
    const retryable = res.status >= 500 || res.status === 429;
    if (retryable && _attempt < MAX_RETRY) {
      const wait = 2000 * Math.pow(2, _attempt);
      console.log('⚠️  HTTP ' + res.status + ' 可重试，' + wait + 'ms 后重试（' + (_attempt + 1) + '/' + MAX_RETRY + '）');
      await new Promise(r => setTimeout(r, wait));
      return api(method, url, body, _attempt + 1);
    }
    const msg = (json && json.message) ? json.message : text.slice(0, 300);
    const err = new Error(method + ' ' + url + ' -> ' + res.status + ' ' + msg);
    err.status = res.status;
    throw err;
  }
  return json;
}

/** 计算 git blob 的 sha1：sha1("blob <len>\0" + content)，用于与远端比对内容是否一致 */
function blobSha(buf) {
  const h = crypto.createHash('sha1');
  h.update(Buffer.from('blob ' + buf.length + '\0', 'utf8'));
  h.update(buf);
  return h.digest('hex');
}

const kb = n => Math.round(n / 1024) + ' KB';

/** R132：contents API 的 path 参数——逐段编码后用 '/' 连接（'/' 必须保留为路径分隔符） */
function apiPath(p) {
  return p.split('/').map(encodeURIComponent).join('/');
}

/* R93：本次部署的版本号（轮次号），供 sw.js 注入与提交信息使用 */
let DEPLOY_VER = '';

/**
 * R93：版本号取值优先级 ——
 *   1) 命令行参数中出现的轮次号（如 `node _deploy_gh_pages.js "R93 xxx"`）
 *   2) 环境变量 APP_VERSION
 *   3) 部署目录里上一次注入的版本号（prevVer）
 */
function resolveVersion(prevVer) {
  const arg = process.argv.slice(2).join(' ');
  const m = /(?:^|[^A-Za-z0-9])R(\d{1,4})(?![0-9])/.exec(arg);
  if (m) return 'R' + m[1];
  if (process.env.APP_VERSION) return String(process.env.APP_VERSION).trim();
  if (prevVer) return prevVer;
  return 'R0';
}

/** R93：当前北京时间（YYYY-MM-DD HH:mm），不依赖部署机时区 */
function nowCn() {
  const p = {};
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(new Date()).forEach(x => { if (x.type !== 'literal') p[x.type] = x.value; });
  return p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute;
}

/**
 * R132：枚举部署目录里要上传的文件（含 assets/ 子目录，按名字排序保证上传顺序稳定）。
 * 白名单：根目录只收 index.html / sw.js / .nojekyll，子目录只收 assets/ 下的文件——
 * 防止误把散落在部署目录里的其它文件（如自包含 standalone 副本）传上线。
 */
/* R272-7：PWA manifest / 图标为纯静态资源，与 IndexedDB 用户业务数据库完全隔离。
   它们常驻部署根目录，既不进 assets/ 内容寻址链，也不参与任何用户数据读写。 */
const R272_PWA_FILES = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
/* R396：核心 CSS / JS 已从 index.html 外置到部署根目录，必须随站点一起上传，
   否则线上只剩 300KB HTML 而没有 app_core.js / app_store.js，整站白屏。 */
const R396_CORE_FILES = ['app_core.css','app_img_store.js','app_persist.js','app_store.js','app_core.js'];
const DEPLOY_WHITELIST_ROOT = ['index.html', 'sw.js', '.nojekyll'].concat(R272_PWA_FILES, R396_CORE_FILES);
function listDeployFiles() {
  const all = [];
  const walk = (rel) => {
    const abs = path.join(DIR, rel);
    for (const name of fs.readdirSync(abs).sort()) {
      if (name === '.git') continue;
      const r = rel ? rel + '/' + name : name;
      const st = fs.statSync(path.join(abs, name));
      if (st.isDirectory()) walk(r);
      else if (st.isFile()) all.push(r);
    }
  };
  walk('');
  return all.filter(f =>
    DEPLOY_WHITELIST_ROOT.indexOf(f) >= 0 || f.indexOf('assets/') === 0 || f.indexOf('assets_audio/') === 0);
  /* R242-2：PDF.js 已随讲义 PDF 功能删除，vendor/ 不再上传（远端旧文件由清理白名单摘除） */
}

/** R132/R396：从 index.html + 外置核心文件提取实际引用的 assets 文件名（内容寻址，未被引用即为孤儿） */
function referencedAssets() {
  const idx = path.join(DIR, 'index.html');
  if (!fs.existsSync(idx)) return new Set();
  const texts = [fs.readFileSync(idx, 'utf8')];
  R396_CORE_FILES.forEach(function(f){
    try { texts.push(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) {}
  });
  const set = new Set();
  const re = /\.\/assets\/([A-Za-z0-9._-]+)/g;
  texts.forEach(function(txt){
    let m; re.lastIndex = 0;
    while ((m = re.exec(txt)) !== null) set.add('assets/' + m[1]);
  });
  return set;
}

/**
 * R398：给外置核心资源加版本查询参数（?v=<核心文件内容哈希>）。
 *
 * 为什么必须这么做：SW 对核心脚本是「缓存优先」，而缓存键是完整 URL。
 * 只要 URL 不变，新 index.html 就可能配到上一版 app_core.js —— 结构对不上 JS，
 * 表现为「页面显示不完整、按钮全都没反应」。
 * 版本号取五个核心文件内容的哈希（不含 index.html，避免与下面的 BUILD 指纹循环依赖），
 * 核心文件一变 URL 就变，缓存键天然隔离；内容没变则 URL 不变，继续命中缓存。
 * 幂等：重复执行只是把旧的 ?v=… 换成同一个值。
 */
function stampCoreRefs() {
  const idx = path.join(DIR, 'index.html');
  if (!fs.existsSync(idx)) return '';
  /* R399：改成「每个核心文件各自的内容哈希」。
     旧实现五个文件共用一个哈希 —— 只改其中一个，五个 URL 就全部变，
     SW 于是把 5.5MB 全部重下一遍（其实只有一个文件真的变了）。
     各自取哈希后：没改的文件 URL 不变，继续命中跨版本缓存 ASSET_CACHE，零重下。 */
  const vers = {};
  R396_CORE_FILES.forEach(function (f) {
    try {
      vers[f] = crypto.createHash('sha256').update(fs.readFileSync(path.join(DIR, f))).digest('hex').slice(0, 12);
    } catch (e) { vers[f] = ''; }
  });
  let html = fs.readFileSync(idx, 'utf8');
  const before = html;
  R396_CORE_FILES.forEach(function (f) {
    if (!vers[f]) return;
    const esc = f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('(\\./' + esc + ')(\\?v=[0-9a-zA-Z]+)?', 'g');
    html = html.replace(re, '$1?v=' + vers[f]);
  });
  if (html !== before) fs.writeFileSync(idx, html, 'utf8');
  return R396_CORE_FILES.map(function (f) { return f + '=' + (vers[f] || 'skip'); }).join(', ');
}

/**
 * R132：同步 / 校验部署目录。
 * 部署目录内容由 `build_standalone.js --ghpages` 生成（外置图片版），本函数只做校验：
 *   · index.html 必须存在，且不得再含 base64 实图（否则说明误同步了自包含 standalone）；
 *   · index.html 引用的每张 assets 图必须真实存在（缺图 = 线上贴图静默失效）；
 *   · 同步 sw.js（注入构建指纹/版本号用）并确保 .nojekyll 存在。
 */
function syncFromBuild() {
  if (process.env.SKIP_SYNC === '1') { console.log('ℹ️  已跳过部署目录校验（SKIP_SYNC=1）'); return; }
  if (!fs.existsSync(DIR)) {
    console.error('❌ 部署目录不存在：' + DIR + '\n' +
      '   请先执行：node build_standalone.js && node build_standalone.js --ghpages');
    process.exit(1);
  }
  const idxDst = path.join(DIR, 'index.html');
  if (!fs.existsSync(idxDst)) {
    console.error('❌ 部署目录缺少 index.html：' + idxDst + '\n' +
      '   请先执行：node build_standalone.js --ghpages');
    process.exit(1);
  }
  const idxBuf = fs.readFileSync(idxDst);
  const inlined = (idxBuf.toString('utf8').match(/data:image\/[a-z+]+;base64,/g) || []).length;
  if (inlined > 0) {
    console.error('❌ 部署目录 index.html 仍含 ' + inlined + ' 处 base64 内联图（' + kb(idxBuf.length) + '）\n' +
      '   R132 起 Web 部署必须用外置图片版，请执行：node build_standalone.js --ghpages\n' +
      '   （自包含 standalone 只供 iPad file:// / 小程序使用，不要同步进部署目录）');
    process.exit(1);
  }
  /* R396：外置核心文件缺失 = 线上白屏，部署前直接终止。 */
  const missingCore = R396_CORE_FILES.filter(function(f){
    const p = path.join(DIR, f);
    try { return !fs.statSync(p).size; } catch (e) { return true; }
  });
  if (missingCore.length) {
    console.error('❌ 部署目录缺少外置核心文件：' + missingCore.join(', ') + '\n' +
      '   请重新执行：node build_standalone.js && node build_standalone.js --ghpages');
    process.exit(1);
  }
  // R93：同步前先记住部署目录里已有的版本号（同步会把根目录 sw.js 覆盖过去）
  const coreVer = stampCoreRefs();
  if (coreVer) console.log('🔗 核心资源版本参数（每个文件各自内容哈希）：' + coreVer);
  let prevVer = '';
  try {
    const mv = /var\s+APP_VERSION\s*=\s*'([^']+)'/.exec(fs.readFileSync(path.join(DIR, 'sw.js'), 'utf8'));
    if (mv && mv[1].indexOf('__') !== 0) prevVer = mv[1];
  } catch (e) { /* 首次部署没有旧文件 */ }
  const swSrc = path.join(ROOT, 'sw.js');
  const swDst = path.join(DIR, 'sw.js');
  if (fs.existsSync(swSrc)) {
    /* R313：改为「读单文件 + 写单文件」——沙箱 file policy 拦截 copyFileSync 的双路径操作 */
    fs.writeFileSync(swDst, fs.readFileSync(swSrc));
    console.log('🔄 已同步 sw.js → sw.js');
  }
  const nj = path.join(DIR, '.nojekyll');
  if (!fs.existsSync(nj)) { fs.writeFileSync(nj, ''); console.log('🔄 已创建 .nojekyll'); }

  // 校验：index.html 引用的 assets 必须都存在（防贴图静默失效）
  const refs = referencedAssets();
  let missing = 0;
  for (const r of refs) {
    if (!fs.existsSync(path.join(DIR, r))) { console.log('⚠️  引用缺失：' + r); missing++; }
  }
  if (missing) {
    console.error('❌ index.html 引用的 ' + missing + ' 张图片在部署目录中不存在，终止部署（避免线上贴图缺失）');
    process.exit(1);
  }
  console.log('✅ 部署目录校验通过：index.html ' + kb(idxBuf.length) + '，引用 assets ' + refs.size + ' 张且全部存在');

  // R70：注入构建指纹 —— 用当期 index.html 的 sha256 前 12 位替换 sw.js 里的占位符。
  // 站点内容一变，sw.js 本身就变化 → 触发浏览器 SW 更新 → 重新预缓存新页面 → 页面自动重载。
  if (fs.existsSync(swDst) && fs.existsSync(idxDst)) {
    // R282：构建指纹同时纳入外置通史原型 seed —— 该文件是外置资源，index.html 不变时指纹也应变化，
    // 否则 SW 缓存名沿用旧值，用户拿到的仍是旧原型。
    const stamp = (() => {
      const h = crypto.createHash('sha256');
      h.update(fs.readFileSync(idxDst));
      /* R396：核心代码外置后，SW 指纹必须把这些文件也纳入，否则改了 JS/CSS 不换缓存名，
         iPad 仍命中上一版缓存，表现为「发布后看不到修复」。 */
      R396_CORE_FILES.forEach(function(f){
        try { h.update(fs.readFileSync(path.join(DIR, f))); } catch (e) {}
      });
      /* R397：种子脚本改为按缓存名版本绑定（缓存优先），指纹必须覆盖全部 seed_*.js，
         否则只改某个种子而 index.html 未变时 iPad 会一直命中旧种子。 */
      try {
        fs.readdirSync(path.join(path.dirname(idxDst), 'assets'))
          .filter(function(n){ return /^seed_[A-Za-z0-9._-]+\.js$/.test(n); })
          .sort()
          .forEach(function(n){
            try { h.update(fs.readFileSync(path.join(path.dirname(idxDst), 'assets', n))); } catch (e) {}
          });
      } catch (e) {}
      return h.digest('hex').slice(0, 12);
    })();
    let sw = fs.readFileSync(swDst, 'utf8');
    let replaced = sw.replace(/__BUILD_STAMP__/g, stamp);
    // R93：注入版本号（轮次号）与本次部署时间（北京时间）→「设置中心 → 版本与更新」显示
    DEPLOY_VER = resolveVersion(prevVer);
    const buildTime = nowCn();
    replaced = replaced.replace(/__APP_VERSION__/g, DEPLOY_VER).replace(/__BUILD_TIME__/g, buildTime);
    if (replaced !== sw) { fs.writeFileSync(swDst, replaced); sw = replaced; }
    const hit = /var\s+BUILD\s*=\s*'([0-9a-f]{12})'/.exec(sw);
    console.log(hit ? ('🔖 已写入构建指纹 ' + hit[1] + ' → sw.js') : '⚠️  未能注入构建指纹（未找到 BUILD 声明）');
    console.log('🏷️  已写入版本号 ' + DEPLOY_VER + ' · 更新时间 ' + buildTime + ' → sw.js');
  }
}

/**
 * 大文件通道：用 git push 上传（git 走分块传输，不受 API 网关请求体上限约束）。
 * 在临时目录初始化一个只含站点文件的仓库，force-push 覆盖远端分支后立即删除。
 */
function gitPushDeploy(owner, repo, branch, files) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nick-deploy-'));
  const run = (cmd, args, opts) => execFileSync(cmd, args, Object.assign({ cwd: tmp, stdio: ['pipe', 'pipe', 'pipe'] }, opts || {}));
  try {
    run('git', ['init', '-b', branch, '-q']);
    run('git', ['config', 'user.email', 'deploy@nick-checkin.local']);
    run('git', ['config', 'user.name', 'nick-checkin-deploy']);
    for (const f of files) {
      const dst = path.join(tmp, f);
      fs.mkdirSync(path.dirname(dst), { recursive: true });   // R132：assets/ 子目录
      fs.writeFileSync(dst, fs.readFileSync(path.join(DIR, f)));   // R313：单路径读写，避沙箱拦截 copyFileSync
    }
    run('git', ['add', '-A']);
    run('git', ['commit', '-q', '-m', (DEPLOY_VER ? DEPLOY_VER + ' ' : '') + '自动部署 ' + nowCn()]);
    run('git', ['remote', 'add', 'origin',
      'https://x-access-token:' + TOKEN + '@github.com/' + owner + '/' + repo + '.git']);
    run('git', ['push', '-f', 'origin', branch], { timeout: 600000 });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true }); // 连带 .git/config 里的令牌一并清除
  }
}

(async function main() {
  // ---- 1. 校验 / 同步部署目录 ----
  console.log('== 1/6 校验部署目录 ==');
  syncFromBuild();

  // ---- 2. 校验令牌 ----
  console.log('\n== 2/6 校验令牌 ==');
  const me = await api('GET', BASE + '/user');
  const owner = process.env.GH_OWNER || me.login;
  console.log('✅ 用户：' + me.login + '，目标仓库：' + owner + '/' + REPO);

  // ---- 3. 确认仓库存在 ----
  console.log('\n== 3/6 确认仓库 ==');
  let repo = null, firstCommit = false;
  try {
    repo = await api('GET', BASE + '/repos/' + owner + '/' + REPO);
    console.log('✅ 仓库已存在：' + repo.full_name + '（默认分支 ' + repo.default_branch + '）');
  } catch (e) {
    if (e.status !== 404) throw e;
    repo = await api('POST', BASE + '/user/repos', {
      name: REPO, description: 'Nick 学习打卡站（iPad 单机 / 完全离线）',
      private: false, auto_init: false
    });
    firstCommit = true;
    console.log('✅ 仓库已创建：' + repo.full_name + '（空仓库，将进行首次提交）');
  }
  const branch = repo.default_branch || 'main';

  // ---- 4. 取远端文件 sha（R132：recursive tree，覆盖 assets/ 子目录）----
  console.log('\n== 4/6 比对远端内容 ==');
  let remoteShaMap = {};
  if (!firstCommit) {
    try {
      const tree = await api('GET', BASE + '/repos/' + owner + '/' + REPO + '/git/trees/' + branch + '?recursive=1');
      (tree.tree || []).forEach(en => { if (en.type === 'blob') remoteShaMap[en.path] = en.sha; });
      console.log('ℹ️  已获取远端 ' + Object.keys(remoteShaMap).length + ' 个文件的指纹');
    } catch (e) {
      console.log('⚠️  读取远端目录树失败，将按「全部重新上传」处理：' + e.message.slice(0, 120));
    }
  }

  // ---- 5. 上传 / 更新 ----
  console.log('\n== 5/6 部署文件 ==');
  const present = listDeployFiles();
  const refs = referencedAssets();
  const changed = present.filter(f => remoteShaMap[f] !== blobSha(fs.readFileSync(path.join(DIR, f))));
  const maxBody = present.reduce((m, f) => Math.max(m, Math.ceil(fs.statSync(path.join(DIR, f)).size / 3) * 4), 0);
  let uploaded = 0, skipped = 0;

  if (changed.length === 0) {
    console.log('⏭️  全部文件内容未变，无需上传');
    skipped = present.length;
  } else if (maxBody > MAX_JSON_BODY) {
    console.log('ℹ️  最大请求体 ' + kb(maxBody) + ' 超过 API 上限 ' + kb(MAX_JSON_BODY) + '，改用 git push 通道');
    process.stdout.write('🚀 git push ' + changed.join('+') + ' ... ');
    gitPushDeploy(owner, REPO, branch, present);
    console.log('OK');
    uploaded = changed.length;
    skipped = present.length - changed.length;
  } else {
    for (const f of changed) {
      const buf = fs.readFileSync(path.join(DIR, f));
      const remoteSha = remoteShaMap[f];
      process.stdout.write((remoteSha ? '🔁 更新 ' : '⬆️  新增 ') + f + '（' + kb(buf.length) + '）... ');
      const body = {
        message: (remoteSha ? '更新 ' : '新增 ') + f + '（' + (DEPLOY_VER ? DEPLOY_VER + ' ' : '') + '自动部署 ' + nowCn() + '）',
        content: buf.toString('base64')
      };
      if (remoteSha) body.sha = remoteSha;          // 覆盖更新必须带 sha
      if (!firstCommit) body.branch = branch;        // 空仓库首次提交不能指定 branch
      await api('PUT', BASE + '/repos/' + owner + '/' + REPO + '/contents/' + apiPath(f), body);
      console.log('OK');
      uploaded++;
    }
    skipped = present.length - changed.length;
  }

  // ---- 5b. 清理远端多余文件：孤儿 assets（内容寻址，图片换版后旧文件不再被引用）
  //          + 非白名单散落文件（如上轮误上传的 standalone 副本，白名单机制已防再犯）----
  let deletedExtra = 0;
  if (!firstCommit) {
    /* R397：根目录一律以 DEPLOY_WHITELIST_ROOT 为准（含 index/sw/.nojekyll/PWA/五个核心文件），
       杜绝「新增白名单文件后忘记同步清理白名单」再次误删线上资源。 */
    const allowed = p => DEPLOY_WHITELIST_ROOT.indexOf(p) >= 0
      || (p.indexOf('assets/') === 0 && refs.has(p))
      || p.indexOf('assets_audio/') === 0
      || p.indexOf('assets/math_notes/') === 0
      || p.indexOf('assets/math_q3s/') === 0   /* R242-3：夏三 S 题目配图 */
      || p.indexOf('assets/leidu_cy2a/') === 0   /* R242-3b：春二 A+ 补全配图（PDF.js 移除后不再保留 vendor/） */
      || p.indexOf('assets/ocr/') === 0;         /* R485：离线 OCR 库/模型（失败兜底与本地识别资源） */
    const extras = Object.keys(remoteShaMap).filter(p => !allowed(p));
    for (const p of extras) {
      try {
        await api('DELETE', BASE + '/repos/' + owner + '/' + REPO + '/contents/' + apiPath(p), {
          message: '清理多余文件 ' + p + '（' + (DEPLOY_VER ? DEPLOY_VER + ' ' : '') + '自动部署 ' + nowCn() + '）',
          sha: remoteShaMap[p],
          branch: branch
        });
        console.log('🗑️  已删除远端多余文件 ' + p);
        deletedExtra++;
      } catch (e) {
        console.log('⚠️  删除失败（不影响使用）：' + p + ' — ' + e.message.slice(0, 100));
      }
    }
    if (!extras.length) console.log('ℹ️  远端无多余文件');
  }

  // ---- 6. 确保 Pages 已开启 ----
  let pagesUrl = '';
  try {
    const p = await api('POST', BASE + '/repos/' + owner + '/' + REPO + '/pages',
      { source: { branch: branch, path: '/' } });
    pagesUrl = p.html_url || '';
    console.log('\n✅ Pages 已开启');
  } catch (e) {
    try {
      const p = await api('GET', BASE + '/repos/' + owner + '/' + REPO + '/pages');
      pagesUrl = p.html_url || '';
      console.log('\nℹ️  Pages 已处于开启状态（构建状态：' + (p.status || 'unknown') + '）');
    } catch (e2) {
      console.log('\n⚠️  Pages 状态未知：' + e.message.slice(0, 150));
    }
  }

  const url = pagesUrl || ('https://' + owner.toLowerCase() + '.github.io/' + REPO + '/');
  console.log('\n================ 部署完成 ================');
  console.log('仓库：' + owner + '/' + REPO);
  console.log('变更：上传/更新 ' + uploaded + ' 个，跳过 ' + skipped + ' 个，清理多余文件 ' + deletedExtra + ' 个');
  console.log('网址：' + url);
  console.log('（Pages 构建约需 1-2 分钟生效）');
  console.log('==========================================');
})().catch(e => {
  console.error('\n❌ 部署失败：' + e.message);
  process.exit(1);
});
