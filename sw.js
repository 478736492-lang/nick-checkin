/* R69：学习打卡站 Service Worker —— 完全离线支持
 * 目标：把站点静态资源缓存到设备本地，之后断网 / 无网络也能正常打开使用。
 * R272-2.5 存储隔离铁律：用户业务数据的主存储已切换为 IndexedDB「nick_checkin_main_db」，
 *   localStorage 只保留少量轻量标记 + 一份同步桥梁快照。本 SW 只负责「静态资源缓存」
 *   （Cache Storage），与「用户业务数据库」两套完全隔离：
 *     · install / activate / fetch / message 里没有任何 indexedDB 读写、删除数据库、
 *       覆盖默认配置、清理用户数据表之类的操作；
 *     · 版本更新只替换 index.html / 样式 / 内置素材，不会覆盖、清空、重置用户业务数据；
 *     · 静态资源更新绝不触碰 IndexedDB 用户数据表，升级前后的哈希校验与自动回滚
 *       由页面侧 r272_persistence.js 负责，SW 不参与。
 *   iPad Safari 的 ITP 驱逐问题也由此规避：PWA 桌面启动是独立存储沙盒，驱逐策略大幅放宽。
 * R132 起 Web 部署改为「小 HTML + 外置图片」架构（build_standalone.js --ghpages）：
 *   · index.html 约 3.4MB（gzip 后约 1MB，纯代码与教材种子数据），首屏立即可渲染；
 *   · 27 张背景/贴图在 ./assets/ 下按内容寻址，仅在对应板块渲染时才下载，
 *     未访问的板块不占首屏流量；二次访问由本 SW 的「缓存优先」秒开。
 *   · 自包含单文件版（约 12MB，图片全内联）仍由默认构建产出，供 iPad file:// / 小程序使用。
 * 策略：
 *   - 导航请求（打开页面）：R78 改为「网络优先 + 条件校验」
 *   - 其它同源 GET 资源（含 ./assets/*.jpg）：缓存优先（cache-first）+ 后台更新（stale-while-revalidate）
 *   - 跨域请求（如 CloudBase SDK imgcache.qq.com）：不拦截，直接走网络
 *
 * R78 重要修复（iPad 上看到旧版本的问题）：
 *   旧实现对所有请求都用 cache-first —— 命中缓存就直接返回旧 index.html，
 *   只靠后台静默拉取新版写缓存，必须「再打开一次」才生效。
 *   而 iPad Safari 的标签页常驻后台不会重新加载，于是长期停在旧版本。
 *   现在导航请求先向服务器发条件请求（If-None-Match / ETag）：
 *     · 内容未变 → 服务器返回 304，几乎零流量、秒开；
 *     · 内容已变 → 拉取新 index.html 写入缓存并立即呈现；
 *     · 完全离线 / 超时 → 回退本地缓存，照常使用。
 *
 * R119.1 重要修复（iPad 上「加载很慢 / 打不开」的问题）：
 *   现象：弱网（尤其国内直连 GitHub Pages）下打开会白等很久，最后只看到一行
 *         纯文本报错页；且同一个网址 WiFi 下比手机热点更慢。
 *   根因（三层叠在一起）：
 *     ① install 里的 addAll(PRECACHE) 必须等整份 11MB+ 下完（或失败）才进 installed，
 *        弱网下会长时间拖住 SW 激活，并与首屏抢本来就很窄的带宽；
 *     ② 缓存一旦为空，导航超时后 cachedShell() 直接返回 503 纯文本 → 白屏；
 *        而缓存之所以为空，正是 ① 里那次预缓存失败了（原来只 console.warn 就放过），
 *        于是形成「缓存永远为空 → 每次打开都白等 + 白屏」的死循环；
 *     ③ NAV_TIMEOUT 6 秒，对有缓存的正常场景也偏长。
 *   修复（本次改动）：
 *     · NAV_TIMEOUT 6000 → 2500：有缓存时最多等 2.5 秒就秒开；
 *     · 导航前先探一次缓存：无缓存可回退时不再白等超时，直接把结果交给浏览器原生加载
 *       （用户看到的是正常加载进度，而不是报错页），并且加载成功即写入缓存，
 *       从此不会再出现「缓存永远空着」；
 *     · 预缓存加 PRECACHE_TIMEOUT 超时保护，到点先激活，不再阻塞；
 *     · 完全离线且确实无缓存时，给一个可读的提示页（带「重试」按钮），不再返回 503 纯文本。
 */
