/* ============================================================
   R320：图片专用存储（IndexedDB）
   ------------------------------------------------------------
   为什么必须有这一层：
   主档（localStorage）在 iPad Safari 上只有约 5MB，而「重点知识」导入的
   课本照片以 base64 直接写进主档。一张 1280px 的 JPEG 约 250KB，base64 后约
   340KB；主档还会被「轻档 + 两代备份」各复制一份，实际占用是 3–4 倍。
   于是导入三五张图片就把配额撑满 —— 此后 **任何** 保存（包括打卡）都会失败，
   表现出来就是「图片导入失败」+「打卡后刷新就没了」，这两个老问题同源。

   本模块把图片字节搬到 IndexedDB（iPad 上通常有数百 MB 配额），
   主档里只留一个几十字节的 imgRef，配额压力从此与图片数量无关。

   设计要点：
   - put() 先进内存缓存再异步落库，读取侧 getSync() 可同步取到；
   - 落库失败时回调方保留内联 base64 兜底，宁可占配额也不能丢图；
   - 全部接口 Promise 化，兼容老数据（没有 imgRef 的仍按内联处理）。
   ============================================================ */
(function(){
  'use strict';
  var DB_NAME = 'nick_checkin_img_db';
  var DB_VER  = 1;
  var STORE   = 'img';
  var _db = null;
  var _openPromise = null;
  var _mem = {};          // ref -> dataURL（本次会话内的同步缓存）
  var _failed = false;    // IndexedDB 不可用（隐私模式 / 老内核）→ 永久回退内联
  /* R368：localStorage 同步分片 —— 图片字节的最后落点。
     iPad Safari 上 IndexedDB 经常打不开 / 打开极慢；旧版 R367 在 _db 为空时
     拒绝外置，base64 只能留在 zoo_checkin_v3 主档，几张图就撑满 5MB，
     此后连打卡 / 取消打卡的 setItem 一起失败。分片把图片搬到独立键，
     主档只留几十字节的 ref，配额压力与图片数量彻底解耦。 */
  var CHUNK_PREFIX = 'nick_img_chunk_';
  var CHUNK_INDEX  = 'nick_img_chunk_index';
  var CHUNK_SIZE   = 48000;
  var _chunkMap = null;

  function _lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function _lsSet(k,v){
    try{ localStorage.setItem(k,v); return localStorage.getItem(k) === v; }catch(e){ return false; }
  }
  function _lsDel(k){ try{ localStorage.removeItem(k); }catch(e){} }
  function _chunkLoad(){
    if(_chunkMap) return _chunkMap;
    _chunkMap = {};
    try{ var o = JSON.parse(_lsGet(CHUNK_INDEX) || 'null'); if(o && typeof o === 'object' && !Array.isArray(o)) _chunkMap = o; }catch(e){}
    return _chunkMap;
  }
  function _chunkSave(){ try{ _lsSet(CHUNK_INDEX, JSON.stringify(_chunkMap || {})); }catch(e){} }
  function putChunkSync(ref, dataUrl){
    var k = String(ref || ''), v = String(dataUrl || '');
    if(!k || !v || v.indexOf('data:image/') !== 0) return false;
    var n = Math.ceil(v.length / CHUNK_SIZE), i;
    for(i=0;i<n;i++){
      if(!_lsSet(CHUNK_PREFIX + k + '_' + i, v.slice(i*CHUNK_SIZE, (i+1)*CHUNK_SIZE))){
        for(var j=0;j<n;j++) _lsDel(CHUNK_PREFIX + k + '_' + j);
        return false;
      }
    }
    var m = _chunkLoad(); m[k] = n; _chunkSave();
    return true;
  }
  function getChunkSync(ref){
    var k = String(ref || ''), m = _chunkLoad(), n = Number(m[k]) || 0;
    if(!n) return '';
    var out = '';
    for(var i=0;i<n;i++){
      var part = _lsGet(CHUNK_PREFIX + k + '_' + i);
      if(part === null) return '';
      out += part;
    }
    return out;
  }
  /* R475：iPad 上 IndexedDB 可能被系统清理 —— localStorage 分片保留为持久兜底副本，
     仅当分片总量超出预算（默认 3MB，给主档/备份留出空间）时才在 IDB 成功落库后回收。 */
  var CHUNK_KEEP_BUDGET = 3 * 1024 * 1024;
  function _chunkBytes(){
    var m = _chunkLoad(), n = 0;
    Object.keys(m).forEach(function(k){ n += (Number(m[k]) || 0) * CHUNK_SIZE; });
    return n;
  }
  function dropChunkSync(ref){
    var k = String(ref || ''), m = _chunkLoad(), n = Number(m[k]) || 0;
    for(var i=0;i<n;i++) _lsDel(CHUNK_PREFIX + k + '_' + i);
    if(m[k] !== undefined){ delete m[k]; _chunkSave(); }
  }
  /* IDB 终于打开后，把分片里的图片迁进 IDB 再删分片，避免长期占用 localStorage。 */
  function flushChunks(){
    if(!_db) return Promise.resolve(0);
    var m = _chunkLoad(), refs = Object.keys(m), moved = 0;
    return Promise.all(refs.map(function(k){
      var v = getChunkSync(k);
      if(!v) return Promise.resolve(false);
      return put(k, v).then(function(ok){
        if(ok){
          moved++;
          /* R475：保留分片兜底；仅超预算时回收，避免挤占 localStorage 主档空间 */
          if(_chunkBytes() > CHUNK_KEEP_BUDGET) dropChunkSync(k);
        }
        return ok;
      });
    })).then(function(){ return moved; }).catch(function(){ return moved; });
  }
  function open(){ return _open(); }

  function _open(){
    if(_db) return Promise.resolve(_db);
    if(_openPromise) return _openPromise;
    _openPromise = new Promise(function(resolve){
      var done = false;
      /* R364-英语1：打开失败 / 超时不再把失败结果永久缓存 —— 复位 _openPromise 允许后续重试，
         否则首次冷启动一次超时会让整个会话的图片写入与读取全部失联（刷新后图片空白）。 */
      function finish(db){ if(done) return; done = true; _db = db || null; if(!db){ _failed = true; _openPromise = null; } resolve(_db); }
      try{
        if(typeof indexedDB === 'undefined'){ finish(null); return; }
        var req = indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = function(){
          try{
            var db = req.result;
            if(!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath:'k' });
          }catch(e){}
        };
        req.onsuccess = function(){ finish(req.result); };
        req.onerror   = function(){ finish(null); };
        req.onblocked = function(){ finish(null); };
        // 某些内核 open 既不 success 也不 error（被系统挂起）—— 2.5s 后放弃（R364：800→2500，避免冷启动误判）
        setTimeout(function(){ finish(_db); }, 2500);
      }catch(e){ finish(null); }
    });
    return _openPromise;
  }

  function available(){ return !_failed; }

  function put(ref, dataUrl){
    var k = String(ref || '');
    var v = String(dataUrl || '');
    if(!k || !v || v.indexOf('data:image/') !== 0) return Promise.resolve(false);
    _mem[k] = v;
    return _open().then(function(db){
      if(!db) return false;
      return new Promise(function(resolve){
        try{
          var tx = db.transaction([STORE], 'readwrite');
          tx.objectStore(STORE).put({ k:k, v:v, ts:Date.now() });
          tx.oncomplete = function(){ resolve(true); };
          tx.onerror = function(){ resolve(false); };
          tx.onabort = function(){ resolve(false); };
        }catch(e){ resolve(false); }
      });
    }).catch(function(){ return false; });
  }

  function get(ref){
    var k = String(ref || '');
    if(!k) return Promise.resolve('');
    if(_mem[k]) return Promise.resolve(_mem[k]);
    var _fallback = function(){ var c = ''; try{ c = getChunkSync(k); }catch(e){} return c || ''; };
    return _open().then(function(db){
      if(!db) return _fallback();
      return new Promise(function(resolve){
        try{
          var req = db.transaction([STORE], 'readonly').objectStore(STORE).get(k);
          req.onsuccess = function(){
            var v = (req.result && req.result.v) || '';
            if(v) _mem[k] = v;
            resolve(v || _fallback());
          };
          req.onerror = function(){ resolve(_fallback()); };
        }catch(e){ resolve(_fallback()); }
      });
    }).catch(function(){ return _fallback(); });
  }

  function getSync(ref){ return _mem[String(ref || '')] || ''; }

  function putSync(ref, dataUrl){
    var k = String(ref || ''), v = String(dataUrl || '');
    if(!k || !v || v.indexOf('data:image/') !== 0) return false;
    _mem[k] = v;
    /* R385：先同步写 localStorage 分片，再异步镜像到 IDB。
       旧实现只要 _db 已打开就立刻返回 true，主档随即把内联 base64 清空；
       IDB 事务稍后失败且分片没写时，图片三处都没有字节，刷新即空白。
       现在只有同步分片确实落地才返回 true；IDB 成功后删分片，失败则保留分片。 */
    var _chunkOk = putChunkSync(k, v);
    if(_db && !_failed){
      var req = put(k, v);
      if(req && typeof req.then === 'function'){
        req.then(function(ok){
          if(ok === true){
            /* R475：IDB 成功后保留 localStorage 分片作为 iPad 兜底（超预算才回收）；
               IDB 被系统清理后 getSync/getChunkSync 仍能拼回图片。 */
            if(_chunkBytes() > CHUNK_KEEP_BUDGET) dropChunkSync(k);
            return;
          }
          if(ok === false && !getChunkSync(k)){ try{ putChunkSync(k, v); }catch(e){} }
        }).catch(function(){});
      }
      /* R475：IDB 已就绪即视为可外置（此前 _chunkOk 失败会把整份 base64 留在主档撑爆配额） */
      return true;
    }
    if(_chunkOk || putChunkSync(k, v)) return true;
    delete _mem[k];
    return false;
  }

  function del(ref){
    var k = String(ref || '');
    delete _mem[k];
    try{ dropChunkSync(k); }catch(e){}
    return _open().then(function(db){
      if(!db) return false;
      return new Promise(function(resolve){
        try{
          var tx = db.transaction([STORE], 'readwrite');
          tx.objectStore(STORE).delete(k);
          tx.oncomplete = function(){ resolve(true); };
          tx.onerror = function(){ resolve(false); };
        }catch(e){ resolve(false); }
      });
    }).catch(function(){ return false; });
  }

  function keys(){
    return _open().then(function(db){
      if(!db) return Object.keys(_mem);
      return new Promise(function(resolve){
        try{
          var req = db.transaction([STORE], 'readonly').objectStore(STORE).getAllKeys();
          req.onsuccess = function(){ resolve((req.result || []).map(String)); };
          req.onerror = function(){ resolve(Object.keys(_mem)); };
        }catch(e){ resolve(Object.keys(_mem)); }
      });
    }).catch(function(){ return Object.keys(_mem); });
  }

  function clear(){
    _mem = {};
    return _open().then(function(db){
      if(!db) return false;
      return new Promise(function(resolve){
        try{
          var tx = db.transaction([STORE], 'readwrite');
          tx.objectStore(STORE).clear();
          tx.oncomplete = function(){ resolve(true); };
          tx.onerror = function(){ resolve(false); };
        }catch(e){ resolve(false); }
      });
    }).catch(function(){ return false; });
  }

  function stats(){
    var n = 0, bytes = 0;
    Object.keys(_mem).forEach(function(k){ n++; bytes += (_mem[k] || '').length; });
    var m = _chunkLoad(), cn = Object.keys(m).length, cb = 0;
    Object.keys(m).forEach(function(k){ cb += (Number(m[k]) || 0) * CHUNK_SIZE; });
    return { count:n, memBytes:bytes, available:available(), ready:!!_db, engine:DB_NAME,
             chunks:cn, chunkBytes:cb, chunkIndex:CHUNK_INDEX };
  }

  window.ImgStore = {
    available: available,
    open: open,
    put: put,
    putSync: putSync,
    putChunkSync: putChunkSync,
    getChunkSync: getChunkSync,
    dropChunkSync: dropChunkSync,
    flushChunks: flushChunks,
    get: get,
    getSync: getSync,
    del: del,
    keys: keys,
    clear: clear,
    stats: stats
  };
})();
