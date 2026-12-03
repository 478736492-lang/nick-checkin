
/* ============================================================================
   R272 · 统一持久化数据层（根治 iPad Safari 数据丢失）
   ----------------------------------------------------------------------------
   设计铁律：
     ① 主存储 = IndexedDB「nick_checkin_main_db」；localStorage 只留轻量标记 +
        一份同步桥梁快照（store.js 的 KEY），不再作为唯一真相。
     ② 上层业务（打卡 / 种植园 / 题库 / 设置 / 笔记 / 课程表）完全不改动原有
        S.load() / S.save() 同步调用语义 —— 本层用「同步内存态 + 异步事务落库」桥接。
     ③ 三重本地备份：① IDB 主表 main ② localStorage 桥梁快照 ③ IDB snapshots 历史表。
     ④ 读取优先级：IndexedDB → localStorage 快照 → 历史备份快照；
        任意一层损坏自动从其它层恢复，脏数据隔离到 quarantine，不阻塞页面加载。
     ⑤ 所有写入走异步事务、返回成功标记、失败自动重试最多 3 次；仍失败则降级写
        localStorage 多重快照并回调提示，内存内修改绝不丢弃。
     ⑥ 版本更新 / 静态资源更新只换页面代码，禁止触碰任何用户业务数据表；
        升级前后做数据哈希 / 规模校验，异常自动回滚上一份快照并写日志。
     ⑦ 内置固定素材、系统默认模板单独放 builtin 表，不与用户可修改业务数据混表。
     ⑧ 浏览器不支持 IndexedDB 时自动降级为 localStorage + 多重快照，原保护逻辑全保留。
   ========================================================================== */