var PRECACHE = ['./', './index.html'];
var NAV_TIMEOUT = 2500;      // R119.1：有缓存时的快速回退窗口（原 6000ms 偏长）
var HARD_TIMEOUT = 12000;    // R398：无缓存且网络长时间无响应时的兜底（原 30s 太久，用户就是「一直转圈」）
var PRECACHE_TIMEOUT = 25000; // R119.1：预缓存最多占用这么久，超时就先激活 SW
/* R70：构建指纹。部署脚本会把 __BUILD_STAMP__ 替换为当期 index.html 的 sha256 前 12 位。
 * 作用：只在站点内容真的变化时，sw.js 本身才变化，从而触发浏览器 SW 更新流程
 * （install → 重新预缓存新 index.html → installed → 页面自动重载到新版）。 */
var BUILD = '__BUILD_STAMP__';
/* R244-6：缓存名绑定构建指纹 —— 版本更新时 activate 会清掉上一版缓存，
 * 避免外置种子脚本停留在旧内容（表现为百科等板块数据「被清零」）。 */
var CACHE_NAME = 'zoo-checkin-v1-' + BUILD;
/* R399：跨版本复用的「内容寻址资源」缓存。
 * 背景：缓存名绑定 BUILD，每次发版 activate 都会换掉整套缓存 —— 于是 31 个种子脚本
 *   （约 7MB）在每次发版后的第一次打开都要整包重下，用户感受就是「一更新，打开就卡半天」。
 * 做法：把带内容哈希 ?v=… 的资源（五个核心文件 + 全部 seed_*.js）单独放进 ASSET_CACHE，
 *   它不随 BUILD 清空；内容一变 URL 就变，缓存键天然隔离，因此跨版本保留是安全的。
 * 这样发版后只有「真的改过的那几个文件」需要重下，其余全部命中旧缓存。
 * 裁剪：activate 时按当期 index.html 的引用清单删掉过期条目，缓存不会无限长大。
 * 与用户业务数据无关（只碰 Cache Storage 里的静态资源，INDEXEDDB 一律不碰）。 */
var ASSET_CACHE = 'zoo-checkin-assets-v1';
/* R272-2.5：静态资源缓存 ↔ 用户业务数据库隔离契约。
   本 SW 全域禁止 indexedDB / localStorage 用户数据操作；唯一允许的缓存写删对象是
   Cache Storage 里的静态 shell 与内置素材。USER_DATA_TOUCH_FORBIDDEN 供静态门禁校验。 */
var USER_DATA_TOUCH_FORBIDDEN = true;
var USER_DB_NAME_ISOLATED = 'nick_checkin_main_db';
/* R93：版本号与版本更新时间。部署脚本会把 __APP_VERSION__ 替换为当期轮次号（如 R93）、
 * __BUILD_TIME__ 替换为本次部署时间（北京时间，格式 YYYY-MM-DD HH:mm）。
 * 用途：「设置中心 → 版本与更新」显示「当前版本 + 更新时间」，点「检查更新」后即为最新读数。 */
var APP_VERSION = '__APP_VERSION__';
var BUILD_TIME = '__BUILD_TIME__';

self.addEventListener('install', function (e) {
  /* 🔴 R398 关键修复：这里绝不能再无条件 skipWaiting()。
     旧实现安装瞬间就接管，会在页面正下载 app_core.js（2.1MB）/ app_store.js（1.4MB）时
     把旧 SW 杀掉，在途请求被中断 → 脚本缺失 → 页面只剩 HTML 骨架、内容不全且点不动。
     现在只做预缓存；何时切换由页面在「加载完成且空闲」或「切到后台」时发 SKIP_WAITING 决定，
     用户永远不会在加载中途被换掉。 */
  e.waitUntil(
    Promise.race([
      caches.open(CACHE_NAME).then(function (c) {
        return c.addAll(PRECACHE);
      }),
      new Promise(function (r) { setTimeout(r, PRECACHE_TIMEOUT); })
    ]).catch(function (err) {
      console.warn('[SW] 预缓存未完成（不影响使用，页面加载成功后会自动写入缓存）：', err);
    })
  );
});

