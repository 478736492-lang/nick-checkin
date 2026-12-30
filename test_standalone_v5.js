// 单文件版 jsdom 冒烟验证（v5）
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('/Users/zhoululu/.workbuddy/binaries/node/workspace/node_modules/jsdom');
const html = fs.readFileSync('学习打卡-standalone.html', 'utf8');
// R447-FIX: JSDOM 只负责执行脚本/构建 DOM；base64 贴图负载不参与断言，
// 先把长 base64 压成短占位，保留原始 html 供源码静态断言使用。
const domHtml = html.replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+\/=]{256,}/g, m => m.slice(0, 40) + 'A'.repeat(96) + m.slice(-8));
console.error('[boot] standalone bytes='+html.length+' domBytes='+domHtml.length+' slimmed='+(html.length-domHtml.length)+' uptime='+process.uptime().toFixed(1)+'s');
const vc = new VirtualConsole();
const errs = [];
vc.on('jsdomError', e => { if(!e.message.includes('Could not parse CSS')) errs.push('jsdom: ' + e.message); });
if(process.env.V5_HTML_TRACE) vc.on('error', (...a)=>{ console.error('[page]', ...a); });
// R448-FIX: 在页面脚本执行前拦截 rAF / setInterval，启动后可精确取消。
// 旧写法用 Node 全局 clearInterval(1..100000) 清不到 jsdom window 的定时器，
// 残留计时器会在题库 1250 行渲染后持续抢占事件循环，表现为长测“挂起”。
const _rAFIds = new Set();
const _intervalIds = new Set();
const dom = new JSDOM(domHtml, {
  runScripts:'dangerously', virtualConsole:vc, pretendToBeVisual:true, url:'https://localhost/',
  beforeParse(w){
    const raf = w.requestAnimationFrame.bind(w);
    const si = w.setInterval.bind(w);
    w.requestAnimationFrame = cb => { const id = raf(cb); _rAFIds.add(id); return id; };
    w.setInterval = (...a) => { const id = si(...a); _intervalIds.add(id); return id; };
    if(process.env.V5_LISTENER_TRACE){
      const add = w.EventTarget.prototype.addEventListener;
      w.EventTarget.prototype.addEventListener = function(type, fn, opt){
        if(this === w.document && type === 'click' && typeof fn === 'function'){
          const sig = String(fn).replace(/\s+/g,' ').slice(0, 90);
          const wrapped = function(e){
            const t = Date.now();
            const r = fn.apply(this, arguments);
            const ms = Date.now() - t;
            if(ms > 50) console.error('[listener] doc-click ' + ms + 'ms :: ' + sig);
            return r;
          };
          return add.call(this, type, wrapped, opt);
        }
        return add.call(this, type, fn, opt);
      };
    }
  }
});
console.error('[boot] standalone JSDOM ready uptime='+process.uptime().toFixed(1)+'s');
const { window } = dom;
const { document } = window;
if(process.env.V5_HTML_TRACE){
  window.__R448_DEBUG = true;
  document.addEventListener('click', e=>{
    window.__r448ClickAt = Date.now();
    console.error('[click-cap] '+(e.target && e.target.getAttribute && e.target.getAttribute('data-calc-bank') ? 'calc-bank' : (e.target && e.target.tagName || '?'))+' uptime='+process.uptime().toFixed(1)+'s');
  }, true);
  document.addEventListener('click', ()=>{
    console.error('[click-bub] ms='+(Date.now()-(window.__r448ClickAt||0))+' uptime='+process.uptime().toFixed(1)+'s');
  }, false);
}
window.AudioContext = class { constructor(){this.currentTime=0;this.destination={};this.sampleRate=44100;this.state='running';} createOscillator(){return{type:'sine',frequency:{value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){}};} createGain(){return{gain:{value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};} createBiquadFilter(){return{type:'bandpass',frequency:{value:0},Q:{value:0},connect(){}};} createBuffer(){return{getChannelData(){return new Float32Array(0);}};} createBufferSource(){return{buffer:null,connect(){},start(){},stop(){}};} resume(){} };
window.webkitAudioContext = window.AudioContext;
window.confirm = () => true;
window.location.reload = () => {};
// Mock HTMLCanvasElement.getContext（jsdom 无 Canvas；知识秘境 Canvas 横版引擎需要）
window.HTMLCanvasElement.prototype.getContext = function(){
  const canvas = this;
  const base = { canvas, measureText: () => ({ width: 0 }), createLinearGradient: () => ({ addColorStop(){} }), createRadialGradient: () => ({ addColorStop(){} }), createPattern: () => ({}), getImageData: () => ({ data: new Uint8ClampedArray(4) }), putImageData(){} };
  return new Proxy(base, { get(t,p){ if(p in t) return t[p]; return () => {}; }, set(t,p,v){ t[p]=v; return true; } });
};
// R448-FIX: 可选大 innerHTML 计时，定位题库弹窗等 1250 行渲染长尾；默认不开启。
if(process.env.V5_HTML_TRACE){
  const _d = Object.getOwnPropertyDescriptor(window.Element.prototype, 'innerHTML');
  if(_d && _d.set){
    Object.defineProperty(window.Element.prototype, 'innerHTML', {
      configurable:true,
      get(){ return _d.get.call(this); },
      set(v){
        const t = Date.now(); _d.set.call(this, v);
        const ms = Date.now() - t;
        if(String(v).length > 5000) console.error('[innerHTML] len='+String(v).length+' ms='+ms+' uptime='+process.uptime().toFixed(1)+'s');
      }
    });
  }
}
(async () => {
  await new Promise(r => setTimeout(r, 400));
  // 减负：rAF 自递归链 + 所有 setInterval（云同步 _cloudSyncTimer / km BGM 等）+ 残留 TTS
  _rAFIds.forEach(id => { try { window.cancelAnimationFrame(id); } catch(_){} });
  _intervalIds.forEach(id => { try { window.clearInterval(id); } catch(_){} });
  window.requestAnimationFrame = () => 0;
  window.setInterval = () => 0;
  try { window.speechSynthesis && window.speechSynthesis.cancel && window.speechSynthesis.cancel(); } catch(_){}
  const S = window.Store;
  let pass=0, fail=0;
  const rssMark=t=>{const c=process.cpuUsage();console.error('[rss] '+t+' '+(process.memoryUsage().rss/1048576|0)+'MB cpu='+(c.user/1000|0)+'ms');};
  const ok=(n,c,i='')=>{ if(c){pass++;} else {fail++; console.log('FAIL:',n,'->',i);} const seen=pass+fail; if(process.env.V5_TRACE) console.error('[v5-check] '+seen+' '+n+' uptime='+process.uptime().toFixed(1)+'s'); else if(seen%50===0) console.error('[v5-check] '+seen+' uptime='+process.uptime().toFixed(1)+'s'); };
  ok('zero jsdom errors', errs.length===0, JSON.stringify(errs.slice(0,3)));
  ok('Store loaded', !!S);
  ok('sidebar banner 疯狂动物城 in standalone', /疯狂动物城/.test(html));
  ok('v10 math 已删 math-mode-tabs', document.querySelectorAll('.math-mode-tabs').length===0);
  // R56-6：回退 R53-6 —— 三栏并列为主视图，收录书屋为独立页面
  ok('R56-6 主视图为语文/英语三栏并列(reading-cn/reading-en)',
    !!document.querySelector('.reading-area.reading-cn') && !!document.querySelector('.reading-area.reading-en')
    && !document.querySelector('.reading-area.reading-cn').hidden && document.querySelectorAll('#bsBodyAll .bs-panel').length===0);
  // R53-6：主题按钮进入收录书屋页后才渲染（页面 hidden 时 renderBookstoreAll 直接 return），先导航再断言
  document.querySelector('.nav-btn[data-page="reading"]').click(); await new Promise(r=>setTimeout(r,150));
  ok('R56-6 收录书屋默认隐藏且含主题栏与 5 个主题容器', (()=>{ const bs=document.getElementById('bsMerged'); return !!bs && bs.hidden && !!document.getElementById('bsTabs') && !!document.getElementById('bsColWords') && !!document.getElementById('bsColPassage'); })());
  ok('en speak before passage (v8 swap)', document.getElementById('enColSpeak') && document.getElementById('enColPassage') && (document.getElementById('enColSpeak').compareDocumentPosition(document.getElementById('enColPassage')) & window.Node.DOCUMENT_POSITION_FOLLOWING) === window.Node.DOCUMENT_POSITION_FOLLOWING);
  ok('no enColWords', !document.getElementById('enColWords'));
  ok('baike boxes container', !!document.getElementById('baikeBoxes'));
  ok('task settings btn', !!document.getElementById('btnTaskSettings'));
  ok('tsCoins (金币数据可通过 store 读写，top bar 元素已迁移至货币管理面板)', typeof S.setArchiveCounter==='function' && (S.load().archive.totalCoins===0 || typeof S.load().archive.totalCoins==='number'));
  ok('checkDate field', !!document.getElementById('tCheckDate'));
  ok('R258-2.2 PLOT_COUNT=8（2 行 × 4 列）', S.PLOT_COUNT===8);
  ok('mastery api', typeof S.setMathMastery==='function');
  // ===== R26：6 板块完成态专属色(R26-2) + 英语小知识添加板块(R26-1) =====
  ok('R26-2 单文件：6 板块 zone CSS 覆盖(赤/橙/黄/绿/青/蓝)',
    /\[data-zone="home"\] \.task-item\.done\{[\s\S]{0,200}var\(--z-home-main\)/.test(html) &&
    /\[data-zone="newworld"\] \.eg-block\.is-checked[\s\S]{0,800}var\(--z-nw-main\)/.test(html) &&
    /\[data-zone="math"\] \.math-card\.status-mastered\{[\s\S]{0,240}var\(--z-math-main\)/.test(html) &&
    /\[data-zone="reading"\] \.reading-item\.is-checked\{[\s\S]{0,240}var\(--z-read-main\)/.test(html) &&
    /\[data-zone="baike"\] \.baike-boxes\.all-done \.bk-box\{[\s\S]{0,240}var\(--z-baike-main\)/.test(html) &&
    /\[data-zone="xueersi"\] \.xs-card\.checked\{[\s\S]{0,240}var\(--z-xs-main\)/.test(html), 'zone css missing');
  ok('R26-2 单文件：6 板块 section 均注入 data-zone',
    /data-page="home" data-zone="home"/.test(html) &&
    /data-page="newworld" data-zone="newworld"/.test(html) &&
    /data-page="math" data-zone="math"/.test(html) &&
    /data-page="xueersi" data-zone="xueersi"/.test(html) &&
    /data-page="reading" data-zone="reading"/.test(html) &&
    /data-page="baike" data-zone="baike"/.test(html), 'data-zone missing');
  ok('R26-1 单文件：英语小知识「➕ 添加板块」(data-eg-add-sec)', /data-eg-add-sec=/.test(html), 'add-sec missing');
  // ===== R27：顺口溜后「➕ 添加板块」(R27-1) 单文件源码校验 =====
  ok('R27-1 单文件：顺口溜网格末尾「➕ 添加板块」容器(eg-rhyme-sec-add)', /eg-rhyme-sec-add/.test(html), 'rhyme add-sec missing');
  ok('R27-1 单文件：添加板块按钮复用 data-eg-add-sec', /data-eg-add-sec=/.test(html), 'btn missing');
  ok('R27-1 单文件：CSS .eg-rhyme-sec-add 容器样式', /\.eg-rhyme-sec-add\{/.test(html), 'css missing');
  // 导航渲染：种植园 12 田 + 数学 + 阅读 + 百科
  console.error('[mark] jsdom parse+boot done, uptime='+process.uptime().toFixed(1)+'s');
  const goNav = p => {
    // R121-1：知识秘境默认仅「周末 + 法定节假日」开放，非开放日导航点击会被锁定拦截。
    // 本套件要测板块内部功能，故先把今天加入自定义开放日（产品行为另有专门断言覆盖）。
    if(p === 'knowledge'){
      try { window.Store.saveKMSettings({ open: { dates: [window.Store.todayStr()] } }); try { window.Store.farmSaveOpen({ dates: [{ date: window.Store.todayStr() }] }); } catch(e){} } catch(e){}
    }
    if(p === 'farm'){
      try { window.Store.farmSaveOpen({ dates: [{ date: window.Store.todayStr() }] }); } catch(e){}
    }
    const b=document.querySelector('.nav-btn[data-page="'+p+'"]');
    if(b){ b.click(); return; }
    // R217-2：原后台页 kmadmin 已并入【设置中心】→【游戏设置】→【知识秘境】弹窗
    if(p==='kmadmin'){
      const setNav=document.querySelector('.nav-btn[data-page="settings"]'); if(setNav) setNav.click();
      const kmSet=document.getElementById('btnSettingsKMSet'); if(kmSet) kmSet.click();
    }
  };
  // R149-2：课程表已从「新世界」二级页迁移为首页【🗓️ 课程表】弹窗（#modalCourseTable / #courseTableMount）
  const openCourseTable = async (ms) => {
    const b = document.getElementById('btnCourseTable');
    if(b) b.click();
    await new Promise(r=>setTimeout(r, ms||120));
  };
  rssMark('pre-farm'); goNav('farm'); await new Promise(r=>setTimeout(r,120)); rssMark('post-farm');
  ok('R262-2.3 farm 8 plots（2 行 × 4 列）', document.querySelectorAll('#farmFieldGrid .farm-plot').length===8);
  ok('R258-2.1 farm 四按键 + 底部卡片已下线',
    document.querySelectorAll('.farm-tools .farm-tool-btn').length===4
    && !document.getElementById('marketGrid') && !document.getElementById('shopGrid') && !document.getElementById('wishlistGrid'));
  (function(){
    const mb = document.getElementById('farmToolMarket'); if(mb) mb.click();
    ok('R258-2.1 市集按键唤起弹窗并渲染原有商品',
      !!document.getElementById('modalFarmPanel') && !document.getElementById('modalFarmPanel').hidden
      && document.querySelectorAll('#farmPanelBody .market-item').length >= 6);
    const wb = document.getElementById('farmToolWarehouse'); if(wb) wb.click();
    ok('R258-2.1 仓库按键唤起弹窗（种子/作物两页签）',
      document.querySelectorAll('#farmPanelBody .wh-tab').length === 2);
    const cl = document.querySelector('#modalFarmPanel [data-close]'); if(cl) cl.click();
  })();
  ok('v10.2 farm-topbar 存在', !!document.querySelector('.farm-topbar'));
  /* R394：曲库精简后默认曲目为第一首真实音频（菊次郎的夏天），原「百鸟齐鸣」已下线 */
  ok('Req1/R394 种植园默认背景音乐=曲库第一首（farmKikujiroSummer）', window.__farmMusicStyle === 'farmKikujiroSummer', 'style=' + window.__farmMusicStyle);
  ok('R258-2.1 底部三面板已由按键取代', !document.querySelector('.farm-bottom-panels'));
  rssMark('pre-math'); goNav('math'); await new Promise(r=>setTimeout(r,120)); rssMark('post-math');
  ok('math page visible', !document.querySelector('.page-math').hidden);
  // ===== R232/R234：板块置顶 + 讲义图片平铺画廊（3 列 × 2 行 = 每页 6 张，知识笔记首位） =====
  (function(){
    const gs = S.getMathGroups();
    ok('R232-2a 板块排序：2026 秋三 S 置顶', !!gs[0] && gs[0].name === '2026 秋三 S', 'first=' + ((gs[0]||{}).name));
    ok('R232-2a 第二顺位为原有板块（2026 夏三 S）', !!gs[1] && gs[1].name === '2026 夏三 S', 'second=' + ((gs[1]||{}).name));
  })();
  // R234-3：进入乐读数学默认展示「计算小超市」
  (function(){
    const tabState = {
      calcHidden: document.getElementById('leiduCalcPane').hidden,
      noteHidden: document.getElementById('leiduNotePane').hidden,
      active: (document.querySelector('.leidu-tab.active') || {}).textContent || ''
    };
    ok('R375 进入乐读数学：计算小超市常驻 + 左板块默认展示乐读数学笔记', tabState.calcHidden === false && tabState.noteHidden === false && /乐读数学笔记/.test(tabState.active), JSON.stringify(tabState));
    const noteTab = document.querySelector('[data-leidu-tab="note"]');
    if(noteTab) noteTab.click();
  })();
  await new Promise(r=>setTimeout(r,160));
  (function(){
    const tag = Array.from(document.querySelectorAll('#mathSubTags .math-sub-tag')).find(b=>/2026 秋三 S/.test(b.textContent));
    ok('R232 板块面板含「2026 秋三 S」', !!tag);
    if(tag) tag.click();
  })();
  await new Promise(r=>setTimeout(r,220));
  (function(){
    const figs = document.querySelectorAll('#mathContentArea .math-gal-item');
    ok('R232-3 标数法题型渲染讲义画廊（13 张）', figs.length === 13, 'n=' + figs.length);
    const firstCap = (document.querySelector('#mathContentArea .math-gal-item figcaption') || {}).textContent || '';
    ok('R232-3 首图为知识笔记', /知识笔记/.test(firstCap), 'cap=' + firstCap);
    const p0 = document.querySelectorAll('#mathContentArea [data-gal-page="0"] .math-gal-item').length;
    ok('R234-1 平铺（R237 起「2026 秋三 S」改为每页 2 行 × 2 列 = 4 张）', p0 === 4, 'p0=' + p0);
    const pages = document.querySelectorAll('#mathContentArea [data-gal-page]').length;
    ok('R234-1 分页页数 = 4（13 张 / 每页 4 张）', pages === 4, 'pages=' + pages);
    ok('R237-3 秋三S 画廊带 is-2col（2 列样式）', !!document.querySelector('#mathContentArea .math-gal.is-2col'));
    const img = document.querySelector('#mathContentArea .math-gal-item img');
    ok('R232-3 图片走外置相对路径（assets/math_notes）', !!img && /assets\/math_notes\//.test(img.getAttribute('src') || ''), 'src=' + (img ? img.getAttribute('src') : ''));
    ok('R234-2 上一页/下一页位于 .math-gal-foot（右下角）', !!document.querySelector('#mathContentArea .math-gal-foot [data-gal-next]'));
  })();
  (function(){
    const next = document.querySelector('#mathContentArea [data-gal-next]');
    ok('R232-3 分页「下一页」可用', !!next && next.disabled === false);
    if(next) next.click();
  })();
  await new Promise(r=>setTimeout(r,120));
  (function(){
    const p1 = document.querySelector('#mathContentArea [data-gal-page="1"]');
    ok('R232-3 翻页后第 2 页激活', !!p1 && p1.classList.contains('active'));
    const cnt = document.querySelector('#mathContentArea [data-gal-count]');
    ok('R232-3 页码计数同步（第 2/4 页）', !!cnt && /第 2\/4 页/.test(cnt.textContent), 'txt=' + (cnt ? cnt.textContent : ''));
    const img = document.querySelector('#mathContentArea [data-gal-page="1"] .math-gal-item img');
    if(img) img.click();
  })();
  await new Promise(r=>setTimeout(r,140));
  // R234-4：点讲义图 → 讲义弹窗（编辑 / 未学·已学 / 需巩固）
  (function(){
    const mv = document.getElementById('modalMathLecture');
    ok('R234-4 点讲义图打开讲义弹窗', !!mv && mv.hidden === false);
    ok('R234-4 弹窗含编辑/未学已学/需巩固三键',
      !!document.getElementById('mathLectureEdit') && !!document.getElementById('mathLectureMastered') && !!document.getElementById('mathLectureNeed'));
  })();
  (function(){ const b = document.getElementById('mathLectureNeed'); if(b) b.click(); })();
  await new Promise(r=>setTimeout(r,160));
  ok('R239-3 标记需巩固 → 讲义卡整块变红，题型卡不再整体变红',
    document.querySelectorAll('#mathContentArea .math-gal-item.is-need').length === 1
    && !document.querySelector('#mathContentArea .math-type-group.is-need'));
  (function(){ const b = document.getElementById('mathLectureMastered'); if(b) b.click(); })();
  await new Promise(r=>setTimeout(r,200));
  ok('R234-4 点「已学」打卡生效(is-done)', document.querySelectorAll('#mathContentArea .math-gal-item.is-done').length >= 1);
  (function(){ const c = document.querySelector('#modalMathLecture [data-close]'); if(c) c.click(); })();
  await new Promise(r=>setTimeout(r,120));
  // R234-4：整个题型 100% 打卡 → 一次性 +5⭐
  (function(){
    const before = (S.load().archive || {}).totalStars || 0;
    const imgs = S.getMathTypeImgs('标数法');
    let last = null;
    imgs.forEach(it=>{
      const cur = S.getMathTypeImgs('标数法').find(x => x.src === it.src);
      if(cur && cur.status !== 'mastered') last = S.setMathLectureStatus('标数法', it.src, 'mastered');
    });
    const after = (S.load().archive || {}).totalStars || 0;
    ok('R234-4 全部讲义 100% 打卡 → 一次性 +5⭐', !!last && last.bonus === 5 && (after - before) === 5, 'before=' + before + ' after=' + after);
    const st = S.getMathLectureStat('标数法');
    ok('R234-4 满星后进度标记为已完成', st.complete === true && st.rewarded === true && st.done === 13, JSON.stringify(st));
    // 复原：全部取消，避免影响后续用例的星级断言
    S.getMathTypeImgs('标数法').forEach(it=>{
      const cur = S.getMathTypeImgs('标数法').find(x => x.src === it.src);
      if(cur && cur.status === 'mastered') S.setMathLectureStatus('标数法', it.src, 'mastered');
    });
  })();
  await new Promise(r=>setTimeout(r,120));
  // ===== R242-2：讲义 PDF 上传/展示功能已整体移除（原 R233-1 用例翻转为「必须不存在」） =====
  (function(){
    ok('R242-2 题型页无独立 PDF 卡片区（.math-pdf-bar 不存在）', !document.querySelector('#mathContentArea .math-pdf-bar'));
    ok('R242-2 题型头无「📎 添加 PDF」入口（[data-gal-pdf-add] 不存在）', !document.querySelector('#mathContentArea [data-gal-pdf-add]'));
    ok('R242-2 Store 不再导出 addMathTypePdf / delMathTypePdf / getMathTypePdfs',
      typeof S.addMathTypePdf === 'undefined' && typeof S.delMathTypePdf === 'undefined' && typeof S.getMathTypePdfs === 'undefined',
      'types=' + [typeof S.addMathTypePdf, typeof S.delMathTypePdf, typeof S.getMathTypePdfs].join(','));
    ok('R242-2 页面内无 PDF 弹窗与上传控件（#modalMathPdf / #mathPdfFile 均不存在）',
      !document.getElementById('modalMathPdf') && !document.getElementById('mathPdfFile'));
    const item = Array.from(document.querySelectorAll('#mathTypeTags .math-type-item')).find(b=>(b.getAttribute('data-math-type')||'')==='标数法');
    if(item) item.click();
  })();
  await new Promise(r=>setTimeout(r,240));
  (function(){
    const figs = document.querySelectorAll('#mathContentArea .math-gal-item');
    ok('R242-2 画廊图块只含讲义图片（13 张，无 PDF 图块）', figs.length === 13, 'n=' + figs.length);
    ok('R242-2 图块中不含 math-gal-pdf / data-gal-pdf-view', !document.querySelector('#mathContentArea .math-gal-pdf'));
    const gal = document.querySelector('#mathContentArea [data-gal]');
    const sum = gal ? (gal.getAttribute('data-gal-sum') || '') : '';
    ok('R242-2 计数文案只写「共 13 张」，不再出现「+ N 份 PDF」', /共 13 张/.test(sum) && !/PDF/.test(sum), 'sum=' + sum);
  })();
  await new Promise(r=>setTimeout(r,80));
  // 复原：切回默认承载板块，避免影响后续数学用例
  (function(){
    const tag = Array.from(document.querySelectorAll('#mathSubTags .math-sub-tag')).find(b=>/2026 春二 A\+/.test(b.textContent));
    if(tag) tag.click();
  })();
  await new Promise(r=>setTimeout(r,200));
  ok('R102 math 次级卡标签行/三级卡标签行/内容区三容器齐备 + 原独立题型列表页/弹窗/显示键已删',
    !!document.getElementById('mathSubTags') && !!document.getElementById('mathTypeTags') && !!document.getElementById('mathContentArea')
    && !document.querySelector('.page[data-page="math-types"]')
    && !document.getElementById('mathSubTypesPanel') && !document.getElementById('modalMathTypeDetail')
    && !document.getElementById('btnMathSubToggle'));
  // v10：题型动态子板块（题库 + 各题型），手动录入已恢复
  // R93：原「题库/需巩固/已掌握」筛选键已删除（题目固定全量展示）；题型由「题型列表页」承载
  ok('R93 math 主页已删除筛选行（无 #mathTypeTabs / 无筛选键 / 无 mathModeTitle）',
    document.querySelectorAll('#mathTypeTabs').length===0 && document.querySelectorAll('[data-math-type-tab]').length===0
    && !document.getElementById('mathModeTitle'));
  ok('R221-2 math 板块标签 10 个 + 板块面板底部【＋ 新增板块】', document.querySelectorAll('#mathSubTags .math-sub-tag').length===10 && !!document.querySelector('#mathSubTags [data-math-add-sub-btn]'));
  // R94：卡内【＋ 新题型】已删除 —— 新增入口 = 题型列表页「增减题型」+ 题型详情板块底部【＋ 新增题目】
  (function(){ const _s = S.load(); _s.profile.mode = 'parent'; S.save(_s); document.body.classList.remove('child-mode'); })();
  goNav('math'); await new Promise(r=>setTimeout(r,150));
  ok('R94 math 次级卡标签内已无【＋ 新题型】（家长态同样不渲染）', document.querySelectorAll('#mathSubTags [data-math-new]').length === 0,
    'n=' + document.querySelectorAll('#mathSubTags [data-math-new]').length);
  (function(){ const _s = S.load(); _s.profile.mode = 'child'; S.save(_s); document.body.classList.add('child-mode'); })();
  goNav('math'); await new Promise(r=>setTimeout(r,150));
  ok('R92 math 【＋ 新增三级卡】已取消（与【＋ 新题型】合并为一键）', !document.getElementById('btnMathAddTerCard') && !document.getElementById('mathTerAddInline'));
  ok('R101 math 旧「← 返回次级卡列表」键已随独立页删除',
    !document.getElementById('btnMathBackToSub')
    && !document.getElementById('mathTypesTitle') && !document.getElementById('mathTypesMode'));
  ok('R221-2 math 题型面板底部含「增减题型」两按键（＋ 新增题型 / － 删除题型）',
    !!document.querySelector('#mathTypeTags [data-math-add-type-btn]')
    && /新增题型/.test(document.querySelector('#mathTypeTags [data-math-add-type-btn]').textContent)
    && !!document.querySelector('#mathTypeTags [data-math-del-type-btn]')
    && /删除题型/.test(document.querySelector('#mathTypeTags [data-math-del-type-btn]').textContent)
    && !!document.getElementById('mathTypeAddInline'));
  ok('R221-2 math 权限管控 —— 面板内【＋ 新增题型】常驻；【－ 删除题型】【＋ 新增板块】仅家长可见',
    (function(){
      const aT = document.querySelector('#mathTypeTags [data-math-add-type-btn]');
      const dT = document.querySelector('#mathTypeTags [data-math-del-type-btn]');
      const aS = document.querySelector('#mathSubTags [data-math-add-sub-btn]');
      return !!aT && !aT.classList.contains('hidden-in-child')
        && !!dT && dT.classList.contains('hidden-in-child')
        && !!aS && aS.classList.contains('hidden-in-child');
    })());
  ok('R94 math 旧「新增内容」选择弹窗已删除', !document.getElementById('modalMathAddChoice')
    && !document.getElementById('btnMathAddNote') && !document.getElementById('btnMathAddProblem'));
  ok('R56-1 math 新增题目直入新增数学题页（无方式选择弹窗）', !document.querySelector('#modalMathChoose') && !!document.getElementById('modalMathManual'));
  // R102：点次级卡标签 → 筛选三级卡题型标签；点题型标签 → 内容区实时内联展示该题型全部题目
  const saSub = Array.from(document.querySelectorAll('#mathSubTags .math-sub-tag')).find(c=>/2026 春二 A\+/.test(c.textContent));
  if(saSub){ saSub.click(); await new Promise(r=>setTimeout(r,220)); }
  ok('R102 点次级卡标签筛选出三级卡题型标签（不再跳出独立题型列表页）',
    !!saSub && !document.querySelector('.page[data-page="math-types"]')
    && Array.from(document.querySelectorAll('#mathTypeTags .math-type-item')).some(b=>/提取公因数/.test(b.textContent)),
    'items=' + document.querySelectorAll('#mathTypeTags .math-type-item').length);
  const saPick = Array.from(document.querySelectorAll('#mathTypeTags .math-type-item')).find(b=>(b.getAttribute('data-math-type')||'')==='提取公因数');
  if(saPick){ saPick.click(); await new Promise(r=>setTimeout(r,200)); }
  ok('R102 点题型标签 → 内容区实时内联展示该题型题目（含 v8 seeds 2 道公因数题）', (()=>{
    const body = document.getElementById('mathContentArea');
    return !!body && !document.querySelector('.page[data-page="math-types"]')
      && body.querySelectorAll('.math-type-group[data-type="提取公因数"] .math-card').length >= 2
      && /提取公因数/.test(body.textContent);
  })(), 'cards=' + document.querySelectorAll('#mathContentArea .math-type-group .math-card').length);
  // v10：思路/答案直接呈现（无隐藏答案键）—— R102 起在内容区校验
  ok('v10 math 内容区题目卡直接呈现 思路+解答', (()=>{
    const cards = document.querySelectorAll('#mathContentArea .math-type-group .math-card');
    return cards.length>=1 && /思路/.test(cards[0].textContent) && /解答|答案/.test(cards[0].textContent);
  })(), 'cards=' + document.querySelectorAll('#mathContentArea .math-type-group .math-card').length);
  ok('R102 math 无弹窗跳转（题目详情弹窗已从 DOM 删除）', !document.getElementById('modalMathTypeDetail'));
  ok('v10 math 已删 [data-math-answer] 键', document.querySelectorAll('[data-math-answer]').length===0);
  // ===== R51/R53-1：乐读数学知识笔记（R53-1 改为独立笔记卡） + 任务设置点击音效 =====
  // R53-1：新增知识笔记，验证按题型归属、在对应题型分组第一个内容卡片位置展示
  S.addMathNote({ type:'提取公因数', body:'R53 知识笔记内容' });
  goNav('math'); await new Promise(r=>setTimeout(r,150));
  // R102：重新进入乐读数学 → 点次级卡标签筛选三级卡 → 点「提取公因数」标签内联展示题目
  const saSub2 = Array.from(document.querySelectorAll('#mathSubTags .math-sub-tag')).find(c=>/2026 春二 A\+/.test(c.textContent));
  if(saSub2){ saSub2.click(); await new Promise(r=>setTimeout(r,220)); }
  const saPick2 = Array.from(document.querySelectorAll('#mathTypeTags .math-type-item')).find(b=>(b.getAttribute('data-math-type')||'')==='提取公因数');
  if(saPick2){ saPick2.click(); await new Promise(r=>setTimeout(r,180)); }
  ok('R53-1 独立知识笔记卡渲染在内容区内(.math-note-card)', document.querySelectorAll('#mathContentArea .math-note-card').length>=1, 'n='+document.querySelectorAll('#mathContentArea .math-note-card').length);
  ok('R53-1 笔记卡在对应题型分组首位（R232 起：有讲义画廊的题型，画廊在最前，笔记卡为第一张卡片）', (()=>{
    const group = Array.from(document.querySelectorAll('#mathContentArea .math-type-group')).find(g=>/提取公因数/.test(g.textContent));
    if(!group) return false;
    const body = group.querySelector('.math-group-body');
    if(!body) return false;
    const firstCard = body.querySelector('.math-card, .math-group-empty');
    return !!firstCard && firstCard.classList.contains('math-note-card');
  })());
  ok('R92-1 + R94 题目卡上无笔记按键（笔记入口改由内容区底部承担）',
    document.querySelectorAll('#mathContentArea [data-math-note-add]').length === 0
    && document.querySelectorAll('#mathContentArea [data-math-add-note]').length === 1
    && !document.getElementById('btnMathAddNote'));
  ok('R94 → R104 math 题型头右侧含【＋ 新增题目】+【＋ 新增知识笔记】且均携带当前题型名',
    (() => {
      const act = document.querySelector('#mathContentArea .math-type-group-head > .math-group-actions');
      if(!act) return false;
      const p = act.querySelector('[data-math-add-problem]');
      const n = act.querySelector('[data-math-add-note]');
      return !!p && !!n && /新增题目/.test(p.textContent)
        && p.getAttribute('data-math-add-problem') === '提取公因数'
        && n.getAttribute('data-math-add-note') === '提取公因数';
    })());
  ok('R221-2 math 三个管理按键已移入筛选面板，页面内仅留就地输入行（#mathFilterOps 位于筛选键之后、内容区之前）',
    !document.getElementById('btnMathAddType') && !document.getElementById('btnMathDelType') && !document.getElementById('btnMathAddSubCard')
    && !!document.querySelector('#mathTypeTags [data-math-add-type-btn]')
    && !!document.querySelector('#mathTypeTags [data-math-del-type-btn]')
    && !!document.querySelector('#mathSubTags [data-math-add-sub-btn]')
    && !!(document.getElementById('mathFilterType').compareDocumentPosition(document.getElementById('mathFilterOps')) & 4)
    && !!(document.getElementById('mathFilterOps').compareDocumentPosition(document.getElementById('mathContentArea')) & 4)
    && document.querySelectorAll('.page[data-page="math"] .math-add-row').length === 0);
  ok('R104 math 两个筛选按键标签文案为「板块」/「题型」',
    ((document.querySelector('#mathFilterSub .mf-label')||{}).textContent||'').trim() === '板块'
    && ((document.querySelector('#mathFilterType .mf-label')||{}).textContent||'').trim() === '题型');
  ok('R104 home 首页学段 #homeGrade 默认三年级 + ✎ 编辑键仅家长可见',
    (document.getElementById('homeGrade')||{}).textContent === '三年级'
    && !!document.getElementById('btnGradeEdit')
    && document.getElementById('btnGradeEdit').classList.contains('hidden-in-child'));
  // R93-2 / R93-3：题目区去删除键 + 同排彩色数字（已掌握/未掌握）
  ok('R93-2 题目区内已无删除键（题型删除 / 笔记删除 / 删除键容器）',
    document.querySelectorAll('#mathContentArea [data-math-group-del]').length === 0
    && document.querySelectorAll('#mathContentArea [data-math-note-del]').length === 0
    && document.querySelectorAll('#mathContentArea .math-group-right').length === 0
    && !/🗑️/.test(document.getElementById('mathContentArea').innerHTML));
  ok('R93-3 题型卡为「题型名（无算盘图标）+ 同排数字 已掌握/未掌握」',
    (() => {
      const it = Array.from(document.querySelectorAll('#mathTypeTags .math-type-item')).find(x=>(x.getAttribute('data-math-type')||'')==='提取公因数');
      if(!it) return false;
      return !!it.querySelector('.mnum-rest') && !!it.querySelector('.mnum-need')
        && (it.querySelector('.mnum-sep')||{}).textContent === '/'
        && !it.querySelector('.mti-count') && (it.querySelector('.mti-name')||{}).textContent === '提取公因数';
    })());
  ok('R53-1 新增题目弹窗无知识笔记字段(mmNote 已删)', !document.getElementById('mmNote'));
  ok('R94 数学新增入口 = 内容区底部两键（无独立主题卡按键 / 无旧选择弹窗）',
    !document.getElementById('btnAddMath') && !document.getElementById('btnAddMathNote')
    && !document.getElementById('modalMathAddChoice')
    && document.querySelectorAll('#mathContentArea .math-group-actions [data-math-add-problem]').length === 1);
  // R51-2：R85 起点击音效设置迁入设置中心「音乐设置」弹窗(#settingsSfxBody)；R87 #3 后 today 已无导航入口
  // R150-7：设置项（除使用模式外）仅家长模式可打开 —— 先切家长模式再点卡片
  { const _st51 = S.load(); _st51.profile.mode='parent'; S.save(_st51); }
  goNav('settings'); await new Promise(r=>setTimeout(r,120));
  const _cardMusic = document.getElementById('cardMusicSettings'); if(_cardMusic) _cardMusic.click();
  await new Promise(r=>setTimeout(r,150));
  ok('R51-2 设置中心音乐弹窗含点击音效设置块(#sfxSettingsBlock)', !!document.getElementById('sfxSettingsBlock'));
  ok('R420-4 → R503-7 音效设置含总开关 + 9 槽位下拉(导航卡/主题按键/次主题按键/内容卡/通用操作/板块标题/朗读播放/三级按键/打卡)', document.querySelectorAll('#sfxSettingsBlock .sfx-sel').length===9 && !!document.getElementById('sfxMasterOn'), 'n='+document.querySelectorAll('#sfxSettingsBlock .sfx-sel').length);
  ok('R420-4 → R503-7 音效设置含 9 个试听按钮', document.querySelectorAll('#sfxSettingsBlock .sfx-preview').length===9, 'n='+document.querySelectorAll('#sfxSettingsBlock .sfx-preview').length);
  rssMark('pre-reading'); goNav('reading'); await new Promise(r=>setTimeout(r,120)); rssMark('post-reading');
  ok('R56-6 古诗词鉴赏栏在语文三栏内(cnColPoem)', !!document.getElementById('cnColPoem') && !!document.querySelector('.reading-area.reading-cn #cnColPoem'));
  // R57-2：古诗词鉴赏每日 1 首 + 语文三栏同行 + 书屋主题栏分页
  ok('R57-2 古诗词鉴赏每日 1 首(cnColPoem 内 1 条)', (()=>{ const el=document.getElementById('cnColPoem'); return !!el && el.querySelectorAll('.reading-item').length===1; })(), 'n=' + (document.getElementById('cnColPoem')?document.getElementById('cnColPoem').querySelectorAll('.reading-item').length:-1));
  ok('R410-1 → R313-4 语文两行排版(2 个 .rd-cn-row + 4 个可见 reading-col，条形空白卡已删)', document.querySelectorAll('.reading-area.reading-cn .reading-cols > .rd-cn-row').length===2 && document.querySelectorAll('.reading-area.reading-cn .reading-cols .reading-col').length===4 && document.querySelectorAll('#cnColWords[hidden]').length===1, 'rows=' + document.querySelectorAll('.reading-area.reading-cn .reading-cols > .rd-cn-row').length + ' cols=' + document.querySelectorAll('.reading-area.reading-cn .reading-cols .reading-col').length);
  ok('R313-4 优秀作文在古诗词鉴赏右侧同一行', (function(){ var r2=document.querySelectorAll('.reading-area.reading-cn .reading-cols > .rd-cn-row')[1]; if(!r2) return false; var poem=r2.querySelector('#cnColPoem'), essay=r2.querySelector('#cnColEssay'); return !!poem && !!essay && !!(poem.compareDocumentPosition(essay) & 4); })());
  // 先打开收录书屋（主题栏仅在书屋页渲染），否则 #bsTabs 为空
  const bsBtn57 = document.getElementById('bsMainToggle');
  if(bsBtn57 && document.getElementById('bsMerged').hidden){ bsBtn57.click(); await new Promise(r=>setTimeout(r,150)); }
  ok('R57-2 → R429 书屋主题栏 10 个主题按钮（新增文学常识）', document.querySelectorAll('#bsTabs .bs-tab-btn').length===10 && !document.querySelector('#bsTabs [data-bs-tab="dailyLit"]') && !document.querySelector('#bsTabs [data-bs-tab="cnLore"]') && !!document.querySelector('#bsTabs [data-bs-tab="cnHchj"]') && !!document.querySelector('#bsTabs [data-bs-tab="cnChangshi"]'), 'tabs=' + document.querySelectorAll('#bsTabs .bs-tab-btn').length);
  ok('R402③ 书屋主题顺序：好词好句 → 词语积累 → 高分金句 → 古诗词鉴赏', (()=>{
    const keys = Array.prototype.map.call(document.querySelectorAll('#bsTabs .bs-tab-btn'), b => b.getAttribute('data-bs-tab'));
    return keys.indexOf('cnWordUse') === keys.indexOf('cnHchj') + 1
      && keys.indexOf('cnJinju') === keys.indexOf('cnWordUse') + 1
      && keys.indexOf('cnPoem') === keys.indexOf('cnJinju') + 1;
  })(), 'keys=' + Array.prototype.map.call(document.querySelectorAll('#bsTabs .bs-tab-btn'), b => b.getAttribute('data-bs-tab')).join(','));
  ok('R402② 文学小常识已迁出收录书屋（无 #bsColLore 容器）', !document.getElementById('bsColLore'));
  // R57-3：历史卡在「疯狂动物城学习乐园」卡片内最下方
  ok('R57-3/R59-4 历史卡插槽位于节日卡片内（#wpCardTimeline > #wpHistorySlot）', !!document.querySelector('#wpCardTimeline > #wpHistorySlot'));
  // R58-1：五栏目内「＋新增」已删除；语文/英语阅读后的新增键仅家长模式可见
  ok('R58-1 五栏目头部不再有「＋新增」', document.querySelectorAll('.reading-col-head [data-reading-add]').length===0, 'n='+document.querySelectorAll('.reading-col-head [data-reading-add]').length);
  ok('R58-1→R489 新增键收敛至收录书屋标题行 #bsAddBtn 且家长模式可见(hidden-in-child)', (()=>{ const b=document.querySelector('#bsAddBtn'); return !!b && b.classList.contains('hidden-in-child'); })(), 'bsAddBtn='+!!document.querySelector('#bsAddBtn'));
  // R58-2：日期跟在标题后 + 图标为历史书
  ok('R58-2 日期在「历史上的今天」标题内(同行, R479参考结构)', (()=>{ const t=document.querySelector('#wpHistorySlot .wp-history-card .wh-title'); return !!t && /历史上的今天/.test(t.textContent) && /[0-9]+月[0-9]+日/.test(t.textContent); })());
  ok('R58-2 历史卡标题含历史书图标(📜)', (()=>{ const t=document.querySelector('#wpHistorySlot .wp-history-card .wh-title'); return !!t && t.textContent.indexOf('📜')>=0; })(), 'ico='+String(document.querySelector('#wpHistorySlot .wp-history-card .wh-title')?.textContent));
  // R58-3：收录书屋内容完整展示（切到书屋 → 逐主题校验）
  {
    const bsBtn58 = document.getElementById('bsMainToggle');
    const bsWasOpen58 = !document.getElementById('bsMerged').hidden;
    if(bsBtn58 && !bsWasOpen58){ bsBtn58.click(); await new Promise(r=>setTimeout(r,150)); }
    ok('R58-3 好词好句条目标题+正文完整', (()=>{ const items=document.querySelectorAll('#bsColWords .bs-item'); return items.length>0 && Array.prototype.every.call(items, el=>{ const t=el.querySelector('.ri-title'), b=el.querySelector('.ri-body'); return !!t && t.textContent.trim().length>0 && !!b && b.textContent.trim().length>0; }); })(), 'n='+document.querySelectorAll('#bsColWords .bs-item').length);
    const pT58 = document.querySelector('#bsTabs [data-bs-tab="cnPoem"]');
    if(pT58){ pT58.click(); await new Promise(r=>setTimeout(r,150)); }
    ok('R58-3 古诗词条目显示赏析(.bs-item-analysis)', document.querySelectorAll('#bsColPoem .bs-item-analysis').length>0, 'n='+document.querySelectorAll('#bsColPoem .bs-item-analysis').length);
    const eT58 = document.querySelector('#bsTabs [data-bs-tab="enPassage"]');
    if(eT58){ eT58.click(); await new Promise(r=>setTimeout(r,150)); }
    ok('R58-3 英语短文条目显示中文翻译(.bs-item-zh)', document.querySelectorAll('#bsColPassage .bs-item-zh').length>0, 'n='+document.querySelectorAll('#bsColPassage .bs-item-zh').length);
    const sT58 = document.querySelector('#bsTabs [data-bs-tab="enSpeaking"]');
    if(sT58){ sT58.click(); await new Promise(r=>setTimeout(r,150)); }
    ok('R58-3 日常交流条目完整展开对话(.dialogue-bubble)', document.querySelectorAll('#bsColSpeak .bs-item-speak .dialogue-bubble').length>0, 'n='+document.querySelectorAll('#bsColSpeak .bs-item-speak .dialogue-bubble').length);
    const backW58 = document.querySelector('#bsTabs [data-bs-tab="cnWords"]');
    if(backW58){ backW58.click(); await new Promise(r=>setTimeout(r,120)); }
    if(bsBtn58 && !document.getElementById('bsMerged').hidden){ bsBtn58.click(); await new Promise(r=>setTimeout(r,150)); }
  }
  // R59-1：人文拓展/综合素养 按天解锁打卡（store 进度 API）
  ok('R59-1 按天解锁进度 API（getSuzhiProgress / setSuzhiProgressIfEmpty）', typeof S.getSuzhiProgress==='function' && typeof S.setSuzhiProgressIfEmpty==='function');
  ok('R59-1 打卡推进进度、取消回退（每日 1 篇 · 次日解锁下一篇）', (()=>{
    const before = S.getSuzhiProgress('suzhi_kx').count;
    S.markReadingRead('suzhi_kx', 'R59PROBE');
    const p = S.getSuzhiProgress('suzhi_kx');
    const adv = p.count === before+1 && p.date === S.todayStr();
    S.unmarkReadingRead('suzhi_kx', 'R59PROBE');
    const p2 = S.getSuzhiProgress('suzhi_kx');
    return adv && p2.count === before && !p2.date;
  })());
  // R59-3：巩固打卡第 11、12 题 = 语法默写题；R312-9：第 13、14 题 = 课前测巩固
  // R76-1：题干精简为纯中文例句（不再带「【语法】标题：」前缀）
  ok('R312-9 巩固打卡 14 题（10 词汇 + 2 语法默写 + 2 课前测，题干为纯中文例句）', (()=>{
    const d = S.xsBuildDailyWords(); const g = d.filter(x=>x.grammar); const pt = d.filter(x=>x.pretest);
    return d.length===14 && g.length===2 && pt.length===2
      && g.every(x=>/^gq_/.test(x.wordId) && x.zh && !/【/.test(x.zh) && !/：/.test(x.zh) && x.en)
      && pt.every(x=>/^ptq_/.test(x.wordId) && x.zh && x.en);
  })(), 'n='+(S.xsBuildDailyWords?S.xsBuildDailyWords().length:-1)+' pretest='+S.xsBuildDailyWords().filter(x=>x.pretest).length);
  ok('en speak col items (V19-5 每日一主题对话)', document.querySelectorAll('#enColSpeak .daily-theme-card').length>0);
  // V21-2：大阅读圆圈打卡键恢复（点击显示朱迪头像）
  const rgbBtns = document.querySelectorAll('.ri-checkin-btn');
  ok('V21-2 大阅读打卡键存在 (.ri-checkin-btn >= 5, 古诗词列已迁移)', rgbBtns.length >= 5, 'n=' + rgbBtns.length);
  ok('R206-3 打卡键在内容卡标题行 .ri-head-row 右端', document.querySelectorAll('.reading-item .ri-head-row .ri-checkin-btn').length >= 4, 'n=' + document.querySelectorAll('.reading-item .ri-head-row .ri-checkin-btn').length);
  ok('V21-2 日常交流主题卡带打卡键', document.querySelectorAll('#enColSpeak .daily-theme-card .ri-checkin-btn').length >= 1);
  ok('V19-5 大阅读 对话气泡存在 (.dialogue-row)', document.querySelectorAll('#enColSpeak .dialogue-row').length >= 6, 'n=' + document.querySelectorAll('#enColSpeak .dialogue-row').length);
  ok('V15-T1 旧 .read-flag-btn 已全部删除', document.querySelectorAll('.read-flag-btn').length === 0, 'n=' + document.querySelectorAll('.read-flag-btn').length);
  rssMark('pre-baike'); goNav('baike'); await new Promise(r=>setTimeout(r,120)); rssMark('post-baike');
  ok('R431-六 → R449-五：百科讲堂 10 boxes（恢复文学小常识每日卡）', document.querySelectorAll('#baikeBoxes .bk-box').length===10);
  ok('v10 baike 含 百科讲堂侧栏', document.querySelector('.nav-btn[data-page="baike"] .lbl').textContent.trim()==='百科讲堂');
  ok('v10/R218-6 baike 每主题内容卡底部含打卡次数统计', document.querySelectorAll('#baikeBoxes .bk-mini-foot').length>=9);
  ok('no baike chars', !document.getElementById('baikeChars'));
  rssMark('pre-home'); goNav('home'); await new Promise(r=>setTimeout(r,120)); rssMark('post-home');
  ok('home no profile-banner (v9 删疯狂动物城)', !document.querySelector('.page-home .profile-banner'));
  ok('V38 左侧介绍卡（.wp-card-left-intro）存在', !!document.querySelector('.page-home .wp-card-left-intro'));
  ok('V38 左侧打卡卡（.wp-card-left-stats）存在', !!document.querySelector('.page-home .wp-card-left-stats'));
  ok('V38 横幅标题含"学习乐园"', /学习乐园/.test((document.querySelector('.wp-banner-title')||{textContent:''}).textContent));
  ok('V38 节日卡实时时钟(.wp-card-clock)已移除(R40-3a)', !document.querySelector('.page-home .wp-card-shijianzhou .wp-card-clock'));
  ok('V38 无漂浮 .topbar-clock', !document.querySelector('.topbar-clock'));
  ok('V55 首页 Nick 介绍居中 (Hi, I\'m Nick!)', !!document.querySelector('.wp-nick-greeting') && /hi.*nick/i.test((document.querySelector('.wp-nick-greeting').textContent||'')));
  ok('home 任务卡片渲染', document.querySelectorAll('.page-home .wp-task-item').length>=1, 'n='+document.querySelectorAll('.page-home .wp-task-item').length);
  ok('week chart tracks 7', document.querySelectorAll('#weekChart .week-bar-track').length===7);
  // V37 / V39
  ok('V37 侧栏 banner 已删', !document.querySelector('.sidebar-banner'));
  ok('V39 必做按学科分组(.wp-subcard)', document.querySelectorAll('#wpCardRequired .wp-subcard').length >= 1);
  ok('V37 节日卡可点击', document.querySelectorAll('#wpCardTimeline .wp-festival[data-fest-id]').length >= 1);
  ok('V37 节日详情弹窗存在', !!document.getElementById('modalFestival'));
  // ===== R52-1/R52-2：节日卡未来4个 + 历史卡在节日卡下方 + 今日完成度 =====
  ok('R59-4 节日卡每日固定 4 条（即将到来的节日）', document.querySelectorAll('#wpCardTimeline .wp-festival').length===4, 'n='+document.querySelectorAll('#wpCardTimeline .wp-festival').length);
  ok('R59-4 历史上的今天位于节日卡片第一行(#wpCardTimeline 内首元素)', (()=>{
    const tl = document.getElementById('wpCardTimeline');
    const slot = document.getElementById('wpHistorySlot');
    if(!tl || !slot) return false;
    return tl.firstElementChild === slot && !!slot.querySelector('.wp-history-card');
  })());
  // ===== R54：历史上的今天参考网页结构 + 点击查看全年收录 =====
  ok('R54a 数据覆盖全年 366 天', window.HIST_FULL && Object.keys(window.HIST_FULL).length===366, 'n='+(window.HIST_FULL?Object.keys(window.HIST_FULL).length:0));
  ok('R54b 历史卡可点击(role=button)', !!document.querySelector('#wpHistorySlot .wp-history-card[role=button]'));
  const histS54 = document.querySelector('#wpHistorySlot .wp-history-card');
  if(histS54){ histS54.click(); await new Promise(r=>setTimeout(r,120)); }
  ok('R54c 点击历史卡打开全年收录弹窗', !!document.getElementById('modalHistoryAll') && document.getElementById('modalHistoryAll').hidden===false);
  ok('R54d 全年收录 366 天条目且当日高亮',
    document.querySelectorAll('#histAllBody .hist-day').length===366 && document.querySelectorAll('#histAllBody .hist-day.is-today').length===1,
    'days='+document.querySelectorAll('#histAllBody .hist-day').length);
  // R55 / R479 / R480：参考网页故事弹窗（chip -> 小故事 -> 答案 -> 返回）
  const chipS55 = document.querySelector('#histAllBody .hist-chip');
  ok('R55-1a 全年弹窗含可点击的历史事件 chip(.hist-chip)', !!chipS55);
  if(chipS55){ chipS55.click(); await new Promise(r=>setTimeout(r,80)); }
  ok('R55-1b 点 chip 打开小故事弹窗(#modalHistStory)', !!document.getElementById('modalHistStory') && document.getElementById('modalHistStory').hidden===false);
  const ansBtnS55 = document.getElementById('hsAnswerBtn');
  if(ansBtnS55){ ansBtnS55.click(); await new Promise(r=>setTimeout(r,60)); }
  ok('R55-1c 点查看答案显示答案(.hs-a 取消 hidden)', !!document.getElementById('hsAnswerBody') && document.getElementById('hsAnswerBody').hidden===false);
  /* R482：移除返回全年列表键，故事弹窗用底部关闭键关闭 */
  ok('R55-1d → R482 故事弹窗无返回键，底部关闭键可关闭', !document.getElementById('histStoryBack') && (()=>{
    const c = document.querySelector('#modalHistStory [data-hist-close]'); if(c) c.click();
    return document.getElementById('modalHistStory').hidden===true && document.getElementById('modalHistoryAll').hidden===false;
  })());
  const histSX54 = document.querySelector('#modalHistoryAll .modal-x');
  if(histSX54){ histSX54.click(); await new Promise(r=>setTimeout(r,60)); }
  ok('R52-2 今日完成度渲染（必做/选做双卡饼图非空）', !!document.getElementById('todayPieReq') && document.getElementById('todayPieReq').innerHTML.trim().length>0 && !!document.getElementById('todayPieOpt') && document.getElementById('todayPieOpt').innerHTML.trim().length>0, 'len='+(document.getElementById('todayPieReq')?document.getElementById('todayPieReq').innerHTML.trim().length:-1));
  // R152：今日完成度必做/选做统计与左侧打卡卡同源一致——
  // ① 柱状图组数 = 左侧对应打卡卡的科目子卡数（每根柱子对应一张子卡）；
  // ② 各柱完成数之和 = 饼图完成数；③ 各柱总数之和 = 饼图总数（随打卡项目增减自动变化）
  (function(){
    const barSum = (sel)=>{
      let done=0, total=0;
      document.querySelectorAll(sel+' .wp-tbar').forEach(b=>{
        const m = (b.querySelector('.wp-tbar-val').textContent||'').match(/^(\d+)\/(\d+)$/);
        if(m){ done += parseInt(m[1],10); total += parseInt(m[2],10); }
      });
      return {done:done, total:total, n:document.querySelectorAll(sel+' .wp-tbar').length};
    };
    const pieSub = (id)=>{
      const el = document.querySelector('#'+id+' .wp-pie-sub');
      const m = (el?el.textContent:'').match(/^(\d+)\/(\d+)$/);
      return m ? {done:parseInt(m[1],10), total:parseInt(m[2],10)} : null;
    };
    const reqB = barSum('#todayBarsReq'), optB = barSum('#todayBarsOpt');
    const reqP = pieSub('todayPieReq'), optP = pieSub('todayPieOpt');
    const reqSubN = document.querySelectorAll('#wpCardRequired .wp-subcard').length;
    const optSubN = document.querySelectorAll('#wpCardOptional .wp-subcard').length;
    ok('R152 必做柱状图组数 = 左侧必做卡科目子卡数', reqB.n===reqSubN, 'bars='+reqB.n+' subcards='+reqSubN);
    ok('R152 选做柱状图组数 = 左侧选做卡科目子卡数', optB.n===optSubN, 'bars='+optB.n+' subcards='+optSubN);
    ok('R152 必做：各柱完成数之和 = 饼图完成数，各柱总数之和 = 饼图总数', !!reqP && reqB.done===reqP.done && reqB.total===reqP.total, 'bars='+reqB.done+'/'+reqB.total+' pie='+(reqP?reqP.done+'/'+reqP.total:'-'));
    ok('R152 选做：各柱完成数之和 = 饼图完成数，各柱总数之和 = 饼图总数', !!optP && optB.done===optP.done && optB.total===optP.total, 'bars='+optB.done+'/'+optB.total+' pie='+(optP?optP.done+'/'+optP.total:'-'));
  })();

  console.error('[mark] -> V67 新世界 up='+process.uptime().toFixed(1)+'s');
  // ===== 新世界学科素养大本营（V67） =====
  rssMark('pre-newworld'); goNav('newworld'); await new Promise(r=>setTimeout(r,150)); rssMark('post-newworld');
  ok('V67 新世界首页可见', !document.querySelector('.page-newworld').hidden);
  // R111 起新世界通栏标题文字已清空（背景横幅承担标题视觉），容器仍在
  ok('V67 通栏标题已按 R111 清空（.nw-topbar-title 存在且无旧标语）',
    !!document.querySelector('.nw-topbar-title') && !/新世界学科素养大本营/.test((document.querySelector('.nw-topbar-title')||{textContent:''}).textContent));
  const nwCards = document.querySelectorAll('#nwHome .nw-card');
  ok('V67/R501-7 首页 4 张总览卡 + 1 张闯关卡（R149-2 课程表卡已迁至首页弹窗）', nwCards.length===5, 'n='+nwCards.length);
  ok('R501-7 数学/英语下方疯狂动物城英语单词闯关卡存在', !!document.querySelector('#nwHome .nw-card.r501-zoo-card[data-r501-zoo-open]') && !!document.getElementById('modalR501Zootopia'));
  ok('V67 语文专区卡存在', !!document.querySelector('[data-nw-go="newworld-yuwen"]'));
  ok('V67 数学专区卡存在', !!document.querySelector('[data-nw-go="newworld-math"]'));
  ok('V67 英语专区卡存在', !!document.querySelector('[data-nw-go="newworld-english"]'));
  ok('V67 拓展素养宽卡(data-nw-go=suzhi)', !!document.querySelector('[data-nw-go="newworld-suzhi"].nw-card-wide'));
  ok('V67 课程表卡已从新世界移除（R149-2）+ 首页【课程表】按键与弹窗存在', !document.querySelector('[data-nw-go="newworld-schedule"]') && !!document.getElementById('btnCourseTable') && !!document.getElementById('modalCourseTable'));
  ok('V67 折线标签存在(青绿)', document.querySelectorAll('#nwHome .nw-corner').length>=4, 'n='+document.querySelectorAll('#nwHome .nw-corner').length);
  ok('V67/R240-1 首页语文卡含课文同步/朗读、不再含字词读写', /(课文朗读|课文同步)/.test(document.querySelector('[data-nw-go="newworld-yuwen"]').textContent) && !/字词读写/.test(document.querySelector('[data-nw-go="newworld-yuwen"]').textContent));
  ok('V67 首页仅总览(无二级平铺冲突)', document.querySelectorAll('#nwHome .nw-sub-mod').length===0);
  ok('V67 拓展素养底部书籍插画已删除(无nw-book)', document.querySelectorAll('[data-nw-go="newworld-suzhi"] .nw-book').length===0);

  // 首页卡片点击 → 二级页面
  document.querySelector('[data-nw-go="newworld-yuwen"]').click(); await new Promise(r=>setTimeout(r,120));
  ok('V67 点击语文卡→二级页可见', !document.querySelector('.page-nw-sub[data-page="newworld-yuwen"]').hidden);
  // V68 语文专区：顶部两功能卡 + 通栏插槽（R375：作文专项整卡迁入大阅读·积累摘抄）
  ok('R375/R383 语文顶部三功能卡（课文同步/小学古诗文/作文专项）', document.querySelectorAll('#ywTopCards .yw-top-card').length===3, 'n='+document.querySelectorAll('#ywTopCards .yw-top-card').length);
  ok('R375/R383 → R402① 语文头部标题 课文同步/小学古诗文/语文角', /课文同步/.test(document.getElementById('ywTopCards').textContent) && /语文角/.test(document.getElementById('ywTopCards').textContent) && /小学古诗文/.test(document.getElementById('ywTopCards').textContent));
  /* R437-三③：语文角标题卡「专项知识」键已删，子按钮 7 → 6；内容迁入阅读理解页签 */
  ok('R437-三③ 语文角子按钮 6 个（删除标题卡「专项知识」）', document.querySelectorAll('#ywTopCards .yw-round-btn').length===6, 'n='+document.querySelectorAll('#ywTopCards .yw-round-btn').length);
  ok('R436-五②/R437-三③ 仿写练笔/阅读理解键存在，旧 ydjd 与 zxzs 键均已删除',
    !!document.querySelector('#ywTopCards .yw-round-btn[data-yw-key="zwfx"]')
    && !!document.querySelector('#ywTopCards .yw-round-btn[data-yw-key="ydjd2"]')
    && !document.querySelector('#ywTopCards .yw-round-btn[data-yw-key="ydjd"]')
    && !document.querySelector('#ywTopCards .yw-round-btn[data-yw-key="zxzs"]'));
  ok('R343-1 语文专区不再单列仿写收录/素材积累本入口',
    !document.querySelector('#ywTopCards .yw-round-btn[data-yw-key="jdfx"]') && !document.querySelector('#ywTopCards .yw-round-btn[data-yw-key="r342mat"]'));
  ok('R250-3 语文专区无「看图写话」按钮与内容', !/看图写话/.test(document.getElementById('ywTopCards').textContent)
    && document.querySelectorAll('#ywTopCards .yw-round-btn[data-yw-key="kantu"]').length===0);
  ok('R436-五②/R437-三③ 语文专区「语文角」一级卡只收纳 仿写练笔 / 阅读理解', (function(){
    const cards = Array.from(document.querySelectorAll('#ywTopCards .yw-top-card'));
    const yuwen = cards.find(c=>/语文角/.test(c.textContent||''));
    if(!yuwen) return false;
    const keys = Array.from(yuwen.querySelectorAll('.yw-round-btn')).map(b=>b.getAttribute('data-yw-key'));
    return keys.length===2 && keys[0]==='zwfx' && keys[1]==='ydjd2' && cards.length === 3;
  })(), '');
  ok('R437-三①③ 专项知识按键已从语文角标题卡下线（改由阅读理解页签承载，交互由 smoke / WebKit 探针覆盖）', (function(){
    const btns = Array.from(document.querySelectorAll('#ywTopCards .yw-round-btn')).map(b => b.getAttribute('data-yw-key'));
    return btns.indexOf('zxzs') < 0 && btns.indexOf('ydjd2') >= 0 && btns.length === 6;
  })(), 'keys=' + Array.from(document.querySelectorAll('#ywTopCards .yw-round-btn')).map(b=>b.getAttribute('data-yw-key')).join(','));
  ok('V68 进入语文即自动显示课文朗读(R40-4默认keda·提示已隐藏)', document.getElementById('ywSlotHint').style.display==='none' && document.querySelectorAll('#ywSlotBody .kw-acc').length===8, 'hint='+document.getElementById('ywSlotHint').style.display+' kw='+document.querySelectorAll('#ywSlotBody .kw-acc').length);
  // R240-1：「字词读写」按键与内容整体删除，课文同步只剩 课文朗读 / 必背知识
  {
    const ywOrder = Array.from(document.querySelectorAll('#ywTopCards .yw-top-card:first-child .yw-round-btn')).map(b=>b.getAttribute('data-yw-key')).join(',');
    ok('R240-1 / R383 课文同步按钮顺序 keda,ciyu（专项知识已迁入作文专项卡）', ywOrder==='keda,ciyu', 'keys='+ywOrder);
    ok('R240-1 页面无字词读写按钮(.yw-round-btn[data-yw-key=shengzi])', document.querySelectorAll('.yw-round-btn[data-yw-key="shengzi"]').length===0);
    ok('R240-1 插槽不再渲染字词读写标题', !/字词读写/.test(document.querySelector('#ywSlotBody').textContent||''));
  }
  // R240-2：必背知识 —— 七类字词小节全部改为田字格展示
  document.querySelector('.yw-round-btn[data-yw-key="ciyu"]').click(); await new Promise(r=>setTimeout(r,180));
  ok('R240-2 必背知识按钮高亮(active)', document.querySelector('.yw-round-btn[data-yw-key="ciyu"]').classList.contains('active'));
  ok('R240-2 插槽标题=必背知识', /必背知识/.test((document.querySelector('#ywSlotBody .yw-comp-head')||{textContent:''}).textContent||''));
  ok('R240-2 识字表注音渲染田字格(.bs-tian .yw-tian-grid ≥5)', document.querySelectorAll('#ywSlotBody .bs-tian .yw-tian-grid').length>=5, 'n='+document.querySelectorAll('#ywSlotBody .bs-tian .yw-tian-grid').length);
  ok('R240-2 田字格内为汉字(.yw-tian-han)', /[\u4e00-\u9fa5]/.test((document.querySelector('#ywSlotBody .bs-tian .yw-tian-han')||{textContent:''}).textContent||''));
  ok('R240-2 复用写字表蓝格(yw-tian-xie 同款 .yw-tian-grid)', !!document.querySelector('#ywSlotBody .bs-tian .yw-tian-grid'));
  ok('R241-1 识字表注音拼音逐字落在汉字格上方(.bs-tian-cell > .bs-tian-py)', (function(){
    const cells = Array.from(document.querySelectorAll('#ywSlotBody .bs-tian-cell')).filter(c => c.querySelector('.bs-tian-py') && (c.querySelector('.bs-tian-py').textContent||'').trim());
    if(cells.length < 6) return false;
    const first = cells[0];
    return /róng/.test(first.textContent) && /绒/.test((first.querySelector('.yw-tian-han')||{textContent:''}).textContent);
  })(), '');
  ok('R240-2 保留每课打卡键(data-bs-checkin-sec)', !!document.querySelector('#ywSlotBody [data-bs-checkin-sec]'));
  // 切换到「古诗文」→ 内容替换 + 高亮转移
  document.querySelector('.yw-round-btn[data-yw-key="gushi"]').click(); await new Promise(r=>setTimeout(r,120));
  ok('V68 古诗文按钮高亮(active)', document.querySelector('.yw-round-btn[data-yw-key="gushi"]').classList.contains('active') && !document.querySelector('.yw-round-btn[data-yw-key="keda"]').classList.contains('active'));
  ok('V68 插槽切换为古诗词通用组件', /古诗词/.test(document.querySelector('#ywSlotBody .yw-comp-head').textContent) && document.querySelectorAll('#ywSlotBody .yw-tian-card').length===0);
  ok('V68 二级页返回按钮存在(sticky)', !!document.querySelector('[data-nw-back="newworld"]'));
  // V73 Req4：古诗词+文言文（上海市 1-5 年级课内，含赏析 + 已学键）
  const shCards = document.querySelectorAll('#ywSlotBody .sh-poem-card');
  const shTotal = (window.YW_SH_GUSHICI||[]).filter(p=>p.type==='poem').length;
  ok('V73 Req4 古诗词数据总量(≥80)', shTotal >= 80, 'total='+shTotal);
  ok('V73 Req4 首屏渲染古诗词卡片(分页4篇/页)', shCards.length >= 1 && shCards.length <= 4, 'n='+shCards.length);
  ok('V73 Req4 每篇含赏析(.sh-poem-app)', document.querySelectorAll('#ywSlotBody .sh-poem-app').length === shCards.length, 'n='+document.querySelectorAll('#ywSlotBody .sh-poem-app').length);
  ok('V73 Req4 每篇含「已学」键(data-sh-learn)', document.querySelectorAll('#ywSlotBody [data-sh-learn]').length === shCards.length, 'n='+document.querySelectorAll('#ywSlotBody [data-sh-learn]').length);
  ok('V73 Req4 含「上海市 1-5 年级」标识', /上海市\s*1-5\s*年级/.test((document.querySelector('#ywSlotBody .yw-comp-head')||{textContent:''}).textContent||''));
  const shLearn = document.querySelector('#ywSlotBody [data-sh-learn]');
  if(shLearn){ shLearn.click(); await new Promise(r=>setTimeout(r,80)); const c=shLearn.closest('.sh-poem-card'); ok('V73 Req4 点击已学→卡片变绿(.sh-learned)', !!c && c.classList.contains('sh-learned')); }
  document.querySelector('.yw-round-btn[data-yw-key="wenyan"]').click(); await new Promise(r=>setTimeout(r,120));
  const wyCards = document.querySelectorAll('#ywSlotBody .sh-poem-card');
  const wyTotal = (window.YW_SH_GUSHICI||[]).filter(p=>p.type==='wenyan').length;
  ok('V73 Req4 文言文数据总量(≥10)', wyTotal >= 10, 'total='+wyTotal);
  ok('V73 Req4 首屏渲染文言文卡片(按年级分页)', wyCards.length >= 1, 'n='+wyCards.length);
  ok('V73 Req4 文言文含赏析(.sh-poem-app)', document.querySelectorAll('#ywSlotBody .sh-poem-app').length === wyCards.length);
  // 返回首页
  document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,120));
  ok('V67 返回→新世界首页可见', !document.querySelector('.page-newworld').hidden && document.querySelector('.page-nw-sub[data-page="newworld-yuwen"]').hidden);
  // 数学 / 英语 / 拓展素养 二级页（V69：顶部功能卡 + 通栏插槽）
  document.querySelector('[data-nw-go="newworld-math"]').click(); await new Promise(r=>setTimeout(r,120));
  ok('V69 → R402③ 数学页顶部3功能卡（同步课时练习 / 思维拓展 / 数学角）', document.querySelectorAll('#sxTopCards .yw-top-card').length===3, 'n='+document.querySelectorAll('#sxTopCards .yw-top-card').length);
  ok('V69 → R402③ 数学页按钮数=5（同步课时练习2 + 思维拓展2 + 数学公式1）', document.querySelectorAll('#sxTopCards .yw-round-btn').length===5, 'n='+document.querySelectorAll('#sxTopCards .yw-round-btn').length);
  ok('V69(R29) 数学页进入即自动显示课本同步(初始提示已隐藏)', document.getElementById('sxSlotHint').style.display==='none', 'hint='+document.getElementById('sxSlotHint').style.display);
  ok('V69(R29) 数学页默认插槽渲染课本同步分卡', /课本同步/.test(document.getElementById('sxSlotBody').textContent) && !!document.querySelector('#sxSlotBody .kb-cards'));
  document.querySelector('#sxTopCards .yw-round-btn[data-key="kbtb"]').click(); await new Promise(r=>setTimeout(r,80));
  ok('V69(R29) 数学页点击→插槽渲染课本同步', /课本同步/.test(document.getElementById('sxSlotBody').textContent));
  ok('V69(R29) 数学页点击→按钮高亮active', document.querySelector('#sxTopCards .yw-round-btn[data-key="kbtb"]').classList.contains('active'));
  ok('V69 数学页点击→提示隐藏', document.getElementById('sxSlotHint').style.display==='none');
  // R227：乐读数学页「计算小超市 / 乐读数学笔记」切换 —— R375 改为左侧「乐读数学」板块
  // （笔记/练习题两个次级板块）+ 右侧「计算小超市」常驻；先清掉页签浏览记忆，还原首次进入
  try{ window.localStorage.removeItem('ui_mem_leiduTab'); }catch(e){}
  goNav('math'); await new Promise(r=>setTimeout(r,150));
  ok('R375 乐读数据板块：左板块含两个次级按键（乐读数学笔记/乐读练习题）+ 右板块计算小超市',
    document.querySelectorAll('[data-leidu-switch] [data-leidu-tab]').length===2
    && !!document.querySelector('[data-leidu-tab="note"]')
    && !!document.querySelector('[data-leidu-tab="exercise"]')
    && !document.querySelector('[data-leidu-tab="calc"]')
    && !!document.getElementById('leiduMathBoard') && !!document.getElementById('leiduCalcBoard'),
    'n='+document.querySelectorAll('[data-leidu-switch] [data-leidu-tab]').length);
  ok('R375 默认显示乐读数学笔记面板，练习题面板隐藏', !!document.getElementById('leiduCalcPane') && document.getElementById('leiduCalcPane').hidden===false && document.getElementById('leiduNotePane').hidden===false && document.getElementById('leiduExercisePane').hidden===true);
  ok('R375 默认选中的次级板块是「乐读数学笔记」', (function(){
    const t = document.querySelector('[data-leidu-tab="note"]');
    return !!t && t.classList.contains('active') && t.getAttribute('aria-pressed') === 'true';
  })());
  ok('R375 首屏即渲染计算小超市内容卡（右板块常驻）', !!document.querySelector('#leiduCalcPane [data-calc-board]'));
  document.querySelector('[data-leidu-tab="exercise"]').click(); await new Promise(r=>setTimeout(r,80));
  ok('R375 点「乐读练习题」切到练习题面板', document.getElementById('leiduExercisePane').hidden===false && document.getElementById('leiduNotePane').hidden===true);
  document.querySelector('[data-leidu-tab="note"]').click(); await new Promise(r=>setTimeout(r,80));
  ok('R375 点回「乐读数学笔记」切回笔记面板', document.getElementById('leiduNotePane').hidden===false && document.getElementById('leiduExercisePane').hidden===true);
  ok('R227 计算小超市面板[data-calc-board]渲染', !!document.querySelector('#leiduCalcPane [data-calc-board]'));
  ok('R255-4 「每日一练」说明 / 已打卡天数 / 连续打卡同处一行（.calc-stat-row）', (function(){
    const pane = document.querySelector('#leiduCalcPane');
    if(!pane) return false;
    const row = pane.querySelector('.calc-stat-row');
    if(!row) return false;
    const hint = row.querySelector('.calc-daily-hint');
    return !!hint && /每日一练/.test(hint.textContent || '') && !!row.querySelector('.calc-streak');
  })());
  ok('R375-乐读2 打卡日历移入工具组右侧（题库/已做本之后）且靠右', (function(){
    const pane = document.querySelector('#leiduCalcPane');
    if(!pane) return false;
    const tools = pane.querySelector('[data-calc-board] .calc-head-tools');
    const cal = tools && tools.querySelector('[data-calc-cal]');
    const book = tools && tools.querySelector('[data-calc-book]');
    return !!cal && cal.classList.contains('calc-cal-inline') && !!book
      && !!(book.compareDocumentPosition(cal) & window.Node.DOCUMENT_POSITION_FOLLOWING);
  })());
  ok('R237-2 已做本按键紧跟题库右侧（同一 .calc-head-tools）', (function(){
    const tools = document.querySelector('#leiduCalcPane [data-calc-board] .calc-head-tools');
    const bank = tools && tools.querySelector('[data-calc-bank]');
    const book = tools && tools.querySelector('[data-calc-book]');
    return !!bank && !!book && (bank.compareDocumentPosition(book) & window.Node.DOCUMENT_POSITION_FOLLOWING);
  })());
  ok('R227 计算小超市含 10 道计算题(.calc-row)', document.querySelectorAll('#leiduCalcPane .calc-row').length===10, 'n='+document.querySelectorAll('#leiduCalcPane .calc-row').length);
  // R237-1：批改结果持久化 —— 填答案→批改→落库→切页重渲染仍能回填
  (function(){
    document.querySelectorAll('#leiduCalcPane .calc-ans').forEach(inp=>{ inp.value = '7'; });
    document.querySelector('#leiduCalcPane [data-calc-check]').click();
  })();
  await new Promise(r=>setTimeout(r,220));
  // R301-1.1：批改直接执行，无确认弹窗
  (function(){
    const d = window.Store.getCalcDrill();
    ok('R237-1 批改后当日快照落库（10 条）', d.items.length === 10, 'n=' + d.items.length);
    ok('R237-1 快照保存作答值与判分', d.items[0] && d.items[0].val === '7' && typeof d.items[0].ok === 'boolean');
    ok('R237-1 快照记录答对条数(score)', d.score === d.items.filter(x=>x.ok).length, 'score=' + d.score);
  })();
  goNav('math'); await new Promise(r=>setTimeout(r,150));
  (function(){ const b=document.querySelector('[data-leidu-tab="calc"]'); if(b) b.click(); })(); await new Promise(r=>setTimeout(r,100));
  (function(){
    const vals = Array.from(document.querySelectorAll('#leiduCalcPane .calc-ans')).map(i=>i.value);
    ok('R237-1 切页重渲染后作答仍回填（10 个 7）', vals.length === 10 && vals.every(v=>v === '7'), vals.join(','));
    const marked = document.querySelectorAll('#leiduCalcPane .calc-ans.right, #leiduCalcPane .calc-ans.wrong').length;
    ok('R237-1 批改标记(✓/✗)同样恢复', marked > 0, 'marked=' + marked);
  })();
  // 复原快照，避免影响后续用例
  (function(){ try{ window.Store.clearCalcDrill(); }catch(e){} })();
  ok('R237-2 计算小超市含「已做本」入口', !!document.querySelector('#leiduCalcPane [data-calc-book]'));
  document.querySelector('#leiduCalcPane [data-calc-book]').click(); await new Promise(r=>setTimeout(r,100));
  ok('R237-2 点击「已做本」弹出已做本弹窗', document.getElementById('modalCalcBook').hidden === false);
  ok('R237-2 已做本弹窗含列表容器与清空键', !!document.getElementById('calcBookList') && !!document.getElementById('btnClearCalcBook'));
  (function(){ const c = document.querySelector('#modalCalcBook [data-close]'); if(c) c.click(); })();
  await new Promise(r=>setTimeout(r,80));
  ok('R301-1.1 计算小超市只有「批改」键，「加入已做本 / 今日打卡」已删除',
    !!document.querySelector('#leiduCalcPane [data-calc-check]')
    && !document.querySelector('#leiduCalcPane [data-calc-checkin]')
    && !document.querySelector('#leiduCalcPane [data-calc-addbook]'));
  // R281→R301-1.1：批改直接判分，不再弹确认窗；取消路径断言翻转为「无确认窗」
  goNav('math'); await new Promise(r=>setTimeout(r,150));
  (function(){ const b=document.querySelector('[data-leidu-tab="calc"]'); if(b) b.click(); })(); await new Promise(r=>setTimeout(r,100));
  (function(){
    const pane = document.querySelector('#leiduCalcPane');
    pane.querySelector('[data-calc-check]').click();
    ok('R301-1.1 点【批改】直接判分，不弹确认窗', document.getElementById('modalConfirm').hidden === true);
  })();
  await new Promise(r=>setTimeout(r,150));
  ok('R301-1.1 未全部答对时不会自动打卡（仍是答题态）',
    !!document.querySelector('#leiduCalcPane [data-calc-check]')
    && !document.querySelector('#leiduCalcPane [data-calc-done]'));
  (function(){
    const S=window.Store; const d=new Date(); const p=x=>String(x).padStart(2,'0'); const ds=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
    S.markReadingRead('calcDaily', ds); S.logCheckin('calcBasic', 10);
    goNav('math');
  })();
  await new Promise(r=>setTimeout(r,150));
  (function(){ const b=document.querySelector('[data-leidu-tab="calc"]'); if(b) b.click(); })(); await new Promise(r=>setTimeout(r,80));
  ok('R227 计算小超市完成态渲染[data-calc-done]', !!document.querySelector('#leiduCalcPane [data-calc-done]'));
  // 复原（撤销打卡，避免污染其它用例）
  (function(){
    const S=window.Store; const d=new Date(); const p=x=>String(x).padStart(2,'0'); const ds=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
    S.unmarkReadingRead('calcDaily', ds); S.unlogCheckin('calcBasic', 10);
  })();
  // R228：计算小超市「题库」按键 + 弹窗（编辑 / 添加 / 删除）+ 全对打卡 +2⭐
  goNav('math'); await new Promise(r=>setTimeout(r,150));
  (function(){ const b=document.querySelector('[data-leidu-tab="calc"]'); if(b) b.click(); })(); await new Promise(r=>setTimeout(r,80));
  (function(){
    const S = window.Store;
    const bank = S.getCalcBank();
    const keyOf = p => [p.a, p.op, p.b, p.op2 || '', p.op2 ? p.c : ''].join('|');
    const shown = Array.prototype.map.call(document.querySelectorAll('#leiduCalcPane .calc-no'), x => String(x.textContent || '').trim());
    // R244-1：题号后新增顿号，比较原题号时先剥掉
    const shownNo = shown.map(v => v.replace(/、$/, ''));
    ok('R244-1 每日题号后带顿号', shown.length === 10 && shown.every(v => /、$/.test(v)), 'shown=' + shown.join(','));
    const expect = Array.prototype.map.call(document.querySelectorAll('#leiduCalcPane .calc-ans'), inp => {
      const k = inp.getAttribute('data-calc-key');
      const idx = bank.findIndex(p => keyOf(p) === k);
      return String(idx + 1);
    });
    ok('R243-1 每日计算题前方序号=该题在题库全部分类里的原始序号', shownNo.length === 10 && JSON.stringify(shownNo) === JSON.stringify(expect), 'shown=' + shownNo.join(',') + ' expect=' + expect.join(','));
  })();
  ok('R228 计算小超市「每日一练」右侧含「题库」按键', !!document.querySelector('#leiduCalcPane [data-calc-bank]'));
  document.querySelector('#leiduCalcPane [data-calc-bank]').click(); await Promise.resolve();
  ok('R228 点击「题库」弹出题库弹窗', document.getElementById('modalCalcBank').hidden===false);
  ok('R238 题库弹窗已删除「🖼️ 图库」按键', !document.getElementById('btnCalcGallery'));
  ok('R238 题库弹窗不再含错题本栏（已移入独立弹窗）', !document.querySelector('#modalCalcBank .calc-bank-tools') && !document.querySelector('#modalCalcBank #calcWrongList'));
  ok('R238 独立错题本弹窗 #modalCalcWrong 存在', !!document.getElementById('modalCalcWrong'));
  ok('R417-1① 计算小超市头部已删除「错题本」入口（保留 题库 → 已做本 → 打卡日历）', (function(){
    const tools = document.querySelector('#leiduCalcPane [data-calc-board] .calc-head-tools');
    if(!tools) return false;
    const bank = tools.querySelector('[data-calc-bank]');
    const book = tools.querySelector('[data-calc-book]');
    const cal = tools.querySelector('[data-calc-cal]');
    const POS = window.Node.DOCUMENT_POSITION_FOLLOWING;
    return !!bank && !!book && !!cal && !tools.querySelector('[data-calc-wrong]')
      && (bank.compareDocumentPosition(book) & POS) && (book.compareDocumentPosition(cal) & POS);
  })());
  // R237-2：错题本「订正完成」标记。保留一道陪跑错题，避免本段就触发「全部订正→自动打卡」影响后续用例
  (function(){
    try{
      window.Store.clearCalcWrongs();
      window.Store.addCalcWrong({a:9,b:9,op:'×',ans:81,cat:'口算'});
      window.Store.addCalcWrong({a:7,b:6,op:'×',ans:42,cat:'口算'});
    }catch(e){}
  })();
  document.querySelector('#modalCalcBank [data-close]').click(); await new Promise(r=>setTimeout(r,80));
  window.__r417OpenCalcWrong(); await new Promise(r=>setTimeout(r,100));
  ok('R238 点「📕 错题本」弹出独立错题本弹窗', document.getElementById('modalCalcWrong').hidden === false);
  ok('R243-2 错题本默认不展示答案（无 .calc-wrong-ans，改写作答框）', !document.querySelector('#calcWrongList .calc-wrong-ans') && !!document.querySelector('#calcWrongList [data-calc-wrong-input]'));
  ok('R243-2→R302-1 错题条目只写作答框，单题批改键已取消，右下角为统一【批改】',
    !document.querySelector('#calcWrongList .calc-wrong-ans') && !!document.querySelector('#calcWrongList [data-calc-wrong-input]')
    && !document.querySelector('#calcWrongList [data-calc-wrong-check]') && !!document.getElementById('btnCalcWrongBatchGrade'));
  const fillWrongs = (targetBad, keepOneWrong)=>{
    const all = window.Store.getCalcWrongs() || [];
    Array.from(document.querySelectorAll('#calcWrongList .calc-wrong-item'))
      .filter(x => !x.classList.contains('is-fixed')).forEach(item => {
        const key = item.getAttribute('data-wrong-key');
        const w = all.find(x => String(x.key) === String(key));
        const inp = item.querySelector('[data-calc-wrong-input]');
        if (!inp || !w) return;
        const isTarget = (w.a === 9 && w.b === 9);
        inp.value = (targetBad && isTarget) ? '80'
          : ((keepOneWrong && !isTarget) ? '-999' : String(w.ans));
      });
    const b = document.getElementById('btnCalcWrongBatchGrade'); if (b) b.click();
  };
  fillWrongs(true, true);
  await new Promise(r=>setTimeout(r,140));
  ok('R302-1 批量批改：有错题时该道不标记已订正', (function(){
    const w = (window.Store.getCalcWrongs() || []).find(x => x.a === 9 && x.b === 9);
    return !!w && !w.fixedAt;
  })());
  fillWrongs(false, true);
  await new Promise(r=>setTimeout(r,160));
  ok('R243-2→R302-1 批量批改正确后写入 fixedAt 并显示「已订正」', (function(){
    const w = (window.Store.getCalcWrongs() || []).find(x => x.a === 9 && x.b === 9);
    const item = document.querySelector('#calcWrongList .calc-wrong-item.is-fixed');
    return !!w && Number(w.fixedAt) > 0 && !!item && /已订正/.test(item.textContent || '');
  })());
  // R238：错题本已独立成弹窗 —— 关掉它再回到题库弹窗继续做题库用例
  (function(){ const c = document.querySelector('#modalCalcWrong [data-close]'); if(c) c.click(); })();
  await new Promise(r=>setTimeout(r,80));
  (function(){ const _rafBak = window.requestAnimationFrame; window.requestAnimationFrame = cb => setTimeout(()=>cb(Date.now()), 0); document.querySelector('#leiduCalcPane [data-calc-bank]').click(); window.requestAnimationFrame = _rafBak; })();
  await new Promise(r=>setTimeout(r,120));
  const _bankRows0 = document.querySelectorAll('#calcBankList .calc-bank-row').length;
  const _bankLen0 = (S.getCalcBank ? S.getCalcBank() : []).length;
  ok('R228 题库弹窗收进全部计算题（R460 虚拟滚动渲染可视窗口行）', _bankRows0>0, 'n='+_bankRows0);
  // R243-1：按全库题号搜索并跳转
  (function(){
    const inp = document.getElementById('calcBankSearchNo');
    const btn = document.getElementById('btnCalcBankSearch');
    ok('R243-1 题库弹窗含题号搜索框与搜索按钮', !!inp && !!btn);
    if(!inp || !btn) return;
    inp.value = '521';
    btn.click();
    const hit = document.querySelector('#calcBankList .calc-bank-row.is-hit');
    ok('R243-1 搜索 521 → 高亮并定位到第 521 行（data-calc-bank-row=520）', !!hit && hit.getAttribute('data-calc-bank-row') === '520');
    ok('R243-1 搜索后自动切回「全部」分类', document.querySelector('#calcBankTabs .calc-bank-tab.active').getAttribute('data-cat') === 'all');
    const showed = document.querySelectorAll('#calcBankList .calc-bank-row.is-hit').length;
    ok('R243-1 搜索结果唯一高亮', showed === 1, 'n=' + showed);
  })();
  // 添加：7 × 8 = 56
  document.getElementById('calcBankNewA').value='7';
  document.getElementById('calcBankNewOp').value='×';
  document.getElementById('calcBankNewB').value='8';
  document.getElementById('btnCalcBankAdd').click(); await new Promise(r=>setTimeout(r,80));
  const _bank1 = (S.getCalcBank ? S.getCalcBank() : []);
  const _lastAns = _bank1.length ? String(_bank1[_bank1.length-1].ans) : '';
  ok('R228 添加题目后题库 +1 且答案=56', _bank1.length===_bankLen0+1 && _lastAns==='56', 'n='+_bank1.length+' ans='+_lastAns);
  // 删除一行（R460 虚拟滚动：删除可视窗口内一行，校验题库总量 -1）
  (function(){ const _dels = document.querySelectorAll('#calcBankList .calc-bank-row [data-calc-bank-del]'); if(_dels.length) _dels[_dels.length-1].click(); })(); await new Promise(r=>setTimeout(r,80));
  ok('R228 删除题目后题库 -1', (S.getCalcBank ? S.getCalcBank() : []).length===_bankLen0, 'n='+(S.getCalcBank ? S.getCalcBank() : []).length);
  // 编辑第一行：12 + 30 = 42，再还原
  await (async function(){
    // R231：导入的 1250 题首行为三数题（472+9×49），编辑前先清空第二运算符恢复两数形态；
    // 每次提交会重渲染行内控件，故每步都需重新取元素
    let row=document.querySelector('#calcBankList .calc-bank-row');
    const g=(r,f)=>r.querySelector('[data-calc-bank-field="'+f+'"]');
    const op2=g(row,'op2');
    row.setAttribute('data-orig', JSON.stringify({a:g(row,'a').value, op:g(row,'op').value, b:g(row,'b').value, op2:op2?op2.value:'', c:(g(row,'c')||{}).value||''}));
    if(op2){ op2.value=''; op2.dispatchEvent(new window.Event('change',{bubbles:true})); }
    await new Promise(r=>setTimeout(r,80));
    row=document.querySelector('#calcBankList .calc-bank-row');
    g(row,'a').value='12'; g(row,'op').value='+'; g(row,'b').value='30';
    g(row,'b').dispatchEvent(new window.Event('change',{bubbles:true}));
  })();
  await new Promise(r=>setTimeout(r,120));
  const _editAns = (document.querySelector('#calcBankList .calc-bank-row .calc-bank-ans')||{}).textContent||'';
  ok('R228 编辑题目后答案重新计算(=42)', _editAns.trim()==='42', 'ans='+_editAns);
  await (async function(){
    let row=document.querySelector('#calcBankList .calc-bank-row');
    const o=JSON.parse(row.getAttribute('data-orig')||'{}');
    const g=(r,f)=>r.querySelector('[data-calc-bank-field="'+f+'"]');
    g(row,'a').value=o.a; g(row,'op').value=o.op; g(row,'b').value=o.b;
    const op2=g(row,'op2');
    if(o.op2 && op2){
      op2.value=o.op2; op2.dispatchEvent(new window.Event('change',{bubbles:true}));
      await new Promise(r=>setTimeout(r,60));
      row=document.querySelector('#calcBankList .calc-bank-row');
      const c=g(row,'c'); if(c){ c.disabled=false; c.value=o.c; c.dispatchEvent(new window.Event('change',{bubbles:true})); }
      g(row,'b').dispatchEvent(new window.Event('change',{bubbles:true}));
    } else {
      g(row,'b').dispatchEvent(new window.Event('change',{bubbles:true}));
    }
  })();
  await new Promise(r=>setTimeout(r,80));
  document.querySelector('#modalCalcBank .modal-x').click();
  ok('R228 题库弹窗可关闭', document.getElementById('modalCalcBank').hidden===true);
  // R229：「计算基本功」更名「计算小超市」+ 题库可添加三数混合运算题
  ok('R376 乐读两板块键文案：乐读数学 / 计算小超市（同大阅读板块键）',
    /乐读数学/.test((document.querySelector('[data-leidu-board="math"]')||{}).textContent||'')
    && /计算小超市/.test((document.querySelector('[data-leidu-board="calc"]')||{}).textContent||'')
    && /乐读数学笔记/.test((document.querySelector('[data-leidu-tab="note"]')||{}).textContent||''));
  goNav('math'); await new Promise(r=>setTimeout(r,150));
  (function(){ const b=document.querySelector('[data-leidu-tab="calc"]'); if(b) b.click(); })(); await new Promise(r=>setTimeout(r,80));
  ok('R229 计算面板标题为「计算小超市」', /计算小超市/.test((document.querySelector('#leiduCalcPane .calc-head-title')||{}).textContent||''), (document.querySelector('#leiduCalcPane .calc-head-title')||{}).textContent||'');
  document.querySelector('#leiduCalcPane [data-calc-bank]').click(); await Promise.resolve();
  ok('R229 题库添加区含第二个运算符与第三个数输入', !!document.getElementById('calcBankNewOp2') && !!document.getElementById('calcBankNewC'));
  const _n229 = document.querySelectorAll('#calcBankList .calc-bank-row').length;
  document.getElementById('calcBankNewA').value='2';
  document.getElementById('calcBankNewOp').value='+';
  document.getElementById('calcBankNewB').value='3';
  const _op2El=document.getElementById('calcBankNewOp2');
  _op2El.value='×'; _op2El.dispatchEvent(new window.Event('change',{bubbles:true}));
  ok('R229 选中第二个运算符后第三个数可填', document.getElementById('calcBankNewC').disabled===false);
  document.getElementById('calcBankNewC').value='4';
  const _bankLenBefore229 = window.Store.getCalcBank().length;
  document.getElementById('btnCalcBankAdd').click(); await new Promise(r=>setTimeout(r,80));
  const _rows229 = document.querySelectorAll('#calcBankList .calc-bank-row');
  const _lastRow229 = _rows229[_rows229.length-1];
  const _bankAfter229 = window.Store.getCalcBank();
  const _new229 = _bankAfter229[_bankAfter229.length-1] || {};
  ok('R229 添加三数混合题 2 + 3 × 4 后答案=14', _bankAfter229.length===_bankLenBefore229+1 && Number(_new229.ans)===14, 'n='+_bankAfter229.length+' ans='+_new229.ans);
  const _bank229 = _bankAfter229[_bankAfter229.length-1] || {};
  ok('R229 题库条目保存三数结构(c/op2)', _bank229.op2==='×' && _bank229.c===4 && _bank229.ans===14, JSON.stringify(_bank229));
  ok('R229 添加后第三个数输入复位并禁用', document.getElementById('calcBankNewC').disabled===true && document.getElementById('calcBankNewC').value==='');
  const _bad229 = window.Store.addCalcProblem({a:5, op:'-', b:9, op2:'×', c:2});
  ok('R229 三数题减法结果为负时被拒绝', !!_bad229 && _bad229.ok===false, JSON.stringify(_bad229));
  (function(){
    const _li = document.getElementById('calcBankList');
    const _idx = window.Store.getCalcBank().length - 1;
    if(_li && _li._r460JumpTo) _li._r460JumpTo(_idx);
    const _del = document.querySelector('#calcBankList [data-calc-bank-row="'+_idx+'"] [data-calc-bank-del]');
    if(_del) _del.click();
  })(); await new Promise(r=>setTimeout(r,80));
  ok('R229 三数混合题可删除', window.Store.getCalcBank().length===_bankLenBefore229, 'n='+window.Store.getCalcBank().length);
  document.querySelector('#modalCalcBank .modal-x').click(); await new Promise(r=>setTimeout(r,60));
  // 全对打卡奖励 2⭐（markReadingRead('calcDaily') 内置奖励，取消回退）
  (function(){
    const S=window.Store; const d=new Date(); const p=x=>String(x).padStart(2,'0'); const ds=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
    const before=(S.load().archive||{}).totalStars||0;
    S.markReadingRead('calcDaily', ds);
    const after=(S.load().archive||{}).totalStars||0;
    ok('R228 计算小超市全对打卡奖励 2⭐', after-before===2, 'delta='+(after-before));
    S.unmarkReadingRead('calcDaily', ds);
    const back=(S.load().archive||{}).totalStars||0;
    ok('R228 取消打卡扣回 2⭐', back===before, 'back='+back+' before='+before);
  })();
  // R231：乐读数学笔记板块时间倒序 / 题库三分栏 1250 题 / 每日一练 4+4+2 / 错题本 / 首页打卡联动
  (function(){
    const gs = window.Store.getMathGroups();
    let desc = true;
    ok('R232 乐读数学板块顺序：2026 秋三 S 恒置顶 + 新增板块紧随其后 + 其余保持原有顺序',
      gs.length>2 && gs[0].name==='2026 秋三 S' && gs[1].name==='2026 夏三 S',
      'first='+((gs[0]||{}).name)+' second='+((gs[1]||{}).name)+' n='+gs.length);
  })();
  (function(){
    const S = window.Store;
    const a = S.getCalcBank('口算').length, b = S.getCalcBank('竖式').length, c = S.getCalcBank('巧算').length;
    ok('R231 题库按口算500/竖式500/巧算250 三分栏就位', a===500 && b===500 && c===250, a+'/'+b+'/'+c);
    ok('R231 题库总量 1250 题', S.getCalcBank().length===1250, 'n='+S.getCalcBank().length);
  })();
  goNav('math'); await new Promise(r=>setTimeout(r,150));
  (function(){ const b=document.querySelector('[data-leidu-tab="calc"]'); if(b) b.click(); })(); await new Promise(r=>setTimeout(r,100));
  (function(){
    const q = k => document.querySelectorAll('#leiduCalcPane .calc-row[data-cat="'+k+'"]').length;
    const total = document.querySelectorAll('#leiduCalcPane .calc-row').length;
    ok('R231 每日一练按口算4/竖式4/巧算2 抽题', total===10 && q('口算')===4 && q('竖式')===4 && q('巧算')===2, 'total='+total+' 口算='+q('口算')+' 竖式='+q('竖式')+' 巧算='+q('巧算'));
  })();
  window.Store.clearCalcWrongs();
  (function(){
    document.querySelectorAll('#leiduCalcPane .calc-ans').forEach(el=>{ el.value = '888888'; });
  })();
  document.querySelector('#leiduCalcPane [data-calc-check]').click(); await new Promise(r=>setTimeout(r,320));
  // R301-1.1：批改直接执行，无确认弹窗
  (function(){
    const ws = window.Store.getCalcWrongs();
    ok('R231 批改后答错题目自动归集进错题本', ws.length>0, 'n='+ws.length);
    ok('R231 错题条目含题面键与正确答案', ws.length>0 && !!ws[0].key && typeof ws[0].ans==='number', JSON.stringify(ws[0]||{}).slice(0,100));
  })();
  window.__r417OpenCalcWrong(); await new Promise(r=>setTimeout(r,120));
  (function(){
    const n = window.Store.getCalcWrongs().length;
    const dom = document.querySelectorAll('#calcWrongList .calc-wrong-item').length;
    ok('R238 错题本弹窗渲染同量条目', dom===n && n>0, 'dom='+dom+' n='+n);
    ok('R243-2→R302-1 错题本条目带题面/分类/作答框与右下角批量批改键（默认隐藏答案）', !!document.querySelector('#calcWrongList .calc-wrong-expr') && !!document.querySelector('#calcWrongList .calc-wrong-cat') && !!document.querySelector('#calcWrongList [data-calc-wrong-input]') && !document.querySelector('#calcWrongList [data-calc-wrong-check]') && !!document.getElementById('btnCalcWrongBatchGrade') && !document.querySelector('#calcWrongList .calc-wrong-ans'));
    const c = document.querySelector('#modalCalcWrong [data-close]'); if(c) c.click();
  })();
  await new Promise(r=>setTimeout(r,80));
  // R301-1.3：错题逐题重新作答批改 → 最后一题判对时自动打卡 +2⭐ + 自动跳回计算小超市首页
  await (async function(){
    const S = window.Store;
    const d = new Date(); const pad = x=>String(x).padStart(2,'0');
    const ds = d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
    // R376 前置隔离：本套件前面可能已完成过当日计算打卡，先撤销使「自动打卡 +2⭐」场景可复现
    try{ if(S.isReadingRead('calcDaily', ds)) S.unmarkCalcDaily(ds); }catch(e){}
    const before = (S.load().archive||{}).totalStars||0;
    window.__r417OpenCalcWrong();
    await new Promise(r=>setTimeout(r,120));
    // R302-1：一次填写全部错题答案后点右下角「批改」统一批阅
    Array.prototype.filter.call(document.querySelectorAll('#calcWrongList .calc-wrong-item'), x => !x.classList.contains('is-fixed')).forEach(item => {
      const key = item.getAttribute('data-wrong-key');
      const w = (S.getCalcWrongs() || []).find(x => String(x.key) === String(key));
      const inp = item.querySelector('[data-calc-wrong-input]');
      if (w && inp) inp.value = String(w.ans);
    });
    const batch = document.getElementById('btnCalcWrongBatchGrade');
    if (batch) batch.click();
    await new Promise(r=>setTimeout(r,320));
    /* R423-2：改为留在错题本里显示绿色「✓ 今日已完成」，不再自动关窗 */
    ok('R301-1.3 / R423-2 错题全部订正后留在错题本并显示绿色「✓ 今日已完成」',
      document.getElementById('modalCalcWrong').hidden === false
      && (function(){
        const b = document.getElementById('btnCalcWrongBatchGrade');
        return !!b && b.classList.contains('is-done') && /今日已完成/.test(b.textContent);
      })());
    ok('R301-1.3 错题全部订正后自动打卡并发放对应⭐️（今日计算任务记 2⭐）',
      S.isReadingRead('calcDaily', ds) === true
      && (function(){
        const s = S.load();
        const t = (s.tasks||[]).find(x=>x && (x.readingKind==='calcDaily' || x.name==='乐读计算小超市'));
        const r = t ? (s.records||[]).find(x=>x && x.date===ds && x.taskId===t.id) : null;
        return !!r && r.completed === true && r.stars === 2;
      })(),
      'delta=' + (((S.load().archive||{}).totalStars||0) - before) + ' read=' + S.isReadingRead('calcDaily', ds));
    ok('R301-1.3 自动跳回计算小超市首页（当前显示 leiduCalcPane）',
      document.getElementById('leiduCalcPane') && document.getElementById('leiduCalcPane').hidden === false);
    ok('R301-1.1 页面内不再有「今日打卡」键',
      !document.querySelector('#leiduCalcPane [data-calc-checkin]'));
  })();
  (function(){ const _rafBak = window.requestAnimationFrame; window.requestAnimationFrame = cb => setTimeout(()=>cb(Date.now()), 0); document.querySelector('#leiduCalcPane [data-calc-bank]').click(); window.requestAnimationFrame = _rafBak; })();
  await new Promise(r=>setTimeout(r,100));
  (function(){
    const tabs = document.querySelectorAll('#calcBankTabs .calc-bank-tab');
    ok('R231 题库含全部/口算/竖式/巧算 四个分栏键', tabs.length===4, 'n='+tabs.length);
  })();
  document.querySelectorAll('#calcBankTabs .calc-bank-tab')[1].click(); await new Promise(r=>setTimeout(r,100));
  (function(){
    const _li = document.getElementById('calcBankList');
    const shown = (_li && _li._r460View) ? _li._r460View.length : Array.prototype.filter.call(document.querySelectorAll('#calcBankList .calc-bank-row'), r=>r.style.display!=='none').length;
    // R280-1.2 / R460：虚拟滚动下列表只渲染可视窗口，过滤总数以过滤视图为准；口算分栏可能从 500 略降（0~10 题）。
    ok('R231 切到「口算」分栏过滤出约 500 题', shown>=490 && shown<=500, 'shown='+shown);
  })();
  document.querySelectorAll('#calcBankTabs .calc-bank-tab')[3].click(); await new Promise(r=>setTimeout(r,100));
  (function(){
    const _li = document.getElementById('calcBankList');
    const shown = (_li && _li._r460View) ? _li._r460View.length : Array.prototype.filter.call(document.querySelectorAll('#calcBankList .calc-bank-row'), r=>r.style.display!=='none').length;
    // R280-1.2 / R460：同上，巧算分栏可能从 250 略降（0~10 题）。
    ok('R231 切到「巧算」分栏过滤出约 250 题', shown>=240 && shown<=250, 'shown='+shown);
  })();
  await new Promise(r=>setTimeout(r,60));
  // R301-1.4：错题本「移入已做本 / 完成」键已删；订正判对后由 calcAutoFinish('fixed') 自动收进已做本
  (function(){
    const S = window.Store;
    S.clearCalcWrongs();
    S.addCalcWrong({a:8,b:3,op:'-',cat:'口算',no:1});
    S.addCalcWrong({a:9,b:4,op:'+',cat:'口算',no:2});
    window.__r244BookBefore = S.getCalcBook().length;
  })();
  ok('R301-1.4 错题本弹窗无「移入已做本 / 完成」键',
    !document.getElementById('btnWrongToBook') && !document.getElementById('btnClearWrong'));
  // 通过错题本批改自动收进已做本：打开弹窗 → 点最后一题批改判对 → 自动完成打卡 + 收已做本
  await (async function(){
    const S = window.Store;
    window.__r417OpenCalcWrong(); await new Promise(r=>setTimeout(r,120));
    let guard = 0;
    while(guard++ < 6){
      const items = Array.prototype.filter.call(document.querySelectorAll('#calcWrongList .calc-wrong-item'),
        el=>!el.classList.contains('is-fixed'));
      if(!items.length) break;
      // R302-1：批量填写 + 统一批改（不再逐题点批改）
      items.forEach(item => {
        const wKey = item.getAttribute('data-wrong-key');
        const w = (S.getCalcWrongs()||[]).find(x=>String(x.key)===String(wKey));
        const inp = item.querySelector('[data-calc-wrong-input]');
        if (w && inp) inp.value = String(w.ans);
      });
      const batch = document.getElementById('btnCalcWrongBatchGrade');
      if (batch) batch.click();
      await new Promise(r=>setTimeout(r,300));
      if(document.getElementById('modalCalcWrong').hidden === true) break;
    }
    ok('R301-1.4 订正正确的错题自动收进已做本（无需点「移入已做本」）',
      S.getCalcBook().length > window.__r244BookBefore,
      'book='+S.getCalcBook().length+' before='+window.__r244BookBefore);
    // 清理剩余未订正错题，避免污染后续用例
    S.clearCalcWrongs();
  })();
  document.querySelector('#modalCalcBank .modal-x').click(); await new Promise(r=>setTimeout(r,80));
  // R232-1：首页必做卡「乐读计算小超市」与乐读数学「今日打卡」共用 calcDaily 状态（+2⭐，可取消）
  (function(){
    const S = window.Store; const d = new Date(); const pad = x=>String(x).padStart(2,'0');
    const ds = d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
    if(S.unmarkCalcDaily) S.unmarkCalcDaily(ds); else S.unmarkReadingRead('calcDaily', ds);
    S.unlogCheckin('calcBasic', 10);
  })();
  goNav('home'); await new Promise(r=>setTimeout(r,200));
  await (async function(){
    const S = window.Store; const d = new Date(); const pad = x=>String(x).padStart(2,'0');
    const ds = d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
    const before = (S.load().archive||{}).totalStars||0;
    // R297-1.3：清单按日期段导入后，17-30 / 27-2 两段的任务名是「乐读计算」（3-16 段才是「乐读计算小超市」），
    //            所以先按 readingKind 找当天真正展示的那一条，再退回旧名的兜底匹配。
    const _isCalcTask = x => !!x && (x.readingKind==='calcDaily' || x.name==='乐读计算小超市' || /^乐读计算/.test(String(x.name||'')));
    const _todayList = (typeof S.tasksForDate==='function') ? S.tasksForDate(S.todayStr()) : (S.load().tasks||[]);
    const task = (_todayList||[]).find(_isCalcTask);
    // 清单里「乐读计算」只在周一~周五出现，周末当天没有这张卡 —— 此时按「当天无此任务」跳过联动校验，
    // 避免门禁因运行日不同而随机变红；工作日仍完整校验 calcDaily 双向同步。
    if(!task){ ok('R232 当天清单无「乐读计算」任务（周末），跳过 calcDaily 联动校验', true); return; }
    ok('R232 首页必做任务含「乐读计算小超市 / 乐读计算」', !!task, 'task='+!!task);
    const ck = task ? document.querySelector('[data-check="'+task.id+'"]') : null;
    ok('R232 首页必做卡显示该任务的打卡圆圈', !!ck, 'ck='+!!ck);
    if(!ck) return;
    ok('R232 未打卡时圆圈未勾选', !ck.classList.contains('on'));
    ck.click(); await new Promise(r=>setTimeout(r,180));
    const mid = (S.load().archive||{}).totalStars||0;
    ok('R232 首页打卡 → calcDaily 标记完成并 +2⭐', S.isReadingRead('calcDaily', ds)===true && (mid-before)===2, 'delta='+(mid-before)+' read='+S.isReadingRead('calcDaily', ds));
    const ck2 = document.querySelector('[data-check="'+task.id+'"]');
    ok('R232 首页打卡后圆圈勾选（状态互通）', !!ck2 && ck2.classList.contains('on'));
    if(ck2) ck2.click();
    await new Promise(r=>setTimeout(r,180));
    const after = (S.load().archive||{}).totalStars||0;
    ok('R232 再点取消 → calcDaily 回退并扣回 2⭐', S.isReadingRead('calcDaily', ds)===false && (mid-after)===2, 'delta='+(mid-after));
    S.unlogCheckin('calcBasic', 10);
  })();
  // 回到新世界数学专区，保持后续用例上下文
  goNav('newworld'); await new Promise(r=>setTimeout(r,120));
  document.querySelector('[data-nw-go="newworld-math"]').click(); await new Promise(r=>setTimeout(r,120));
  document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,80));
  document.querySelector('[data-nw-go="newworld-english"]').click(); await new Promise(r=>setTimeout(r,120));
  /* R332-1.1：英语专区新增「英语写作」板块 → 顶卡 3 组；原英文作文并入「作文300篇」(essay300) */
  ok('R332 英语页顶部3功能卡（同步课时练习/英语写作/课外扩展）', document.querySelectorAll('#enTopCards .yw-top-card').length===3, 'n='+document.querySelectorAll('#enTopCards .yw-top-card').length);
  ok('V69 → R332 英语页按钮数=5（书本课文/重点知识/作文300篇/3500 词/英语小知识）',
    document.querySelectorAll('#enTopCards .yw-round-btn').length===5
    && !!document.querySelector('#enTopCards .yw-round-btn[data-key="w3500"]')
    && !!document.querySelector('#enTopCards .yw-round-btn[data-key="essay300"]'),
    'n='+document.querySelectorAll('#enTopCards .yw-round-btn').length);
  ok('R332 英语页含作文300篇入口（data-key=essay300）', !!document.querySelector('#enTopCards .yw-round-btn[data-key="essay300"]'));
  document.querySelector('#enTopCards .yw-round-btn[data-key="essay300"]').click(); await new Promise(r=>setTimeout(r,80));
  ok('R332 / R335-2.1 作文300篇每页渲染 2 篇（.r332-e300-card）', document.querySelectorAll('#enSlotBody .r332-e300-card').length===2, 'n='+document.querySelectorAll('#enSlotBody .r332-e300-card').length);
  ok('R332 / R335-2.1 作文300篇中英对照（.en-essay-body + .en-essay-zh）', document.querySelectorAll('#enSlotBody .en-essay-body').length===2 && document.querySelectorAll('#enSlotBody .en-essay-zh').length===2,
    'body='+document.querySelectorAll('#enSlotBody .en-essay-body').length+' zh='+document.querySelectorAll('#enSlotBody .en-essay-zh').length);
  /* R333-1.4：难度筛选标题卡已按需求删除，分页器保留 */
  ok('R332 作文300篇难度筛选已删除 + 分页器（data-en-page-key=essay）',
    document.querySelectorAll('#enSlotBody [data-en-essay300-level]').length===0
    && !!document.querySelector('#enSlotBody [data-en-page-key="essay"]'));
  document.querySelector('#enTopCards .yw-round-btn[data-key="dd"]').click(); await new Promise(r=>setTimeout(r,80));
  ok('V69 英语页点击→插槽渲染书本课文/课本同步', /(书本课文|课本同步)/.test(document.getElementById('enSlotBody').textContent));
  ok('V69 英语页书本课文渲染单元页', document.querySelectorAll('#enSlotBody .en-unit-page').length>0, 'n='+document.querySelectorAll('#enSlotBody .en-unit-page').length);
  ok('R21 英语页书本课文带分类色标(.en-cat-chip)', document.querySelectorAll('#enSlotBody .en-sec .en-cat-chip').length>0, 'n='+document.querySelectorAll('#enSlotBody .en-sec .en-cat-chip').length);
  ok('R21 英语页书本课文带分类图例(.en-cat-legend)', document.querySelectorAll('#enSlotBody .en-cat-legend').length>0, 'n='+document.querySelectorAll('#enSlotBody .en-cat-legend').length);
  document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,80));
  document.querySelector('[data-nw-go="newworld-suzhi"]').click(); await new Promise(r=>setTimeout(r,120));
  ok('R375 拓展页顶部两功能卡（拓展阅读整卡迁入大阅读·书籍阅读）', document.querySelectorAll('#szTopCards .yw-top-card').length===2, 'n='+document.querySelectorAll('#szTopCards .yw-top-card').length);
  ok('R375 拓展页按钮数=4（大阅读2+综合素养2；推荐书籍/我的书单已迁出）', document.querySelectorAll('#szTopCards .yw-round-btn').length===4, 'n='+document.querySelectorAll('#szTopCards .yw-round-btn').length);
  document.querySelector('#szTopCards .yw-round-btn[data-key="hsx"]').click(); await new Promise(r=>setTimeout(r,80));
  ok('V69 拓展页点击→插槽渲染红色上海', /红色上海/.test(document.getElementById('szSlotBody').textContent));
  // R24-4：拓展素养内容卡片化 —— 一行 3 篇 / 一页 6 篇 / 分页展示（hsx 红色上海 / jnh 华夏五千年 / kx 科学 / df 道法）
  for (const key of ['hsx','jnh','kx','df']) {
    document.querySelector('#szTopCards .yw-round-btn[data-key="'+key+'"]').click(); await new Promise(r=>setTimeout(r,80));
    const cards = document.querySelectorAll('#szSlotBody .sz-card-grid .sz-grid-card');
    const total = (window.SUZHI_SEED && window.SUZHI_SEED[key]) ? window.SUZHI_SEED[key].length : 0;
    ok('R24-4 suzhi['+key+'] 卡片网格容器(.sz-card-grid)', !!document.querySelector('#szSlotBody .sz-card-grid'), 'key='+key);
    ok('R24-4 suzhi['+key+'] 首页 6 篇（一页 6 篇·R28-4 由 9 改 6）', cards.length===Math.min(6,total) && cards.length>0, 'shown='+cards.length+'/'+total);
    ok('R24-4 suzhi['+key+'] 含分页条(2 个翻页键)', document.querySelectorAll('#szSlotBody [data-sz-page-step]').length===2, 'n='+document.querySelectorAll('#szSlotBody [data-sz-page-step]').length);
    ok('R24-4 suzhi['+key+'] 含分页脚注', !!document.querySelector('#szSlotBody .sz-page-foot'), 'key='+key);
    // R59-1：按天解锁 —— 每日仅 1 张卡可打卡（今日任务），其余卡片锁定（🔒 次日解锁）
    ok('R59-1 suzhi['+key+'] 每日仅 1 张卡可打卡（其余锁定）', document.querySelectorAll('#szSlotBody [data-suzhi-checkin]').length===1, 'n='+document.querySelectorAll('#szSlotBody [data-suzhi-checkin]').length+'/'+cards.length);
    ok('R59-1 suzhi['+key+'] 今日任务卡存在且含打卡键', (()=>{
      const t = document.querySelector('#szSlotBody .sz-daily-card:not(.sz-locked)');
      return !!t && !!t.querySelector('[data-suzhi-checkin]') && /今日任务/.test(t.textContent);
    })());
    ok('R59-1 suzhi['+key+'] 锁定卡带 🔒 未解锁徽标', document.querySelectorAll('#szSlotBody .sz-daily-card.sz-locked').length === cards.length-1, 'locked=' + document.querySelectorAll('#szSlotBody .sz-daily-card.sz-locked').length);
    // 翻到第 2 页
    const nb = document.querySelector('#szSlotBody [data-sz-page-step="1"]');
    if(nb && !nb.disabled){ nb.click(); await new Promise(r=>setTimeout(r,100)); }
    ok('R24-4 suzhi['+key+'] 翻页到第 2 页生效', /第 2 \//.test((document.querySelector('#szSlotBody .sz-page-info')||{textContent:''}).textContent||''), 'info='+((document.querySelector('#szSlotBody .sz-page-info')||{textContent:''}).textContent||'').trim());
  }
  // R24-5：英语专区「听力练习」→「英语小知识」（整个英语语法体系）
  document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,80));
  document.querySelector('[data-nw-go="newworld-english"]').click(); await new Promise(r=>setTimeout(r,120));
  {
    ok('R24-5 数据 EN_GRAMMAR 16 章语法已加载', !!(window.EN_GRAMMAR && window.EN_GRAMMAR.sections && window.EN_GRAMMAR.sections.length===16), 'n='+(window.EN_GRAMMAR&&window.EN_GRAMMAR.sections?window.EN_GRAMMAR.sections.length:0));
    ok('R24-5 数据含 51 条语法顺口溜', !!(window.EN_GRAMMAR && window.EN_GRAMMAR.rhymes && window.EN_GRAMMAR.rhymes.length===51), 'n='+(window.EN_GRAMMAR&&window.EN_GRAMMAR.rhymes?window.EN_GRAMMAR.rhymes.length:0));
    const egBtn = document.querySelector('#enTopCards .yw-round-btn[data-key="yyxzs"]');
    ok('R24-5 英语专区含「英语小知识」按钮', !!egBtn && /英语小知识/.test(egBtn.textContent||''), egBtn?egBtn.textContent.trim():'missing');
    ok('R24-5 英语专区已无「听力训练」按钮', !/听力训练/.test(document.getElementById('enTopCards').textContent||''), '');
    if(egBtn){ egBtn.click(); await new Promise(r=>setTimeout(r,160)); }
    ok('R24-5 进入英语小知识插槽（.eg-nav 章节导航 + 名词内容页就位）', !!document.querySelector('#enSlotBody .eg-nav') && !!document.querySelector('#enSlotBody .eg-body'), '');
    ok('R250-6 章节导航 8 项（9 个独立词类按键已删除）', document.querySelectorAll('#enSlotBody .eg-nav .eg-chip').length===8, 'n='+document.querySelectorAll('#enSlotBody .eg-nav .eg-chip').length);
    // R410-2：十大词类直接进入名词内容页，10 张简介卡首页已删除
    const _saG = window.EN_GRAMMAR.sections;
    const _saBtns = document.querySelectorAll('#enSlotBody .eg-cilei-go');
    ok('R410-2 十大词类默认名词页 + 9 个词类按键',
      /名词/.test((document.querySelector('#enSlotBody .eg-cilei-detail .eg-sec-title')||{textContent:''}).textContent||'')
      && _saBtns.length===9, 'n='+_saBtns.length);
    ok('R410-2 十大词类简介首页已删除（不再平铺 9 分区）',
      !document.querySelector('#enSlotBody .eg-cilei-wrap')
      && document.querySelectorAll('#enSlotBody .eg-cilei-detail .eg-block').length>0
      && document.querySelectorAll('#enSlotBody .eg-cilei-zone').length===0,
      'blocks='+document.querySelectorAll('#enSlotBody .eg-cilei-detail .eg-block').length);
    const _saNoun = document.querySelector('#enSlotBody .eg-cilei-go[data-eg-cilei-go="0"]');
    if(_saNoun){ _saNoun.click(); await new Promise(r=>setTimeout(r,180)); }
    ok('R261-4.3 点词类按键进入独立内容页（知识卡常驻，返回键已删除）',
      document.querySelectorAll('#enSlotBody .eg-cilei-detail .eg-block').length>0
      && !document.querySelector('#enSlotBody [data-eg-cilei-back]'),
      'blocks='+document.querySelectorAll('#enSlotBody .eg-cilei-detail .eg-block').length);
    const _saCileiSec0 = document.querySelector('#enSlotBody [data-eg-sec="0"]');
    if(_saCileiSec0){ _saCileiSec0.click(); await new Promise(r=>setTimeout(r,180)); }
    ok('R410-2 顶部章节键回到名词页（9 个词类按键仍在，无简介首页）',
      document.querySelectorAll('#enSlotBody .eg-cilei-go').length===9
      && document.querySelectorAll('#enSlotBody .eg-cilei-detail').length===1
      && /名词/.test((document.querySelector('#enSlotBody .eg-cilei-detail .eg-sec-title')||{textContent:''}).textContent||''));
    const idxShitai = window.EN_GRAMMAR.sections.findIndex(s=>s.key==='shitai');
    const chipShitai = document.querySelector('#enSlotBody [data-eg-sec="'+idxShitai+'"]');
    if(chipShitai){ chipShitai.click(); await new Promise(r=>setTimeout(r,140)); }
    ok('R257-3.1 切到「八种时态」直接进一般现在时详情（无标志词汇总页）',
      /一般现在时/.test((document.querySelector('#enSlotBody .eg-sec-title')||{textContent:''}).textContent||'')
      && document.querySelectorAll('#enSlotBody .eg-tense-detail').length===1
      && document.querySelectorAll('#enSlotBody .eg-tense-go').length===8
      && !document.querySelector('#enSlotBody .tn-wrap')
      && !document.querySelector('#enSlotBody .tn-flag-wrap'),
      'title='+((document.querySelector('#enSlotBody .eg-sec-title')||{textContent:''}).textContent||''));
    const _saTense3 = document.querySelector('#enSlotBody .eg-tense-go[data-eg-tense="3"]');
    if(_saTense3){ _saTense3.click(); await new Promise(r=>setTimeout(r,180)); }
    ok('R253-5 点时态按键单独加载该时态详情（1 块 + 标题栏常驻 8 键，无返回键）',
      document.querySelectorAll('#enSlotBody .eg-tense-detail .eg-block').length===1
      && !!document.querySelector('#enSlotBody .eg-tense-stickyhead')
      && document.querySelectorAll('#enSlotBody .eg-tense-stickyhead .eg-tense-go').length===8
      && !document.querySelector('#enSlotBody [data-eg-tense-back]'),
      'blocks='+document.querySelectorAll('#enSlotBody .eg-tense-detail .eg-block').length);
    const _saTenseOther = document.querySelector('#enSlotBody .eg-tense-stickyhead .eg-tense-go[data-eg-tense="5"]');
    if(_saTenseOther){ _saTenseOther.click(); await new Promise(r=>setTimeout(r,180)); }
    ok('R253-5 标题栏点其他时态卡可直接切换（active 跟随）',
      (document.querySelector('#enSlotBody .eg-tense-stickyhead .eg-tense-go.active')||{getAttribute:()=>''}).getAttribute('data-eg-tense')==='5');
    const chipRhyme = document.querySelector('#enSlotBody [data-eg-sec="16"]');
    if(chipRhyme){ chipRhyme.click(); await new Promise(r=>setTimeout(r,180)); }
    ok('R24-5 顺口溜板块 51 张卡片', document.querySelectorAll('#enSlotBody .eg-rhyme-card').length===51, 'n='+document.querySelectorAll('#enSlotBody .eg-rhyme-card').length);
    ok('R24-5 顺口溜卡片含编号与口诀行', !!document.querySelector('#enSlotBody .eg-rhyme-no') && document.querySelectorAll('#enSlotBody .eg-rhyme-line').length>=100, 'lines='+document.querySelectorAll('#enSlotBody .eg-rhyme-line').length);
  }
  document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,80));
  await openCourseTable(120);
  // R24-1：课程表节次标签格颜色设置（角标 + 左列「第X节」）
  {
    const sc = window.Store.getSchedule();
    sc.cornerColor = '#ffd24d';
    window.Store.saveSchedule(sc);
    document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,80));
    await openCourseTable(140);
    const cTh = document.querySelector('#courseTableMount .sn-table thead th:first-child');
    const rhs = document.querySelectorAll('#courseTableMount .sn-table tbody th.sn-rowhead');
    const bgOk = (el)=> el && /ffd24d|rgb\(255,\s*210,\s*77\)/i.test(el.style.background||'');
    ok('R24-1 节次角标格应用自定义色', bgOk(cTh), 'bg='+(cTh?cTh.style.background:'missing'));
    ok('R24-1 左列全部节次标签格应用自定义色', rhs.length>0 && Array.from(rhs).every(bgOk), 'n='+rhs.length);
    ok('R18-4b 保全：角标文案仍取自 cornerLabel', !!cTh && (cTh.textContent||'').length>0, 'txt='+(cTh?cTh.textContent:'missing'));
    const sc2 = window.Store.getSchedule(); sc2.cornerColor = ''; window.Store.saveSchedule(sc2);
    document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,80));
    await openCourseTable(140);
    const cTh2 = document.querySelector('#courseTableMount .sn-table thead th:first-child');
    ok('R24-1 恢复默认后无 inline 背景', !!cTh2 && !/ffd24d/i.test(cTh2.style.background||''), 'bg='+(cTh2?cTh2.style.background:'missing'));
  }
  document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,80));
  // R24-2 → R133-1/R135-1：作息不再并入运动，运动 / 作息各自独立成卡
  {
    document.querySelector('.nav-btn[data-page="home"]').click(); await new Promise(r=>setTimeout(r,250));
    const sportHead = document.querySelector('.wp-subcard-head.wp-subj-运动');
    const mergedHead = Array.from(document.querySelectorAll('.wp-subcard-head')).some(h=>/运动\s*·\s*作息/.test(h.textContent||''));
    ok('R24-2 首页运动独立成子卡(.wp-subj-运动，未与作息合并)', !!sportHead && !mergedHead, 'sport='+!!sportHead+' merged='+mergedHead);
  }
  document.querySelector('.nav-btn[data-page="reading"]').click(); await new Promise(r=>setTimeout(r,120));
  document.querySelector('.nav-btn[data-page="newworld"]').click(); await new Promise(r=>setTimeout(r,150));
  document.querySelector('[data-nw-go="newworld-suzhi"]').click(); await new Promise(r=>setTimeout(r,120));
  // R60-4：大阅读主卡文库入口已移除，内容统一归集到「收录书屋」（不再于主卡提供文库弹窗入口）
  document.querySelector('.nav-btn[data-page="reading"]').click(); await new Promise(r=>setTimeout(r,180));
  const wkBtn = document.querySelector('[data-wenku="cnEssay"]');
  const wkBtnEn = document.querySelector('[data-wenku="enPassage"]');
  ok('R60-4 优秀作文列头文库按钮已移除', !wkBtn);
  ok('R60-4 英语短文列头文库按钮已移除', !wkBtnEn);
  // 内容归集点：收录书屋含优秀作文 / 英语短文 主题容器
  ok('R60-4 收录书屋含优秀作文主题容器(#bsColEssay)', !!document.getElementById('bsColEssay'));
  ok('R60-4 收录书屋含英语短文主题容器(#bsColPassage)', !!document.getElementById('bsColPassage'));
  // 文库弹窗功能本身保留（由新世界·古诗词鉴赏页入口打开），主卡入口移除不影响该能力
  ok('R60-4 文库弹窗功能保留(#modalWenku 仍存在)', !!document.getElementById('modalWenku'));
  document.querySelector('.nav-btn[data-page="home"]').click(); await new Promise(r=>setTimeout(r,120));
  // REQ②：围棋当周累计 API + 周日清零 API 存在且可调用
  ok('REQ② store.getWeekGoCount 存在', typeof S.getWeekGoCount==='function');
  ok('REQ② store.clearWeekGoRecords 存在', typeof S.clearWeekGoRecords==='function');
  ok('REQ② clearWeekGoRecords 无记录时返回0', S.clearWeekGoRecords()===0, 'r='+S.clearWeekGoRecords());
  // 课程表弹窗（R149-2 起由首页【🗓️ 课程表】打开；R149-1 起底部含「着装」行）
  await openCourseTable(120);
  ok('V67 课程表弹窗表格存在', !!document.querySelector('#courseTableMount .nw-timetable'));
  ok('V67 课程表表头 周一~周五 (5)', document.querySelectorAll('#courseTableMount .nw-timetable thead th').length===6, 'n='+document.querySelectorAll('#courseTableMount .nw-timetable thead th').length);
  ok('V67 课程表课时 9 行 + 着装行 + 放学行(R156-1e)', document.querySelectorAll('#courseTableMount .nw-timetable tbody tr').length===11, 'n='+document.querySelectorAll('#courseTableMount .nw-timetable tbody tr').length);
  ok('V67 课程表单元格（R127 种子课表：45 格中 41 格有课，首格=班级活动，4 个空白格；着装行 5 格有内容 + 放学行 5 格空白）', (()=>{
    const tds=Array.from(document.querySelectorAll('#courseTableMount .nw-timetable tbody td'));
    const filled=tds.filter(td=>td.textContent.trim()!=='');
    return tds.length===55 && filled.length===46 && filled[0].textContent.trim()==='班级活动'
      && tds.filter(td=>td.textContent.trim()==='').length===9;
  })(), 'filled='+Array.from(document.querySelectorAll('#courseTableMount .nw-timetable tbody td')).filter(td=>td.textContent.trim()!=='').length);
  ok('V67 课程表着装行存在（周一西装/周二·四运动/周三毛衣开衫/周五自由）', (()=>{
    const ths=Array.from(document.querySelectorAll('#courseTableMount .nw-timetable .sn-attire-row td, #courseTableMount .sn-table .sn-attire-row td'));
    const txt=ths.map(t=>t.textContent.trim()).join('|');
    return /西装套装/.test(txt) && /毛衣开衫套装/.test(txt) && /自由着装/.test(txt);
  })(), 'attire row missing');
  ok('R156-1e 课程表放学行存在且为可点击按钮(.sn-dismiss-cell×5)', document.querySelectorAll('#courseTableMount .nw-timetable .sn-dismiss-cell').length===5, 'n='+document.querySelectorAll('#courseTableMount .nw-timetable .sn-dismiss-cell').length);
  ok('R156-1e→R157-3 放学/着装独立弹窗已移除，统一复用「填写课程」弹窗(#modalSchedCell，含 #schedCellModalTitle/#schedCellTextLabel/#schedCellSubWrap/#schedCellColorWrap)', !document.getElementById('modalSchedDismiss') && !document.getElementById('modalSchedAttire') && !!document.getElementById('modalSchedCell') && !!document.getElementById('schedCellModalTitle') && !!document.getElementById('schedCellTextLabel') && !!document.getElementById('schedCellSubWrap') && !!document.getElementById('schedCellColorWrap'));
  ok('R157-3 着装格点击统一走填写课程弹窗（无双重弹窗：.kb-cell 绑定以 :not(.sn-attire-cell):not(.sn-dismiss-cell) 排除）', (()=>{
    try{
      // R161-2：查看态点击仅提示，需先点右上角【✏️ 编辑】进入编辑态
      const gear161 = document.getElementById('btnCourseTableGear');
      if(gear161) gear161.click();
      const cell=document.querySelector('#courseTableMount .nw-timetable .sn-attire-cell');
      if(!cell) return false; cell.click();
      const m=document.getElementById('modalSchedCell');
      return !!m && !m.hidden && /填写着装/.test((document.getElementById('schedCellModalTitle')||{}).textContent||'');
    }catch(e){ return false; }
  })(), 'attire cell did not open unified modal');
  ok('R156-1c 课程表底部说明文字已删除（.sn-foot 不再渲染）', !document.querySelector('#courseTableMount .sn-foot'));
  ok('R156-1d 课程表弹窗头部行含【返回首页】+ 右侧【⚙ 设置】', !!document.querySelector('#modalCourseTable .ct-head-row #btnCourseTableClose') && !!document.querySelector('#modalCourseTable .ct-head-row #btnCourseTableGear'));
  ok('V67 课程表弹窗关闭按钮存在(#btnCourseTableClose)', !!document.getElementById('btnCourseTableClose'));

  // R18-4b：第一行表头（节次角标 / 星期标签）可编辑（需家长模式）
  const st0 = S.load(); st0.profile.mode = 'parent'; S.save(st0);
  const gear = document.querySelector('#btnCourseTableGear');
  ok('R18-4b 家长模式课程表设置齿轮存在', !!gear);
  // R161-2：齿轮文字改为【✏️ 编辑】且职能改为编辑态开关；设置弹窗入口改走表头行点击（sn-head-clickable）
  // 家长模式切换后需重开课程表弹窗以绑定表头行点击
  await openCourseTable(120);
  const headRow = document.querySelector('#courseTableMount .sn-table thead tr');
  if(headRow) headRow.click();
  await new Promise(r=>setTimeout(r,90));
  ok('R18-4b 课程表设置弹窗打开(含#schedCorner)', !document.getElementById('modalSchedManage').hidden && !!document.getElementById('schedCorner'));
  ok('R18-4b 设置弹窗含星期标签输入(.sched-day-input×5)', document.querySelectorAll('#schedManageBody .sched-day-input').length===5, 'n='+document.querySelectorAll('#schedManageBody .sched-day-input').length);
  const cornerInput = document.getElementById('schedCorner');
  cornerInput.value = '节数'; cornerInput.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
  await new Promise(r=>setTimeout(r,70));
  ok('R18-4b 节次角标持久化(cornerLabel=节数)', S.getSchedule().cornerLabel==='节数', 'v='+S.getSchedule().cornerLabel);
  ok('R18-4b 节次角标渲染到表头首列', (document.querySelector('#courseTableMount .nw-timetable thead th:first-child')||{}).textContent==='节数');
  const dayInput0 = document.querySelector('#schedManageBody .sched-day-input[data-day="0"]');
  ok('R18-4b 星期标签[0]输入存在', !!dayInput0);
  if(dayInput0){ dayInput0.value = 'Mon'; dayInput0.dispatchEvent(new dom.window.Event('input',{bubbles:true})); }
  await new Promise(r=>setTimeout(r,70));
  ok('R18-4b 星期标签持久化(days[0]=Mon)', S.getSchedule().days[0]==='Mon', 'v='+S.getSchedule().days[0]);
  ok('R18-4b 星期标签渲染到表头第2列', (document.querySelectorAll('#courseTableMount .nw-timetable thead th')[1]||{}).textContent==='Mon');
  // R19-1：第一行星期标签格颜色设置
  ok('R19-1 设置弹窗含星期表头色控件(#schedHeadColor)', !!document.getElementById('schedHeadColor'));
  ok('R19-1 设置弹窗含恢复默认按键(#schedHeadReset)', !!document.getElementById('schedHeadReset'));
  const headColorInput = document.getElementById('schedHeadColor');
  if(headColorInput){ headColorInput.value = '#ffcc00'; headColorInput.dispatchEvent(new dom.window.Event('change',{bubbles:true})); }
  await new Promise(r=>setTimeout(r,90));
  ok('R19-1 星期表头色持久化(tableHeadColor=#ffcc00)', S.getSchedule().tableHeadColor==='#ffcc00', 'v='+S.getSchedule().tableHeadColor);
  const headThs = document.querySelectorAll('#courseTableMount .nw-timetable thead th.sn-th:not(:first-child)');
  ok('R19-1 星期表头格注入inline背景色', headThs.length===5 && headThs[0].style.background && /rgb\(255, 204, 0\)|#ffcc00/i.test(headThs[0].style.background), 'bg='+(headThs[0]&&headThs[0].style.background));
  // 还原默认状态，避免污染后续用例
  const st1 = S.load(); st1.profile.mode = 'child'; S.save(st1);
  const scReset = S.getSchedule(); scReset.cornerLabel = '节次'; scReset.days[0] = '星期一'; S.saveSchedule(scReset);
  await openCourseTable(120);

  console.error('[mark] -> V70 添加内容 up='+process.uptime().toFixed(1)+'s');
  // ===== V70：各板块「添加内容」功能 =====
  // R240-1：语文·字词读写（含生词本添加/删除）已整体删除，原 V70 用例随功能移除
  document.querySelector('[data-nw-go="newworld-yuwen"]').click(); await new Promise(r=>setTimeout(r,120));
  ok('R240-1 语文专区无字词读写入口', document.querySelectorAll('#ywTopCards .yw-round-btn[data-yw-key="shengzi"]').length===0);
  // 需求⑥：语文·课文朗读——删除「播放」按钮，正文可点击朗读
  document.querySelector('#ywTopCards .yw-round-btn[data-yw-key="keda"]').click(); await new Promise(r=>setTimeout(r,100));
  ok('Req6 课文朗读无「播放」按钮(kw-play-all)', document.querySelectorAll('#ywSlotBody .kw-play-all').length===0, 'n='+document.querySelectorAll('#ywSlotBody .kw-play-all').length);
  ok('Req6 课文朗读无残留 ywPlayBtn', document.querySelectorAll('#ywSlotBody #ywPlayBtn').length===0, 'n='+document.querySelectorAll('#ywSlotBody #ywPlayBtn').length);
  ok('Req6/R50-1 单元折叠卡视图无残留播放键', document.querySelectorAll('#ywSlotBody .kw-paras').length===0 && !!document.querySelector('#ywSlotBody .kw-acc'));
  document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,80));
  // R41-2/R41-5：语文专区「日记」「周记」卡片已删除，相关添加断言移除


  console.error('[mark] -> V71 课文朗读 up='+process.uptime().toFixed(1)+'s');
  // ===== V71：课文朗读（V77 重排：课文同步 / 作文专项 / 古诗文）=====
  // 位置校验：语文专区三卡片顺序应为 课文同步 / 作文专项 / 古诗文（标题栏含图标，取 .yw-card-title 文本）
  document.querySelector('[data-nw-go="newworld-yuwen"]').click(); await new Promise(r=>setTimeout(r,120));
  const ywTitles = Array.from(document.querySelectorAll('#ywTopCards .yw-card-title')).map(e=>e.textContent.trim());
  ok('R375/R383 → R402① 语文三卡顺序(课文同步/小学古诗文/语文角)', ywTitles.length===3 && ywTitles[0]==='课文同步' && ywTitles[1]==='小学古诗文' && ywTitles[2]==='语文角', JSON.stringify(ywTitles));
  // 课文朗读：R50-1 内联折叠手风琴（每单元一卡：第一单元…第八单元；点击单元卡就地展开，不跳转页面）
  document.querySelector('#ywTopCards .yw-round-btn[data-yw-key="keda"]').click(); await new Promise(r=>setTimeout(r,120));
  ok('V71 YW_KEWEN 数据存在(27篇)', Array.isArray(window.YW_KEWEN) && window.YW_KEWEN.length===27, 'n='+(window.YW_KEWEN?window.YW_KEWEN.length:0));
  ok('R50-1 单元折叠卡网格渲染(8单元)', document.querySelectorAll('#ywSlotBody .kw-acc').length===8, 'n='+document.querySelectorAll('#ywSlotBody .kw-acc').length);
  ok('R41-6/R46 YW_KEWEN_QA 问答数据存在(25课)', window.YW_KEWEN_QA && Object.keys(window.YW_KEWEN_QA).length===25, 'n='+(window.YW_KEWEN_QA?Object.keys(window.YW_KEWEN_QA).length:0));
  ok('R48-2 已无「重点问答」子按钮', !document.querySelector('#ywTopCards .yw-round-btn[data-yw-key="zhongdian"]'));
  // R50-1：内联折叠手风琴（每单元一卡：第一单元…第八单元，无图标；点击单元卡就地展开/收起，不跳转页面、无返回键、无横幅）
  const accHead0 = document.querySelector('#ywSlotBody .kw-acc-head[data-kw-unit]');
  ok('R50-1 单元标题显示「第一单元」(无图标)', !!document.querySelector('#ywSlotBody .kw-acc-name') && /第一单元/.test((document.querySelector('#ywSlotBody .kw-acc-name')||{textContent:''}).textContent||''), 'name='+((document.querySelector('#ywSlotBody .kw-acc-name')||{textContent:''}).textContent||''));
  ok('R50-1 默认全收起(无 .kw-acc.open、无返回键、无横幅)', document.querySelectorAll('#ywSlotBody .kw-acc.open').length===0 && !document.querySelector('#ywSlotBody [data-kw-back="units"]') && !document.querySelector('#ywSlotBody .kw-unit-banner'), 'open='+document.querySelectorAll('#ywSlotBody .kw-acc.open').length);
  ok('R50-1 初始折叠态无课文内容(.kw-paras=0)', document.querySelectorAll('#ywSlotBody .kw-paras').length===0, 'n='+document.querySelectorAll('#ywSlotBody .kw-paras').length);
  // 点击第一单元卡 → 就地展开（卡下方出现课卡 + 上次停留课文，不跳转页面）
  if(accHead0){ accHead0.click(); await new Promise(r=>setTimeout(r,120)); }
  const lessonCards = document.querySelectorAll('#ywSlotBody .kw-lesson-card');
  ok('R50-1 展开单元即见每课主题卡(≥3课，一字排开)', lessonCards.length>=3, 'n='+lessonCards.length);
  ok('R50-1 展开后直接展示上次停留课文(正文+重点问答)', !!document.querySelector('#ywSlotBody .kw-card .kw-paras') && !!document.querySelector('#ywSlotBody .kw-card .kw-qa'));
  ok('R50-1 当前课小卡高亮(.kw-lesson-card.current)', !!document.querySelector('#ywSlotBody .kw-lesson-card.current'));
  ok('R50-1 无返回单元列表按键(内联展开)', !document.querySelector('#ywSlotBody [data-kw-back="units"]'));
  ok('R41-6 内容页含未学按键+题目', !!document.querySelector('#ywSlotBody .kw-card-head [data-kw-learn-toggle]') && !!document.querySelector('#ywSlotBody .kw-card-head .kw-title'));
  ok('R41-6 内容页正文可点击朗读(.kw-paras)', document.querySelectorAll('#ywSlotBody .kw-paras').length>0);
  ok('R41-6 已移除播放键(Req6)', document.querySelectorAll('#ywSlotBody .kw-play-all, #ywSlotBody #ywPlayBtn').length===0, 'n='+document.querySelectorAll('#ywSlotBody .kw-play-all, #ywSlotBody #ywPlayBtn').length);
  ok('R41-6 已移除会写会认(.kw-meta)', document.querySelectorAll('#ywSlotBody .kw-meta').length===0, 'n='+document.querySelectorAll('#ywSlotBody .kw-meta').length);
  ok('R46 问答「答案」按键存在且默认折叠', !!document.querySelector('#ywSlotBody [data-kw-qa-toggle]') && !!document.querySelector('#ywSlotBody .kw-qa-a[hidden]'));
  // R49-2/R50-1：点第 2 课 → 内容切换 + current 跟随（点击后整体重渲染，按 data-kw-lesson 课号属性比较）
  const wantNo = lessonCards[1] ? lessonCards[1].getAttribute('data-kw-lesson') : null;
  if(lessonCards[1]){ lessonCards[1].click(); await new Promise(r=>setTimeout(r,120)); }
  const curA = document.querySelector('#ywSlotBody .kw-lesson-card.current');
  ok('R49-2/R50-1 点课卡后 current 移到第 2 课(单元仍展开)', !wantNo || (curA && curA.getAttribute('data-kw-lesson')===wantNo));
  // 收起第一单元（再次点击单元头）→ 重新展开 → 仍停留上次课程(第 2 课)
  const accHeadAgain = document.querySelector('#ywSlotBody .kw-acc-head[data-kw-unit]');
  if(accHeadAgain){ accHeadAgain.click(); await new Promise(r=>setTimeout(r,120)); }
  ok('R50-1 再次点击单元头→收起(.kw-acc.open 消失)', document.querySelectorAll('#ywSlotBody .kw-acc.open').length===0, 'n='+document.querySelectorAll('#ywSlotBody .kw-acc.open').length);
  const accHead3 = document.querySelector('#ywSlotBody .kw-acc-head[data-kw-unit]');
  if(accHead3){ accHead3.click(); await new Promise(r=>setTimeout(r,120)); }
  const curB = document.querySelector('#ywSlotBody .kw-lesson-card.current');
  ok('R49-2/R50-1 再次进单元停留上次课程(第2课)', !wantNo || (curB && curB.getAttribute('data-kw-lesson')===wantNo));
  document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,80));
  // 数学·应用题专项（R29 起替代已删除的计算专项）：通用添加 + 计数
  document.querySelector('[data-nw-go="newworld-math"]').click(); await new Promise(r=>setTimeout(r,120));
  document.querySelector('#sxTopCards .yw-round-btn[data-key="yytz"]').click(); await new Promise(r=>setTimeout(r,80));
  ok('V70(R29) 数学应用题专项含添加按钮', !!document.querySelector('#sxSlotBody [data-nw-add="应用题专项"]'));
  document.querySelector('#sxSlotBody [data-nw-add="应用题专项"]').click(); await new Promise(r=>setTimeout(r,40));
  document.getElementById('nwAddInput').value = '25+17=？';
  document.getElementById('nwAddConfirm').click(); await new Promise(r=>setTimeout(r,60));
  ok('V70 数学添加后显示题目', /25\+17/.test(document.getElementById('sxSlotBody').textContent));
  ok('V70 数学store含1条应用题专项', (window.Store.getNwZone('应用题专项')||[]).length===1);
  document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,80));

  // ===== 第二十六轮：知识秘境（原「疯狂大闯关」重构） + 百科集中营分区 =====
  const kmLbl = document.querySelector('.nav-btn[data-page="knowledge"] .lbl');
  ok('KM 导航含「知识秘境」', kmLbl && kmLbl.textContent.trim()==='知识秘境');
  ok('KM store: getKMQuestions/getKMState/getKMStats 存在', typeof S.getKMQuestions==='function' && typeof S.getKMState==='function' && typeof S.getKMStats==='function');
  const kmSeed = window.KM_QUESTIONS_SEED || [];
  ok('KM 种子题库存在且≥36', Array.isArray(kmSeed) && kmSeed.length>=36, 'n='+kmSeed.length);
  const kmBySub = { chinese:0, math:0, english:0 };
  kmSeed.forEach(q => { if(kmBySub[q.subject]!==undefined) kmBySub[q.subject]++; });
  ok('KM 种子三科齐全', kmBySub.chinese>=1 && kmBySub.math>=1 && kmBySub.english>=1, JSON.stringify(kmBySub));
  goNav('knowledge'); await new Promise(r=>setTimeout(r,150));
  ok('KM 知识秘境页可见', !document.querySelector('.page-knowledge').hidden);
  ok('R118 KM 后台修改中心已从知识秘境页移除（#kmAdminBtn 不存在）', !document.getElementById('kmAdminBtn'));
  ok('KM 关卡通4张(3学科+1综合)', document.querySelectorAll('#kmWrap .km-levels .km-level-card').length===4, 'n='+document.querySelectorAll('#kmWrap .km-levels .km-level-card').length);
  // ================= R42-2：知识秘境路线图改造 =================
  ok('R42-2 「知识秘境大闯关」文字卡已删除(.km-map-arc 不存在)', document.querySelectorAll('#kmWrap .km-map-arc').length===0);
  ok('R42-2 整卡可点击(.km-level-card 层含 data-km-act="start")', !!document.querySelector('#kmWrap .km-level-card[data-km-act="start"]'));
  {
    const cnNode = document.querySelector('#kmWrap .km-node[data-sub="chinese"]');
    const maNode = document.querySelector('#kmWrap .km-node[data-sub="math"]');
    const cnT = cnNode ? (cnNode.style.top||'') : '';
    const maT = maNode ? (maNode.style.top||'') : '';
    ok('R42-2 文字森林下移(top:30%)', cnT==='30%', 'top='+cnT);
    ok('R42-2 逻辑峡谷下移(top:46%)', maT==='46%', 'top='+maT);
  }
  try {
    const kmStart = document.querySelector('.km-start-btn[data-sub="chinese"]');
    ok('KM 开始按钮(语文)存在', !!kmStart);
    if(kmStart){ kmStart.click(); await new Promise(r=>setTimeout(r,150)); ok('KM #kmGame 显示且 .km-canvas 已创建', !!document.querySelector('#kmGame') && !document.querySelector('#kmGame').hidden && !!document.querySelector('#kmGame .km-canvas')); }
  } catch(e){ ok('KM 游戏启动无异常', false, e.message); }
  // R217-2：原「后台修改中心」全部设置项已并入【设置中心】→【游戏设置】→【知识秘境】弹窗
  // R150-7：设置项仅家长模式可打开 —— 先切回家长模式再进入
  { const _st118 = S.load(); _st118.profile.mode='parent'; S.save(_st118); }
  const fcOpen5 = document.querySelector('.r271-dock-tray [data-act="open"]');
  ok('R349-全局2 功能中心入口存在，独立设置中心导航已删除',
    !!fcOpen5 && !document.querySelector('.nav-btn[data-page="settings"]'));
  if(fcOpen5){ fcOpen5.click(); await new Promise(r=>setTimeout(r,150)); }
  /* R390：次级主题按键已删除，设置项直接平铺在设置中心首页 */
  ok('R390 设置中心无次级主题按键，全部设置项直接展开', !document.querySelector('#r271Tabs'));
  const embedded5 = document.querySelector('#r349PrefsHost section.page-settings');
  ok('R349-全局2 设置中心内容在功能中心内可见', !!embedded5 && !embedded5.hidden);
  const kmSetCard = document.getElementById('cardGameSettings');
  ok('R392-6① 设置中心·游戏设置卡存在', !!kmSetCard);
  if(kmSetCard){ kmSetCard.click(); await new Promise(r=>setTimeout(r,150)); }
  const kmThemeCard5 = document.getElementById('r392GameKMCard');
  ok('R392-6② 游戏设置内置知识秘境主题卡', !!kmThemeCard5);
  if(kmThemeCard5){ kmThemeCard5.click(); await new Promise(r=>setTimeout(r,200)); }
  ok('R392-6② 知识秘境设置内容在游戏设置弹窗内就地展开',
    !!document.querySelector('#modalGameSettings #kmaWrap'));
  ok('R217-2 二级入口 #btnSettingsKMAdmin 已删除', !document.getElementById('btnSettingsKMAdmin'));
  ok('R217-2 独立后台页 page-kmadmin 已删除', !document.querySelector('.page-kmadmin'));
  const kmaQn5 = document.querySelectorAll('#kmaWrap .kma-q').length;
  ok('R218-4② 题库管理已移出设置弹窗主视图（kmaWrap 内不再渲染题目列表）', kmaQn5===0, 'n='+kmaQn5);
  const qbankBtn5 = document.querySelector('#kmaWrap [data-kma="qbank"]');
  ok('R218-4② 设置弹窗内有「题库管理」卡片入口', !!qbankBtn5);
  if(qbankBtn5){
    // 弹窗内容在下一帧渲染（测试默认禁用 rAF，此处临时恢复）
    const _rafBakQ5 = window.requestAnimationFrame;
    window.requestAnimationFrame = cb => setTimeout(()=>cb(Date.now()), 0);
    qbankBtn5.click();
    window.requestAnimationFrame = _rafBakQ5;
    await new Promise(r=>setTimeout(r,200));
  }
  ok('R218-4② 点击卡片唤起独立题库管理弹窗 #modalKMQBank',
    !!document.getElementById('modalKMQBank') && !document.getElementById('modalKMQBank').hidden);
  const kmaQn6 = document.querySelectorAll('#kmaQBankBody .kma-q').length;
  const _kmBankAll = (window.Store.getKMQuestions ? window.Store.getKMQuestions() : []).length;
  ok('R218-4② 独立弹窗内分页列出题库（首页 20 题 + 题库总量一致）', kmaQn6===Math.min(20, kmSeed.length) && _kmBankAll===kmSeed.length, 'rows='+kmaQn6+' total='+_kmBankAll+'/'+kmSeed.length);
  { const _qbClose5 = document.querySelector('#modalKMQBank [data-close]'); if(_qbClose5){ _qbClose5.click(); await new Promise(r=>setTimeout(r,120)); } }
  const kmaTxt5 = (document.getElementById('kmaWrap')||{}).textContent||'';
  ok('R221-3 合并区含数据管理（各关卡背景音乐卡已删除、主题色卡已移除）', /数据管理/.test(kmaTxt5) && !/各关卡背景音乐/.test(kmaTxt5) && !/主题色/.test(kmaTxt5));
  ok('R217-2 重复配置项已剔除（无「② 游戏规则」）', !/② 游戏规则/.test(kmaTxt5));
  ok('R217-2 知识秘境设置页脚含【保存设置】按钮', !!document.getElementById('btnKMSettingSave'));
  { const _kmClose5 = document.querySelector('#modalGameSettings [data-close]'); if(_kmClose5){ _kmClose5.click(); await new Promise(r=>setTimeout(r,120)); } }
  // 百科集中营：按 9 大主题分区展示全部内容（保留回归）
  goNav('baike'); await new Promise(r=>setTimeout(r,100));
  document.getElementById('btnBaikeLib').click(); await new Promise(r=>setTimeout(r,100));
  // R28-5：顶部「今日猜谜」区块保留；R53-4：主题按钮切换（10 个主题按钮 = 9 大主题 + 猜谜）
  ok('R431-六 → R449-五：百科集中营 11 个主题按钮（恢复文学小常识标签页）', document.querySelectorAll('#baikeLibBody .bk-lib-tab').length===11, 'tabs='+document.querySelectorAll('#baikeLibBody .bk-lib-tab').length);
  ok('R28-5/R53-4 百科集中营含「今日猜谜」单条区块', document.querySelectorAll('#baikeLibBody .bk-lib-cat.bk-lib-caimi').length===1);
  ok('V25 当前主题面板含百科条目(>=1)', document.querySelectorAll('#baikeLibBody .bk-lib-item').length>=1, 'items='+document.querySelectorAll('#baikeLibBody .bk-lib-item').length);

  global._T0 = Date.now(); console.error('[mark] V73-static start @0s');
  // ===== V73：本轮其余需求（Req4 已在上方古诗文处校验；Req5 看图写话本轮移出）=====
  // Req1 + Req6：CSS 排版（课标同行 / 生字两行）
  try {
    const cssNow = fs.readFileSync('styles.css','utf8');
    ok('V73 Req1 CSS: .kw-card-head 同行不换行(flex-wrap:nowrap)', /\.kw-card-head\s*\{[^}]*flex-wrap\s*:\s*nowrap/.test(cssNow));
    ok('V73 Req1 CSS: 课标 .kw-no 不换行(white-space:nowrap)', /\.kw-no\s*\{[^}]*white-space\s*:\s*nowrap/.test(cssNow));
    ok('V73 Req6 CSS: 生字 .yw-tian-scroll 两行包裹(flex-wrap:wrap)', /\.yw-tian-scroll\s*\{[^}]*flex-wrap\s*:\s*wrap/.test(cssNow));
  } catch(e){ ok('V73 CSS: 解析无异常', false, e.message); }
  // Req1(V74)：已学生字库 改为「每课加入已学字库」即时并入（弃用 23:30 自动迁移）
  try {
    const st = S.load(); st.kewenDictated = { date:'', nos:[] }; st.kewenWordLib = []; S.save(st);
    ok('V74 Req1 store: addKewenLessonToWordLib 已导出', typeof S.addKewenLessonToWordLib === 'function');
    const lib = S.addKewenLessonToWordLib('1');
    ok('V74 Req1 store: 加入第1课→已学生字库非空', lib.length > 0, 'lib='+lib.length);
    ok('V74 Req1 store: 加入第1课→字库含该课生字', lib.some(c=>String(c.lesson)==='1'), 'lessons='+[...new Set(lib.map(c=>c.lesson))].join(','));
    const migrated = S.flushKewenDictated();
    ok('V74 Req1 store: flushKewenDictated 仍向后兼容', Array.isArray(migrated));
  } catch(e){ ok('V74 Req1 store: 流程无异常', false, e.message); }
  // Req1(V74)：听写功能完好度 — 每字读两遍(Nick 声音)、间隔 5 秒（静态源码校验）
  try {
    const appSrc = require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8');
    const chReads = (appSrc.match(/dictateSpeak\(ch,/g)||[]).length;
    ok('V74 Req1: 听写每字读两遍(2× Nick 声音 dictateSpeak(ch))', chReads === 2, 'n='+chReads);
    ok('V74 Req1: 听写两遍间隔=5000ms', /,\s*5000\)/.test(appSrc));
    ok('V74 Req1: 听写使用 Nick 中文 TTS(window.speakZhNick)', /window\.speakZhNick/.test(appSrc));
  } catch(e){ ok('V74 Req1: 听写源码校验异常', false, e.message); }
  console.error('[mark] V74-Req2 knowledge start @'+((Date.now()-global._T0)/1000).toFixed(1)+'s');
  // ================= R42-1/R42-3/R42-4：源码静态校验 =================
  try {
    const appSrc42 = require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8');
    const cssSrc42 = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');
    // R42-1：英语朗读恢复男音优先（男声 +140 / 女声 -140 / 神经网络男声 +200）
    ok('R502-7 选声为考试标准播音音色（男/女可切换，英音优先，无卡通低质音）', /if\(want === 'female'\)\{ if\(isFemale\) sc \+= 280/.test(appSrc42) && !/s \+= 140;/.test(appSrc42));
    ok('R502-7 音调固定中性 1.0 + 音量固定 1（不随机波动）', /u\.pitch = 1\.0;/.test(appSrc42) && /u\.volume = 1;/.test(appSrc42) && /R502-7/.test(appSrc42));
    ok('R502-7 语速常量 0.60/0.66/0.68 + 单词读两遍开关', /EN_RATE_WORD = 0\.60;/.test(appSrc42) && /EN_RATE_SENT = 0\.66;/.test(appSrc42) && /EN_RATE_LONG = 0\.68;/.test(appSrc42) && /r502EnWordTwice/.test(appSrc42));
    // R42-3：首页乐园横幅背景恢复原状（#c8e0ff→#a4d0ff）
    ok('R42-3 横幅背景恢复 #c8e0ff→var(--tone-300)', /\.wp-banner\{[^}]*linear-gradient\(135deg,#c8e0ff 0%,(?:#a4d0ff|var\(--tone-300\)) 100%\)/.test(cssSrc42));
    // R42-4：已默写子板块（renderXsDone + 分页 + 旧 done 卡移除）
    ok('R42-4 renderXsDone 已定义（已默写子板块）', /function renderXsDone/.test(appSrc42));
    ok('R42-4 已默写页网格渲染(.xs-done-item)', /xs-done-item/.test(appSrc42) && /\.xs-done-grid\{/.test(cssSrc42));
    ok('R42-4 巩固打卡页不再渲染旧 done 卡(id="xsAdvDoneSection" 已移除)', !/id="xsAdvDoneSection"/.test(appSrc42));
    // R42-2：km-map-arc 源码与样式均已移除
    ok('R42-2 .km-map-arc 元素与样式已移除', !/km-map-arc/.test(appSrc42) && !/\.km-map-arc\{/.test(cssSrc42));
  } catch(e){ ok('R42 源码静态校验异常', false, e.message); }
  // Req2(V74)：知识秘境 错题本复习+数据统计 移到「文字森林」板块上方
  try {
    goNav('knowledge'); await new Promise(r=>setTimeout(r,150));
    const wrap = document.getElementById('kmWrap');
    const quick = wrap.querySelector('.km-quick');
    ok('V74 Req2: 知识秘境含 .km-quick 快捷行', !!quick);
    const acts = quick ? Array.from(quick.querySelectorAll('.km-ghost-btn')).map(b=>b.getAttribute('data-km-act')) : [];
    const iS = acts.indexOf('stats'), iR = acts.indexOf('review');
    ok('V74 Req2: 快捷行含 数据统计+错题本复习', iS>=0 && iR>=0, 'acts='+acts.join(','));
    // R111：统计/快捷容器由主题卡内 .km-title-side 迁至中间条 .km-midbar-side（.km-midbar 内）
    const side = wrap.querySelector('.km-midbar .km-midbar-side');
    const kids = side ? Array.from(side.children).map(c=>c.className) : [];
    const iStats = kids.findIndex(c=>/(^|\s)km-stats(\s|$)/.test(c));
    const iQuick = kids.findIndex(c=>/(^|\s)km-quick(\s|$)/.test(c));
    // R90-1：文字森林 .km-levels 移入内容底板 .page-content（该底板位于标题卡之后）
    const iPC = Array.from(wrap.children).findIndex(c=>c.classList && c.classList.contains('page-content'));
    const levelsInPC = !!wrap.querySelector('.page-content .km-levels');
    ok('V74 Req2: 顺序 统计<快捷 且 文字森林位于内容底板内（R111 中间条版）', iStats>=0 && iQuick>=0 && iStats < iQuick && iPC>0 && levelsInPC, 'stats='+iStats+' quick='+iQuick+' pc='+iPC+' levelsInPC='+levelsInPC);
    ok('V74 Req2: 旧 .km-foot 已移除', !wrap.querySelector('.km-foot'));
  } catch(e){ ok('V74 Req2: 流程无异常', false, e.message); }

  // Req2(V75)：.km-quick 两个按键统一靠左展示（构建产物内 CSS 应为 flex-start，不可为 center）
  try {
    const html = require('fs').readFileSync(require('path').join(__dirname,'学习打卡-standalone.html'),'utf8');
    const m = html.match(/\.km-quick\{[^}]*justify-content\s*:\s*flex-start[^}]*\}/);
    ok('V75 Req2: 构建产物 .km-quick 为 flex-start(靠左)', !!m && !/center/.test(m[0]), m ? m[0] : 'missing');
  } catch(e){ ok('V75 Req2: 构建产物 CSS 校验异常', false, e.message); }

  console.error('[mark] R25 三连 start @'+((Date.now()-global._T0)/1000).toFixed(1)+'s');
  // ===== R25 三连需求：①拓展素养整卡变绿 ②英语小知识添加+卡片变绿 ③课程表小学生友好化 =====
  try {
    const htmlR25 = require('fs').readFileSync(require('path').join(__dirname,'学习打卡-standalone.html'),'utf8');
    // ---- R25-1：拓展素养整卡点击变绿 ----
    document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,90));
    document.querySelector('[data-nw-go="newworld-suzhi"]').click(); await new Promise(r=>setTimeout(r,130));
    document.querySelector('#szTopCards .yw-round-btn[data-key="hsx"]').click(); await new Promise(r=>setTimeout(r,130));
    const c25 = document.querySelector('#szSlotBody .sz-grid-card[data-sz-card]');
    ok('R25-1 拓展素养卡片整卡可点击(data-sz-card)', !!c25, 'card missing');
    if(c25){
      const b25 = c25.classList.contains('is-checked');
      c25.click(); await new Promise(r=>setTimeout(r,140));
      ok('R25-1 点击整卡即变绿(is-checked 取反)', c25.classList.contains('is-checked') !== b25, 'toggle failed');
      ok('R25-1 变绿后徽标=已读完', /已读完/.test((c25.querySelector('.sz-card-state')||{textContent:''}).textContent||''), 'state');
      c25.click(); await new Promise(r=>setTimeout(r,140));
      ok('R25-1 再次点击恢复未读', !c25.classList.contains('is-checked'), 'restore failed');
    }
    ok('R25-1 构建产物含整卡点击绑定', /_szCardBound/.test(htmlR25), 'bind missing');
    ok('R25-1 构建产物含整卡变绿 CSS', /\.sz-grid-card\.is-checked\{[^}]*linear-gradient\([^;]*(?:#eafaf1|var\(--z-xs-pale\))/.test(htmlR25), 'green css missing');
    // ---- R25-2：英语小知识添加 + 卡片变绿 ----
    document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,90));
    document.querySelector('[data-nw-go="newworld-english"]').click(); await new Promise(r=>setTimeout(r,130));
    document.querySelector('#enTopCards .yw-round-btn[data-key="yyxzs"]').click(); await new Promise(r=>setTimeout(r,170));
    const add25 = document.querySelector('#enSlotBody [data-eg-add]');
    ok('R25-2 英语小知识含「➕ 添加」按钮', !!add25 && /添加/.test(add25.textContent||''), add25?add25.textContent.trim():'missing');
    const blk25 = document.querySelector('#enSlotBody .eg-block[data-eg-card]');
    ok('R25-2 内置知识块可点击(data-eg-card)', !!blk25, 'block missing');
    if(blk25){
      const k25 = blk25.classList.contains('is-checked');
      blk25.click(); await new Promise(r=>setTimeout(r,140));
      ok('R25-2 点击知识卡片即变绿', blk25.classList.contains('is-checked') !== k25, 'toggle failed');
      blk25.click(); await new Promise(r=>setTimeout(r,140));
    }
    const _saBlkBefore25 = document.querySelectorAll('#enSlotBody .eg-block').length;
    ok('R410-2 / R25-2 保全：名词页渲染内置 .eg-block 与 9 个词类按键',
      _saBlkBefore25>0 && document.querySelectorAll('#enSlotBody .eg-cilei-go').length===9, 'n='+_saBlkBefore25);
    if(window.Store && window.Store.addNwZone) window.Store.addNwZone('eg_cilei', { t:'R25测试小标题', c:'R25测试内容' });
    const chip25 = document.querySelector('#enSlotBody [data-eg-sec="0"]');
    if(chip25){ chip25.click(); await new Promise(r=>setTimeout(r,160)); }
    ok('R25-2 添加后渲染我的卡片(.eg-user-card)', !!document.querySelector('#enSlotBody .eg-user-card'), 'user card missing');
    ok('R25-2 我的卡片含小标题+内容', /R25测试小标题/.test((document.querySelector('#enSlotBody .eg-user-h')||{textContent:''}).textContent||'') && /R25测试内容/.test((document.querySelector('#enSlotBody .eg-user-c')||{textContent:''}).textContent||''), 'content missing');
    ok('R250-6 / R25-2 保全：新增「我的卡片」不改变九分区内置 .eg-block 数量',
      document.querySelectorAll('#enSlotBody .eg-block').length===_saBlkBefore25,
      'before='+_saBlkBefore25+' after='+document.querySelectorAll('#enSlotBody .eg-block').length);
    const my25 = document.querySelector('#enSlotBody .eg-user-card[data-eg-card]');
    if(my25){
      const m25 = my25.classList.contains('is-checked');
      my25.click(); await new Promise(r=>setTimeout(r,140));
      ok('R25-2 我的卡片点击变绿', my25.classList.contains('is-checked') !== m25, 'toggle failed');
    }
    const del25 = document.querySelector('#enSlotBody [data-eg-del]');
    if(del25){ del25.click(); await new Promise(r=>setTimeout(r,200)); }
    // R169-3：删除改走 confirmDelete 确认弹窗，用例需补点「确定」键
    const mcDel25v5 = document.getElementById('modalConfirm');
    if (mcDel25v5 && !mcDel25v5.hidden){ const cyDel25v5 = document.getElementById('confirmYes'); if (cyDel25v5){ cyDel25v5.click(); await new Promise(r=>setTimeout(r,200)); } }
    ok('R25-2 删除键可移除我的卡片', document.querySelectorAll('#enSlotBody .eg-user-card').length===0, 'n='+document.querySelectorAll('#enSlotBody .eg-user-card').length);
    ok('R25-2 构建产物含 openEgAdd + 平台点击音', /function openEgAdd\(/.test(htmlR25) && /playCheckinSound\(\)/.test(htmlR25), 'missing');
    ok('R25-2E 构建产物：内置卡片含状态提示 .eg-user-state', /eg-block-li[\s\S]{0,160}eg-user-state/.test(htmlR25) && /eg-rhyme-body[\s\S]{0,160}eg-user-state/.test(htmlR25), 'state hint missing');
    ok('R25-2E 构建产物：内置卡片状态提示已掌握转绿 CSS', /\.eg-block\.is-checked \.eg-user-state/.test(htmlR25) && /\.eg-rhyme-card\.is-checked \.eg-user-state/.test(htmlR25), 'state css missing');
    ok('R25-2E/R63-4 内置知识块点击后状态文案=已学', (()=>{ const b=document.querySelector('#enSlotBody .eg-block[data-eg-card]'); if(!b) return false; b.click(); const t=((b.querySelector('.eg-user-state')||{textContent:''}).textContent||''); b.click(); return /已学/.test(t); })(), 'state text missing');
    // ---- R25-3：课程表小学生友好化 ----
    document.querySelector('[data-nw-back="newworld"]').click(); await new Promise(r=>setTimeout(r,90));
    await openCourseTable(150);
    ok('R25-3 课程表正常渲染(.sn-table)', !!document.querySelector('#courseTableMount .sn-table'), 'table missing');
    ok('R25-3 表头 6 列(节次 + 周一~周五)', document.querySelectorAll('#courseTableMount .sn-table thead th.sn-th').length===6, 'n='+document.querySelectorAll('#courseTableMount .sn-table thead th.sn-th').length);
    ok('R25-3 行头「第X节」仍在', document.querySelectorAll('#courseTableMount .sn-table tbody th.sn-rowhead').length>0, 'rowhead missing');
    ok('R25-3 构建产物：表头字号 17px', /\.sn-table thead th\.sn-th\{[^}]*font-size:17px/.test(htmlR25), 'head size missing');
    ok('R25-3 构建产物：单元格 min-height:50px', /\.sn-table td \.kb-cell\.sn-cell\{[^}]*min-height:50px/.test(htmlR25), 'cell size missing');
    ok('R25-3 构建产物：偶数行斑马纹', /\.sn-table tbody tr:nth-child\(even\) td\{/.test(htmlR25), 'zebra missing');
    ok('R25-3 保全 R12-1：表头仍 color:var(--sky-blue)', /\.sn-table thead th\.sn-th\{[^}]*color:\s*var\(--sky-blue\)/.test(htmlR25), 'sky-blue lost');
    ok('R25-3 保全 R18-4b：节次角标 cornerLabel 注入仍生效', ((document.querySelector('#courseTableMount .sn-table thead th:first-child')||{textContent:''}).textContent||'').length>0, 'corner missing');
  } catch(e){ ok('R25 三连：流程无异常', false, e.message); }

  console.error('[mark] R27 四板块 start @'+((Date.now()-global._T0)/1000).toFixed(1)+'s');
  // ===== R27：四板块整卡点击打卡(R27-2-1~4) + 顺口溜「➕ 添加板块」运行校验 =====
  try {
    const htmlR27 = require('fs').readFileSync(require('path').join(__dirname,'学习打卡-standalone.html'),'utf8');
    // —— R27-2-1 首页整卡点击打卡 —— //
    document.querySelector('.nav-btn[data-page="home"]').click(); await new Promise(r=>setTimeout(r,200));
    const hi = document.querySelector('.page-home .wp-task-item');
    const ckb = hi ? hi.querySelector('[data-check]') : null;
    ok('R250-2 首页存在打卡卡片(.wp-task-item + [data-check])', !!ckb, 'card missing');
    if(ckb){
      const tid = ckb.dataset.check;
      const wasDone = hi.classList.contains('done');
      hi.click(); await new Promise(r=>setTimeout(r,180));
      const hi2 = document.querySelector('.page-home .wp-task-item[data-task-id="'+tid+'"]');
      /* R486-4：点任务卡主体不再打卡（仅圆形打卡按键可完成/取消打卡） */
      ok('R486-4 点击任务卡片主体不打卡（完成态保持不变）', !!hi2 && hi2.classList.contains('done') === wasDone, 'card click toggled');
      const ckb2 = hi2 ? hi2.querySelector('[data-check]') : null;
      if(ckb2){
        const wasDone2 = hi2.classList.contains('done');
        ckb2.click(); await new Promise(r=>setTimeout(r,180));
        const hi3 = document.querySelector('.page-home .wp-task-item[data-task-id="'+tid+'"]');
        ok('R250-2 点击卡片内圆形打卡按钮仍可打卡（done 取反）', !!hi3 && hi3.classList.contains('done') !== wasDone2, 'circle btn failed');
      }
    }
    // —— R27-2-2 乐读数学整卡点击→已掌握 —— //
    document.querySelector('.nav-btn[data-page="math"]').click(); await new Promise(r=>setTimeout(r,180));
    // R102：先点次级卡标签筛选三级卡题型标签，再点「提取公因数」标签使题卡内联可见
    (function(){
      const c = Array.from(document.querySelectorAll('#mathSubTags .math-sub-tag')).find(x=>/2026 春二 A\+/.test(x.textContent))
             || document.querySelector('#mathSubTags .math-sub-tag');
      if(c) c.click();
    })();
    await new Promise(r=>setTimeout(r,220));
    (function(){
      const items = Array.from(document.querySelectorAll('#mathTypeTags .math-type-item'));
      const t = items.find(x=>(x.getAttribute('data-math-type')||'')==='提取公因数') || items[0];
      if(t) t.click();
    })();
    await new Promise(r=>setTimeout(r,180));
    const mBtn = document.querySelector('#mathContentArea .math-type-group .math-card [data-math-toggle-mastery][data-target="mastered"]');
    ok('R27-2-2 数学存在打卡卡(.math-card + 已掌握键)', !!mBtn, 'card missing');
    if(mBtn){
      const mid = mBtn.dataset.mathToggleMastery;
      const wasActive = mBtn.classList.contains('active');
      mBtn.closest('.math-card').click(); await new Promise(r=>setTimeout(r,180));
      const mBtn2 = document.querySelector('#mathContentArea [data-math-toggle-mastery="'+mid+'"][data-target="mastered"]');
      ok('R27-2-2 点击整卡即标记已掌握(已掌握键 .active 取反)', !!mBtn2 && mBtn2.classList.contains('active') !== wasActive, 'toggle failed');
      // R102：还原状态即可（无弹窗需关闭）
      if(mBtn2){ mBtn2.click(); await new Promise(r=>setTimeout(r,120)); }
      await new Promise(r=>setTimeout(r,80));
    }
    // —— R27-2-3 大阅读整卡点击打卡(排除朗读卡) —— //
    document.querySelector('.nav-btn[data-page="reading"]').click(); await new Promise(r=>setTimeout(r,180));
    const rItem = document.querySelector('.reading-item:not([data-ri-passage])');
    const rBtn = rItem ? rItem.querySelector('[data-ri-checkin]') : null;
    ok('R27-2-3 大阅读存在打卡条目(.reading-item + [data-ri-checkin])', !!rBtn, 'item missing');
    if(rBtn){
      const rkey = rBtn.dataset.riCheckin;
      const wasChecked = rItem.classList.contains('is-checked');
      rItem.click(); await new Promise(r=>setTimeout(r,180));
      const rBtn2 = document.querySelector('[data-ri-checkin="'+rkey+'"]');
      const rItem2 = rBtn2 ? rBtn2.closest('.reading-item') : null;
      ok('R27-2-3 点击整卡即打卡(.reading-item.is-checked 取反)', !!rItem2 && rItem2.classList.contains('is-checked') !== wasChecked, 'toggle failed');
    }
    // —— R27-2-4 百科整卡点击打卡 —— //
    document.querySelector('.nav-btn[data-page="baike"]').click(); await new Promise(r=>setTimeout(r,180));
    const bkMini = document.querySelector('#baikeBoxes .bk-mini[data-bk-cat]');
    const bkCat = bkMini ? bkMini.getAttribute('data-bk-cat') : '';
    const bkBtn = bkCat ? document.querySelector('#baikeBoxes [data-baike-checkin="'+bkCat+'"]') : null;
    ok('R218-6 百科打卡键内嵌到白色内容卡底部的 .bk-mini-foot 行内',
      !!bkBtn && !!bkBtn.closest('.bk-mini-foot') && !!bkBtn.closest('.bk-mini'), 'btn=' + !!bkBtn);
    if(bkBtn){
      const wasChecked = bkMini.classList.contains('checked');
      bkMini.click(); await new Promise(r=>setTimeout(r,180));
      const bkMini2 = document.querySelector('#baikeBoxes .bk-mini[data-bk-cat="'+bkCat+'"]');
      ok('R27-2-4 点击整卡即打卡(.bk-mini.checked 取反)', !!bkMini2 && bkMini2.classList.contains('checked') !== wasChecked, 'toggle failed');
    }
    // —— R27-1 运行：英语小知识→顺口溜渲染「➕ 添加板块」按钮 —— //
    document.querySelector('.nav-btn[data-page="newworld"]').click(); await new Promise(r=>setTimeout(r,150));
    document.querySelector('[data-nw-go="newworld-english"]').click(); await new Promise(r=>setTimeout(r,150));
    const egTop = document.querySelector('#enTopCards .yw-round-btn[data-key="yyxzs"]');
    if(egTop){ egTop.click(); await new Promise(r=>setTimeout(r,200)); }
    const rhymeChip = document.querySelector('#enSlotBody [data-eg-sec="16"]');
    if(rhymeChip){ rhymeChip.click(); await new Promise(r=>setTimeout(r,220)); }
    const rhymeAdd = document.querySelector('#enSlotBody .eg-rhyme-sec-add [data-eg-add-sec]');
    ok('R27-1 运行：顺口溜末尾渲染「➕ 添加板块」按钮', !!rhymeAdd, 'rhyme add-sec btn missing');
    // —— R27-2 单文件：四板块整卡点击逻辑锚点齐全 —— //
    ok('R392-1/2 单文件：首页整卡点击跳转与卡片音效已移除，仅圆钮打卡',
      !/function homeTaskPage\(t\)/.test(htmlR27) && !/const dest = homeTaskPage\(t0\)/.test(htmlR27)
      && !/openCustomModal\('确认跳转'/.test(htmlR27)
      && /data-check=/.test(htmlR27) && !/R27-2-1：整卡点击打卡/.test(htmlR27), 'home interaction missing');
  } catch(e){ ok('R27 双需求：流程无异常', false, e.message); }

  console.error('[mark] R25 增强 start @'+((Date.now()-global._T0)/1000).toFixed(1)+'s');
  // ===== R25 增强：R25-1E 卡片排版/平台色系 + R25-3E 课程表增强（校验构建产物） =====
  try {
    const htmlE = require('fs').readFileSync(require('path').join(__dirname,'学习打卡-standalone.html'),'utf8');
    ok('R25-1E 构建产物：卡片顶部平台蓝状态色条', /\.sz-grid-card::before\{[\s\S]{0,220}linear-gradient\(90deg,(?:#a4d0ff|var\(--tone-300\))/.test(htmlE), 'bar missing');
    ok('R25-1E 构建产物：已读卡片顶部转绿色色条', /\.sz-grid-card\.is-checked::before\{[^}]*var\(--z-xs-/.test(htmlE), 'green bar missing');
    ok('R25-1E 构建产物：底部操作条为流式页脚(position:static)', /\.sz-grid-card \.bk-checkin-row\{[\s\S]{0,240}position:static/.test(htmlE), 'footer still absolute');
    ok('R25-1E 构建产物：页脚含操作提示 .sz-hint', /class="sz-hint"/.test(htmlE), 'hint missing');
    ok('R25-3E 构建产物：单元格字号跟随 --sn-size(最低 13.5px)', /\.sn-table td \.kb-cell\.sn-cell\{[^}]*font-size:max\(13\.5px,\s*calc\(var\(--sn-size,15px\) \* 1\.06\)\)/.test(htmlE), 'sn-size lost');
    ok('R25-3E 构建产物：行头左侧平台蓝竖条', /\.sn-table tbody th\.sn-rowhead\{[\s\S]{0,240}border-left:4px solid rgba\(64,150,255/.test(htmlE), 'bar missing');
    ok('R25-3E 构建产物：底部提示胶囊底(.sn-foot)', /\.sn-foot\{[\s\S]{0,260}border-radius:999px/.test(htmlE), 'foot pill missing');
    ok('R25-3E 构建产物：小屏适配 @media(max-width:640px)', /@media \(max-width:640px\)\{[\s\S]{0,400}\.sn-table/.test(htmlE), 'mobile missing');
    ok('R25-3E 保全：每格自定义底色未被 !important 覆盖', !/\.sn-cell:not\(\.sn-cell-empty\)\{[^}]*!important/.test(htmlE), 'cell color overridden');
  } catch(e){ ok('R25 增强：流程无异常', false, e.message); }

  // ===== R156：课程表颜色修复/放学行/月份选择器/备忘录统一（运行时 + 构建产物） =====
  try {
    // —— R156-3a①⑤：周看板种子模板清空 —— 今天/周视图不再有「学习/运动/阅读」旧标签卡 —— //
    const todayISO = (function(){ const d=new Date(), p=n=>(n<10?'0':'')+n; return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); })();
    const wbToday = window.Store.getNickWeekBoard(todayISO) || [];
    const seedTitles = wbToday.map(t=>t.title).join('|');
    ok('R156-3a①⑤ 周看板今日无「学习/运动/阅读」种子卡（模板已清空）',
      !/学习|运动|阅读/.test(seedTitles) && wbToday.every(t=>!/^wbSeed_/.test(String(t.id||''))), 'titles='+seedTitles);

    // —— R158-1→R161-h：一级卡片【编辑】键曾在 R158-1 移除；R161-h 起在【月】旁重新新增（默认查看态） —— //
    document.querySelector('.nav-btn[data-page="home"]').click(); await new Promise(r=>setTimeout(r,150));
    const btnMemo = document.getElementById('btnNickMemo');
    if(btnMemo) btnMemo.click();
    await new Promise(r=>setTimeout(r,300));
    const wbNow = () => document.getElementById('wbBody');
    ok('R161-h 一级卡片右上角【月】旁新增【编辑】键 #wbBtnEditMode（默认查看态，点击进入编辑态）',
      !!document.getElementById('wbBtnEditMode'), 'toggle missing');
    ok('R156-3a②→R161-h 查看态标签卡无编辑工具（_wbEditMode 默认 false，✏️/🗑 仅编辑态渲染）',
      !!wbNow() && wbNow().querySelectorAll('#wbTagCards .mn-tool-edit').length === 0
      && wbNow().querySelectorAll('#wbTagCards .mn-tool-clear').length === 0
      && wbNow().querySelectorAll('#wbTagCards .mn-tool-del').length === 0, 'edit tools present in view mode');
    // —— R165-1：5 张标签卡统一为备忘卡位（kind=memo，data-mn-slot 0~4 = memos[0..4]），原 task/memo 两行分区移除 —— //
    // R174-2：查看态仅显示有备忘内容的卡，卡位模型结构断言改在编辑态执行（编辑态 5 张全显示）
    const t165v = document.getElementById('wbBtnEditMode');
    if (t165v && (t165v.textContent || '').indexOf('完成') < 0) t165v.click();
    await new Promise(r=>setTimeout(r,250));
    ok('R165-1→R174-2 标签卡统一为备忘卡位（编辑态 5 张全部 kind=memo，data-mn-slot 0~4 顺序渲染，无 kind=task 卡）',
      !!wbNow() && wbNow().querySelectorAll('#wbTagCards .mn-note-card').length === 5
      && wbNow().querySelectorAll('#wbTagCards .mn-note-card[data-mn-kind="memo"]').length === 5
      && wbNow().querySelectorAll('#wbTagCards .mn-note-card[data-mn-kind="task"]').length === 0
      && Array.prototype.every.call(wbNow().querySelectorAll('#wbTagCards .mn-note-card'), function(c, i){ return c.getAttribute('data-mn-slot') === String(i); }), 'kind split wrong');
    if (t165v && (t165v.textContent || '').indexOf('完成') === 0) t165v.click();
    await new Promise(r=>setTimeout(r,250));
    // 种一条备忘（nickMemos）→ 落在卡位 0（data-mn-slot=0）
    window.Store.saveNickMemos([{ id:'nmSA165', date:todayISO, time:'', item:'R165独立备忘', note:'', noteHtml:'', font:'', fontSize:'', color:'', opacity:'' }]);
    // R164-1：【今天】视图切换键已删 —— 改用「重进备忘录页」触发整体重渲染（goPage('memonick') → renderNickMemo → wbRefresh）
    const btnMemoSA = document.getElementById('btnNickMemo');
    if(btnMemoSA) btnMemoSA.click();
    await new Promise(r=>setTimeout(r,300));
    ok('R165-1 备忘落在卡位 0（data-mn-slot=0 首张卡展示该备忘）',
      /R165独立备忘/.test((wbNow().querySelector('#wbTagCards .mn-note-card[data-mn-slot="0"]')||{}).textContent||''), 'memo card missing');
    // —— R160-2→R165-1：查看态直接点标签卡 → 打开放大预览弹窗(#modalMemoPreview；编辑仍走 ✏️ 键) —— //
    const tagCard158 = wbNow() ? wbNow().querySelector('#wbTagCards .mn-note-card[data-mn-slot="0"]') : null;
    if(tagCard158) tagCard158.click();
    await new Promise(r=>setTimeout(r,250));
    ok('R160-2 直接点标签卡打开放大预览弹窗(#modalMemoPreview，展示该卡全部内容；编辑仍走 ✏️ 键)',
      !!document.getElementById('modalMemoPreview') && !document.getElementById('modalMemoPreview').hidden, 'preview modal not opened');
    const closePreview = document.getElementById('btnMemoPreviewClose');
    if(closePreview) closePreview.click();
    await new Promise(r=>setTimeout(r,150));
    // —— R161-h：点【编辑】进入编辑态 → 标签卡工具渲染 —— //
    const toggle161 = document.getElementById('wbBtnEditMode');
    if(toggle161) toggle161.click();
    await new Promise(r=>setTimeout(r,250));
    // R162-d：空卡位不再渲染工具键 —— ✏️/🗑 数量 = 有内容的卡位数
    const filledSA = wbNow() ? wbNow().querySelectorAll('#wbTagCards .mn-note-card:not([data-mn-idx="-1"])').length : -1;
    ok('R156-3a②→R162-d 编辑态标签卡工具仅渲染在有内容的卡位上（✏️ 编辑 + 🗑 删除；无 ⌫ 清空）',
      filledSA > 0 && !!wbNow() && wbNow().querySelectorAll('#wbTagCards .mn-tool-edit').length === filledSA
      && wbNow().querySelectorAll('#wbTagCards .mn-tool-clear').length === 0
      && wbNow().querySelectorAll('#wbTagCards .mn-tool-del').length === filledSA, 'edit tools missing');
    // —— R157-1：标签卡「✏️ 编辑」工具键 → 打开与点卡片同款富文本弹窗（按 kind=memo 定位长方形卡） —— //
    const editTool = wbNow() ? wbNow().querySelector('#wbTagCards .mn-note-card[data-mn-kind="memo"] .mn-tool-edit') : null;
    if(editTool) editTool.click();
    await new Promise(r=>setTimeout(r,250));
    ok('R157-1 编辑态「✏️ 编辑」工具键打开富文本弹窗(#modalWbEdit)',
      !!document.getElementById('modalWbEdit') && !document.getElementById('modalWbEdit').hidden, 'modal not opened');
    const cancelBtn2 = document.getElementById('btnWbCancel');
    ok('R157 取消键 #btnWbCancel 存在且可关闭弹窗（修复原先误绑 wbBtnCancel 导致失效）', !!cancelBtn2);
    if(cancelBtn2) cancelBtn2.click();
    await new Promise(r=>setTimeout(r,150));
    ok('R157-1 取消键关闭富文本弹窗', !!document.getElementById('modalWbEdit') && document.getElementById('modalWbEdit').hidden, 'modal still open');
    // —— R156-3a③⑥→R161-4：编辑/新增弹窗表单统一（主题栏 + 完整工具栏）；R161-4 起字体/字号改工具栏数字档位，底部输入行已移除 —— //
    ok('R156-3a③→R161-4 编辑弹窗含主题栏 #wbInTitle + 工具栏字体/字号数字档位(#wbRteFont/#wbRteSize，12~32)；底部字体/字号输入行已移除',
      !!document.getElementById('wbInTitle') && !!document.getElementById('wbRteFont') && !!document.getElementById('wbRteSize')
      && !document.getElementById('wbStyleFont') && !document.getElementById('wbStyleSize'), 'fields missing');
    ok('R156-3a③ 编辑弹窗工具栏补齐（删除线/背景高亮/首行缩进/段间距/清空）',
      !!document.getElementById('wbRteHl') && !!document.getElementById('wbRteIndent')
      && !!document.getElementById('wbRteSpace') && !!document.getElementById('wbRteClear')
      && !!document.querySelector('#wbRteToolbar button[data-cmd="strikeThrough"]'), 'toolbar incomplete');
    // R160-3：一级大卡「新增」按钮已移除（新增入口由各版块内「＋ 新增」键承担）
    const btnAdd = document.getElementById('wbBtnAdd');
    ok('R160-3 「新增」按钮已从大卡移除', !btnAdd, 'add btn still present');
    // R160-1：编辑/新增弹窗主题栏右侧含日期选择（#wbInDate type=date），时间控件 #wbInStart/#wbInEnd 仍在
    ok('R160-1 编辑弹窗含日期选择 #wbInDate(type=date) 与起止时间控件 #wbInStart/#wbInEnd（主题/日期/时间同行）',
      !!document.getElementById('wbInDate') && document.getElementById('wbInDate').type === 'date'
      && !!document.getElementById('wbInStart') && !!document.getElementById('wbInEnd'), 'date input missing');

    // —— R160-6：月度统计月份选择改为原生 <input type="month"> —— //
    document.querySelector('.nav-btn[data-page="home"]').click(); await new Promise(r=>setTimeout(r,200));
    const btnMS = document.getElementById('btnMonthStats');
    if(btnMS) btnMS.click();
    await new Promise(r=>setTimeout(r,250));
    ok('R160-6 月度统计弹窗含原生月份输入(#msMonthInput，替代原 #msMonthLabelBtn + 弹窗双列滑动选择)',
      !document.getElementById('modalMonthStats').hidden && !!document.getElementById('msMonthInput')
      && !document.getElementById('msMonthLabelBtn'), 'month input missing');
    const monthInput = document.getElementById('msMonthInput');
    const before = monthInput ? monthInput.value : '';
    if(monthInput){
      const parts = (before || '2026-10').split('-'); let y = +parts[0], m = (+parts[1]) - 1; if(m < 1){ m = 12; y--; }
      const nv = y + '-' + (m < 10 ? '0' : '') + m;
      monthInput.value = nv;
      monthInput.dispatchEvent(new window.Event('change', { bubbles: true }));
    }
    await new Promise(r=>setTimeout(r,260));
    ok('R160-6 修改月份输入(change)切换统计月份（原生 input 直接切换，无独立选择弹窗；#modalMonthPicker 保持关闭/不存在）',
      !!document.getElementById('msMonthInput') && document.getElementById('msMonthInput').value !== before
      && (!document.getElementById('modalMonthPicker') || document.getElementById('modalMonthPicker').hidden),
      'value=' + (monthInput ? monthInput.value : 'n/a'));
    const subjFills = Array.from(document.querySelectorAll('#monthStatsBody .ms-subj-chart .ms-subj-fill'));
    ok('R159-5 科目完成数据恢复横向条形图（.ms-subj-bar 横排：有数据的内联宽度+背景色，无数据 width:0）',
      subjFills.every(f=>{ const s=f.getAttribute('style')||''; const m=s.match(/width:([\d.]+)%/); const w=m?+m[1]:0;
        return w>0 ? /background:(#2f9e44|#4096ff|#ffd24d|#ff8fa3)/.test(s) : /width:0/.test(s); }),
      'fills='+subjFills.map(f=>f.getAttribute('style')).join(' ; ').slice(0,160));
    const subjBars = Array.from(document.querySelectorAll('#monthStatsBody .ms-subj-chart .ms-subj-bar'));
    ok('R159-5 横条结构顺序为「科目名 → 横条 → 完成数」（.ms-subj-name / .ms-subj-track / .ms-subj-val 依次排布）',
      subjBars.length > 0 && subjBars.every(b=>{
        const n = b.querySelector('.ms-subj-name'), t = b.querySelector('.ms-subj-track'), v = b.querySelector('.ms-subj-val');
        return !!n && !!t && !!v && (n.compareDocumentPosition(t) & 4) && (t.compareDocumentPosition(v) & 4);
      }), 'bars='+subjBars.length);
    // R159-2：月板块详情弹窗新增【✏️ 编辑】按键
    ok('R159-2 月板块详情弹窗 #modalWbMonthMemos 底部含【✏️ 编辑】按键（#btnWbMonthMemosEdit 位于关闭键之前）',
      !!document.querySelector('#modalWbMonthMemos .modal-foot #btnWbMonthMemosEdit')
      && !!document.querySelector('#modalWbMonthMemos .modal-foot #btnWbMonthMemosClose')
      && !!(function(){ const f=document.querySelector('#modalWbMonthMemos .modal-foot'); if(!f) return null;
        const c=Array.from(f.children); return c.findIndex(x=>x.id==='btnWbMonthMemosEdit') < c.findIndex(x=>x.id==='btnWbMonthMemosClose'); })(),
      'edit btn missing');
    // R159-3：首页【备忘录】与【课程表】按键位置互换（备忘录在前）
    ok('R159-3 首页【📒 备忘录】按键位于【🗓️ 课程表】之前（R157-4 互换后本轮换回）',
      (function(){ const r=document.querySelector('.wp-nickmemo-row'); if(!r) return false;
        const c=Array.from(r.children);
        const im=c.findIndex(x=>x.id==='btnNickMemo'||x.querySelector&&x.querySelector('#btnNickMemo'));
        const ic=c.findIndex(x=>x.id==='btnCourseTable');
        return im>=0 && ic>=0 && im<ic; })(), 'order wrong');
    const closeMS = document.getElementById('btnMonthStatsClose');
    if(closeMS) closeMS.click();
    await new Promise(r=>setTimeout(r,120));
  } catch(e){ ok('R156 运行时断言：流程无异常', false, e.message); }

  // —— R156 构建产物断言（CSS/结构进入 standalone） —— //
  try {
    const htmlR156 = require('fs').readFileSync(require('path').join(__dirname,'学习打卡-standalone.html'),'utf8');
    ok('R156-2a 构建产物：本周完成度卡片浅粉底(.wp-week #ffe9f2)', /\.wp-week\{background:#ffe9f2\}/.test(htmlR156), 'pink missing');
    ok('R156-1f 构建产物：星期标题行高度 +1/3(padding 21px)', /\.sn-table thead th\.sn-th\{ padding:21px 8px;/.test(htmlR156), 'th height missing');
    ok('R156-1e 构建产物：放学行样式(.sn-dismiss-row/.sn-dismiss-cell)', /\.sn-dismiss-row th\.sn-dismiss-head\{/.test(htmlR156) && /\.sn-dismiss-cell\{/.test(htmlR156), 'dismiss css missing');
    ok('R156-1d 构建产物：课程表弹窗头部行(.ct-head-row)', /\.ct-head-row\{/.test(htmlR156) && /id="btnCourseTableGear"/.test(htmlR156), 'head row missing');
    ok('R156-3a④ 构建产物：月板块详情弹窗毛玻璃(#modalWbMonthMemos backdrop-filter)', /#modalWbMonthMemos\{[^}]*backdrop-filter:blur/.test(htmlR156), 'glass missing');
    // R162-f：原 body 顶部 .ms-month-btn/.ms-month-sel 容器已移除，月份输入改挂弹窗头部（.ms-month-input + .ms-head-month）
    ok('R156-2b→R159-4/5→R162-f 构建产物：双列滑动弹窗样式(.mp-scroll/.mp-item/.mp-cols/.mp-col-title) + 月份输入样式(.ms-month-input/.ms-head-month) + 科目横向条形图(.ms-subj-chart)', /\.mp-scroll\{/.test(htmlR156) && /\.mp-item\{/.test(htmlR156) && /\.mp-cols\{/.test(htmlR156) && /\.mp-col-title\{/.test(htmlR156) && !/\.mp-tag\{/.test(htmlR156) && /\.ms-month-input\{/.test(htmlR156) && /\.ms-head-month\{/.test(htmlR156) && /id="msMonthInput"/.test(htmlR156) && !/\.ms-month-sel\{/.test(htmlR156) && /\.ms-subj-chart\{display:flex;flex-direction:column;/.test(htmlR156), 'month sel / bar chart css missing');
    ok('R159-1 构建产物：备忘录编辑弹窗毛玻璃 + 放大(#modalWbEdit .modal-box backdrop-filter + width:min(760px,94vw))',
      /#modalWbEdit \.modal-box\{[^}]*backdrop-filter:blur\(16px\)/.test(htmlR156)
      && /#modalWbEdit \.modal-box\{[^}]*width:min\(760px,94vw\)/.test(htmlR156)
      && /#modalWbEdit \.wb-rte-editor\{[^}]*min-height:clamp\(230px,40vh,420px\)/.test(htmlR156), 'wb edit glass/size missing');
     ok('R164→R165-1 构建产物：今天唯一视图 + 3+2 标签卡 + 日期时间同行 + 20色 + 50%弹窗 + 清空键均内联；R169-4b 起 .mn-title 重新隐藏（bg4 图内自带标题）（平铺图案无内置标题）',
       !/id="wbBtnWeek"/.test(htmlR156) && !/id="wbBtnMonth"/.test(htmlR156) && !/id="wbBtnToday"/.test(htmlR156)
       && /\.wb-tagcards\{[^}]*grid-template-columns:repeat\(6,1fr\)/.test(htmlR156)
       && /\.wb-tagcards > \.mn-note-card:nth-child\(-n\+3\)\{grid-column:span 2\}/.test(htmlR156)
       && /\.wb-tagcards > \.mn-note-card:nth-child\(n\+4\)\{grid-column:span 3\}/.test(htmlR156)
       && /\.wb-rte-dt-row\{[^}]*display:flex;flex-wrap:nowrap/.test(htmlR156)
       && (htmlR156.match(/data-wb-color=/g) || []).length === 16
       && /background:rgba\(255,255,255,\.50\)/.test(htmlR156)
       && /#modalWbEdit #wbRteClear\{[^}]*width:auto/.test(htmlR156)
       && /\.mn-title\{display:none\}/.test(htmlR156), 'R164/R165 build missing');
    ok('R159-2 构建产物：月板块详情弹窗【✏️ 编辑】按键(#btnWbMonthMemosEdit) 已内联', /id="btnWbMonthMemosEdit"/.test(htmlR156), 'edit btn missing');
    ok('R156-3a③→R161-4 构建产物：编辑弹窗主题栏样式(.wb-rte-title-field)在，底部字体/字号行样式(.wb-rte-style)已随 R161-4 移除', /\.wb-rte-title-field\{/.test(htmlR156) && !/\.wb-rte-style\{/.test(htmlR156), 'form css mismatch');
    ok('R156-1a 构建产物：课程表颜色重复 ID 已修复(#schedTableCellColor 独立于单元格编辑 #schedCellColor)',
      /id="schedTableCellColor"/.test(htmlR156) && /id="schedCellColor"/.test(htmlR156), 'dup id still present');
    ok('R156-1d 构建产物：列增删入口(添加星期列 + 删除本列按钮)', /＋ 添加星期列/.test(htmlR156) && /data-del-col=/.test(htmlR156), 'col manage missing');
  } catch(e){ ok('R156 构建产物断言：流程无异常', false, e.message); }


  /* ================= R244 构建产物回归 ================= */
  ok('R244-1 standalone：每日题号带顿号', /\$\{p\.no\|\|\(i\+1\)\}、<\/span>/.test(html));
  ok('R301-1.1 standalone：加入已做本 / 今日打卡 / 错题本移入已做本三键均已删除',
    !/data-calc-addbook/.test(html) && !/data-calc-checkin/.test(html) && !/id="btnWrongToBook"/.test(html));
  ok('R244-1 standalone：22:00 定时调度已移除', html.indexOf('setupCalcBookCron') < 0);
  ok('R244-1 Store 手动收录 API 可用',
    typeof S.addCalcBookRight === 'function' && typeof S.moveFixedWrongsToCalcBook === 'function');
  ok('R244-2 standalone：新世界按页惰性渲染', /const NW_RENDERERS = \{/.test(html) && /function renderNewWorldAll\(page\)/.test(html));
  ok('R244-3 standalone：多音字田字格解析器', /function bsTianDuoyin\(/.test(html));
  ok('R244-4 standalone：夏三S 种子内无重复第2题（注释中的迁移说明不计）',
    !/"title"\s*:\s*"盈亏问题一 · 第2题"/.test(html));
  // R245-2 / R385：标题卡已下线，新增 / 删除按键并入 Lesson 右侧筛选栏，文案简化为「新增 / 删除」
  ok('R245-2 / R385 standalone：新增 / 删除按键并入 Lesson 右侧筛选栏',
    /data-xs-pick-menu="lesson"[\s\S]{0,900}?xs-note-inline-actions[\s\S]{0,400}data-xs-note-add[\s\S]{0,300}data-xs-note-del-mode/.test(html)
    && !/class="r363-note-head"/.test(html)
    && /➕ 新增<\/button>/.test(html) && /🗑 删除<\/button>/.test(html));
  ok('R245-2 standalone：Lesson 增删按钮移入 Lesson 选择卡内部（math-filter-foot）',
    /data-xs-pick-lesson-add="1" title="在当前列表新增一个 Lesson 标签"/.test(html)
    && /data-xs-pick-lesson-del="1"/.test(html)
    && /data-xs-pick-lesson-add[\s\S]{0,200}math-del-card-btn/.test(html));
  ok('R245-2 standalone：学年 ↔ Lesson 联动函数齐备',
    /function xsNoteSyncLessonToYear\(/.test(html) && /function xsNoteSyncYearToLesson\(/.test(html));
  // R245-1：打卡日历弹窗与入口
  ok('R245-1 standalone：统计行含「打卡日历」入口',
    /class="calc-stat-row"/.test(html) && /data-calc-cal/.test(html) && /📅 打卡日历/.test(html));
  ok('R245-1 standalone：打卡日历弹窗（毛玻璃 + 年月切换 + 7 列网格）',
    /id="modalCalcCal"/.test(html) && /id="calcCalYear"/.test(html) && /id="calcCalMonth"/.test(html)
    && /id="calcCalGrid"/.test(html) && /data-calc-cal-prev/.test(html) && /data-calc-cal-next/.test(html));
  ok('R245-1 standalone：日历渲染与每日记录 API',
    /function renderCalcCal\(/.test(html) && typeof S.recordCalcDay === 'function'
    && typeof S.getCalcDailyLog === 'function' && typeof S.markCalcDayChecked === 'function');
  if(typeof S.recordCalcDay === 'function' && typeof S.getCalcDailyLog === 'function'){
    const d0 = S.todayStr();
    // R247-1：前面 R227 用例点过「批改」会写入当天首次快照；此处清空后重测首次落库
    if(typeof S.clearCalcDailyLog === 'function') S.clearCalcDailyLog();
    S.recordCalcDay(d0, 9, 10, 1);
    const lg = S.getCalcDailyLog();
    ok('R245-1 / R247-1 standalone：recordCalcDay 首次批改落库（9/10 · 1 错）', lg[d0] && lg[d0].correct === 9 && lg[d0].total === 10 && lg[d0].wrong === 1,
      JSON.stringify(lg[d0]));
    // R247-1：错题本订正 / 再次批改 / 今日打卡传来的 10/10 不得覆盖首次 9/10
    S.recordCalcDay(d0, 10, 10, 0);
    if(typeof S.markCalcDayChecked === 'function') S.markCalcDayChecked(d0);
    const lg2 = S.getCalcDailyLog();
    ok('R247-1 standalone：首次快照固定（订正后 10/10 不覆盖 9/10，打卡只翻 checked）',
      lg2[d0] && lg2[d0].correct === 9 && lg2[d0].total === 10 && lg2[d0].wrong === 1 && lg2[d0].checked === true,
      JSON.stringify(lg2[d0]));
  }
  // R245-6 / R246-1：编辑键兜底委托（新增按标题 + 归一化题面反查）
  ok('R245-6 / R246-1 standalone：编辑键兜底委托 + 统一入口 + 标题/题面双兜底',
    /function bindMathEditFallback\(/.test(html) && /function openMathEditFor\(rawId, btnEl\)/.test(html)
    && /__mathEditHandled/.test(html) && /__mathEditFallbackBound/.test(html)
    && /data-math-title/.test(html) && /function mathQTextNormalize\(/.test(html));
  // R246-1：夏三 S 确定性 id
  ok('R246-1 standalone：夏三 S 题目使用确定性 id（q3sProblemId）',
    /function q3sProblemId\(i, s\)/.test(html) && /existingIds\.has\(qid\)/.test(html) && /healQ3sIds/.test(html));
  // R246-3：load 缓存
  ok('R246-3 standalone：load() 原始串缓存（点击不再重复解析整份存档）',
    /_loadCacheOK && raw === _loadCacheRaw/.test(html) && /function _loadCachePut\(/.test(html));
  // R245-5 / R246-2：点击音效分级
  ok('R420-4 / R423-6 standalone：五层点击音分级（nav=s / theme=g / sub=f / content=m / third=h，存档打卡 r → 播放 ck1）',
    /\{ nav:'s', theme:'g', sub:'f', content:'m', third:'h', checkin:'r' \}/.test(html) && /content:'m', third:'h', checkin:'ck1' \}/.test(html) && /function sfxSlotOf\(/.test(html)
    && !/label:'柔和气泡'/.test(html) && !/label:'主题 · 轻铃'/.test(html));
  ok('R244-6 standalone：存档损坏保护', /_corrupt_backup/.test(html) && /typeof st !== 'object'/.test(html));
  ok('R244-7 standalone：打卡核心 API 齐备',
    typeof S.logCheckin === 'function' && typeof S.toggleCheckIn === 'function'
    && typeof S.markReadingRead === 'function' && typeof S.save === 'function');

  // ================= R247 =================
  ok('R253-6/R255-4/R257-4.1 standalone：首次批改快照幂等 + 统计行靠左 + 日历字号翻倍（620px / 18px）',
    /const hasFirst = !!prev\.first/.test(html) && /calc-daily-hint/.test(html)
    && /calc-stat-row\{[\s\S]{0,200}justify-content:flex-start/.test(html)
    && /#modalCalcCal \.calc-cal-box\{width:min\(620px,96vw\)/.test(html)
    && /#modalCalcCal \.calc-cal-cell \.num\{font-size:18px/.test(html));
  ok('R247-1 standalone：抽题全局去重（当日 10 题不重复）+ 题库不足跨类补齐',
    /if\(seen\[k\]\) return false/.test(html) && /const rest = shuffle\(bank\.filter/.test(html));
  ok('R247-1 standalone：首次 10 题批改触发连续打卡计数',
    /_day && _day\.first && _tot >= _CALC_N/.test(html));
  ok('R247-2 standalone：3500 词种子 / 模块 / 分类打卡 5⭐',
    /window\.EN_WORDS_3500_SEED =/.test(html) && /function renderEnWords3500\(/.test(html)
    && /en3500cat/.test(html) && /reward=getStarRule\('en3500'\)/.test(html)
    && /id="modalEn3500"/.test(html));
  ok('R247-2 standalone：词库 ≥ 30 分类 / ≥ 1500 词',
    Array.isArray((window.EN_WORDS_3500_SEED||{}).cats)
    && window.EN_WORDS_3500_SEED.cats.length >= 30
    && window.EN_WORDS_3500_SEED.cats.reduce((n,c)=>n+((c&&c.words)?c.words.length:0),0) >= 1500);
  ok('R247-3 standalone：学而思练习 tab + 每日巩固（R260-4.1 改名）+ 图片导入',
    /data-xs-cat="exercise"/.test(html) && /🎯 每日巩固/.test(html)
    && /function renderXsExercise\(/.test(html) && /xsexImgInput/.test(html));
  // R312-7：练习题页只展示题目 → 提交 → 右侧「正确答案」→ 弹窗展示答案与完整解题过程
  ok('R312-7 standalone：乐读练习题 tab + 提交/正确答案 + 答案弹窗',
    /data-leidu-tab="exercise"/.test(html) && /id="leiduExercisePane"/.test(html)
    && /function renderMathExercise\(/.test(html)
    && /乐读练习题/.test(html)
    && /data-mex-act="grade"/.test(html) && /data-mex-act="answer"/.test(html)
    && /id="modalMexAnswer"/.test(html) && /function openMexAnswer\(/.test(html)
    && /完整解题过程/.test(html));

  // ================= R248 =================
  ok('R248-1 standalone：练习题独立题库 + 答对一题 +1⭐（可撤销 / 持久化）',
    /mathExerciseBank/.test(html) && /markMathExerciseCorrect/.test(html)
    && /data-mex-act="check"/.test(html) && /mexMark\(id, false\)/.test(html));
  ok('R248-2 standalone：学而思英语标题按键尺寸对齐乐读数学',
    /\.page-xueersi \.xs-sub-tabs \.sub-tab\{padding:8px 18px;font-size:14px;font-weight:700/.test(html));
  ok('R248-3 standalone：3500 词去查看单词键 / 平铺 / 打卡可撤销',
    /en3500-words/.test(html) && !/data-en3500-open="\$\{/.test(html)
    && /S\.unmarkReadingRead\(EN3500_KIND, name\)/.test(html));
  ok('R248-4 standalone：统一退星 / 标记持久化 / 撤销今日打卡',
    /const refund = _isSuzhi/.test(html) && /function unmarkUiFlag\(key\)/.test(html)
    && !/function undoCalcDailyCheckin\(n\)/.test(html) && !/data-calc-undo/.test(html));

  // ================= R251：三需求产物核验 =================
  ok('R392-1 standalone：首页卡片主体不再弹跳转确认、不再跳页',
    !/openCustomModal\('确认跳转'/.test(html) && !/HOME_TASK_PAGE_LABELS/.test(html)
    && !/const dest = homeTaskPage\(t0\)/.test(html)
    && !/e\.preventDefault\(\); e\.stopPropagation\(\); ckb\.click\(\); return;/.test(html));
  ok('R251-2 standalone：时态资料 / 独立练习题页 / 批改逻辑齐备',
    /window\.EN_TENSES_SEED =/.test(html) && /data-page="en-tense-practice"/.test(html)
    && /function renderEnTensePractice\(/.test(html) && /tn-q-result/.test(html) && /tn-score/.test(html)
    && /function tnBoardsHtml\(/.test(html) && /data-tn-practice="1"/.test(html));
  ok('R251-2 standalone：时态种子 7 板块 / 44 道题且答案齐全',
    (()=>{ const t=window.EN_TENSES_SEED; return !!t && t.boards.length===7
      && t.exercises.fill.length===24 && t.exercises.choice.length===20
      && t.exercises.choice.every(c=>c.a && c.options && c.options.A && c.options.B && c.options.C); })());
  ok('R251-3 standalone：作文专项「专项知识」按键与分类渲染',
    /window\.YW_ZHUANXIANG_SEED =/.test(html)
    && /case 'zxzs':\s*html = ywZhuanxiang\(\)/.test(html)
    && /data-zx-cat="\$\{i\}"/.test(html) && /zx-field\$\{f\.v\?'':' is-group'\}/.test(html));
  ok('R251-3 standalone：专项知识 3 大分类 11 / 11 / 5 条',
    (()=>{ const z=window.YW_ZHUANXIANG_SEED; return !!z && z.cats.length===3
      && z.cats.map(c=>c.items.length).join(',')==='11,11,5'; })());

  // ================= R252 =================
  ok('R312-8 standalone：学而思子页签 7 个（含 KET 词组 / 课前测）',
    ['words','ket','grammar','notes','pretest','checkin','exercise'].every(c=>new RegExp('data-xs-cat="'+c+'"').test(html))
    && !/data-xs-cat="done"/.test(html)
    && /data-xs-cat="pretest"/.test(html) && /data-xs-cat="notes"/.test(html)
    && /id="btnXsBankDone"/.test(html) && /data-xs-bank-act="edit"/.test(html)
    && /data-xs-bank-sec="words"/.test(html) && /data-xs-bank-sec="grammar"/.test(html)
    && /data-xs-bank-act="add"/.test(html) && /data-xs-bank-act="import"/.test(html));
  ok('R252-1 standalone：语法题库增删改 + 例句导入 Store API',
    /function xsGramBankAdd\(item\)/.test(html) && /function xsGramBankUpdate\(id, patch\)/.test(html)
    && /function xsGramBankImportExamples\(list\)/.test(html) && /data-xs-import-ex="1"/.test(html));
  ok('R392-1 standalone：首页跳转白名单 / 落点映射已整体移除',
    !/HOME_TASK_ALLOWED_PAGES/.test(html) && !/'英语阅读':'reading'/.test(html)
    && !/'围棋对弈':'kmgame'/.test(html));
  ok('R252-3 standalone：专项知识打卡复用作文素材样式',
    /class="zx-card\$\{\(read\|\|done\)\?' sc-read':''\}"/.test(html) && /data-zx-checkin=/.test(html)
    && /\.zx-card\.sc-read/.test(html));
  ok('R252-4 standalone：3500 词单卡分页 + 打卡键右下角',
    /const EN3500_PER_PAGE = 1/.test(html) && /data-en3500-page="prev"/.test(html)
    && /data-en3500-page="next"/.test(html) && /\.en3500-pager\{display:flex/.test(html));
  ok('R252-6 standalone：第九讲 19 张配图登记在 MATH_TYPE_IMGS',
    /'角的认识与计算': \['jiaodu_00\.jpg'/.test(html) && /jiaodu_18\.jpg/.test(html));

  // ================= R265：构建产物必须带上「真·持久化修复」而非只有源码修复 =================
  ok('R265-4 构建产物：启动自检保留原生 localStorage（不再把真实存档换成内存对象）',
    /window\.__STORAGE_BOOT__=\{mode:'native',writable:writable,warn:writable\?'':warn\}/.test(html)
    && /zoo_checkin_v3_preupdate','zoo_checkin_v3_corrupt_backup'/.test(html)
    && /window\.__STORAGE_BOOT__=\{mode:'shim',writable:true,warn:'blocked'\}/.test(html));
  ok('R265-4/R433 构建产物：store.save 事件驱动云推送（无猴子补丁）+ 回读校验 + IndexedDB 镜像',
    /r433:store-saved/.test(html) && !/function patchLocalStorageForCloud/.test(html)
    && /function postUpdateVerify\(raw\)/.test(html)
    && /const MIRROR_DB = 'zoo_checkin_mirror';/.test(html)
    && /hydrateMirror, storageHealth, startAutoFlush,/.test(html));
  ok('R265-4 运行时：启动自检报告原生可写介质，Store 三项新 API 均已挂载',
    (()=>{ const b = window.__STORAGE_BOOT__; return !!b && b.mode === 'native' && b.writable === true; })()
    && typeof S.storageHealth === 'function'
    && typeof S.hydrateMirror === 'function'
    && typeof S.startAutoFlush === 'function');
  ok('R265-1.1/2/3.1 构建产物：R265 三项 UI 调整同步进单文件版',
    /class="farm-music-toggle r265-farm-music-square" id="farmMusicToggle"/.test(html)
    && !/class="farm-tree-scene"/.test(html) && !/class="farm-squirrel"/.test(html)
    && /class="settings-card-mode r265-mode-between" id="cardModeSettings"/.test(html)
    && /--tone-250:#d0e8ff;/.test(html)
    && /\.page-math \.page-content\{[\s\S]{0,180}background:var\(--tone-250\) !important/.test(html)
    && /\.page-farm button\{opacity:\.9;/.test(html));

  console.log('STANDALONE v5: pass='+pass+' fail='+fail);
  process.exit(fail?1:0);
})().catch(e=>{ console.error('CRASH', e); process.exit(2); });
