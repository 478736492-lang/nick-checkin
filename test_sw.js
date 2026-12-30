#!/usr/bin/env node
/* R119.1 行为级测试：把 sw.js 真正放进沙箱执行（用极简 caches / fetch / Response 桩件），
 * 验证「iPad 弱网打不开」修复的三条关键行为，而不只是静态正则能匹配：
 *   ① 有缓存 + 网络挂住      → NAV_TIMEOUT(2.5s) 内回退缓存（旧实现要等 6 秒）
 *   ② 无缓存 + 网络失败      → 返回可读的提示页（HTML / 200 / 带重试），不再 503 纯文本白屏
 *   ③ 无缓存 + 网络成功      → 正常返回并写入缓存（打破「缓存永远为空」的死循环）
 *   ④ 有缓存 + 网络慢但成功  → 仍然优先用网络新版（R78 契约不破坏）
 *   ⑤ 预缓存失败不阻塞激活   → install 的 waitUntil 正常 resolve（不再拖住 SW）
 * 用法：node test_sw.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const SW_SRC = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; console.log('  ✅ ' + name); }
  else { fail++; console.log('  ❌ ' + name); }
}
function section(t) { console.log('\n==== ' + t + ' ===='); }

/* ---------------- 极简桩件 ---------------- */
class FakeResponse {
  constructor(body, opts) {
    opts = opts || {};
    this._body = body;
    this.status = opts.status === undefined ? 200 : opts.status;
    this.statusText = opts.statusText || '';
    this.headers = opts.headers || {};
    this.ok = this.status >= 200 && this.status < 300;
  }
  clone() { return new FakeResponse(this._body, { status: this.status, statusText: this.statusText, headers: this.headers }); }
  text() { return Promise.resolve(String(this._body)); }
}
const req = (url, mode) => ({ url: url, method: 'GET', mode: mode || 'navigate' });

const ORIGIN = 'https://example.test';
const PAGE_URL = ORIGIN + '/nick-checkin/';
const CACHE = 'zoo-checkin-v1';