self.addEventListener('activate', function (e) {
  /* R272-2.5：这里只清理「上一版静态资源缓存」，绝不删除任何 IndexedDB 数据库 /
     用户业务数据表 / localStorage 用户键。静态缓存换版与用户数据是完全独立的两套。
     🔴 R398：清理前必须先确认新缓存已拿到 index.html。旧实现无条件删旧缓存，
     一旦新缓存是空的（弱网 / 预缓存超时），用户就同时失去「新版」和「旧版」，
     表现为刷新后白屏或只剩半截页面。新缓存不完整时保留旧缓存兜底。 */
  e.waitUntil(
    caches.open(CACHE_NAME).then(function (c) {
      return c.match('./index.html').then(function (hit) {
        if (!hit) {
          console.warn('[SW] 新缓存尚未就绪，保留上一版缓存作为兜底');
          return;
        }
        return caches.keys().then(function (names) {
          return Promise.all(names.map(function (n) {
            /* R399：ASSET_CACHE 是跨版本复用的内容寻址缓存，不能跟着旧缓存一起删 */
            return (n === CACHE_NAME || n === ASSET_CACHE) ? null : caches.delete(n);
          }));
        }).then(function () {
          return trimAssetCache();
        });
      });
    }).catch(function () {}).then(function () {
      return self.clients.claim();
    })
  );
});