(function(){
  'use strict';
  var W = (typeof window !== 'undefined') ? window : this;

  /* ----------------------------- 常量 ----------------------------- */
  var DB_NAME  = 'nick_checkin_main_db';
  var DB_VER   = 1;
  var ST_MAIN  = 'main';        // 用户业务主表（唯一主档）
  var ST_SNAP  = 'snapshots';   // 历史快照（保留最近 10 份）
  var ST_CHUNK = 'chunks';      // 大体积数据分片
  var ST_LOG   = 'logs';        // 调试日志（仅自检面板可见）
  var ST_BUILTIN = 'builtin';   // 内置固定素材 / 默认模板（与业务数据隔离）
  var ST_QUAR  = 'quarantine';  // 脏数据隔离区
  var STORES   = [ST_MAIN, ST_SNAP, ST_CHUNK, ST_LOG, ST_BUILTIN, ST_QUAR];
  var MAIN_KEY = 'state';
  var MAX_SNAPSHOTS = 3;  /* R379：按需求保留最近 3 份本地快照 */
  var CHUNK_SIZE = 256 * 1024;  // 单分片 256KB，规避 Safari 单条存储上限
  var MAX_RETRY  = 3;
  var BOOT_TIMEOUT = 1600;      // 启动屏障硬超时：IDB 再慢也不白屏
  var HEARTBEAT_MS = 4 * 60 * 1000;

  var LS_KEY    = 'zoo_checkin_v3';             // 与 store.js 同源的同步桥梁快照
  var LS_META   = 'zoo_checkin_v3_meta';        // 最后落库时间戳
  var LS_MARK   = 'nick_checkin_r272_mark';     // 轻量标记（持久化桶 / 版本 / 迁移完成）
  var LS_MIRROR = 'nick_checkin_r272_degraded'; // 降级模式主副本
  var LS_MIRROR_B = [LS_MIRROR + '_b1', LS_MIRROR + '_b2', LS_MIRROR + '_b3'];
  var LS_PRE    = 'nick_checkin_r272_preupdate';// 版本升级前保护副本（轻量标记 + 快照 id）

  /* ----------------------------- 状态 ----------------------------- */
  var _db = null, _opening = null, _available = null;
  var _openRetry = 0;
  /* R390：IndexedDB 打不开绝不等于永久不可用。iPad Safari 首次启动时建库 + 迁移
     可能超过 4 秒，旧逻辑一次超时就把 _available 钉死为 false，此后所有保存
     永远走 localStorage 整份镜像（5MB 上限，必炸）——这是「数据反复丢失」的核心死链。 */
  var _lastOpenFailAt = 0;
  var _openWatchdogMs = 15000;
  var OPEN_RETRY_WINDOW = 20000;   // 失败后的静默期，期间不重复拉起 open
  var _degraded = false, _persisted = false, _migrated = false;
  var _primaryRaw = null, _primaryTs = 0;
  /* R378：hydration 完成前不落主表。此标记只在 _hydrate() 真正 resolve 后置位；
     启动屏障 1.6s 超时放行 UI 时它仍为 false —— 只有「读到真实主档」才算完成。 */
  var _hydrated = false, _heldWrite = null;
  var _recoveredFrom = '';
  var _lastWrite = null;
  var _ready = false, _queue = [];
  var _logsCache = [];
  var _heartbeatTimer = null, _bootTimer = null;
  var _preUpdate = null;
  var _lastWrittenRaw = null, _lastWrittenAt = 0;
  /* R273-1.1：事务排队 / 状态标记。修复「保存成功却弹本机数据库写入未完成」误报：
     ① 所有主表写入串行排队，杜绝并发写互相踩踏、快照竞争耗尽重试；
     ② 去重只复用「上一次成功」的事务，失败结果不再被复用；
     ③ 写成功后复位 degraded 并回调 onRecover，让误报闸门可回撤；
     ④ onFatal 延后到队列排空后裁决，若后续写已成功 / Safari 误报 / 安全副本完好
        则不提示，只有确实写入受阻才谨慎提示。 */
  var _writeSeq = 0, _lastSuccessSeq = 0, _lastWriteOk = true;
  var _writeTail = Promise.resolve(true);
  var _snapTail = Promise.resolve(true);
  var _fatalPending = 0;
  /* R274-1.1：启动期 / 版本更新期绝对静默。
     刷新与版本更新时，页面会在「主库尚未打开、旧连接尚未释放、迁移回放」阶段
     发起若干次内部写入；这些写即使真的失败，用户的数据也已经完整躺在
     localStorage 桥梁快照里（store.save 同步写成功才会走到这里），
     此时弹「数据库写入未完成」纯属误报，而且每次刷新都会重来一遍。
     因此：① 启动屏障完成前一律只记日志；② 有任何可信安全副本时不打扰用户；
     ③ 真正需要提示时也只对「用户交互之后」的写失败提示。 */
  var _booted = false, _bootedAt = 0;
  var _bridgeSafeRaw = null, _bridgeSafeAt = 0;

  /* ----------------------------- 工具 ----------------------------- */
  function _now(){ return Date.now(); }
  function _lsGet(k){ try{ return W.localStorage.getItem(k); }catch(e){ return null; } }
  function _lsSet(k,v){ try{ W.localStorage.setItem(k,v); return true; }catch(e){ return false; } }
  function _lsDel(k){ try{ W.localStorage.removeItem(k); }catch(e){} }
  function _lsMetaTs(){
    try{ var m = JSON.parse(_lsGet(LS_META) || 'null'); return (m && m.savedAt) || 0; }catch(e){ return 0; }
  }
  function _lsSetMeta(ts, bytes){
    _lsSet(LS_META, JSON.stringify({schema:254, savedAt:ts||_now(), bytes:bytes||0, engine:'nick_checkin_main_db'}));
  }
  /* R369-A：IDB 正常时，localStorage 桥梁只保留 <50KB 元信息 + 最近 180 条打卡摘要；
     整份 state 仍只存于本库 main/chunks。degraded 时保持旧行为（整份镜像），
     避免 jsdom / 隐私模式 / 旧运行时出现「桥梁不是完整档」的兼容问题。 */
  function _r369BridgeWrite(raw, ts){
    try{
      if(_degraded || !raw || typeof raw !== 'string') return false;
      var o = { __r369Bridge:1, __seq:_seqOf(raw), __commitAt:0,
                __at:ts||_now(), savedAt:ts||_now(), bytes:raw.length, ck:[] };
      try{
        var st = JSON.parse(raw);
        o.__commitAt = st.__commitAt || 0;
        var rs = st.records || st.archive || [];
        if(!Array.isArray(rs)) rs = [];
        for(var i=rs.length-1; i>=0 && o.ck.length<180; i--){
          var x = rs[i];
          if(x) o.ck.push({d:x.date||'', t:x.taskId||x.id||'', c:x.completed?1:0, s:x.stars||0});
        }
      }catch(e){}
      var out = JSON.stringify(o);
      while(out.length > 50*1024 && o.ck.length){
        o.ck.splice(0, Math.ceil(o.ck.length/2)); out = JSON.stringify(o);
      }
      if(out.length > 50*1024){ o.ck = []; out = JSON.stringify(o); }
      return _lsSet(LS_KEY, out);
    }catch(e){ return false; }
  }
  /* 采样哈希：完整遍历 MB 级字符串会拖慢每次保存，按 1/1024 采样 + 长度 + 首尾，
     足够识别「被覆盖 / 被截断 / 被回滚」，且 O(n/1024)。 */
  function hash(raw){
    var h1 = 0x811c9dc5, h2 = 0x9e3779b9, i, c, n = raw ? raw.length : 0;
    h2 = (h2 ^ n) >>> 0;
    for(i = 0; i < n; i += 1024){
      c = raw.charCodeAt(i);
      h1 = ((h1 ^ c) * 0x01000193) >>> 0;
      h2 = ((h2 + c * (i + 1)) ^ (h2 >>> 7)) >>> 0;
    }
    if(n){ c = raw.charCodeAt(n - 1); h1 = ((h1 ^ c) * 0x01000193) >>> 0; }
    return ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8);
  }
  /* JSON 完整性校验：解析 + 结构 + 关键业务字段，脏数据一律不采纳。
     R275-1：两槽 memo —— recoveredRaw() 在 store.load() 里被调用，全站一次点击
     可能 load() 几十到几百次（拓展素养 300 篇逐篇判打卡就是 300 次）。此前每次
     都把几 MB 的 _primaryRaw 整份 JSON.parse 一遍，实测单个按键 700ms+，正是
     「新世界 / 乐读数学按键反应慢」的总根因。字符串不可变，同一引用可安全复用
     上次结论；两槽可同时容纳主档与桥梁快照，避免交替调用时抖动。 */
  var _jsonOkMemo = [{raw:null, ok:false}, {raw:null, ok:false}];
  function jsonOk(raw){
    if(!raw || typeof raw !== 'string' || raw.length < 20) return false;
    var i, o, ok = false;
    for(i=0;i<_jsonOkMemo.length;i++){
      if(_jsonOkMemo[i].raw === raw) return _jsonOkMemo[i].ok;
    }
    try{
      o = JSON.parse(raw);
      if(o && typeof o === 'object' && !Array.isArray(o)){
        ok = !!(o.tasks || o.records || o.archive || o.readFlags || o.plots);
      }
    }catch(e){ ok = false; }
    _jsonOkMemo.shift();
    _jsonOkMemo.push({raw:raw, ok:ok});
    return ok;
  }
  function _shape(raw){
    try{
      var o = JSON.parse(raw);
      return {
        records: (o.records && o.records.length) || 0,
        tasks:   (o.tasks && o.tasks.length) || 0,
        stars:   ((o.archive && o.archive.totalStars) || 0),
        plots:   (o.plots && o.plots.length) || 0,
        wrong:   ((o.calcWrongBook && o.calcWrongBook.length) || 0) + ((o.wrongBook && o.wrongBook.length) || 0),
        notes:   ((o.mathProblems && o.mathProblems.length) || 0),
        flags:   o.readFlags ? Object.keys(o.readFlags).length : 0
      };
    }catch(e){ return null; }
  }
  function _shapeLess(a, b){
    if(!a || !b) return false;
    var keys = ['records','tasks','stars','plots','wrong','notes','flags'];
    for(var i=0;i<keys.length;i++){ if(a[keys[i]] < b[keys[i]]) return true; }
    return false;
  }
  /* R318：升级后校验的判据从「任一规模变小」改成「灾难性流失」。
     旧判据 any(a[k] < b[k]) 的含义是「只要变小就算被清空」——用户在上次点过
     「检查更新」之后正常删掉一条记录、取消一次打卡，下一次启动就会被判定为
     「版本逻辑清空了数据」，整份回滚到升级前的快照，表现为「删掉的又回来、
     新加的被吃掉」。新判据只认真正的灾难：某一项跌到原来的 50% 以下（原值 ≥4），
     或者同时有 ≥3 项变少。 */
  function _shapeLost(a, b){
    if(!a || !b) return false;
    var keys = ['records','tasks','stars','plots','wrong','notes','flags'];
    var drops = 0;
    for(var i=0;i<keys.length;i++){
      var k = keys[i];
      if(a[k] >= b[k]) continue;
      drops++;
      if(b[k] >= 4 && a[k] < b[k] * 0.5) return true;
    }
    return drops >= 3;
  }
  function _idbFactory(){
    try{
      if(typeof indexedDB !== 'undefined' && indexedDB) return indexedDB;
      if(W && W.indexedDB) return W.indexedDB;
    }catch(e){}
    return null;
  }
  /* ---------------- R273-1.1 事务排队 / 错误分类 / 退避 ---------------- */
  function _enqueueWrite(fn){
    var p = _writeTail.then(function(){ return fn(); }, function(){ return fn(); });
    /* 链尾永不 reject，保证一次失败不会让后续排队事务全部短路 */
    _writeTail = p.then(function(){ return true; }, function(){ return true; });
    return p;
  }
  function _enqueueSnap(fn){
    var p = _snapTail.then(function(){ return fn(); }, function(){ return fn(); });
    _snapTail = p.then(function(){ return true; }, function(){ return true; });
    return p;
  }
  function _delay(ms){
    return new Promise(function(res){ try{ setTimeout(res, ms); }catch(e){ res(); } });
  }
  /* 区分：真实空间耗尽 / Safari 误报（禁止写入）/ 事务超时 / 事务冲突 / 未知。
     blocked 与 timeout 属于「不该弹窗打扰用户」的软错误，只降级 + 记日志。 */
  function _errClass(err){
    var n = String((err && (err.name || '')) + ' ' + String((err && (err.message || '')) || err || '')).toLowerCase();
    if(/quotaexceeded|quota|ns_error_dom_quota_reached|storage_full|disk_full/.test(n)) return 'quota';
    if(/securityerror|invalidstateerror|notallowederror|blocked|unknownerror|idb-unavailable/.test(n)) return 'blocked';
    if(/timeout|timedout|timed_out|slow/.test(n)) return 'timeout';
    if(/abort|conflict|busy|locked|transactioninactiveerror|constraint/.test(n)) return 'conflict';
    return 'unknown';
  }
  function _backoff(attempt){ return _delay(attempt <= 1 ? 30 : (attempt === 2 ? 90 : 180)); }
  /* 延后裁决：队列排空 + 一小段宽限期后再判断是否真的需要提示。
     只要期间有任何一次写成功（_lastSuccessSeq 前进），就判定为误报并静默。 */
  function _scheduleFatal(seq, err, d, opt){
    var cls = _errClass(err);
    /* 这次失败发生时是否仍处于启动屏障内：启动期的内部写失败一律静默 */
    var wasBooting = !_booted;
    _fatalPending++;
    return _delay(260).then(function(){
      _fatalPending--;
      var superseded = _lastSuccessSeq > seq;
      var soft = (cls === 'blocked' || cls === 'timeout');
      /* 安全副本判定：降级镜像写成功 / localStorage 桥梁快照完好 /
         刚刚由 store.save() 明确标记过同一份内容已安全落地，三者任一成立，
         用户的数据就没有丢，没有必要用「写入未完成」打扰他。 */
      /* R380：R369 桥梁只有 <50KB 的占位 + 打卡摘要，不能当作「完整副本」。
         旧逻辑只判断 JSON 合法 → IDB 写失败时 safetyOk 恒为 true，onFatal 永不触发，
         Store 又没有整份兜底，刷新后业务数据全丢。这里只认完整 state 或明确安全标记。 */
      var bridgeOk = false;
      try{
        var _bo = JSON.parse(_lsGet(LS_KEY) || 'null');
        bridgeOk = !!(_bo && !_bo.__r369Bridge && (_bo.archive || _bo.records || _bo.tasks || _bo.readFlags));
      }catch(e){}
      var markedSafe = !!(_bridgeSafeRaw && _primaryRaw && _bridgeSafeRaw === _primaryRaw
                          && (_now() - _bridgeSafeAt) < 120000);
      var safetyOk = !!(d && d.ok) || bridgeOk || markedSafe;
      var silent = '';
      if(superseded) silent = 'superseded-by-later-success';
      else if(wasBooting) silent = 'boot-phase-silent';
      else if(safetyOk) silent = 'safety-copy-intact';
      else if(soft) silent = 'soft-' + cls;
      log(silent ? 'write-silent' : 'write-fatal',
        { seq:seq, cls:cls, silent:silent || 'no', safety:safetyOk, booted:_booted,
          superseded:superseded, degraded:!!(d && d.ok) });
      if(silent) return { shown:false, reason:silent };
      if(opt.onFatal){
        try{ opt.onFatal({ cls:cls, seq:seq, safety:safetyOk, error:String((err && err.message) || err) }); }catch(e){}
      }
      return { shown:true, cls:cls, safety:safetyOk };
    }).catch(function(){ _fatalPending--; return { shown:false, reason:'exception' }; });
  }

  /* ----------------------------- 日志（仅自检面板可见） ----------------------------- */
  function log(ev, detail){
    var rec = { at:_now(), ev:String(ev||''), detail:detail || null };
    _logsCache.push(rec);
    if(_logsCache.length > 300) _logsCache.shift();
    try{
      _open().then(function(db){
        if(!db) return;
        try{
          var t = db.transaction([ST_LOG], 'readwrite');
          t.objectStore(ST_LOG).put(rec);
        }catch(e){}
      }).catch(function(){});
    }catch(e){}
  }
  function logs(limit){
    var arr = _logsCache.slice();
    return _getAll(ST_LOG).then(function(rows){
      try{ rows = rows || []; }catch(e){ rows = []; }
      var all = rows.concat(arr);
      all.sort(function(a,b){ return (a.at||0) - (b.at||0); });
      /* 去重（同一条可能已在 IDB 又在内存缓存里） */
      var seen = {}, out = [];
      for(var i=0;i<all.length;i++){
        var k = all[i].at + '|' + all[i].ev;
        if(seen[k]) continue; seen[k] = 1; out.push(all[i]);
      }
      return out.slice(-(limit || 80));
    }).catch(function(){ return arr.slice(-(limit || 80)); });
  }

  /* ----------------------------- IndexedDB 基础设施 ----------------------------- */
  function _open(){
    if(_db) return Promise.resolve(_db);
    if(_opening) return _opening;
    var f = _idbFactory();
    if(!f){ _available = false; _degraded = true; return Promise.resolve(null); }
    _opening = new Promise(function(resolve){
      /* R378：open 的 onsuccess/onerror/onblocked 在个别 Safari 版本上可能一次都不触发，
         启动屏障随之永远等不到 hydration —— 写入会被永久暂缓。
         这里加 4 秒看门狗：超时按「主库不可用」降级放行，写入走降级链路。 */
      var _settled = false;
      var _watch = setTimeout(function(){
        if(_settled) return;
        _settled = true; _opening = null;
        _available = false; _degraded = true; _lastOpenFailAt = _now();
        log('open-timeout', { ms:_openWatchdogMs });
        resolve(null);
        /* R390：超时只代表「这次没等到」，5 秒后在后台继续试；
           一旦成功立即切回 IndexedDB 主库，并把内存里更新的存档补写进去。 */
        setTimeout(function(){ try{ _r390RecoverIdb(); }catch(e){} }, 5000);
      }, _openWatchdogMs);
      function _done(db){
        if(_settled){ _opening = null; return; }
        _settled = true;
        try{ clearTimeout(_watch); }catch(e){}
        resolve(db);
      }
      var req;
      try{ req = f.open(DB_NAME, DB_VER); }
      catch(e){ _available = false; _degraded = true; _opening = null; _done(null); return; }
      req.onupgradeneeded = function(){
        try{
          var db = req.result;
          if(!db || !db.objectStoreNames) return;
          /* 业务主表 / 分片 / 隔离区：keyPath=k；快照 / 日志：自增 id。
             builtin 表只放系统默认模板，永不写入用户业务数据。 */
          if(!db.objectStoreNames.contains(ST_MAIN))    db.createObjectStore(ST_MAIN,    {keyPath:'k'});
          if(!db.objectStoreNames.contains(ST_CHUNK))   db.createObjectStore(ST_CHUNK,   {keyPath:'k'});
          if(!db.objectStoreNames.contains(ST_QUAR))    db.createObjectStore(ST_QUAR,    {keyPath:'k'});
          if(!db.objectStoreNames.contains(ST_BUILTIN)) db.createObjectStore(ST_BUILTIN, {keyPath:'k'});
          if(!db.objectStoreNames.contains(ST_SNAP))    db.createObjectStore(ST_SNAP,    {keyPath:'id', autoIncrement:true});
          if(!db.objectStoreNames.contains(ST_LOG))     db.createObjectStore(ST_LOG,     {keyPath:'id', autoIncrement:true});
        }catch(e){}
      };
      req.onsuccess = function(){
        var wasLate = _settled;   // R390：看门狗先放行后连接才成功
        _db = req.result || null; _available = !!_db; _opening = null;
        if(_db){
          try{ _db.onversionchange = function(){ try{ _db.close(); }catch(e){} _db = null; }; }catch(e){}
        }
        _done(_db);
        if(wasLate && _db){ try{ _r390RecoverIdb(); }catch(e){} }
      };
      /* R274-1.1：启动瞬间旧标签页 / 旧 SW 可能还没释放连接，onblocked / onerror
         往往是「暂时性」的。直接判定不可用会让整页退化到 localStorage 镜像，
         之后每次保存都走降级链。这里先退避 300ms 重开一次，仍失败才真正降级。 */
      function _failOpen(){
        _opening = null;
        _lastOpenFailAt = _now();
        if(_openRetry < 1){
          _openRetry++;
          try{ setTimeout(function(){ Promise.resolve(_open()).then(_done, function(){ _done(null); }); }, 300); }catch(e){ _done(null); }
          return;
        }
        _available = false; _degraded = true;
        _lastOpenFailAt = _now();
        _done(null);
        setTimeout(function(){ try{ _r390RecoverIdb(); }catch(e){} }, 5000);
      }
      req.onerror = function(){ _failOpen(); };
      req.onblocked = function(){ _failOpen(); };
    });
    return _opening;
  }
  /* R390：写库前统一入口 —— IDB 曾经打不开时允许在静默期后重试，
     不再把一次失败当成「永久没有 IndexedDB」。 */
  function _ensureIdb(){
    if(_db) return Promise.resolve(_db);
    if(_opening) return _opening;
    if(_available === false && (_now() - _lastOpenFailAt) < OPEN_RETRY_WINDOW) return Promise.resolve(null);
    _openRetry = 0;
    return _open();
  }
  /* R390：后台把 IndexedDB 接回来。成功后对账「内存 vs 磁盘」，谁新用谁，
     并把降级期间新增的打卡补写进主库，避免「这次能用、下次又空」的循环。 */
  var _r390Recovering = false;
  function _r390Reconcile(){
    _available = true; _degraded = false;
    return read().then(function(rec){
      var disk = (rec && jsonOk(rec.raw)) ? rec.raw : null;
      var mem  = (jsonOk(_primaryRaw)) ? _primaryRaw : null;
      if(!mem && disk){
        _primaryRaw = disk; _primaryTs = rec.ts || _now(); _recoveredFrom = 'indexeddb';
        try{ if(W.Store && W.Store.r272Invalidate) W.Store.r272Invalidate(); }catch(e){}
        return null;
      }
      if(mem && (!disk || _newer({raw:mem,ts:_primaryTs},{raw:disk,ts:(rec&&rec.ts)||0}))){
        return write(mem, _primaryTs, { reason:'r390-idb-recover' });
      }
      if(disk && mem && _newer({raw:disk,ts:(rec&&rec.ts)||0},{raw:mem,ts:_primaryTs})){
        _primaryRaw = disk; _primaryTs = rec.ts || _now(); _recoveredFrom = 'indexeddb';
        try{ if(W.Store && W.Store.r272Invalidate) W.Store.r272Invalidate(); }catch(e){}
      }
      /* R390：磁盘回来了就是可用主库 —— 立刻让 R369 的 live 判定成立，
         同步桥（localStorage）随下一次保存自动回到 <50KB 形态。 */
      try{ if(W.Store && W.Store.r272Invalidate) W.Store.r272Invalidate(); }catch(e){}
      return null;
    });
  }
  function _r390RecoverIdb(){
    if(_r390Recovering) return;
    if(_db) { try{ _r390Reconcile(); }catch(e){} return; }
    _r390Recovering = true;
    _openRetry = 0;
    _open().then(function(db){
      _r390Recovering = false;
      if(!db) return null;
      log('open-recovered', {});
      return _r390Reconcile();
    }, function(){ _r390Recovering = false; });
  }
  function _get(store, key){
    return _open().then(function(db){
      if(!db) return null;
      return new Promise(function(resolve){
        try{
          var r = db.transaction([store], 'readonly').objectStore(store).get(key);
          r.onsuccess = function(){ resolve(r.result || null); };
          r.onerror = function(){ resolve(null); };
        }catch(e){ resolve(null); }
      });
    }).catch(function(){ return null; });
  }
  function _getAll(store){
    return _open().then(function(db){
      if(!db) return [];
      return new Promise(function(resolve){
        try{
          var r = db.transaction([store], 'readonly').objectStore(store).getAll();
          r.onsuccess = function(){ resolve(r.result || []); };
          r.onerror = function(){ resolve([]); };
        }catch(e){ resolve([]); }
      });
    }).catch(function(){ return []; });
  }
  function _tx(stores, mode, actions){
    return _open().then(function(db){
      if(!db) return Promise.reject(new Error('idb-unavailable'));
      return new Promise(function(resolve, reject){
        var t;
        try{ t = db.transaction(stores, mode); }
        catch(e){ reject(e); return; }
        t.oncomplete = function(){ resolve(true); };
        t.onabort = function(){ reject(t.error || new Error('tx-abort')); };
        t.onerror = function(){ /* 交由 onabort 统一处理 */ };
        try{ actions(t); }
        catch(e){
          /* R273-1.1：不让 t.abort() 触发的 onabort 覆盖真实异常，
             否则 write-fatal 日志只会记到泛化的 'tx-abort'，无法区分冲突 / 配额 / 误报。 */
          try{ t.abort(); }catch(e2){}
          if(t.onabort) t.onabort = null;
          reject(e);
        }
      });
    });
  }
  /* 轻量附属写入（日志 / ITP 交互标记 / 心跳 / 隔离区）绝不能产生未捕获的
     Promise rejection：jsdom 回归 / 不支持 IDB 的旧运行时会直接崩进程。 */
  function _put(store, value){
    return _tx([store], 'readwrite', function(t){ t.objectStore(store).put(value); })
      .catch(function(){ return false; });
  }

  /* ----------------------------- 分片 ----------------------------- */
  function _chunkPlan(raw){
    if(!raw || raw.length <= CHUNK_SIZE) return null;
    var parts = [], n = Math.ceil(raw.length / CHUNK_SIZE);
    for(var i=0;i<n;i++) parts.push(raw.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
    return parts;
  }
  function _readChunks(rec){
    var ids = rec.chunkIds || [];
    return _open().then(function(db){
      if(!db) return null;
      return new Promise(function(resolve){
        try{
          var t = db.transaction([ST_CHUNK], 'readonly'), os = t.objectStore(ST_CHUNK), parts = [], got = 0, bad = false;
          if(!ids.length){ resolve(''); return; }
          ids.forEach(function(id, idx){
            var r = os.get(id);
            r.onsuccess = function(){
              if(!r.result || typeof r.result.part !== 'string') bad = true;
              else parts[idx] = r.result.part;
              got++;
              if(got === ids.length) resolve(bad ? null : parts.join(''));
            };
            r.onerror = function(){ bad = true; got++; if(got === ids.length) resolve(null); };
          });
        }catch(e){ resolve(null); }
      });
    }).catch(function(){ return null; });
  }
  function _quarantine(raw, why){
    try{
      _put(ST_QUAR, { k:'q_' + _now(), at:_now(), why:String(why||''), raw:String(raw||'').slice(0, 2 * 1024 * 1024) });
    }catch(e){}
    log('quarantine', { why:String(why||'') });
  }

  /* ----------------------------- 主库读取 ----------------------------- */
  function read(){
    return _get(ST_MAIN, MAIN_KEY).then(function(rec){
      if(!rec) return null;
      if(rec.chunked){
        return _readChunks(rec).then(function(raw){
          if(!raw || raw.length !== rec.size || hash(raw) !== rec.hash){
            _quarantine(raw || '', 'chunk-verify-failed');
            return null;
          }
          return { raw:raw, ts:rec.ts || 0, hash:rec.hash, chunked:true };
        });
      }
      if(typeof rec.raw !== 'string' || !jsonOk(rec.raw)){
        _quarantine(rec.raw, 'main-json-invalid');
        return null;
      }
      if(rec.hash && hash(rec.raw) !== rec.hash){
        /* 哈希不符：仍以 JSON 完整性为准，只记录日志，不轻易丢弃可读数据 */
        log('hash-mismatch', { expected:rec.hash, actual:hash(rec.raw) });
      }
      return { raw:rec.raw, ts:rec.ts || 0, hash:rec.hash || hash(rec.raw), chunked:false };
    }).catch(function(){ return null; });
  }

  /* ----------------------------- 降级写入 ----------------------------- */
  function _degradeWrite(raw, ts, sole){
    /* R274-1.1：store.save() 已经把同一份内容同步写进桥梁快照（LS_KEY）。
       既然数据逐字节就在那儿，就不该再挤一份 MB 级镜像去撞配额，
       更不该因为镜像写不进就把这次保存判定为失败。
       注意：真正「没有 IndexedDB」的降级模式（sole=true）仍要补齐
       主副本 + 3 份快照，保证多重兜底链完整，不能省。 */
    try{
      if(!sole && _lsGet(LS_KEY) === raw){
        return Promise.resolve({ ok:true, mode:'bridge-snapshot' });
      }
    }catch(e){}
    var ok = _lsSet(LS_MIRROR, raw);
    /* 降级模式同样保留多重快照，绝不只有一份 */
    try{
      var b = _lsGet(LS_MIRROR_B[0]);
      if(b && b !== raw) _lsSet(LS_MIRROR_B[1], b);
      _lsSet(LS_MIRROR_B[0], raw);
      _lsSet(LS_MIRROR_B[2], JSON.stringify({ at:ts, bytes:raw.length, hash:hash(raw) }));
    }catch(e){}
    /* R273-1.1：只有「确实把 localStorage 当唯一存储」时才标 degraded。
       一次瞬时事务失败后的兜底快照不该让自检面板长期误报引擎已降级。 */
    if(sole) _degraded = true;
    return Promise.resolve({ ok:ok, mode:'localStorage+multi-snapshot' });
  }
  function _degradeRead(){
    var list = [LS_MIRROR].concat(LS_MIRROR_B.slice(0,2));
    for(var i=0;i<list.length;i++){
      var r = _lsGet(list[i]);
      if(jsonOk(r)) return { raw:r, ts:_mirrorTs(), src:'degraded-localStorage' };
    }
    return null;
  }
  /* R296-2.2【刷新丢打卡根因】：降级副本必须带自己的写入时间戳。
     旧实现把「桥梁快照 z00_checkin_v3_meta.savedAt」当成镜像时间，
     于是镜像明明落后（IndexedDB / 降级写是异步的，用户点完打卡立刻刷新时还没写完），
     却被标记成最新，recoveredRaw() 的「桥梁更新就让位」判断永远不成立，
     刷新后 load() 读到的是打卡前的旧副本 → 打卡记录、星星、当天记录全部消失。
     镜像自己的时间存在 LS_MIRROR_B[2] 的 { at } 里，这里单独取出来比较。 */
  function _mirrorTs(){
    try{ var m = JSON.parse(_lsGet(LS_MIRROR_B[2]) || 'null'); return (m && m.at) || 0; }catch(e){ return 0; }
  }
  /* R318【跨介质新旧裁决】：提交序号优先于时间戳。
     现象：iPad 上「点完打卡 → 立刻刷新」或「版本更新后第一次打开」时，数据经常退回上一份；
     根因是各层副本靠文件时间戳比新旧，而 IndexedDB / 降级镜像 / 快照都是异步写的，
     时间戳谁大完全取决于「谁先写完」，与内容新旧无关。
     store.js 每次真正落库都会把提交序号 __seq 自增并写进存档本体，
     因此这里只取头部两个数字即可裁决，不需要解析整份存档。 */
  function _seqOf(raw){
    if(typeof raw !== 'string' || raw.length < 10) return 0;
    /* 用户正文里万一出现同名字面量，要求数字后面紧跟 , 或 } 才认，最多试 8 处 */
    var from = 0;
    for(var n=0;n<8;n++){
      var i = raw.indexOf('"__seq":', from);
      if(i < 0) return 0;
      var j = i + 8, k = j;
      while(k < raw.length){ var c = raw.charCodeAt(k); if(c < 48 || c > 57) break; k++; }
      if(k > j){
        var nx = raw.charAt(k);
        if(nx === ',' || nx === '}') return parseInt(raw.slice(j, k), 10) || 0;
      }
      from = i + 8;
    }
    return 0;
  }
  /* 两候选比较：序号大者胜；序号相同（含都为 0 的老存档）才比时间戳 */
  function _newer(a, b){
    var as = _seqOf(a.raw), bs = _seqOf(b.raw);
    if(as !== bs) return as > bs;
    return (a.ts || 0) > (b.ts || 0);
  }

  /* ----------------------------- 主库写入（排队事务 + 3 次退避重试） ----------------------------- */
  function write(raw, ts, opt){
    opt = opt || {};
    if(!raw || typeof raw !== 'string') return Promise.resolve({ ok:false, code:'empty' });
    /* R378：hydration 完成前一律不落主表 —— 此刻 Store 可能只读到桥梁占位，
       写进去就是空壳覆盖真实数据（刷新 / 版本更新后「全部清零」的根因之一）。
       只保留最新一份，hydration 结束后按提交序号裁决是否补写。 */
    if(!_hydrated && !_degraded){
      _heldWrite = { raw:raw, ts:ts || _now(), opt:opt };
      log('held', { bytes:raw.length, reason:opt.reason || 'save' });
      return Promise.resolve({ ok:true, code:'held', seq:0 });
    }
    /* 同步更新内存真相：上层 S.load() 立刻能读到，界面表现不变 */
    _primaryRaw = raw;
    _primaryTs = ts || _now();
    if(!jsonOk(raw)) _quarantine(raw, 'write-json-invalid');
    /* R273-1.1：去重只复用「上一次成功」的事务结果。失败结果必须重新发起事务，
       否则「请稍后重试保存」在 400ms 内被吞掉，且状态标记永远停在失败。 */
    if(opt.dedup !== false && _lastWriteOk && raw === _lastWrittenRaw
       && (_now() - _lastWrittenAt) < 400 && _lastWrite){
      return _lastWrite;
    }
    _lastWrittenRaw = raw; _lastWrittenAt = _now();
    var seq = ++_writeSeq;
    var parts = _chunkPlan(raw), h = hash(raw), stamps = _primaryTs;

    /* R273-1.1：整段事务（含 3 次重试）串行排队，杜绝并发写互相覆盖、
       快照 / 日志 / 心跳与主表争抢事务导致 abort 耗尽重试次数。 */
    return _enqueueWrite(function(){
      var attempt = 0;
      /* R272-6.2：浏览器根本不支持 IndexedDB（或已确认不可用）时直接降级。
         降级本身就是可用的安全存储，绝不能当成写入失败弹提示。 */
      if(!_idbFactory()){
        return _degradeWrite(raw, stamps, true).then(function(x){
          _lastWriteOk = !!x.ok;
          if(x.ok) _lastSuccessSeq = seq;
          if(x.ok && opt.onRecover){ try{ opt.onRecover(); }catch(e){} }
          return { ok:x.ok, code:'degraded', retries:0, degraded:x, seq:seq };
        });
      }
      function once(){
        attempt++;
        return _tx(parts ? [ST_MAIN, ST_CHUNK] : [ST_MAIN], 'readwrite', function(t){
          var ids = [];
          if(parts){
            var cs = t.objectStore(ST_CHUNK);
            parts.forEach(function(part, i){
              var id = 'c_' + stamps + '_' + i;
              ids.push(id);
              /* 🔴 R401：仓库建的是 in-line key（{keyPath:'k'}），
                 再传第二个 key 参数会让 Chrome 抛
                 「The object store uses in-line keys and the key parameter was provided」，
                 事务直接失败 —— 这是「每次保存都重试 3 次再整份写 localStorage」的总根因。
                 这里只传 value，键取自对象自身的 k。 */
              cs.put({ k:id, at:stamps, part:part });
            });
          }
          t.objectStore(ST_MAIN).put({
            k:MAIN_KEY, ts:stamps, hash:h, size:raw.length, ver:'R272',
            chunked:!!parts, chunkIds:ids,
            /* 分片记录不重复存整份原文，规避 Safari 单条上限 */
            raw:parts ? '' : raw
          });
        });
      }
      var _retryDelay = 0;
      function loop(){
        /* 事务冲突 / 超时先退避再重试，避免 Safari 偶发 abort 连撞 3 次被当硬失败 */
        var lead = _retryDelay ? _backoff(attempt) : Promise.resolve();
        _retryDelay = 0;
        return lead.then(once).then(function(){
          _lastWriteOk = true; _lastSuccessSeq = seq; _degraded = false;
          log('write', { bytes:raw.length, retries:attempt - 1, chunked:!!parts,
                         reason:opt.reason || 'save', seq:seq });
          /* 写成功立即回撤误报闸门，后续无需再显示「写入未完成」 */
          if(opt.onRecover){ try{ opt.onRecover(); }catch(e){} }
          return { ok:true, code:'', retries:attempt - 1, ts:stamps, hash:h, seq:seq };
        }).catch(function(err){
          var c = _errClass(err);
          if(c === 'conflict' || c === 'timeout') _retryDelay = 1;
          if(attempt < MAX_RETRY) return loop();
          return _degradeWrite(raw, stamps, false).then(function(d){
            _lastWriteOk = false;
            _lastWrittenRaw = null;   /* 强制下一次保存重新发起事务 */
            log('write-retries-exhausted', { seq:seq, cls:_errClass(err),
                 error:String((err && err.message) || err), degraded:d.ok });
            /* 提示延后到队列排空后裁决：后续写成功 / Safari 误报 / 安全副本完好都不打扰用户 */
            _scheduleFatal(seq, err, d, opt);
            return { ok:false, code:'idb-failed', retries:attempt, degraded:d.ok, seq:seq,
                     error:String((err && err.message) || err) };
          });
        });
      }
      /* R390：先确认主库可用；暂时打不开时才落镜像，且不标记为永久降级 */
      return _ensureIdb().then(function(db){
        if(db) return loop();
        return _degradeWrite(raw, stamps, false).then(function(x){
          _lastWriteOk = false; _lastWrittenRaw = null;
          log('idb-unavailable-retry-later', { bytes:raw.length, mirror:x.ok, seq:seq });
          return { ok:false, code:'degraded', retries:0, degraded:x, seq:seq,
                   error:'indexeddb-unavailable' };
        });
      });
    }).then(function(res){
      _lastWrite = Promise.resolve(res);
      return res;
    });
  }
  function persistWait(){ return _lastWrite || Promise.resolve({ ok:true, code:'idle' }); }
  /* 供 UI / 探针做防御性二次确认：最近一次完成的写入是否成功 */
  function writeHealthy(){ return _lastWriteOk === true && _fatalPending === 0; }

  /* ----------------------------- 历史快照（保留最近 10 份） ----------------------------- */
  function snapshot(raw, reason){
    var r = raw || _primaryRaw;
    if(!jsonOk(r)) return Promise.resolve({ ok:false, code:'invalid-raw' });
    var rec = { at:_now(), reason:String(reason || 'manual'), bytes:r.length, hash:hash(r), raw:r, shape:_shape(r) };
    /* R273-1.1：快照写入与裁剪串行排队，杜绝「快照竞争」把主表事务撞成 abort。
       快照失败只降级留兜底，绝不参与写入失败提示判定。 */
    return _enqueueSnap(function(){
      return _tx([ST_SNAP], 'readwrite', function(t){ t.objectStore(ST_SNAP).put(rec); })
        .then(function(){ return _trimSnapshots().then(function(){ log('snapshot', { reason:rec.reason, bytes:rec.bytes }); return { ok:true, at:rec.at }; }); });
    }).catch(function(e){
      /* 快照表写不进也要留一份 localStorage 兜底，不阻塞主流程 */
      _lsSet(LS_MIRROR_B[2], JSON.stringify({ at:rec.at, reason:rec.reason, raw:r.slice(0, 900 * 1024) }));
      return { ok:false, code:'snapshot-failed', error:String((e && e.message) || e) };
    });
  }
  function _trimSnapshots(){
    return _getAll(ST_SNAP).then(function(rows){
      if(!rows || rows.length <= MAX_SNAPSHOTS) return true;
      rows.sort(function(a,b){ return (a.at||0) - (b.at||0); });
      var drop = rows.slice(0, rows.length - MAX_SNAPSHOTS).map(function(x){ return x.id; });
      if(!drop.length) return true;
      return _tx([ST_SNAP], 'readwrite', function(t){
        var os = t.objectStore(ST_SNAP);
        drop.forEach(function(id){ os.delete(id); });
      }).then(function(){ return true; }).catch(function(){ return false; });
    });
  }
  function listSnapshots(){
    return _getAll(ST_SNAP).then(function(rows){
      return (rows || []).sort(function(a,b){ return (b.at||0) - (a.at||0); }).map(function(x){
        return { id:x.id, at:x.at, atText:new Date(x.at||0).toLocaleString('zh-CN'), reason:x.reason, bytes:x.bytes, hash:x.hash, shape:x.shape };
      });
    }).catch(function(){ return []; });
  }
  function restoreSnapshot(id){
    return _get(ST_SNAP, id).then(function(rec){
      if(!rec || !jsonOk(rec.raw)) return { ok:false, code:'snapshot-invalid' };
      _primaryRaw = rec.raw; _primaryTs = _now();
      if(!_r369BridgeWrite(rec.raw, _primaryTs)) _lsSet(LS_KEY, rec.raw);
      _lsSetMeta(_primaryTs, rec.raw.length);
      log('restore-snapshot', { id:id, bytes:rec.raw.length });
      return write(rec.raw, _primaryTs, { reason:'restore-snapshot' }).then(function(w){
        return { ok:true, raw:rec.raw, write:w };
      });
    }).catch(function(e){ return { ok:false, error:String((e && e.message) || e) }; });
  }

  /* ----------------------------- 版本更新隔离 / 哈希校验 / 自动回滚 ----------------------------- */
  function preUpdateGuard(raw){
    var r = raw || _primaryRaw;
    if(!jsonOk(r)) return Promise.resolve({ ok:false, code:'invalid-raw' });
    /* R405③：记录升级前的提交序号，供 postUpdateVerify 判断「当前档是否更新」，
       防止用旧快照覆盖已经前进的新档（用户新增内容被吃掉）。 */
    var _seq0 = 0; try{ _seq0 = (JSON.parse(r).__seq | 0) || 0; }catch(e){}
    _preUpdate = { at:_now(), hash:hash(r), shape:_shape(r), bytes:r.length, seq:_seq0 };
    try{ _lsSet(LS_PRE, JSON.stringify(_preUpdate)); }catch(e){}
    log('version-pre', _preUpdate);
    /* 升级前必落一份完整历史快照，升级后可一键回退 */
    return snapshot(r, 'pre-update').then(function(s){
      return { ok:true, hash:_preUpdate.hash, shape:_preUpdate.shape, snapshot:s };
    }).catch(function(e){ return { ok:false, code:'guard-failed', error:String((e && e.message) || e) }; });
  }
  function postUpdateVerify(raw){
    var r = raw || _primaryRaw;
    if(!_preUpdate){
      try{ _preUpdate = JSON.parse(_lsGet(LS_PRE) || 'null'); }catch(e){ _preUpdate = null; }
    }
    if(!_preUpdate || !jsonOk(r)) return Promise.resolve({ ok:true, rolledBack:false, reason:'no-guard' });
    var before = _preUpdate.shape, after = _shape(r);
    /* 🔴 R405③：绝不用「旧快照」覆盖 seq 更新的当前档。
       旧逻辑只看业务字段数量是否减少，用户合法删除 / 撤销也会被判为「灾难性流失」，
       于是用 pre-update 旧快照整份回退 → 表现正是「删掉的又回来、新加的被吃掉」。
       真机复现：更新 reload 后新增内容消失即此路径。now。 */
    var _curSeq = 0, _preSeq = 0;
    try{ _curSeq = (JSON.parse(r).__seq | 0) || 0; }catch(e){}
    try{ _preSeq = (_preUpdate.seq | 0) || 0; }catch(e){}
    if(_curSeq > _preSeq){
      log('version-post', { hashBefore:_preUpdate.hash, hashAfter:hash(r), seqBefore:_preSeq, seqAfter:_curSeq, reason:'newer-seq-keep' });
      _preUpdate = null; _lsDel(LS_PRE);
      return Promise.resolve({ ok:true, rolledBack:false, reason:'newer-seq-keep' });
    }
    /* R318：只有灾难性流失才回滚；正常删除 / 撤销不再触发整份回退 */
    var lost = _shapeLost(after, before);
    var sameHash = hash(r) === _preUpdate.hash;
    if(!lost && !sameHash){
      /* 哈希不同但关键业务规模没有减少（用户正常操作 / 迁移补字段）→ 视为合法，只记日志 */
      log('version-post', { hashBefore:_preUpdate.hash, hashAfter:hash(r), lost:false });
      _preUpdate = null; _lsDel(LS_PRE);
      return Promise.resolve({ ok:true, rolledBack:false, reason:'hash-changed-but-no-loss' });
    }
    if(!lost){
      log('version-post', { hash:_preUpdate.hash, lost:false });
      _preUpdate = null; _lsDel(LS_PRE);
      return Promise.resolve({ ok:true, rolledBack:false, reason:'identical' });
    }
    /* 检测到业务数据被版本逻辑篡改 / 清空 → 自动回滚最近一份历史快照并写日志 */
    log('version-rollback', { before:before, after:after, hashBefore:_preUpdate.hash });
    return listSnapshots().then(function(rows){
      var cand = (rows || []).filter(function(x){ return x.reason === 'pre-update' || x.reason === 'manual'; })[0];
      if(!cand) return { ok:false, rolledBack:false, reason:'no-snapshot' };
      return restoreSnapshot(cand.id).then(function(res){
        log('version-rollback-done', { id:cand.id, ok:res.ok });
        _preUpdate = null; _lsDel(LS_PRE);
        return { ok:res.ok, rolledBack:!!res.ok, raw:res.raw || null, reason:'auto-rollback' };
      });
    });
  }

  /* ----------------------------- 自检 / 诊断 ----------------------------- */
  function estimate(){
    var out = { persisted:_persisted, engine:_degraded ? 'localStorage+multi-snapshot' : DB_NAME, usage:0, quota:0, persistedBucket:_persisted };
    try{
      if(W.navigator && W.navigator.storage && W.navigator.storage.estimate){
        return W.navigator.storage.estimate().then(function(e){
          out.usage = (e && e.usage) || 0; out.quota = (e && e.quota) || 0;
          return out;
        }).catch(function(){ return out; });
      }
    }catch(e){}
    return Promise.resolve(out);
  }
  function selfCheck(){
    var rep = { ok:true, engine:_degraded ? 'degraded' : DB_NAME, persisted:_persisted,
                tables:{}, issues:[], actions:[], snapshots:0, logs:0, main:null };
    return Promise.all([_getAll(ST_MAIN), _getAll(ST_SNAP), _getAll(ST_CHUNK), _getAll(ST_LOG), _getAll(ST_BUILTIN), _getAll(ST_QUAR)])
      .then(function(all){
        rep.tables[ST_MAIN] = (all[0]||[]).length;
        rep.tables[ST_SNAP] = (all[1]||[]).length;
        rep.tables[ST_CHUNK] = (all[2]||[]).length;
        rep.tables[ST_LOG] = (all[3]||[]).length;
        rep.tables[ST_BUILTIN] = (all[4]||[]).length;
        rep.tables[ST_QUAR] = (all[5]||[]).length;
        rep.snapshots = rep.tables[ST_SNAP]; rep.logs = rep.tables[ST_LOG];
        return read();
      }).then(function(rec){
        if(rec){ rep.main = { ts:rec.ts, bytes:rec.raw.length, hash:rec.hash, chunked:!!rec.chunked, valid:jsonOk(rec.raw) }; }
        if(!rec){
          rep.issues.push({ lv:'err', t:'IndexedDB 主表无可用业务数据' });
          /* 严重损坏：优先从历史快照恢复 */
          return listSnapshots().then(function(rows){
            var c = (rows||[])[0];
            if(!c) return rep;
            return restoreSnapshot(c.id).then(function(r){
              if(r.ok){ rep.actions.push('已从历史快照 ' + c.id + ' 恢复主表'); rep.ok = false; }
              else rep.actions.push('历史快照恢复失败，请手动导入备份');
              return rep;
            });
          });
        }
        if(!jsonOk(rec.raw)){
          rep.issues.push({ lv:'err', t:'主表 JSON 损坏，已隔离到 quarantine' });
          _quarantine(rec.raw, 'selfcheck-json-invalid'); rep.ok = false;
        }
        var sh = _shape(rec.raw);
        if(sh){
          if(!sh.tasks) { rep.issues.push({ lv:'warn', t:'打卡任务列表为空，载入时会自动补默认结构' }); rep.actions.push('字段缺失由 load() 只补不覆盖'); }
          if(!Array.isArray(JSON.parse(rec.raw).records)) rep.issues.push({ lv:'warn', t:'打卡记录字段异常，载入时自动补 []' });
        }
        /* localStorage 同步桥梁快照校验 */
        var ls = _lsGet(LS_KEY);
        if(!jsonOk(ls)){
          rep.issues.push({ lv:'warn', t:'localStorage 桥梁快照缺失 / 损坏' });
          if(!_r369BridgeWrite(rec.raw, rec.ts)) _lsSet(LS_KEY, rec.raw);
          _lsSetMeta(rec.ts, rec.raw.length);
          rep.actions.push('已用 IndexedDB 主表重建 localStorage 桥梁快照');
          rep.ok = false;
        }
        /* 历史快照条数上限 */
        if(rep.snapshots > MAX_SNAPSHOTS){
          rep.actions.push('历史快照超过 ' + MAX_SNAPSHOTS + ' 份，已裁剪');
          _trimSnapshots(); rep.ok = false;
        }
        if(rep.tables[ST_QUAR] > 0) rep.issues.push({ lv:'warn', t:'隔离区存在 ' + rep.tables[ST_QUAR] + ' 条脏数据（不影响页面加载）' });
        if(!rep.actions.length) rep.actions.push('全部数据表校验通过，未发现需要修复的问题');
        log('selfcheck', { ok:rep.ok, issues:rep.issues.length, actions:rep.actions.length });
        return rep;
      }).catch(function(e){
        rep.ok = false; rep.issues.push({ lv:'err', t:'自检异常：' + String((e && e.message) || e) });
        return rep;
      });
  }

  /* ----------------------------- 完整备份导出 / 合并导入 / 一键回退 ----------------------------- */
  function exportAll(){
    return Promise.all([read(), listSnapshots(), logs(200), estimate()]).then(function(a){
      var rec = a[0], data = null;
      if(rec && jsonOk(rec.raw)){ try{ data = JSON.parse(rec.raw); }catch(e){} }
      return {
        __app:'nick-checkin', __r272:true, __engine:DB_NAME, __schema:254,
        __at:_now(), __atText:new Date().toISOString(),
        data:data || null,
        r272:{
          main:rec ? { ts:rec.ts, hash:rec.hash, bytes:rec.raw.length } : null,
          snapshots:(a[1] || []).map(function(x){ return { at:x.at, reason:x.reason, bytes:x.bytes, hash:x.hash }; }),
          logs:a[2] || [], estimate:a[3] || null
        }
      };
    }).catch(function(){
      /* R273-1.1：任何一条附属 Promise 未来抛错都不允许变成未捕获 rejection */
      return { __app:'nick-checkin', __r272:true, __engine:DB_NAME, __schema:254,
               __at:_now(), __atText:new Date().toISOString(), data:null, r272:{ main:null, snapshots:[], logs:[], estimate:null } };
    });
  }
  function beforeImport(){
    var r = _primaryRaw || _lsGet(LS_KEY);
    if(!jsonOk(r)) return Promise.resolve({ ok:false, code:'no-current-state' });
    return snapshot(r, 'pre-import').then(function(s){
      return listSnapshots().then(function(rows){
        var id = (rows && rows.length) ? rows[0].id : null;
        log('import-before', { rollbackId:id });
        return { ok:true, rollbackId:id, snapshot:s };
      });
    }).catch(function(e){ return { ok:false, code:'import-before-failed', error:String((e && e.message) || e) }; });
  }
  function rollback(id){
    if(!id) return Promise.resolve({ ok:false, code:'no-rollback-id' });
    return restoreSnapshot(id).then(function(r){
      log('import-rollback', { id:id, ok:r.ok });
      return r;
    }).catch(function(e){ return { ok:false, code:'rollback-failed', error:String((e && e.message) || e) }; });
  }

  /* ----------------------------- 启动：持久化权限 / 迁移 / 恢复 ----------------------------- */
  function _requestPersist(){
    try{
      var st = W.navigator && W.navigator.storage;
      if(st && typeof st.persist === 'function'){
        return Promise.resolve(st.persist()).then(function(granted){
          _persisted = !!granted;
          _lsSet(LS_MARK, JSON.stringify({ engine:DB_NAME, persisted:_persisted, at:_now(), ver:'R272' }));
          log('persist', { granted:_persisted });
          return _persisted;
        }).catch(function(){ return false; });
      }
      if(st && typeof st.persisted === 'function'){
        return Promise.resolve(st.persisted()).then(function(p){ _persisted = !!p; return _persisted; }).catch(function(){ return false; });
      }
    }catch(e){}
    return Promise.resolve(false);
  }
  function _latestSnapshot(){
    return _getAll(ST_SNAP).then(function(rows){
      if(!rows || !rows.length) return null;
      rows.sort(function(a,b){ return (b.at||0) - (a.at||0); });
      for(var i=0;i<rows.length;i++){
        if(jsonOk(rows[i].raw)) return { src:'snapshot', raw:rows[i].raw, ts:rows[i].at || 0, id:rows[i].id };
      }
      return null;
    }).catch(function(){ return null; });
  }
  /* R296-2.2：降级 / 启动异常时统一裁决「镜像 vs 桥梁快照」谁更新。
     规则：时间戳大者胜；相同则优先桥梁（store.save 同步写入，内容必然不旧于镜像）。
     结果写回 _primaryRaw/_primaryTs，并把落选一方补齐，避免下次启动又读到旧副本。 */
  function _recoverDegraded(){
    var d = _degradeRead();
    var bridge = _lsGet(LS_KEY);
    var bts = _lsMetaTs();
    var mts = d ? (d.ts || 0) : 0;
    /* R318：降级副本与桥梁快照同样按提交序号裁决；都没有序号（老存档）时才退回时间戳 */
    var _bridgeIsR369 = false;
    try{ var _bo = JSON.parse(bridge || 'null'); _bridgeIsR369 = !!(_bo && _bo.__r369Bridge); }catch(e){}
    var _bs = (jsonOk(bridge) && !_bridgeIsR369) ? _seqOf(bridge) : 0;
    var _ds = d ? _seqOf(d.raw) : 0;
    var _bridgeWin = d ? ((_bs || _ds) ? (_bs >= _ds) : (bts >= mts)) : true;
    if(jsonOk(bridge) && _bridgeWin && !_bridgeIsR369){
      _primaryRaw = bridge;
      _primaryTs = bts || _now();
      _recoveredFrom = d ? 'localStorage-bridge' : '';
      if(d && (!jsonOk(bridge) || !_bridgeWin)){
        _degradeWrite(bridge, _primaryTs, true);
        log('restore', { from:'localStorage-bridge', bytes:bridge.length, target:'degraded-mirror' });
      }
      return;
    }
    if(d){
      _primaryRaw = d.raw; _primaryTs = mts || _now();
      if(!jsonOk(bridge) || !_bridgeWin){
        _lsSet(LS_KEY, d.raw);
        _lsSetMeta(_primaryTs, d.raw.length);
        _recoveredFrom = 'degraded';
        log('restore', { from:'degraded', bytes:d.raw.length, target:'localStorage-bridge' });
      }
    }
  }
  function _hydrate(){
    return _open().then(function(db){
      if(!db){
        _degraded = true;
        /* R296-2.2：降级模式同样要比时间戳，绝不能让「还没写完的旧镜像」压过桥梁快照。 */
        _recoverDegraded();
        log('boot', { mode:'degraded', reason:'indexeddb-unavailable', pick:_recoveredFrom || 'mirror' });
        return;
      }
      return read().then(function(rec){
        var candidates = [];
        if(rec && jsonOk(rec.raw)) candidates.push({ src:'indexeddb', raw:rec.raw, ts:rec.ts || 0 });
        else if(rec) _quarantine(rec.raw, 'boot-main-unusable');
        var ls = _lsGet(LS_KEY);
        if(jsonOk(ls)) candidates.push({ src:'localStorage', raw:ls, ts:_lsMetaTs() });
        else if(ls) _quarantine(ls, 'boot-localstorage-unusable');
        return _latestSnapshot().then(function(sn){
          if(sn) candidates.push(sn);
          /* 读取优先级：IndexedDB → localStorage 快照 → 历史备份快照。
             时间 newest-wins 只在「确实有证据表明另一层更新」时生效，避免旧镜像回滚新数据。 */
          candidates.sort(function(a,b){ return _newer(a,b) ? -1 : (_newer(b,a) ? 1 : 0); });
          var chosen = null;
          for(var i=0;i<candidates.length;i++){ if(jsonOk(candidates[i].raw)){ chosen = candidates[i]; break; } }
          if(!chosen){
            log('boot', { mode:'empty', reason:'no-usable-layer' });
            return;
          }
          _primaryRaw = chosen.raw; _primaryTs = chosen.ts || _now();
          var tasks = [];
          /* ① 首次运行新版：把 localStorage 旧存量完整迁移进 IndexedDB（旧快照保留一段时间，不删除） */
          if(chosen.src !== 'indexeddb'){
            _migrated = true;
            tasks.push(write(chosen.raw, _now(), { reason:'migrate-legacy' }).then(function(w){
              log('migrate', { from:chosen.src, bytes:chosen.raw.length, ok:w.ok });
              /* 迁移后额外留一份历史快照，作为平滑过渡兜底 */
              return snapshot(chosen.raw, 'legacy-migration');
            }));
          }
          /* ② localStorage 桥梁快照缺失 / 损坏 / 落后 → 用主库恢复，保证同步 load() 首屏就拿到真实数据 */
          var _needBridge = !jsonOk(ls);
          if(!_needBridge && chosen.src !== 'localStorage'){
            /* R318：用提交序号裁决，不再只看 KEY_META.savedAt ——
               这份 53 字节的元数据一旦写失败（配额临界 / 被清理），
               旧的主库副本就会把更新的桥梁快照整份覆盖掉，表现为「刷新后打卡全没了」。 */
            var _cs = _seqOf(chosen.raw), _bs = _seqOf(ls);
            if(_cs || _bs) _needBridge = (_cs > _bs);
            else _needBridge = ((chosen.ts || 0) > _lsMetaTs());
          }
          if(_needBridge){
            _lsSet(LS_KEY, chosen.raw);
            _lsSetMeta(_now(), chosen.raw.length);
            _recoveredFrom = chosen.src;
            log('restore', { from:chosen.src, bytes:chosen.raw.length, target:'localStorage-bridge' });
            try{ if(W.Store && W.Store.r272Invalidate) W.Store.r272Invalidate(); }catch(e){}
          }
          return Promise.all(tasks).then(function(){ /* 迁移完成，不清理任何旧快照 */ });
        });
      });
    }).catch(function(e){
      _degraded = true;
      log('boot-error', { error:String((e && e.message) || e) });
      /* R296-2.2：启动异常同样走「镜像 vs 桥梁」时间戳裁决，不无条件采信镜像 */
      try{ _recoverDegraded(); }catch(_e){}
    });
  }
  function boot(){
    if(_bootTimer) return Promise.resolve(false);
    _bootTimer = setTimeout(_finish, BOOT_TIMEOUT);
    var p = Promise.resolve()
      .then(function(){ return _requestPersist(); })
      .then(function(){ return _hydrate(); })
      .then(function(){
        _hydrated = true;
        try{ _flushHeldWrite(); }catch(e){}
        /* R378：启动时只读到桥梁占位（Store 报告无基线）→ 主档此刻已恢复，
           重载一次让 Store 用真实数据重建界面。sessionStorage 一次性闸防循环。 */
        try{
          var _ST = W.Store;
          /* R385：旧的一次性 sessionStorage 闸只给一次机会 —— iPad 上首次 hydration
             超时后重载，若第二次仍慢，noBase 会一直为真，用户此后所有写入只进
             KEY_NOBASE，永远并不回主档。改为「按次重试，最多 2 次；拿到真实基线即清零」。 */
          var _rk = '__r378HydrateReloadN';
          if(_ST && typeof _ST.noBase === 'function' && !_ST.noBase()){
            try{ W.sessionStorage.removeItem(_rk); }catch(e){}
            try{ W.sessionStorage.removeItem('__r378HydrateReload'); }catch(e){}
          }
          if(_ST && typeof _ST.noBase === 'function' && _ST.noBase() && !W.__r378NoReload
             && !/jsdom/i.test(String((W.navigator && W.navigator.userAgent) || ''))){
            var _n = 0;
            try{ _n = parseInt(W.sessionStorage.getItem(_rk) || '0', 10) || 0; }catch(e){}
            /* R396：优先原地重绘，不再为等 IDB 而整页重载（重下 4.9MB 是 iPad 打开慢的主因）。
               只有页面侧钩子缺失 / 抛错时才退回原来的 reload 兜底。 */
            var _soft = false;
            try{
              if(typeof W.__r396RehydrateUI === 'function'){
                W.__r396RehydrateUI();
                _soft = true;
              }
            }catch(_e){
              log('soft-rehydrate-fail', { error:String((_e && _e.message) || _e) });
            }
            if(_soft){
              log('soft-rehydrate', { attempt:_n + 1 });
              try{ W.sessionStorage.removeItem(_rk); W.sessionStorage.removeItem('__r378HydrateReload'); }catch(e){}
            } else if(_n < 2){
              try{ W.sessionStorage.setItem(_rk, String(_n + 1)); }catch(e){}
              try{ if(_ST.r272Invalidate) _ST.r272Invalidate(); }catch(e){}
              log('reload-after-hydrate', { attempt:_n + 1 });
              try{ W.location.reload(); }catch(e){}
            } else {
              log('reload-after-hydrate-giveup', {});
            }
          }
        }catch(e){}
      })
      .then(function(){ return postUpdateVerify(_primaryRaw); })
      .then(function(v){
        if(v && v.rolledBack && v.raw){
          _primaryRaw = v.raw;
          if(!_r369BridgeWrite(v.raw, _now())) _lsSet(LS_KEY, v.raw);
          _lsSetMeta(_now(), v.raw.length);
          try{ if(W.Store && W.Store.r272Invalidate) W.Store.r272Invalidate(); }catch(e){}
        }
        _bindInteraction();
        _startHeartbeat();
        log('ready', { engine:_degraded ? 'degraded' : DB_NAME, bytes:(_primaryRaw||'').length });
        clearTimeout(_bootTimer); _bootTimer = null; _finish();
        return true;
      }).catch(function(e){
        log('boot-fatal', { error:String((e && e.message) || e) });
        _degraded = true;
        clearTimeout(_bootTimer); _bootTimer = null; _finish();
        try{ _flushHeldWrite(); }catch(_e){}
        return false;
      });
    return p;
  }
  /* R378：hydration 完成后补写「被暂缓」的那一份。
     裁决只用提交序号：暂存档序号不高于已恢复主档 → 说明它是用旧基线算出来的，丢弃。 */
  function _flushHeldWrite(){
    var h = _heldWrite; _heldWrite = null;
    if(!h || !h.raw) return;
    var hs = _seqOf(h.raw), ps = _seqOf(_primaryRaw || '');
    if(_primaryRaw && hs <= ps){ log('held-drop', { heldSeq:hs, mainSeq:ps }); return; }
    log('held-flush', { bytes:h.raw.length, seq:hs });
    try{ write(h.raw, h.ts, h.opt || {}); }catch(e){}
  }
  function _finish(){
    if(_ready) return;
    _ready = true;
    _booted = true; _bootedAt = _now();
    var q = _queue.slice(); _queue = [];
    q.forEach(function(fn){ try{ fn(); }catch(e){} });
  }
  /* R274-1.1：store.save() 同步写成功桥梁快照后调用，明确「这份内容已经安全落地」。
     之后即使 IndexedDB 事务因 Safari 偶发原因失败，也不会再弹「写入未完成」。 */
  function markBridgeSafe(raw){
    if(typeof raw === 'string' && raw === _primaryRaw){
      _bridgeSafeRaw = raw; _bridgeSafeAt = _now();
    }
    return true;
  }
  function isBooted(){ return _booted; }
  function whenReady(cb){
    if(_ready){ try{ cb(); }catch(e){} return; }
    _queue.push(cb);
  }

  /* ----------------------------- Safari ITP 规避 ----------------------------- */
  /* ① 页面每次打开执行一次轻量「用户交互标记」：首次真实 pointer/touch/click 时
        向主库写一个极小记录（不是用户业务数据），向浏览器表明站点有持续使用。
     ② 后台静默定期触发表头更新，避免 7 天无写入被 ITP 判定为可驱逐。 */
  function _bindInteraction(){
    if(!W.document || !W.document.addEventListener) return;
    var fired = false;
    var mark = function(){
      if(fired) return; fired = true;
      try{
        _put(ST_MAIN, { k:'interaction', at:_now(), ua:String((W.navigator && W.navigator.userAgent) || '').slice(0,120) });
        log('itp-interaction', { at:_now() });
        _requestPersist();
      }catch(e){}
      ['pointerdown','touchstart','click','keydown'].forEach(function(ev){
        try{ W.document.removeEventListener(ev, mark, true); }catch(e){}
      });
    };
    ['pointerdown','touchstart','click','keydown'].forEach(function(ev){
      try{ W.document.addEventListener(ev, mark, true); }catch(e){}
    });
    /* 无交互也要留一个会话标记（不冒充用户交互，仅供诊断） */
    try{ _put(ST_MAIN, { k:'session', at:_now(), ver:'R272' }); }catch(e){}
  }
  function _startHeartbeat(){
    if(_heartbeatTimer) return;
    try{
      _heartbeatTimer = setInterval(function(){
        try{
          _put(ST_MAIN, { k:'heartbeat', at:_now(), ver:'R272' });
          /* 轻量表头更新：只写几十字节，不触碰 MAIN_KEY 用户业务表 */
        }catch(e){}
        /* 页面卸载时把未落地变更写入主库（beforeunload 由 store.flushPersistence 兜底） */
      }, HEARTBEAT_MS);
    }catch(e){}
  }

  /* ----------------------------- 对外 API ----------------------------- */
  var API = {
    version:'R272',
    DB_NAME:DB_NAME, DB_VER:DB_VER, STORES:STORES.slice(), MAIN_KEY:MAIN_KEY,
    MAX_SNAPSHOTS:MAX_SNAPSHOTS, CHUNK_SIZE:CHUNK_SIZE, MAX_RETRY:MAX_RETRY,
    /* 同步桥梁：store.js 的 load() 借此优先读 IndexedDB 主库 */
    recoveredRaw:function(){
      if(!_primaryRaw || !jsonOk(_primaryRaw)) return null;
      /* R296-2.2：只要桥梁快照的 savedAt 比镜像更新，就让位给 localStorage。
         旧实现留 1500ms 容差，用户「点完打卡马上刷新」时差往往不到 1.5 秒，
         结果读到的是还没写完的旧镜像 → 打卡记录 / 星星当场消失。
         同一台设备同一时钟，时间戳由 store.save() 用同一个 _ts 写入两层，
         因此这里不需要容差；相等时仍用镜像（内容一致）。 */
      var lt = _lsMetaTs();
      /* R318：序号能裁决时以序号为准 —— 只要主库带的提交序号不小于桥梁，它就是最新态；
         没有序号（老存档）才退回「savedAt 比主库时间新则让位」的旧规则。 */
      var _lb = _lsGet(LS_KEY);
      try{
        var _lo = JSON.parse(_lb || 'null');
        /* R369-A：r369 桥梁不是完整存档，任何序号都不能让它盖过 IDB 主档，
           否则版本更新后首次加载会拿 50KB 元信息当成整份 state。 */
        if(_lo && _lo.__r369Bridge) return _primaryRaw;
      }catch(e){}
      var _ps = _seqOf(_primaryRaw), _bs = _seqOf(_lb);
      if(_ps || _bs) return (_ps >= _bs) ? _primaryRaw : null;
      if(lt && lt > _primaryTs) return null;
      return _primaryRaw;
    },
    primaryTs:function(){ return _primaryTs; },
    recoveredFrom:function(){ return _recoveredFrom; },
    isDegraded:function(){ return _degraded; },
    isPersisted:function(){ return _persisted; },
    isMigrated:function(){ return _migrated; },
    info:function(){
      return { engine:_degraded ? 'localStorage+multi-snapshot' : DB_NAME, persisted:_persisted,
               degraded:_degraded, migrated:_migrated, recoveredFrom:_recoveredFrom,
               bytes:(_primaryRaw||'').length, ts:_primaryTs, ready:_ready, storeCount:STORES.length };
    },
    hash:hash, jsonOk:jsonOk,
    /* R273-1.1 写入健康度 / 错误分类：供 UI 与自检面板区分真实阻塞与误报 */
    writeHealthy:writeHealthy, errClass:_errClass,
    markBridgeSafe:markBridgeSafe, isBooted:isBooted, bootedAt:function(){ return _bootedAt; },
    writeQueueDepth:function(){ return _fatalPending; },
    open:_open, read:read, write:write, persistWait:persistWait,
    snapshot:snapshot, listSnapshots:listSnapshots, restoreSnapshot:restoreSnapshot,
    preUpdateGuard:preUpdateGuard, postUpdateVerify:postUpdateVerify,
    selfCheck:selfCheck, estimate:estimate, logs:logs, log:log,
    exportAll:exportAll, beforeImport:beforeImport, rollback:rollback,
    boot:boot, whenReady:whenReady,
    interactionMark:_bindInteraction, heartbeat:_startHeartbeat
  };
  W.R272P = API;

  /* 启动屏障：app.js 的 init() 会等 whenReady，但硬超时 1.6 秒保证不白屏 */
  if(W.document) boot();
})();