/** 造一个沙箱环境。netMode: 'hang' | 'fail' | 'ok'；netDelay: 毫秒 */
function makeEnv(o) {
  o = o || {};
  const store = new Map();          // cacheName -> Map(url -> response)
  const writes = [];                // 记录写缓存动作
  const cacheMap = name => {
    if (!store.has(name)) store.set(name, new Map());
    return store.get(name);
  };
  const caches = {
    open: name => Promise.resolve({
      addAll: urls => {
        if (o.precacheFails) return Promise.reject(new Error('stub: precache failed'));
        urls.forEach(u => cacheMap(name).set(u, new FakeResponse('page')));
        return Promise.resolve();
      },
      put: (r, res) => {
        const key = typeof r === 'string' ? r : r.url;
        writes.push(key);
        cacheMap(name).set(key, res);
        return Promise.resolve();
      }
    }),
    match: key => {
      const k = typeof key === 'string' ? key : key.url;
      for (const m of store.values()) if (m.has(k)) return Promise.resolve(m.get(k));
      return Promise.resolve(undefined);
    },
    keys: () => Promise.resolve(Array.from(store.keys())),
    delete: n => { store.delete(n); return Promise.resolve(true); }
  };
  const fetchStub = () => {
    if (o.netMode === 'fail') return Promise.reject(new Error('stub: network down'));
    if (o.netMode === 'hang') return new Promise(function () { /* 永不 settle，模拟半死网络 */ });
    return new Promise(function (res) {
      setTimeout(function () {
        res(new FakeResponse('<html>NEW PAGE</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }));
      }, o.netDelay || 0);
    });
  };

  const listeners = {};
  const sandbox = {
    self: {
      addEventListener: function (t, fn) { listeners[t] = fn; },
      skipWaiting: function () {},
      clients: { claim: function () { return Promise.resolve(); } },
      location: { origin: ORIGIN }
    },
    caches: caches,
    fetch: fetchStub,
    Response: FakeResponse,
    URL: URL,
    Promise: Promise,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    console: { warn: function () {}, log: function () {} },
    Map: Map
  };
  sandbox.self.self = sandbox.self;
  vm.createContext(sandbox);
  vm.runInContext(SW_SRC, sandbox);

  return {
    listeners: listeners,
    writes: writes,
    seed: function (url, body) { cacheMap(CACHE).set(url, new FakeResponse(body, { status: 200 })); return this; },
    /** 触发一次导航请求，返回响应（或超时抛错） */
    navigate: function (timeoutMs) {
      return new Promise(function (resolve, reject) {
        let done = false;
        const t = setTimeout(function () { if (!done) { done = true; reject(new Error('测试超时：导航请求 ' + (timeoutMs || 12000) + 'ms 内未 settle')); } }, timeoutMs || 12000);
        const evt = { request: req(PAGE_URL, 'navigate'), respondWith: function (p) { Promise.resolve(p).then(function (r) { if (!done) { done = true; clearTimeout(t); resolve(r); } }); } };
        try { listeners['fetch'](evt); } catch (e) { if (!done) { done = true; clearTimeout(t); reject(e); } }
      });
    }
  };
}

(async function () {
  /* ---- ① 有缓存 + 网络挂住：应在 ~2.5 秒内回退缓存 ---- */
  section('① 有缓存 + 网络挂住（弱网最常见的卡死场景）');
  {
    const env = makeEnv({ netMode: 'hang' }).seed('./index.html', 'CACHED PAGE');
    const t0 = Date.now();
    const res = await env.navigate();
    const ms = Date.now() - t0;
    ok('在 2.5 秒左右回退缓存（实测 ' + ms + 'ms，旧实现为 6000ms）', ms >= 2000 && ms <= 4000);
    ok('返回的是缓存页面而不是报错页', res.status === 200 && String(res._body).indexOf('CACHED PAGE') > -1);
    ok('不是 503 纯文本白屏', !(res.status === 503));
  }

  /* ---- ② 无缓存 + 网络失败：应给可读提示页，而不是 503 白屏 ---- */
  section('② 无缓存 + 网络失败（原先「打不开」白屏的直接场景）');
  {
    const env = makeEnv({ netMode: 'fail' });
    const res = await env.navigate();
    const body = String(res._body);
    ok('不再返回 503 纯文本', res.status !== 503);
    ok('返回可渲染的 HTML 提示页', res.status === 200 && /text\/html/.test(String(res.headers['Content-Type'] || '')));
    ok('提示页含「重试」按钮（id=swRetry）', body.indexOf('id="swRetry"') > -1);
    ok('提示页不含会让人误解成整站坏掉的旧文案', body.indexOf('离线且无缓存') === -1);
  }

  /* ---- ③ 无缓存 + 网络成功：正常返回且写入缓存 ---- */
  section('③ 无缓存 + 网络成功（首次加载）');
  {
    const env = makeEnv({ netMode: 'ok' });
    const res = await env.navigate();
    ok('返回网络新版页面', res.status === 200 && String(res._body).indexOf('NEW PAGE') > -1);
    ok('已写入缓存（打破「缓存永远为空」死循环）', env.writes.indexOf(PAGE_URL) > -1);
  }

  /* ---- ④ 有缓存 + 网络慢但成功：仍优先用网络新版（R78 契约） ---- */
  section('④ 有缓存 + 网络慢但成功（R78「打开即最新版」契约不能破）');
  {
    const env = makeEnv({ netMode: 'ok', netDelay: 600 }).seed('./index.html', 'CACHED PAGE');
    const res = await env.navigate();
    ok('网络 600ms 内返回时用网络新版（不因有缓存就跳回旧版）', String(res._body).indexOf('NEW PAGE') > -1);
  }

  /* ---- ⑤ 预缓存失败不阻塞激活 ---- */
  section('⑤ 预缓存失败时不阻塞 SW 激活');
  {
    const env = makeEnv({ precacheFails: true });
    let settled = null, rejected = false;
    const evt = { waitUntil: function (p) { settled = Promise.resolve(p).then(function () { return 'resolved'; }, function () { rejected = true; return 'rejected'; }); } };
    env.listeners['install'](evt);
    const r = settled ? await settled : null;
    ok('install 的 waitUntil promise 正常 resolve（未因预缓存失败而 reject）', r === 'resolved' && !rejected);
  }

  /* ---- ⑥ 非导航同源资源：缓存命中直接返回（基础能力未回归） ---- */
  section('⑥ 非导航同源资源仍走缓存优先');
  {
    const iconUrl = ORIGIN + '/nick-checkin/icon.png';
    const env = makeEnv({ netMode: 'ok' }).seed(iconUrl, 'ICON');
    const res = await new Promise(function (resolve) {
      const evt = { request: req(iconUrl, 'no-cors'), respondWith: function (p) { Promise.resolve(p).then(resolve); } };
      env.listeners['fetch'](evt);
    });
    ok('命中缓存的子资源直接取缓存', String(res._body) === 'ICON');
  }


  /* ---- ⑦ R397-6：核心 JS/CSS 与种子脚本按构建指纹缓存优先（发版换缓存名，不会错配） ---- */
  section('⑦ R397 外置种子脚本缓存优先');
  {
    const seedUrl = ORIGIN + '/nick-checkin/assets/seed_baike_seed.js';
    const env = makeEnv({ netMode: 'ok' });
    env.seed(seedUrl, 'OLD_SEED');
    const res = await new Promise(function (resolve) {
      const evt = { request: req(seedUrl, 'no-cors'), respondWith: function (p) { Promise.resolve(p).then(resolve); } };
      env.listeners['fetch'](evt);
    });
    ok('种子脚本命中当前构建缓存，不再每次后台重拉', String(res._body).indexOf('OLD_SEED') >= 0);
    ok('缓存名绑定构建指纹', /var CACHE_NAME\s*=\s*'zoo-checkin-v1-'\s*\+\s*BUILD/.test(fs.readFileSync(path.join(ROOT,'sw.js'),'utf8')));
  }

  console.log('\n================ 汇总 ================');
  console.log('SW 行为测试 PASS: ' + pass + '   FAIL: ' + fail);
  process.exit(fail ? 1 : 0);
})().catch(function (e) { console.error('测试异常：', e && e.message); process.exit(1); });