// 页面发来 SKIP_WAITING 时立即接管（配合「立即更新」按钮）
// R272-2.5：消息通道只接受 SKIP_WAITING，不接受也不执行任何数据读写 / 清理指令。
self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// R119.1：完全离线且确实无缓存时的友好提示页（替代原先的 503 纯文本白屏）。
// 用户至少能看懂发生了什么、该怎么做，而不是对着空白页怀疑「网站坏了」。
function offlinePage() {
  return new Response(
    '<!doctype html><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>学习打卡站 · 首次加载需联网</title>' +
    '<body style="margin:0;font:16px/1.7 -apple-system,system-ui,sans-serif;' +
    'color:rgb(30,58,138);background:rgb(234,243,255);height:100vh;display:flex;' +
    'flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center">' +
    '<div style="font-size:22px;font-weight:700;margin-bottom:10px">学习打卡站</div>' +
    '<p style="margin:0 0 8px">首次打开需要联网下载一次，之后就能离线秒开。</p>' +
    '<p style="margin:0 0 20px;font-size:14px;color:rgb(47,111,199)">' +
    '当前网络不可用。建议先连手机热点完成首次加载。</p>' +
    '<button id="swRetry" onclick="location.reload()" style="font-size:16px;font-weight:700;' +
    'color:rgb(255,255,255);background:rgb(30,58,138);border:none;border-radius:999px;' +
    'padding:12px 28px">重试</button></body>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

/* R399：按「当期 index.html 实际引用到的 ?v= 资源」裁剪 ASSET_CACHE。
 * 只在能读到新版 index.html、且引用清单数量合理时才动手：
 * 清单可疑（< 5 条）就整段跳过 —— 宁可多留几个旧文件，也绝不误删还在用的资源。 */
function trimAssetCache() {
  return caches.open(CACHE_NAME).then(function (c) {
    return c.match('./index.html').then(function (hit) {
      if (!hit) return;
      return hit.text().then(function (html) {
        var keep = Object.create(null);
        var re = /\.\/(?:assets\/[A-Za-z0-9._-]+|[A-Za-z0-9._-]+\.(?:js|css))\?v=[0-9a-zA-Z]+/g;
        var m;
        while ((m = re.exec(html)) !== null) {
          try { keep[new URL(m[0], self.location.href).href] = 1; } catch (err) {}
        }
        var n = 0;
        for (var k in keep) n++;
        if (n < 5) return;
        return caches.open(ASSET_CACHE).then(function (ac) {
          return ac.keys().then(function (reqs) {
            return Promise.all(reqs.map(function (r) {
              return keep[r.url] ? null : ac.delete(r);
            }));
          });
        });
      });
    });
  }).catch(function () {});
}

// 离线兜底：优先已缓存的 index.html，其次 './'。
// R119.1：两者都没有时不再返回 503 纯文本（iPad 上就表现为「打不开」），
//         改为直连网络拉一次（浏览器原生加载、成功后写入缓存），确实失败才给提示页。
function cachedShell() {
  return caches.match('./index.html').then(function (h) {
    if (h) return h;
    return caches.match('./').then(function (h2) {
      if (h2) return h2;
      return fetch('./index.html', { cache: 'no-cache' }).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put('./index.html', copy); }).catch(function () {});
          return res;
        }
        return offlinePage();
      }).catch(function () { return offlinePage(); });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  // 跨域资源（CloudBase SDK / 第三方 CDN）不拦截，直接走网络
  if (url.origin !== self.location.origin) return;

  // ---- R78：导航请求 —— 网络优先，保证打开即是最新版本 ----
  // R119.1：按「是否已有缓存」分流，避免无缓存时白等超时再把页面打成报错页 ——
  //   · 有缓存  → NAV_TIMEOUT(2.5s) 内拿到网络响应就用新版，否则立刻秒开缓存；
  //   · 无缓存  → 不启动快速回退（回退也没东西可给），交给浏览器原生加载，有进度条；
  //   · 网络失败 → 回退缓存；确实无缓存则 cachedShell 内部直连网络 / 给提示页；
  //   · 硬兜底  → 无缓存且网络长时间无响应时，HARD_TIMEOUT 后给提示页，不无限转圈。
  if (req.mode === 'navigate') {
    /* 🔴 R398：旧实现把「有没有缓存」探测和 2.5s 定时器并行跑，探测是异步的，
       一旦比定时器慢，hasShell 还是 false → 快速回退被跳过 → 只能等到 30s 硬兜底，
       用户看到的就是「刷新后长时间没反应」。现在先 await 缓存再决定超时策略，无竞态。 */
    e.respondWith(
      caches.match('./index.html').then(function (shell) {
        return new Promise(function (resolve) {
          var settled = false, fastTimer = null, hardTimer = null;
          function done(r) {
            if (settled) return;
            settled = true;
            clearTimeout(fastTimer); clearTimeout(hardTimer);
            resolve(r || shell || cachedShell());
          }
          // 有缓存：最多等 NAV_TIMEOUT 就用缓存秒开；无缓存：交给浏览器原生加载（有进度条）
          if (shell) fastTimer = setTimeout(function () { done(shell); }, NAV_TIMEOUT);
          hardTimer = setTimeout(function () { done(shell || offlinePage()); }, HARD_TIMEOUT);
          // cache:'no-cache' → 让浏览器带上 ETag 做条件请求，未变更时服务器回 304，几乎不耗流量
          fetch(req, { cache: 'no-cache' }).then(function (res) {
            if (res && res.ok) {
              var copy = res.clone();
              caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); }).catch(function () {});
            }
            done(res);
          }).catch(function () { done(shell); });
        });
      })
    );
    return;
  }

  // ---- R397-6 / R398：外置核心 JS/CSS 与种子脚本「版本绑定缓存优先」----
  // 缓存名已绑定构建指纹 BUILD，每次发版 activate 会清掉上一版缓存；
  // 且 index.html 里的引用带 ?v=<内容哈希>（核心文件见 _deploy_gh_pages.js stampCoreRefs，
  // 种子脚本见 build_standalone.js 的 externalizeSeed），URL 随内容变化 → 缓存键天然隔离，
  // 绝不会出现「新 HTML + 旧 JS」的结构错配。
  var R397_VERSIONED = /\/(app_core\.js|app_store\.js|app_persist\.js|app_img_store\.js|app_core\.css|assets\/seed_[A-Za-z0-9._-]+\.js)$/;
  if(R397_VERSIONED.test(url.pathname)){
    /* R433-P1-8：优先返回预压缩副本（Hosting 网关未开启 gzip 时的前端兜底） */
    try{
      var ae=String(req.headers.get('accept-encoding')||'');
      if(/gzip/.test(ae) && /[?&]v=/.test(url.search)){
        var gzUrl=new URL(url.pathname+'.gz'+url.search, url.origin);
        e.respondWith(
          caches.match(gzUrl.href).then(function(cached){
            return cached ? {res:cached,cached:true} : fetch(gzUrl.href,{cache:'no-cache'}).then(function(r){ return {res:r,cached:false}; });
          }).then(function(got){
            var gzRes=got&&got.res;
            if(gzRes && gzRes.ok){
              var h=new Headers(gzRes.headers);
              h.set('Content-Encoding','gzip');
              h.set('Cache-Control','public, max-age=31536000, immutable');
              if(!got.cached) caches.open(ASSET_CACHE).then(function(c){ c.put(gzUrl.href,gzRes.clone()); }).catch(function(){});
              return new Response(gzRes.body,{status:200,headers:h});
            }
            return fetch(req);
          }).catch(function(){ return fetch(req); })
        );
        return;
      }
    }catch(err){}
    var isCss = /\.css$/.test(url.pathname);
    /* R399：带 ?v= 的请求是「内容寻址」的，放进跨版本保留的 ASSET_CACHE：
       内容没变 → URL 不变 → 直接命中上一版缓存，发版后不用重下 7MB 种子；
       内容变了 → URL 也变 → 一定走网络拿新文件。两条都不会拿错内容。 */
    var isVersioned = /[?&]v=[0-9a-zA-Z]{6,}/.test(url.search);
    var vCache = isVersioned ? ASSET_CACHE : CACHE_NAME;
    e.respondWith(
      caches.match(req).then(function(hit){
        if(hit) return hit;
        /* 版本化资源先查跨版本缓存，再查当期缓存（兼容升级前写下的旧条目） */
        return caches.open(ASSET_CACHE).then(function(ac){
          return ac.match(req).then(function(vhit){
            if(vhit) return vhit;
            return fetch(req).then(function(res){
              if(res && res.ok){
                var copy = res.clone();
                caches.open(vCache).then(function(c){ c.put(req, copy); }).catch(function(){});
                try{ var h2=new Headers(res.headers); h2.set('Cache-Control','public, max-age=31536000, immutable'); return new Response(res.body,{status:res.status,headers:h2}); }catch(e2){}
              }
              return res;
            }).catch(function(){
              /* 🔴 R398：旧实现在这里返回 `/* offline *\/` 空脚本 —— 核心 JS 变成 0 字节，
                 整个应用静默失效（页面结构在、按钮全无响应）。这是「显示不完整且点不动」的元凶之一。
                 现在：CSS 给空样式（无害），核心 JS 标记 data-boot-incomplete 让页面弹重试提示，
                 种子脚本仍给空数组（只是缺内容，不破坏运行）。 */
              if(isCss){
                return new Response('/* offline */',
                  { status:200, headers:{'Content-Type':'text/css; charset=utf-8'} });
              }
              if(url.pathname.indexOf('/assets/seed_') === 0){
                return new Response('/* seed offline */',
                  { status:200, headers:{'Content-Type':'application/javascript; charset=utf-8'} });
              }
              return new Response(
                'console.error("[SW] 核心脚本离线且未命中缓存：' + url.pathname + '");' +
                'try{document.documentElement.setAttribute("data-boot-incomplete","1");}catch(e){}',
                { status:200, headers:{'Content-Type':'application/javascript; charset=utf-8'} });
            });
          });
        });
      })
    );
    return;
  }

  // ---- 其它同源资源：缓存优先 + 后台更新 ----
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) {
        // 命中缓存：立即返回，同时后台静默更新，下次打开即为新版
        fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
          }
        }).catch(function () { /* 离线时静默忽略 */ });
        return hit;
      }
      // 未命中：走网络并写入缓存
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        // R119.1：同源子资源（sw.js / 图标等）取不到时的中性兜底，
        // 不再复用那句会让人误解成「整站坏掉」的旧离线文案。
        return new Response('offline', { status: 503, statusText: 'offline' });
      });
    })
  );
});
