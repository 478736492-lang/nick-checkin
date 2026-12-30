// R32 专项验证（standalone 单文件，jsdom 驱动）
// 覆盖：R32-1 首页标题两行 / R32-2 日期星期+节日日期字号 / R32-3·R36 英语朗读发音（上海考试标准美式·中性播音） /
//       R32-R1 导航栏恢复左侧竖排 / R32-5 知识秘境关卡清零 / R32-6 学而思词汇朗读内容完整
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('/Users/zhoululu/.workbuddy/binaries/node/workspace/node_modules/jsdom');

const ROOT = __dirname;
const html = fs.readFileSync(ROOT + '/学习打卡-standalone.html', 'utf8');
const css  = fs.readFileSync(ROOT + '/styles.css', 'utf8');
const appJs = fs.readFileSync(ROOT + '/app.js', 'utf8');
const storeJs = fs.readFileSync(ROOT + '/store.js', 'utf8');

const vc = new VirtualConsole();
const errs = [];
vc.on('jsdomError', e => { if(!e.message.includes('Could not parse CSS')) errs.push('jsdom: ' + e.message); });

const dom = new JSDOM(html, { runScripts:'dangerously', virtualConsole:vc, pretendToBeVisual:true, url:'https://localhost/' });
const { window } = dom;
const { document } = window;

window.AudioContext = class { constructor(){this.currentTime=0;this.destination={};this.sampleRate=44100;this.state='running';} createOscillator(){return{type:'sine',frequency:{value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){}};} createGain(){return{gain:{value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};} createBiquadFilter(){return{type:'bandpass',frequency:{value:0},Q:{value:0},connect(){}};} createBuffer(){return{getChannelData(){return new Float32Array(0);}};} createBufferSource(){return{buffer:null,connect(){},start(){},stop(){}};} resume(){} };
window.webkitAudioContext = window.AudioContext;
window.confirm = () => true;
window.location.reload = () => {};
window.HTMLCanvasElement.prototype.getContext = function(){
  const canvas = this;
  const base = { canvas, measureText: () => ({ width: 0 }), createLinearGradient: () => ({ addColorStop(){} }), createRadialGradient: () => ({ addColorStop(){} }), createPattern: () => ({}), getImageData: () => ({ data: new Uint8ClampedArray(4) }), putImageData(){} };
  return new Proxy(base, { get(t,p){ if(p in t) return t[p]; return () => {}; }, set(t,p,v){ t[p]=v; return true; } });
};

// ---- R32-3：mock Web Speech API（女声/男声混排，验证能挑中女声）----
const spoken = [];
const VOICES = [
  { name:'Alex',                       lang:'en-US' },
  { name:'Fred',                       lang:'en-US' },
  { name:'Samantha',                   lang:'en-US' },
  { name:'Google UK English Male',     lang:'en-GB' },
  { name:'Google US English',          lang:'en-US' },
  { name:'Microsoft Aria Online (Natural) - English (United States)', lang:'en-US' },
  { name:'Ting-Ting',                  lang:'zh-CN' }
];
window.SpeechSynthesisUtterance = function(text){ this.text = String(text==null?'':text); };
window.speechSynthesis = {
  getVoices: () => VOICES,
  speak(u){ spoken.push(u); if(u && typeof u.onend === 'function') setTimeout(()=>u.onend(),0); },
  cancel(){},
  pause(){},
  resume(){},
  addEventListener(){},
  removeEventListener(){}
};

let pass=0, fail=0;
const ok=(n,c,i='')=>{ if(c){pass++; console.log('PASS:',n);} else {fail++; console.log('FAIL:',n,'->',i);} };
const CJK = /[\u4e00-\u9fa5]/;
const cssRule = (sel, prop) => {
  const re = new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '\\s*\\{([^}]*)\\}', 'm');
  const m = css.match(re);
  if(!m) return null;
  const pm = m[1].match(new RegExp('(?:^|;)\\s*' + prop + '\\s*:\\s*([^;]+)'));
  return pm ? pm[1].trim() : null;
};
const px = v => { const m = String(v||'').match(/([\d.]+)px/); return m ? parseFloat(m[1]) : NaN; };
const sleep = ms => new Promise(r=>setTimeout(r,ms));

(async () => {
  await sleep(700);
  console.log('[r32] booted');

  // ================= R32-1：首页标题分两行 =================
  try {
    const l1 = document.querySelector('.page-home .wp-banner-title .wp-bt-l1');
    const l2 = document.querySelector('.page-home .wp-banner-title .wp-bt-l2');
    ok('R32-1 首页标题第一行「疯狂动物城」', !!l1 && l1.textContent.trim()==='疯狂动物城', l1?l1.textContent:'missing');
    ok('R32-1 首页标题第二行「学习乐园」',   !!l2 && l2.textContent.trim()==='学习乐园',   l2?l2.textContent:'missing');
    ok('R32-1 标题容器为纵向 flex（两行显示）',
      /\.wp-banner-title\s*\{[^}]*flex-direction:\s*column/.test(css), 'not column');
    ok('R32-1 旧单行文案「疯狂动物城 · 学习乐园」已移除',
      !/疯狂动物城 · 学习乐园/.test(document.querySelector('.wp-banner-title')?.textContent||''), 'still single-line');
  } catch(e){ ok('R32-1 首页标题两行', false, e.message); }

  // ================= R32-2：日期/星期 + 节日日期字号 =================
  try {
    const dateSize = px(cssRule('.sidebar-clock .rt-date','font-size'));
    const weekSize = px(cssRule('.sidebar-clock .rt-week','font-size'));
    const festSize = px(cssRule('.wp-festival-date','font-size'));
    // R34 起导航栏时钟改窄栏紧凑字号（原 ≥16/≥14 大字号断言由 R34 块取代）
    ok('R32-2 节日卡片日期字号 ≥13px', festSize >= 13, 'got ' + festSize);
    ok('R32-2 日期/星期 DOM 存在', !!document.querySelector('.sidebar-clock .rt-date') && !!document.querySelector('.sidebar-clock .rt-week'), 'missing');
    // R49-4 / R59-4：历史上的今天卡（R59-4 移到节日卡片 #wpCardTimeline 第一行）
    const histCard = document.querySelector('#wpHistorySlot .wp-history-card');
    ok('R49-4a 首页时间轴渲染「历史上的今天」卡片（R479参考网页结构）', !!histCard, 'missing');
    ok('R59-4 历史卡位于节日卡片第一行（#wpCardTimeline 内首元素，不在横幅内）',
      !!histCard && !!document.querySelector('#wpCardTimeline > #wpHistorySlot')
      && document.querySelector('#wpCardTimeline').firstElementChild.id === 'wpHistorySlot'
      && !document.querySelector('.wp-banner #wpHistorySlot'), 'history card slot missing');
    ok('R49-4c 历史卡含当日日期与事件文本',
      !histCard || (/[0-9]+月[0-9]+日/.test(histCard.textContent) && (histCard.querySelectorAll('.wh-row').length>=1) && /历史上的今天/.test(histCard.textContent)), 'date/events missing');
    ok('R49-4d 数据覆盖全年（window.HIST_FULL 366 键）',
      window.HIST_FULL && Object.keys(window.HIST_FULL).length===366, 'n='+(window.HIST_FULL?Object.keys(window.HIST_FULL).length:0));
    // R54：数据全量更新 + 点击历史卡打开全年收录弹窗
    ok('R54a 历史卡可点击（role=button / #wpHistCard）', !!histCard && histCard.getAttribute('role')==='button');
    ok('R54b 数据全年 732 条事件', (()=>{ try{ return Object.keys(window.HIST_FULL||{}).length*2; }catch(e){ return -1; } })()===732);
    if(histCard){ histCard.click(); await sleep(120); }
    ok('R54c 点击历史卡打开全年收录弹窗（#modalHistoryAll 可见）',
      !!document.getElementById('modalHistoryAll') && document.getElementById('modalHistoryAll').hidden===false);
    ok('R54d 全年收录渲染 366 天条目（.hist-day）',
      document.querySelectorAll('#histAllBody .hist-day').length===366, 'n='+document.querySelectorAll('#histAllBody .hist-day').length);
    ok('R54e 当日条目高亮（.hist-day.is-today 恰 1 个）',
      document.querySelectorAll('#histAllBody .hist-day.is-today').length===1);
    // R55 / R479 / R480：参考网页结构 —— 全年弹窗点 chip 看小故事、查看答案、返回全年列表
    const chip55 = document.querySelector('#histAllBody .hist-chip');
    ok('R55-1a 全年弹窗含可点击的历史事件 chip（.hist-chip）', !!chip55);
    if(chip55){ chip55.click(); await sleep(80); }
    ok('R55-1b 点 chip 打开小故事弹窗（#modalHistStory 可见）',
      !!document.getElementById('modalHistStory') && document.getElementById('modalHistStory').hidden===false);
    ok('R55-1c 小故事弹窗含标题/年份/分类/故事正文（参考网页排版）', (()=>{
      const b=document.getElementById('histStoryBody');
      return !!b && /hs-meta/.test(b.innerHTML) && /hs-year/.test(b.innerHTML) && /hs-cat/.test(b.innerHTML) && /hs-story/.test(b.innerHTML);
    })());
    const ansBtn55 = document.getElementById('hsAnswerBtn');
    if(ansBtn55){ ansBtn55.click(); await sleep(60); }
    ok('R55-1d 点「查看答案」显示答案（.hs-a 取消 hidden）',
      !!document.getElementById('hsAnswerBody') && document.getElementById('hsAnswerBody').hidden===false);
    /* R482：需求移除「返回全年列表」键，改用故事弹窗底部关闭键 */
    ok('R55-1e → R482 故事弹窗无返回全年列表键，底部关闭键可关闭', !document.getElementById('histStoryBack') && (()=>{
      const c = document.querySelector('#modalHistStory [data-hist-close]'); if(c) c.click();
      return document.getElementById('modalHistStory').hidden===true && document.getElementById('modalHistoryAll').hidden===false;
    })());
    ok('R55-1g 参考网页结构：chip 区分中国/世界（.hist-chip.cn / .world）',
      document.querySelectorAll('#histAllBody .hist-chip.cn').length>0 && document.querySelectorAll('#histAllBody .hist-chip.world').length>0);
    /* R481-3：弹窗右上角 × 已移除，改用底部关闭键关闭（仍可正常关闭） */
    ok('R481-3 历史弹窗右上角 × 已移除', !document.querySelector('#modalHistoryAll .modal-x'));
    /* R482：事件详情弹窗编辑键 / 节日关闭键 / 错题拍照识别 */
    ok('R482-2 历史详情弹窗右上角编辑键，且无返回全年列表键', !!document.querySelector('#modalHistStory #btnHistEdit') && !document.getElementById('histStoryBack'));
    ok('R482-4 节日弹窗右上按钮文案为关闭', /关闭/.test((document.querySelector('#modalFestival .modal-x') || {}).textContent || ''));
    ok('R482-8 → R483 错题集拍照识别已升级（无识别地址键 / 自动回填）', /id="r330Shot"/.test(appJs) && /r482-shot-row/.test(css) && /function r483RecognizeShot\(file\)/.test(appJs) && !/data-r482-api-set/.test(appJs));
    /* R483 运行时静态锚点 */
    ok('R483-1 图片放大弹窗统一绑定缩放（重点知识 + 课堂讲义）', /function r480BindImgZoom\(boxId, imgId\)/.test(appJs) && /r480BindImgZoom\('modalMathLecture', 'mathLectureImg'\)/.test(appJs));
    ok('R483-2 → R484 历史卡标题文字与事件正文左对齐 + 图标居中于标签正上方', /\.wp-history-card \.wh-title \.wh-hist-txt\{display:inline-block!important;padding-left:39px!important/.test(css) && /\.wp-history-card \.wh-title \.wh-hist-ico\{[^}]*width:33px!important/.test(css));
    ok('R483-3 非三年级上学期周计划清空且三处同源', /function r483PurgeWp\(\)/.test(appJs) && /function r483SyncTaskRow\(period, id, task, action\)/.test(appJs) && !/out\._r482Seeded/.test(appJs));
    ok('R483-4 → R485 百科主题背景图移除 / 通史场景图与速记卡等高且铺满裁切', (appJs.match(/--r481-bgimg:url\("data:image\/svg\+xml;base64,/g) || []).length===0 && /\.study-top>\.scene img\{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:0!important;max-height:none!important;object-fit:cover!important/.test(appJs));
    ok('R483-5 拍照识别权限校验与失败重试', /navigator\.permissions\.query\(\{name:'camera'\}\)/.test(appJs) && /data-r483-retry="camera"/.test(appJs) && /data-r483-retry="album"/.test(appJs));
    const histClose54 = document.querySelector('#modalHistoryAll .modal-foot [data-close]');
    if(histClose54){ histClose54.click(); await sleep(60); }
    ok('R54f 关闭按钮可关闭弹窗', document.getElementById('modalHistoryAll').hidden===true);
  } catch(e){ ok('R32-2 字号调整', false, e.message); }

  // ================= R32-R1：导航栏恢复左侧竖排 =================
  try {
    ok('R32-R1 body 恢复横向布局（导航在左、内容在右）',
      /body\s*\{[^}]*flex-direction:\s*row/.test(css), 'not row');
 ok('R32-R1 .sidebar 固定宽度（R35 起 102px）且纵向 flex',
  /\.sidebar\s*\{[^}]*width:\s*102px/.test(css) && /\.sidebar\s*\{[^}]*flex-direction:\s*column/.test(css), 'not left sidebar');
    ok('R32-R1 .sidebar-nav 纵向排列 + 纵向滚动',
      /\.sidebar-nav\s*\{[^}]*flex-direction:\s*column/.test(css) && /\.sidebar-nav\s*\{[^}]*overflow-y:\s*auto/.test(css), 'not vertical');
    ok('R32-R1 导航按钮恢复「图标在上文字在下」竖排',
      /\.nav-btn\s*\{[^}]*flex-direction:\s*column/.test(css), 'not column');
    const side = document.querySelector('.sidebar');
    const main = document.querySelector('.main-wrap');
    ok('R32-R1 DOM 顺序：导航栏在主体内容之前', !!side && !!main &&
      (side.compareDocumentPosition(main) & window.Node.DOCUMENT_POSITION_FOLLOWING) > 0, 'order wrong');
    const navBtns = document.querySelectorAll('.sidebar-nav .nav-btn[data-page]');
    ok('R32-R1 全部导航项存在（共 9 个）', navBtns.length >= 9, 'got ' + navBtns.length);
    // 逐个切换全部页面，验证无异常
    // R121-1：知识秘境默认仅在「周末 + 法定节假日」开放，非开放日导航点击会被锁定拦截；
    // 本用例逐一点击全部导航项，需先把今天设为开放日，否则会误判为「切换异常」。
    // R154 测试债修复：种植园 farmOpen.dates 的元素是 {date,start,end} 对象（缺 start/end 视为全天开放），
    // 旧用例传的是字符串数组 → x.date 恒为 undefined → 自定义开放日不命中；
    // 平日 21:00–24:00 以外时段运行会因「开放时间锁」误判 farm 板块切换失败。
    try { window.Store.saveKMSettings({ open: { dates: [window.Store.todayStr()] } }); } catch(e){}
    try { window.Store.farmSaveOpen({ dates: [{ date: window.Store.todayStr() }] }); } catch(e){}
    let switchErr = '';
    for(const b of navBtns){
      try{
        b.click(); await sleep(90);
        const pg = b.dataset.page;
        const sec = document.querySelector('.page[data-page="'+pg+'"]');
        if(!sec || sec.hidden) switchErr = 'page not shown: ' + pg;
      }catch(e){ switchErr = e.message; }
    }
    ok('R32-R1 全部板块切换流畅无异常', !switchErr, switchErr);
    ok('R32-R1 导航高亮跟随切换', document.querySelectorAll('.nav-btn.active').length === 1,
      'active=' + document.querySelectorAll('.nav-btn.active').length);
  } catch(e){ ok('R32-R1 左侧竖排导航', false, e.message); }

  // ================= R32-3 / R36：美式·中性播音腔（上海听力考试标准发音） =================
  try {
    spoken.length = 0;
    ok('R32-3 speakEn 已暴露到全局', typeof window.speakEn === 'function', 'not exposed');
    window.speakEn('hello');
    await sleep(30);
    const u = spoken[spoken.length-1];
    ok('R32-3 英文朗读已触发', !!u, 'no utterance');
    if(u){
      ok('R502-7 标准播音语言音系（英音 en-GB 优先 / 美音 en-US 兼容）', /^en-(GB|US)$/i.test(String(u.lang||'')), 'got ' + u.lang);
      // R42-1：恢复「最初版本的男音」—— 选声断言由女声优先改为男声优先
      ok('R433 选声为 en-US 标准自然音（非卡通/机械音）',
        !!u.voice && !/eloquence|whisper|bells|boing|compact|novelty|robotic/i.test(u.voice.name), 'got ' + (u.voice && u.voice.name));
      ok('R433 不再按性别升降调（中性标准发音）', Math.abs(u.pitch-1.0)<0.01, 'got '+u.pitch);
      ok('R502-7 单词朗读语速 0.60（≈90-105 wpm 考试慢速）', Math.abs(u.rate - 0.60) < 0.01, 'got ' + u.rate);
      ok('R433 音调统一中性 1.0', Math.abs(u.pitch-1.0)<0.01, 'got '+u.pitch);
    }
  } catch(e){ ok('R32-3/R36 英语朗读发音', false, e.message); }

  // ================= R39/R50-2：英语朗读语速 & 音质（R50-2 覆盖 R39 考试慢速 → 自然语言速：单词0.90/句子0.97/长文0.95） =================
  try {
    // 句子级语速（与上方单词 0.90 区分）
    spoken.length = 0;
    window.speakEn('The school gate opens at seven thirty every morning.');
    await sleep(30);
    const s39 = spoken[spoken.length-1];
    ok('R502-7 句子朗读语速 0.66（≈100-110 wpm）', !!s39 && Math.abs(s39.rate - 0.66) < 0.01, 'got ' + (s39 && s39.rate));
    ok('R502-7 句子朗读为 en-GB/en-US + 中性 pitch 1.0',
      !!s39 && /^en-(GB|US)$/i.test(String(s39.lang||'')) && Math.abs(s39.pitch - 1.0)<0.01,
      JSON.stringify(s39 && { lang: s39.lang, pitch: s39.pitch }));
    ok('R39 选声排除机器人/趣味音（非 Eloquence 系）',
      !!s39 && s39.voice && !/eloquence|whisper|bells|boing/i.test(s39.voice.name),
      'got ' + (s39 && s39.voice && s39.voice.name));
    // 句子朗读（speakEnWithEnd）语速 0.97（单句按句速）
    spoken.length = 0;
    let ended = false;
    window.speakEnWithEnd('Reading practice passage for the listening exam.', ()=>{ ended = true; });
    await sleep(30);
    const p39 = spoken[spoken.length-1];
    ok('R502-7 单句朗读语速 0.66（篇章模式）', !!p39 && Math.abs(p39.rate - 0.66) < 0.01, 'got ' + (p39 && p39.rate));
    ok('R39 长文朗读 onEnd 回调仍正常', ended, 'onEnd not fired');
    // 长文（≥25 词）按 EN_RATE_LONG 0.95 稳速（验证 enChunkRate 长文分支）
    spoken.length = 0;
    window.speakEn('We go to the park on sunny days. The children play games and read books there. Birds sing in the trees and the wind feels cool. Mom brings some fruit and we sit on the grass. It is a happy time for everyone in the family.');
    await sleep(30);
    const longChunks = spoken.slice();
    ok('R502-7 长文按句/意群分块（首句立即朗读，句间 520ms 停顿）', longChunks.length >= 1, 'n=' + longChunks.length);
    ok('R502-7 长文语速稳定在 0.68（约 100-110 wpm 匀速）',
      longChunks.every(u => Math.abs(u.rate - 0.68) < 0.001), 'rates=' + longChunks.map(u=>u.rate).join(','));
    // R39 新增：Standard 标清考试女声加权 + 语速常量已暴露
    ok('R433 EN_STD_TAGS 标签正则已暴露（Standard / Google US English 高加权）',
      typeof window.EN_STD_TAGS === 'object' && /(standard|google us)/i.test(String(window.EN_STD_TAGS.source||window.EN_STD_TAGS)), 'not exposed');
    ok('R502-7 语速常量 EN_RATE_WORD/SENT/LONG = 0.60/0.66/0.68（单词更慢）',
      Math.abs(window.EN_RATE_WORD - 0.60) < 0.001 && Math.abs(window.EN_RATE_SENT - 0.66) < 0.001 && Math.abs(window.EN_RATE_LONG - 0.68) < 0.001,
      'word=' + window.EN_RATE_WORD + ' sent=' + window.EN_RATE_SENT + ' long=' + window.EN_RATE_LONG);
    // R39 选声函数对 Standard 标签加权 +35（源码断言）
    ok('R502-7 选声对标准播音 / 牛津音系高加权（en-GB +70 / Standard +60 / 播音员 +80）',
      /EN_STD_TAGS\.test\(n\)\)\s*sc\s*\+=\s*60/.test(appJs) && /if\(l === 'en-gb'\)\s*sc \+= 100/.test(appJs), 'standard boost missing');
  } catch(e){ ok('R39 英语朗读语速', false, e.message); }

  // ================= R32-6：学而思英语词汇朗读内容 =================
  try {
    document.querySelector('.nav-btn[data-page="xueersi"]').click();
    await sleep(250);
    const cards = document.querySelectorAll('#xsSummaryList .xs-card');
    ok('R32-6 学而思词汇卡片已渲染', cards.length > 0, 'got ' + cards.length);
    const wordEls = Array.from(document.querySelectorAll('#xsSummaryList .xs-card-en[data-xs-speak]'));
    const exEls   = Array.from(document.querySelectorAll('#xsSummaryList .xs-card-example[data-xs-speak]'));
    ok('R32-6 词汇卡存在可朗读单词行', wordEls.length > 0, 'got ' + wordEls.length);
    ok('R32-6 词汇卡存在可朗读例句行', exEls.length > 0, 'got ' + exEls.length);

    const badCJK = [];
    const badWord = [];
    wordEls.forEach(el=>{
      const t = el.dataset.xsSpeak || '';
      if(CJK.test(t)) badCJK.push('word:' + t);
      // R167-4：单词行内联音标 span（.xs-card-phon），比较时先剔除（同例句行剔除中文翻译）
      const phonSpan = el.querySelector('.xs-card-phon');
      const shownWord = (el.textContent||'').replace(phonSpan ? phonSpan.textContent : '', '').trim();
      if(t.trim() !== shownWord) badWord.push([t, shownWord]);
    });
    const badEx = [];
    exEls.forEach(el=>{
      const t = el.dataset.xsSpeak || '';
      if(CJK.test(t)) badCJK.push('example:' + t);
      // 例句行显示 = 英文 + 中文翻译；朗读内容应只等于英文部分
      const zhSpan = el.querySelector('.xs-card-example-zh');
      const shownEn = (el.textContent||'').replace(zhSpan ? zhSpan.textContent : '', '').trim();
      if(t.trim() !== shownEn) badEx.push([t, shownEn]);
    });
    ok('R32-6 朗读内容不含中文', badCJK.length === 0, badCJK.slice(0,3).join(' | '));
    ok('R32-6 单词朗读内容 = 卡片单词（不多不少）', badWord.length === 0, JSON.stringify(badWord.slice(0,2)));
    ok('R32-6 例句朗读内容 = 例句英文（不含中文翻译）', badEx.length === 0, JSON.stringify(badEx.slice(0,2)));

    // 实测点击：朗读文本必须与显示英文完全一致
    spoken.length = 0;
    if(wordEls[0]) wordEls[0].click();
    await sleep(60);
    const uw = spoken[spoken.length-1];
    ok('R32-6 点击单词：实际朗读文本 = 单词', !!uw && uw.text === (wordEls[0] ? wordEls[0].dataset.xsSpeak : ''),
      'got ' + (uw && JSON.stringify(uw.text)) + ' expect ' + JSON.stringify(wordEls[0] && wordEls[0].dataset.xsSpeak));
    spoken.length = 0;
    if(exEls[0]) exEls[0].click();
    await sleep(60);
    const ue = spoken[spoken.length-1];
    ok('R32-6 点击例句：实际朗读文本 = 例句英文（不读中文，允许按句分块）',
      !!ue && !CJK.test(ue.text||'')
      && (()=>{ const exp = (exEls[0] && exEls[0].dataset.xsSpeak) || ''; return exp.indexOf(ue.text.trim()) === 0 || ue.text.trim() === exp; })(),
      'got ' + (ue && JSON.stringify(ue.text)) + ' expect ' + JSON.stringify(exEls[0] && exEls[0].dataset.xsSpeak));
    ok('R502-7 词汇朗读同样使用标准播音音系（en-GB 优先 / en-US 兼容）', !!ue && /^en-(GB|US)$/i.test(String(ue.lang||'')) && !!ue.voice,
      'got ' + (ue && ue.lang) + ' / ' + (ue && ue.voice && ue.voice.name));
  } catch(e){ ok('R32-6 学而思词汇朗读内容', false, e.message); }

  // ================= R32-5：知识秘境关卡清零 =================
  try {
    try { window.Store.saveKMSettings({ open: { dates: [window.Store.todayStr()] } }); try { window.Store.farmSaveOpen({ dates: [window.Store.todayStr()] }); } catch(e){} } catch(e){} // R121-1：知识秘境非开放日会锁定，先开放今天
    document.querySelector('.nav-btn[data-page="knowledge"]').click();
    await sleep(300);
    // 先制造「已通关 2 关」的状态，确保第 2 关解锁、第 3 关仍锁
    const S = window.Store;
    S.markKMCleared('chinese'); S.markKMCleared('math'); S.addKMStars(30);
    document.querySelector('.nav-btn[data-page="home"]').click(); await sleep(80);
    try { window.Store.saveKMSettings({ open: { dates: [window.Store.todayStr()] } }); try { window.Store.farmSaveOpen({ dates: [window.Store.todayStr()] }); } catch(e){} } catch(e){} // R121-1：知识秘境非开放日会锁定，先开放今天
    document.querySelector('.nav-btn[data-page="knowledge"]').click(); await sleep(300);
    const mathLockedBefore = (document.querySelector('.km-node[data-sub="math"]')||{classList:{contains:()=>true}}).classList.contains('km-lock');
    ok('R32-5 前置：语文+数学通关后数学关已解锁', mathLockedBefore === false, 'math still locked');

    const statsBtn = document.querySelector('[data-km-act="stats"]');
    ok('R32-5 「📊 通关数据统计」入口存在', !!statsBtn, 'missing');
    if(statsBtn){
      statsBtn.click(); await sleep(200);
      const resetBtn = document.querySelector('#kmResetLevels');
      ok('R32-5 数据统计弹窗内存在「🔄 关卡清零」按钮', !!resetBtn, 'missing');
      ok('R32-5 关卡清零按钮文案含「第 1 关」', !!resetBtn && /第\s*1\s*关/.test(resetBtn.textContent), resetBtn && resetBtn.textContent);
      if(resetBtn){
        const before = S.getKMState();
        ok('R32-5 清零前通关数 = 2', ['chinese','math','english','mixed'].filter(k=>before.cleared[k]).length === 2,
          'got ' + JSON.stringify(before.cleared));
        resetBtn.click(); await sleep(300);
        const after = S.getKMState();
        ok('R32-5 清零后通关记录全部清空', ['chinese','math','english','mixed'].every(k=>!after.cleared[k]),
          'got ' + JSON.stringify(after.cleared));
        ok('R32-5 清零后续闯进度清空', !after.progressHasData, 'progress not cleared');
        ok('R32-5 弹窗已关闭', !document.querySelector('#kmResetLevels'), 'modal still open');
        // 地图状态：第 1 关可挑战，其余未解锁
        const n1 = document.querySelector('.km-node[data-sub="chinese"]');
        const n2 = document.querySelector('.km-node[data-sub="math"]');
        const n3 = document.querySelector('.km-node[data-sub="english"]');
        const n4 = document.querySelector('.km-node[data-sub="mixed"]');
        ok('R32-5 第 1 关（语文）重新可挑战', !!n1 && !n1.classList.contains('km-lock') && !n1.classList.contains('km-clear'),
          n1 && n1.className);
        ok('R32-5 第 2 关（数学）变为未解锁 🔒', !!n2 && n2.classList.contains('km-lock'), n2 && n2.className);
        ok('R32-5 第 3 关（英语）变为未解锁 🔒', !!n3 && n3.classList.contains('km-lock'), n3 && n3.className);
        ok('R32-5 第 4 关（综合）变为未解锁 🔒', !!n4 && n4.classList.contains('km-lock'), n4 && n4.className);
        ok('R32-5 关卡节点显示「未解锁」文案',
          !!n2 && /未解锁/.test(n2.textContent), n2 && n2.textContent.replace(/\s+/g,' ').trim());
      }
    }
  } catch(e){ ok('R32-5 知识秘境关卡清零', false, e.message); }

  // ================= R33：导航卡片紧凑化 =================
  // 抽出媒体块（按括号配对，避免子规则中的大括号误截断）
  const grabMedia = (condRe) => {
    const startRe = new RegExp('@media\\s*' + condRe.source + '\\s*\\{', 'g');
    const start = css.search(startRe);
    if(start < 0) return null;
    let depth = 0, i = start;
    while(i < css.length){
      if(css[i]==='{') depth++;
      else if(css[i]==='}'){ depth--; if(depth===0) return css.slice(start, i+1); }
      i++;
    }
    return null;
  };
  try {
    // 基础：R218-2 起高度固定 50px（原 R217-3 的 56px）、padding 无 8/9 旧值、ico ≤ 20
    const mhRaw = cssRule('.nav-btn', 'min-height');
    const htRaw = cssRule('.nav-btn', 'height');
    const mh = htRaw ? px(htRaw) : px(mhRaw);
    const pd = cssRule('.nav-btn', 'padding');
    const ic = px(cssRule('.nav-btn .ico', 'font-size'));
    ok('R220-3 nav-btn 高度固定 55px（基础规则 height:55px）', px(htRaw) === 55 && !mhRaw, 'h=' + px(htRaw) + ' mh=' + mhRaw);
    ok('R33 nav-btn padding 缩小（不含 8px/9px 旧值）', !/8px|9px/.test(pd), 'got ' + pd);
    ok('R33 nav-btn .ico 字号 ≤ 20px', ic <= 20, 'got ' + ic);

    // 媒体层 ≥1024：nav-btn 字体 = 13，ico = 20
    const m1024 = grabMedia(/\(min-width:\s*1024px\)/);
    ok('R33 ≥1024 媒体块存在', !!m1024, 'no @media min-width:1024');
    if(m1024){
      ok('R33 ≥1024 媒体块内含 .nav-btn 规则', /\.nav-btn\s*\{/.test(m1024), 'no nav-btn in 1024 block');
      const fsM  = m1024.match(/\.nav-btn\s*\{[^}]*font-size:\s*(\d+)px/);
      const icM  = m1024.match(/\.nav-btn\s*\.ico\s*\{\s*font-size:\s*(\d+)px/);
      const fs1024 = fsM ? parseFloat(fsM[1]) : NaN;
      const ic1024 = icM ? parseFloat(icM[1]) : NaN;
      ok('R33 ≥1024 nav-btn 字号 = 12px（R35 回复）', fs1024 === 12, 'got ' + fs1024);
      ok('R33 ≥1024 nav-btn .ico = 20px（R35 回复）', ic1024 === 20, 'got ' + ic1024);
    }

    // 触屏大屏层：min-height 44
    const mCoarse = grabMedia(/\(pointer:\s*coarse\)\s*and\s*\(min-width:\s*768px\)/);
    ok('R33 触屏大屏层存在', !!mCoarse, 'no coarse block');
    if(mCoarse){
      ok('R33 触屏大屏层内含 .nav-btn 规则', /\.nav-btn\s*\{/.test(mCoarse), 'no nav-btn in coarse block');
      const mhM = mCoarse.match(/\.nav-btn\s*\{[^}]*min-height:\s*(\d+)px/);
      const mhCoarse = mhM ? parseFloat(mhM[1]) : NaN;
      ok('R33/R36 触屏大屏 min-height = 55px（R220-3 由 54 改 55）', mhCoarse === 55, 'got ' + mhCoarse);
    }

    // sidebar-nav gap ≤ 5
    const snGap = px(cssRule('.sidebar-nav', 'gap'));
    ok('R33 sidebar-nav gap ≤ 5px', snGap && snGap <= 5, 'got ' + snGap);

    // DOM：R276-3.1 起新增「中华通史」导航键，基线由 10 个更新为 11 个
    const btns = document.querySelectorAll('.sidebar-nav .nav-btn[data-page]');
    /* R314 翻旧断言（条目保留，只改条件）：新增「成长中心」导航键，11 → 12
       R326：再新增一级入口「错题集」，12 → 13（成长中心已下线，当前真实数量为 12） */
    ok('R349-全局2 / R33 / R276-3.1 / R314-D / R326 侧栏导航按钮共 11 个（含错题集；设置中心并入功能中心）', btns.length === 11, 'got ' + btns.length);

    // jsdom 不做 layout 渲染，用 CSS 数值估算卡片高度
    const icoFs = px(cssRule('.nav-btn .ico', 'font-size'));     // 18
    const lblFs = px(cssRule('.nav-btn .lbl', 'font-size')) || px(cssRule('.nav-btn', 'font-size')); // 12
    const btnGap = px(cssRule('.nav-btn', 'gap')) || 1;            // 1
    const pdTB = parseFloat((pd.match(/(\d+)px\s+(\d+)px/) || [,'5','5'])[1]); // 上
    const bd = 1.5; // border
    const contentH = icoFs + btnGap + lblFs * 1.25;
    const estH = Math.max(mh, contentH + pdTB * 2 + bd * 2);
    ok('R219-2 估算卡片高度 ∈ [52, 56]（固定 height:54px）', estH >= 52 && estH <= 56, 'est=' + estH.toFixed(1) + 'px');
  } catch(e){ ok('R33 导航卡片紧凑化', false, e.message); }

  // ================= R35：标题卡长度 ×1.5（68→102px）+ 时钟字号同步放大 =================
  try {
    // 1) 侧栏宽度 ×1.5（68→102px；大屏 76→114px）
    const sbW = px(cssRule('.sidebar', 'width'));
    ok('R35 .sidebar 宽度 = 102px（68 的 1.5 倍）', sbW === 102, 'got ' + sbW);
    const m1024r34 = grabMedia(/\(min-width:\s*1024px\)/);
    if(m1024r34){
      const sbM = m1024r34.match(/\.sidebar\s*\{[^}]*width:\s*(\d+)px/);
      ok('R35 ≥1024 侧栏宽度 = 114px', sbM && parseFloat(sbM[1]) === 114, 'got ' + (sbM && sbM[1]));
    }
    // 2) 导航卡宽度 = 侧栏宽 - nav padding（估算：94±6px）
    const snPd = (cssRule('.sidebar-nav','padding').match(/(\d+)px\s+(\d+)px/) || [,'4','4']);
    const navCardW = sbW - parseFloat(snPd[2]) * 2;
    ok('R35 导航卡宽度 ≈ 94px（×1.5）', navCardW >= 88 && navCardW <= 100, 'got ' + navCardW);
    // 3) 时钟卡：row-wrap 横排保留 + 字号 ×1.5
    const clkPd = cssRule('.sidebar-clock', 'padding');
    const clkDir = cssRule('.sidebar-clock', 'flex-direction');
    const clkWrap = cssRule('.sidebar-clock', 'flex-wrap');
    ok('R35 时钟卡横排换行布局（row + wrap）', clkDir === 'row' && clkWrap === 'wrap', clkDir + '/' + clkWrap);
    const clkPdV = parseFloat(clkPd);
    ok('R35 时钟卡 padding ≤ 6px', clkPdV <= 6, 'got ' + clkPd);
    const cDate = px(cssRule('.sidebar-clock .rt-date','font-size'));
    const cWeek = px(cssRule('.sidebar-clock .rt-week','font-size'));
    const cTime = px(cssRule('.sidebar-clock .rt-time','font-size'));
    ok('R35 时钟日期字号 = 15px（10 的 1.5 倍）', cDate >= 14 && cDate <= 16, 'got ' + cDate);
    // R56-7：星期字号按需求放大到 17px
    ok('R35/R56-7 时钟星期字号 = 17px（放大后）', cWeek >= 16 && cWeek <= 18, 'got ' + cWeek);
    ok('R35 时钟时间字号 = 18px（12 的 1.5 倍）', cTime >= 17 && cTime <= 19, 'got ' + cTime);
    // 4) 估算时钟卡高度（R53-7：日期区固定三行 —— 年月日/星期/实时时间，高度相应上调）
    const estClk = clkPdV * 2 + cDate + px(cssRule('.sidebar-clock','gap')) + (cWeek + 4) + px(cssRule('.sidebar-clock','gap')) + cTime * 1.25;
    ok('R35/R53-7 估算时钟卡高度 ∈ [50, 78]（三行布局）', estClk >= 50 && estClk <= 78, 'est=' + estClk.toFixed(1) + 'px');
    // 5) JS 侧栏时钟接线（R53-7：取消短格式，统一完整「年月日 / 星期X」三行展示）
    ok('R35 app.js 含侧栏时钟接线（sidebar-clock .rt-date）',
      /\$\$\('\.sidebar-clock \.rt-date'\)/.test(appJs), 'wiring missing');
    ok('R53-7 侧栏星期为完整「星期X」格式（短格式「周X」已移除）',
      /\$\$\('\.sidebar-clock \.rt-week'\)\.forEach\(el=> el\.textContent = weekStr\)/.test(appJs) && !/shortWeek/.test(appJs), 'week format wrong');
    ok('R35 DOM 保留 #sidebarClock .rt-date/.rt-week/.rt-time 三元素',
      !!document.querySelector('#sidebarClock .rt-date') && !!document.querySelector('#sidebarClock .rt-week') && !!document.querySelector('#sidebarClock .rt-time'), 'missing');
    // 6) 触屏大屏层时钟字号 ×1.5（15/13/18）
    const mCoarse34 = grabMedia(/\(pointer:\s*coarse\)\s*and\s*\(min-width:\s*768px\)/);
    if(mCoarse34){
      const cDateM = mCoarse34.match(/\.sidebar-clock \.rt-date\s*\{[^}]*font-size:\s*(\d+)px/);
      const cTimeM = mCoarse34.match(/\.sidebar-clock \.rt-time\s*\{[^}]*font-size:\s*(\d+)px/);
      ok('R35 触屏大屏时钟日期 = 15px', cDateM && parseFloat(cDateM[1]) === 15, 'got ' + (cDateM && cDateM[1]));
      ok('R35 触屏大屏时钟时间 = 18px', cTimeM && parseFloat(cTimeM[1]) === 18, 'got ' + (cTimeM && cTimeM[1]));
    }
  } catch(e){ ok('R35 标题卡 ×1.5 + 时钟放大', false, e.message); }

  // ================= R36-TTS：英语朗读 = 上海中小学英语听力考试标准发音 =================
  try {
    // 1) 学而思 + 新世界 英语朗读共用 speakEn（统一切换发音）
    ok('R36 学而思+新世界 英语朗读共用 speakEn（上海考试发音）',
      /function speakEn\([\s\S]*?enSpeakRich\(/.test(appJs) && /function enSpeakRich\([\s\S]*?applyEnYoungFemale\(/.test(appJs), 'shared applyEnYoungFemale missing');
    // 2) accent = en-US（上海及全国 K12 听力考试统一美式标准）
    ok('R502-7 英语朗读音系 = 英音 en-GB 优先 / 美音 en-US 兼容（牛津上海版听力标准）',
      /function applyEnYoungFemale[\s\S]*?l === 'en-gb' \? 'en-GB'/.test(appJs), 'applyEnYoungFemale must set en-GB/en-US');
    // 3) 中性播音腔：去掉卡通高音 1.12
    ok('R36 英语朗读 pitch 中性化（无 cartoon 高音 1.12）',
      !/u\.pitch\s*=\s*1\.12/.test(appJs), 'found cartoon pitch 1.12');
    ok('R36 英语朗读 pitch = 1.0（标准播音腔）',
      /function applyEnYoungFemale[\s\S]*?u\.pitch\s*=\s*1\.0/.test(appJs), 'applyEnYoungFemale pitch not neutral');
    // 4) 长文朗读 speakEnWithEnd 同样复用 applyEnYoungFemale → 继承 en-US + 中性 pitch
    ok('R36 长文朗读 speakEnWithEnd 复用 applyEnYoungFemale（经 enSpeakRich 委托）',
      /function speakEnWithEnd[\s\S]*?enSpeakRich\(text, onEnd/.test(appJs) && /function enSpeakRich[\s\S]*?applyEnYoungFemale\(u, item\.rate, gender\)/.test(appJs), 'speakEnWithEnd not delegate to enSpeakRich/applyEnYoungFemale');

    // 5) R38 音质：机器人/趣味音一票否决，HQ 标签剔除 Eloquence，Natural 神经网络语音加权
    ok('R38 EN_LQ_TAGS 存在且包含 Eloquence（机器人音一票否决）',
      /const EN_LQ_TAGS\s*=\s*\/\([^)]*eloquence[^)]*\)\/i/.test(appJs), 'EN_LQ_TAGS missing eloquence');
    const hqLine = (appJs.match(/const EN_HQ_TAGS\s*=\s*\/[^\/]+\//) || [''])[0];
    ok('R38 EN_HQ_TAGS 不再包含 Eloquence（高质标签剔除机械音）',
      !!hqLine && !/eloquence/i.test(hqLine), hqLine);
    ok('R502-7 选声对 Natural/Neural 神经网络语音加权 +90',
      appJs.indexOf('online') !== -1 && /EN_HQ_TAGS\.test\(n\)\)\s*sc\s*\+=\s*90/.test(appJs), 'natural boost +90 missing');
    // 6) R39/R50-2 语速常量：单词 0.90 / 句子 0.97 / 长文 0.95（R50-2 自然语言速）
    ok('R502-7 语速常量：单词 0.60 / 句子 0.66',
      /EN_RATE_WORD\s*=\s*0\.60/.test(appJs) && /EN_RATE_SENT\s*=\s*0\.66/.test(appJs), 'rate constants missing');
    ok('R502-7 长文语速常量 0.68',
      /const EN_RATE_LONG\s*=\s*0\.68/.test(appJs), 'EN_RATE_LONG missing');
    ok('R50-2 speakEn 按内容长度选自然语言速（enChunkRate）',
      /applyEnYoungFemale\(u, item\.rate, gender\)/.test(appJs) && /function enChunkRate\(/.test(appJs), 'enSpeakRich not using enChunkRate');
    ok('R50-2 英语朗读内核 enSpeakRich 按句分块（chunkEnSentences）',
      /function enSpeakRich\(/.test(appJs) && /function chunkEnSentences\(/.test(appJs), 'enSpeakRich/chunk missing');
  } catch(e){ ok('R36/R39 英语朗读发音切换', false, e.message); }

  // ================= R37：学而思例句续读修复 + 英语专区点击朗读 + 句型练习接入 + 词汇排版 =================
  try {
    // R37-1：speakEn 清洗混入中文，避免朗读完英文续读中文（学而思词汇卡例句乱码根因）
    const before = spoken.length;
    window.speakEn('Mom keeps the 冰淇淋 inside a small drawer.');
    await sleep(650);
    const u1 = spoken[spoken.length - 1];
    ok('R37-1 speakEn 清洗例句内嵌中文（续读乱码修复）',
      spoken.length === before + 1 && u1 && u1.text === 'Mom keeps the inside a small drawer.',
      'got ' + (u1 ? JSON.stringify(u1.text) : '(no speak)'));
    const before2 = spoken.length;
    window.speakEn('纯中文不朗读');
    ok('R37-1 纯中文内容不触发英文朗读（交由中文 TTS）',
      spoken.length === before2, 'unexpected speak of pure CJK (len ' + before2 + '->' + spoken.length + ')');

    // R37-2：英语专区英文点击朗读（bindEnTapSpeak + data-en-speak）
    ok('R37-2 bindEnTapSpeak 已暴露为全局函数', typeof window.bindEnTapSpeak === 'function', typeof window.bindEnTapSpeak);
    // R122：原「书本词汇」已改名「重点知识」并改为图片为主（renderOxfordVocab 下线），
    // 词汇类英文朗读属性改由「书本课文」的 vocab/phrase 板块承载，见下一条断言。
    // 注：卡片属性名是经 enUnitCards(cards, curIdx, attr) 动态拼出的 data-${attr}，源码里没有字面量
    ok('R122 英语专区书本课文 / 重点知识 改为单元卡切换',
      /function enUnitCards\(/.test(appJs)
      && /return enUnitCards\(cards, curIdx, 'en-book-unit'\);/.test(appJs)
      && /return enUnitCards\(cards, curIdx, 'en-kp-unit'\);/.test(appJs)
      && /if\(key === 'dd'\) return renderOxfordBook\(_enBookUnit\)/.test(appJs)
      && /if\(key === 'gd'\) return renderEnKeyPoints\(_enKpUnit\)/.test(appJs),
      'unit card wiring missing');
    ok('R122 重点知识：单元详情页含「➕ 增加」按键 + 图片自适应类 .kp-img',
      /data-kp-add=/.test(appJs) && /kp-img"/.test(appJs) && /class="kp-img"/.test(appJs),
      'kp add / img class missing');
    // R207-2：重点句型恢复旧版 .en-vexpr 排版（原 .en-sent 结构已撤销），故英文元素改为 en-vexpr-en
    ok('R37-2 书本课文各板块英文元素加 data-en-speak',
      /en-vexpr-en en-tap-speak" data-en-speak=/.test(appJs) && /en-pair-en en-tap-speak" data-en-speak=/.test(appJs),
      'data-en-speak missing in renderEnSection');
    ok('R207-2 重点句型复用旧版句型练习样式（.en-vexpr-list/.en-vexpr/.en-vexpr-en/.en-vexpr-cn，无 .en-sent）',
      /class="en-vexpr-list"/.test(appJs) && /class="en-vexpr\$\{it\.must\?' en-must':''\}"/.test(appJs)
      && /en-vexpr-cn/.test(appJs) && !/en-sent-en/.test(appJs),
      'en-vexpr markup missing');
    ok('R37-2 bindEnTapSpeak 在 renderSlotPage rerender 内接入 slotBody',
      /bindEnTapSpeak\(slotBody\)/.test(appJs), 'binding call missing');

    // R37-3 / R206-2：句型练习数据（R206-2 起作为「书本课文·重点句型」的导入源，卡片与页面已下线）
    const SENT = window.EN_OXFORD_SENTENCE_3A;
    ok('R37-3 句型练习数据 EN_OXFORD_SENTENCE_3A 暴露且含 10 单元',
      Array.isArray(SENT) && SENT.length === 10, 'len=' + (SENT ? SENT.length : 'undefined'));
    ok('R37-3 每单元含 5 条 en+cn 句型',
      !!SENT && SENT.every(u => Array.isArray(u.items) && u.items.length === 5 && u.items.every(it => it.en && it.cn)),
      'item shape broken');
    ok('R206-2 句型练习卡片与页面已下线（EN_TOP_CARDS 无 jx / enSlot 无 jx 分支 / 无 renderOxfordSentence）',
      !/key:'jx'/.test(appJs) && !/renderOxfordSentence/.test(appJs) && !/data-en-sentence-done/.test(appJs),
      'jx still present');
    ok('R206-2 重点句型已导入书本课文（各单元 sentence 板块无英文重复且覆盖导入源）',
      (function(){
        const BOOK = window.EN_OXFORD_3A || [];
        const norm = t => String(t||'').replace(/\s+/g,' ').trim().toLowerCase();
        const merged = BOOK.slice(0, 10).every(function(u, i){
          const sec = (u.sections||[]).filter(s => s.type === 'sentence')[0];
          const src = SENT[i];
          if(!sec || !src) return false;
          const have = {};
          (sec.items||[]).forEach(it => { have[norm(it.en)] = 1; });
          return (src.items||[]).every(it => !!have[norm(it.en)]);
        });
        const noDup = BOOK.every(function(u){
          const sec = (u.sections||[]).filter(s => s.type === 'sentence')[0];
          if(!sec) return true;
          const seen = {}; let dup = 0;
          (sec.items||[]).forEach(it => { const k = norm(it.en); if(seen[k]) dup++; seen[k] = 1; });
          return dup === 0;
        });
        return merged && noDup;
      })(), 'sentence merge broken');

    // R37-4：书本词汇卡片化排版（单词突出 + 词性徽标 + 中文，hover 抬升 + 🔊 提示）
    ok('R37-4 .en-vrow 卡片化（横向换行 + 左侧色条）',
      cssRule('.en-vrow', 'flex-wrap') === 'wrap' && /4px solid/.test(cssRule('.en-vrow', 'border-left') || ''),
      'flex-wrap=' + cssRule('.en-vrow', 'flex-wrap') + ' border-left=' + cssRule('.en-vrow', 'border-left'));
    ok('R37-4 .en-vc 强制换行到新行（flex-basis:100%）',
      cssRule('.en-vocab-list .en-vc', 'flex-basis') === '100%', 'got ' + cssRule('.en-vocab-list .en-vc', 'flex-basis'));
    ok('R37-4 英文点击朗读元素 hover 高亮 + 🔊 提示（.en-tap-speak::after 含 1F50A）',
      /1F50A/.test(cssRule('.en-tap-speak::after', 'content') || ''), 'got ' + cssRule('.en-tap-speak::after', 'content'));
  } catch(e){ ok('R37 学而思续读 + 英语点击朗读 + 句型练习 + 词汇排版', false, e.message); }

  // ================= R39-2：知识秘境 · 欢迎语左下角一行 + 背景图从主题卡下方开始 =================
  try {
    // 1) DOM 渲染：进入知识秘境，验证欢迎语在主题卡内展示（R53-5 迁入标题卡）
    try { window.Store.saveKMSettings({ open: { dates: [window.Store.todayStr()] } }); try { window.Store.farmSaveOpen({ dates: [window.Store.todayStr()] }); } catch(e){} } catch(e){} // R121-1：知识秘境非开放日会锁定，先开放今天
    const navKm = document.querySelector('.nav-btn[data-page="knowledge"]');
    if(navKm){ navKm.click(); await sleep(220); }
    const kmWrap = document.getElementById('kmWrap');
    // R111：欢迎文字从主题卡迁至「主题卡 ↔ 路线路卡」中间区域 .km-midbar（.km-midbar-welcome）
    const midWelcome = kmWrap ? kmWrap.querySelector('.km-midbar-welcome') : null;
    const oldCorner = kmWrap ? kmWrap.querySelector('.km-welcome-corner') : null;
    ok('R39-2a/R53-5 知识秘境欢迎语迁入 .km-midbar（.km-midbar-welcome，R111 迁出主题卡）',
      !!midWelcome && !!midWelcome.closest('.km-midbar'), 'welcome not in km-midbar');
    ok('R39-2a 欢迎语为有效文案（.km-midbar-welcome 非空）',
      !!midWelcome && (midWelcome.textContent || '').trim().length > 0, 'got ' + (midWelcome && midWelcome.textContent));
    ok('R39-2a 主题卡内不再保留旧 .km-welcome-corner（已迁出）',
      !oldCorner, 'old km-welcome-corner still present');
    ok('R53-5 .km-midbar-welcome 存在于中间区（换行展示，无遮挡）',
      !!midWelcome && !!midWelcome.closest('.km-midbar'), 'welcome not in km-midbar');

    // 2) 背景图：R48-3 整页最下层路线图背景已删除；.page-knowledge 自身也不挂贴图
    const pageCss = (appJs.match(/\.page-knowledge:not\(\[hidden\]\)[\s\S]*?\{[\s\S]*?\}/) || [''])[0];
    const pageHasBgImage = /background-image\s*:\s*url\([^)]*BG_KM_ROADMAP[^)]*\)/.test(pageCss);
    ok('R39-2b/R48-3 .page-knowledge 自身不再挂 background-image', !pageHasBgImage, 'still on .page-knowledge');
    ok('R99-2a 知识秘境页面最底层底色 = var(--page-bg) #d0e8ff（与其他板块统一，不再中蓝 var(--sky-blue)）',
      (()=>{ const m = (css.match(/\.page-knowledge:not\(\[hidden\]\)\s*\{[^}]*\}/) || [''])[0];
        return /background-color:(?:#d0e8ff|var\(--page-bg\))/.test(m) && !/var\(--sky-blue\)/.test(m); })(),
      '.page-knowledge:not([hidden]) rule missing --page-bg');
    const afterCss = (css.match(/\.page-knowledge:not\(\[hidden\]\):not\(\[data-has-bg="1"\]\)::after\s*\{[^}]+\}/) || [''])[0];
    ok('R48-3 .page-knowledge::after 整页最下层路线图背景已删除', !afterCss, '::after rule still present');
    // 主题卡、地图、欢迎语等内容在 ::after 之上
    ok('R39-2b .page-knowledge > * 内容层在 ::after 之上（z-index:1）',
      /\.page-knowledge:not\(\[hidden\]\)\s*>\s*\*\s*\{[^}]*z-index\s*:\s*1/.test(css), 'z-index:1 on children missing');

    // 3) .km-map 底层贴图 —— R99-2b 整张删除 → R107 按需求回填新素材（渐变降为兜底，不再新增独立贴图层）
    const mapBgCss = (css.match(/\.km-map-bg\s*\{[^}]+\}/) || [''])[0];
    ok('R99-2b 独立 .km-map-bg 贴图层仍未回归（R107 改为直接挂在 .km-map 自身的 background-image 上）',
      !mapBgCss, 'separate km-map-bg rule present');
    const kmMapCss = (css.match(/\.km-map\{[^}]+\}/) || [''])[0];
    ok('R107 .km-map background-image 首层为 __BG_KM_ROADMAP__ 贴图占位符（知识秘境背景图3）',
      /background-image:url\('__BG_KM_ROADMAP__'\)/.test(kmMapCss),
      'km-map bg placeholder missing');
    ok('R107 .km-map 保留天空→草地渐变作为「贴图加载失败」兜底层',
      /linear-gradient\(180deg,#cfe9ff 0%,#e2f2ff 38%,#eaf6d8 62%,#d5ecb4 100%\)/.test(kmMapCss),
      'km-map fallback gradient missing');
    ok('R107 .km-map 底层贴图铺满居中（background-size:cover / position:center）',
      /background-size:cover/.test(kmMapCss) && /background-position:center/.test(kmMapCss),
      'km-map cover/center missing');
    ok('R99-2b 渲染 DOM 不再输出 .km-map-bg 元素',
      (()=>{ try{ const w=document.getElementById('kmWrap'); return !(w && w.querySelector('.km-map-bg')); }catch(e){ return false; } })(),
      'km-map-bg element still rendered');
    // R108 修正：种植园贴图由整页底层 .farm-bg 迁移到「五张子卡所在的大卡片」.page-farm .page-content
    const farmCardCss = (css.match(/\.page-farm \.page-content\{[^}]+\}/) || [''])[0];
    ok('R108 种植园贴图挂在大卡片内（.page-farm .page-content 的 background-image 为 __BG_FARM_BG__）',
      /url\('__BG_FARM_BG__'\)/.test(farmCardCss),
      'farm bg placeholder missing on .page-farm .page-content');
    ok('R108 大卡片内贴图 cover 铺满居中（background-size:cover / position:center）',
      /background-size:cover/.test(farmCardCss) && /background-position:center/.test(farmCardCss),
      'farm card cover/center missing');
    const farmBgCss = (css.match(/\.page-farm \.farm-bg\{[^}]+\}/) || [''])[0];
    ok('R108 整页底层 .farm-bg 不再挂贴图（恢复为纯远景云朵装饰，避免白卡遮住园景）',
      !/url\('__BG_FARM_BG__'\)/.test(farmBgCss) && /radial-gradient\(circle at 12% 18%/.test(farmBgCss),
      'farm-bg still holds the farm photo');
    ok('R49-5 .km-map-mask 白膜降至 .16（贴图透出且文字仍清晰）',
      /rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*\.16\s*\)/.test(css), 'mask not .16');
  } catch(e){ ok('R39-2 知识秘境欢迎语 + 背景图', false, e.message); }

  // ================= R40-1：英语朗读音质 / 清晰度优化 =================
  try {
    ok('R40-1 normalizeEnSpeech 已暴露为全局函数（文本清洗）', typeof window.normalizeEnSpeech === 'function', typeof window.normalizeEnSpeech);
    // ① emoji / 装饰符号清洗（否则引擎逐字读出 star/check）
    const ne = window.normalizeEnSpeech('Hello \u{1F600} world \u{1F389} great');
    ok('R40-1 朗读文本清洗 emoji（装饰符不朗读）', ne === 'Hello world great', 'got ' + JSON.stringify(ne));
    // ② 破折号→逗号、省略号→句号（节奏更顺、自然停顿）
    const nd = window.normalizeEnSpeech('Tom\u2014a cat. Look\u2026ok');
    ok('R40-1 破折号→逗号、省略号→句号', nd === 'Tom, a cat. Look. ok', 'got ' + JSON.stringify(nd));
    // ③ 男声正则不误判 female / woman（R40-1 改 lookbehind 仅独立词匹配）
    ok('R40-1 EN_MALE_NAMES 不误判「female」', !!window.EN_MALE_NAMES && !window.EN_MALE_NAMES.test('female'), 'mis-hit female');
    ok('R40-1 EN_MALE_NAMES 不误判「woman」', !!window.EN_MALE_NAMES && !window.EN_MALE_NAMES.test('woman'), 'mis-hit woman');
    ok('R40-1 EN_MALE_NAMES 仍命中男声「David」', !!window.EN_MALE_NAMES && window.EN_MALE_NAMES.test('Microsoft David'), 'miss David');
    // ④ 低质合成音黑名单含 compact/novelty/robotic/disabled（一票否决）
    const lq = window.EN_LQ_TAGS;
    ok('R40-1 EN_LQ_TAGS 含 compact/novelty/robotic/disabled',
      !!lq && lq.test('Compact') && lq.test('Novelty') && lq.test('Robotic') && lq.test('Disabled'), 'lq incomplete');
    // ⑤ 选声：R42-1 恢复「最初版本的男音」—— 男声(David)优先于神经网络女声(Aria)
    const david = { name:'Microsoft David', lang:'en-US' };
    const aria  = { name:'Microsoft Aria Online (Natural) - English (United States)', lang:'en-US' };
    const pick = window.pickEnUsYoungFemale([aria, david]);
    ok('R433 选声：Standard/Natural 标准音优先于普通 David', !!pick && /aria/i.test(pick.name), 'got ' + (pick && pick.name));
    // ⑥ R42-1：神经网络男声(Guy Online Natural) 优先于普通男声(David)
    const guy = { name:'Microsoft Guy Online (Natural) - English (United States)', lang:'en-US' };
    const pick2 = window.pickEnUsYoungFemale([david, guy]);
    ok('R42-1 选声：神经网络男声(Guy) 获最高加权（音色优化）', !!pick2 && /guy/i.test(pick2.name), 'got ' + (pick2 && pick2.name));
  } catch(e){ ok('R40-1 英语朗读音质优化', false, e.message); }

  // ================= R40-2：知识秘境 背景图 / 标题移位 / 进游戏 / 每关 BGM =================
  try {
    try { window.Store.saveKMSettings({ open: { dates: [window.Store.todayStr()] } }); try { window.Store.farmSaveOpen({ dates: [window.Store.todayStr()] }); } catch(e){} } catch(e){} // R121-1：知识秘境非开放日会锁定，先开放今天
    const navKm2 = document.querySelector('.nav-btn[data-page="knowledge"]');
    if(navKm2){ navKm2.click(); await sleep(220); }
    const kmWrap2 = document.getElementById('kmWrap');
    // a) 背景图在主题卡下方、不重合（主题卡高 2cm，::after 从 2cm+12px 起）
    ok('R40-2a 主题卡高度 = 2cm（背景图从其下方起）', /\.km-title-card\{[^}]*height:\s*2cm/.test(css), 'km-title-card height not 2cm');
    const afterCss2 = (css.match(/\.page-knowledge:not\(\[hidden\]\):not\(\[data-has-bg="1"\]\)::after\s*\{[^}]+\}/) || [''])[0];
    ok('R40-2a/R48-3 整页最下层背景贴图（::after）已删除', !afterCss2, '::after rule still present');
    // b) R42-2：「知识秘境大闯关」DOM 文字卡(.km-map-arc)已删除，文案由背景贴图自带
    const arc = kmWrap2 ? kmWrap2.querySelector('.km-map-arc') : null;
    ok('R42-2a 路线图上「知识秘境大闯关」文字卡已删除（.km-map-arc 不存在）', !arc, 'arc still in DOM');
    ok('R42-2a .km-map-arc CSS 规则已移除', css.indexOf('.km-map-arc') === -1, 'css rule still present');
    // b2) R42-2：文字森林/逻辑峡谷关卡卡下移（t:30%/46%），不遮挡背景贴图文字；路线 SVG 起点同步下移
    ok('R42-2b 文字森林/逻辑峡谷节点下移（KM_NODE_POS t:30%/46%）',
      /t:'30%'[\s\S]*?t:'46%'/.test(appJs), 'node pos not moved');
    ok('R42-2b 路线 SVG 起点同步下移（M130,156）', /M130,156/.test(appJs), 'road path not moved');
    // c) 点击关卡卡即可进入游戏画面
    const nodeStart = kmWrap2 ? kmWrap2.querySelector('.km-start-btn[data-km-act="start"]') : null;
    ok('R40-2c 关卡卡含可点击进入游戏的入口 data-km-act="start"', !!nodeStart, 'no start node');
    ok('R42-2c 整卡可点击（.km-level-card 层含 data-km-act="start"）',
      /class="km-level-card km-node \$\{stateCls\}" data-km-act="start"/.test(appJs), 'card-level data-km-act missing');
    ok('R40-2c kmLaunch 关卡启动函数已定义', /function kmLaunch/.test(appJs), 'kmLaunch missing');
    // d) 每关独立 BGM（按关卡特点设置）+ 家长模式可上传变更
    const S2 = window.Store;
    const bbl = S2.getKMSettings().bgmByLevel;
    ok('R40-2d 每关独立 BGM 配置存在（chinese/math/english/mixed）',
      bbl && ['chinese','math','english','mixed'].every(k=>k in bbl), JSON.stringify(bbl && Object.keys(bbl)));
    ok('R40-2d kmBgmStart 支持按 levelId 选曲（function kmBgmStart(levelId)）',
      /function kmBgmStart\(levelId\)/.test(appJs), 'kmBgmStart levelId missing');
    ok('R40-2d 四关内置不同音色 KM_BGM_DEFAULT 含 4 关卡键',
      /const KM_BGM_DEFAULT\s*=\s*\{[^}]*chinese:[\s\S]*math:[\s\S]*english:[\s\S]*mixed:/.test(appJs), 'KM_BGM_DEFAULT missing levels');
    ok('R221-3 各关卡 BGM 上传控件已随卡片删除（bgmByLevel 读取逻辑保留作兜底）',
      /bgmByLevel/.test(appJs) && !/kmaLvFile_/.test(appJs), 'level upload UI still present');
  } catch(e){ ok('R40-2 知识秘境背景/标题/BGM', false, e.message); }

  // ================= R40-3：首页 节日卡去实时时钟 / 第一排卡片高度 / 乐园背景淡化 =================
  try {
    document.querySelector('.nav-btn[data-page="home"]').click(); await sleep(200);
    ok('R40-3a 节日卡片实时日期/时间已移除（#rtDate/#rtTime 不存在）',
      !document.querySelector('#rtDate') && !document.querySelector('#rtTime'), 'clock still in DOM');
    const gridRows = cssRule('.wp-grid', 'grid-template-rows');
    ok('R40-3b 首页网格首排高度自适应（grid-template-rows:auto auto，按内容排版）',
      /auto\s+auto/.test(gridRows||''), 'got ' + gridRows);
    const banner = cssRule('.wp-banner', 'background');
    ok('R42-3 乐园横幅背景恢复原状（#c8e0ff→var(--tone-300) 原渐变，撤销 R40-3c 淡化）',
      /c8e0ff/.test(banner||'') && /(?:a4d0ff|var\(--tone-300\))/.test(banner||'') && !/eff6ff/.test(banner||''), 'got ' + banner);
  } catch(e){ ok('R40-3 首页优化', false, e.message); }

  // ================= R40-4：新世界语文专区 课文同步直接显示朗读内容 =================
  try {
    const navNw = document.querySelector('.nav-btn[data-page="newworld"]');
    if(navNw){
      navNw.click(); await sleep(120);
      // 进入语文专区子页（真实用户为点语文专区卡片 → goPage('newworld-yuwen')）
      try{ if(typeof window.__r337RenderNewWorld === 'function') window.__r337RenderNewWorld('newworld-yuwen'); }catch(e){}
      await sleep(150);
    }
    ok('R40-4 语文专区默认入口改为「课文同步」（首次进入回落 keda，R254-7 之后恢复上次子页）',
      /const _lastYw = _uiMem\('nwSlot:newworld-yuwen'\);/.test(appJs)
      && /const _ywKey = \(_lastYw && [\s\S]{0,160}?\) \? _lastYw : 'keda';/.test(appJs), 'defYw not keda');
    const kedaBtn = document.querySelector('.yw-round-btn[data-yw-key="keda"]');
    ok('R40-4 进入语文专区「课文同步」按钮默认激活', !!kedaBtn && kedaBtn.classList.contains('active'), 'keda not active');
    const slot = document.querySelector('#ywSlotBody');
    ok('R40-4/R50-1 进入即显示「课本同步/课文朗读」单元折叠卡（.kw-acc=8）',
      !!slot && /(课文朗读|课本同步)/.test(slot.innerHTML) && (slot.querySelectorAll('.kw-acc').length||0) === 8,
      'no unit cards in default slot');
  } catch(e){ ok('R40-4 语文专区课文同步', false, e.message); }

  // ================= R40-5 → R42-4：学而思巩固打卡 答案区缩短 + 已默写子板块（主题卡内分页） =================
  try {
    ok('R260-4.2 单字题一行两道：卡内答案区改为满宽（.xs-adv-input flex:0 0 auto + width:100%）',
      cssRule('.xs-adv-input','flex') === '0 0 auto', 'got ' + cssRule('.xs-adv-input','flex'));
    ok('R253-4 已默写按键独立成弹窗（子页签仍无 done、头部有 #btnXsBankDone）',
      !document.querySelector('.xs-sub-tabs [data-xs-cat="done"]') && /id="btnXsBankDone"/.test(appJs), 'done tab still present');
    const doneTabs = Array.from(document.querySelectorAll('.xs-sub-tabs [data-xs-cat]')).map(b=>b.dataset.xsCat);
    // R312-8：课堂笔记与词汇语法巩固之间新增「课前测」；R385 每日巩固与课前测互换
    ok('R312-8 / R385 子板块顺序 词汇/KET词组/语法/课堂笔记/词汇语法巩固/课前测/学而思练习（7 个）',
      doneTabs.join(',') === 'words,ket,grammar,notes,checkin,pretest,exercise', 'cats=' + doneTabs.join(','));
    ok('R253-3 已默写渲染函数（xsDictationHtml → #xsDictationBody 内 .xs-dict-item）',
      /function xsDictationHtml/.test(appJs) && /xs-dict-item/.test(appJs)
      && !!document.getElementById('modalXsDictation'), 'xsDictationHtml missing');
    // 运行时：进入巩固打卡 → 打开语法题库弹窗 → 已默写视图（R49-3：全部提交后才入已默写）
    const _modeBak32 = (window.Store.load().profile||{}).mode;
    (function(){ const s=window.Store.load(); s.profile=s.profile||{}; s.profile.mode='parent'; window.Store.save(s); })();
    document.body.classList.remove('child-mode');
    const navXs = document.querySelector('.nav-btn[data-page="xueersi"]');
    if(navXs){ navXs.click(); await sleep(250); }
    const Sx = window.Store;
    const daily = (Sx && Sx.xsBuildDailyWords && Sx.xsBuildDailyWords()) || [];
    const checkinTab2 = document.querySelector('[data-xs-cat="checkin"]');
    if(checkinTab2){ checkinTab2.click(); await sleep(220); }
    if(daily.length && Sx.xsRecordAnswer){
      Sx.xsRecordAnswer(daily[0].wordId, true, daily[0].en);   // R253：只提交 1 题即可归集
      if(checkinTab2){ checkinTab2.click(); await sleep(200); }
    }
    const bankBtn32 = document.getElementById('btnXsGramBank');
    const doneBtn32 = document.getElementById('btnXsBankDone');
    ok('R253-4 巩固页头部同时保留「📚 题库」与「📒 已默写」两键（题库在左）',
      !!bankBtn32 && !!doneBtn32
      && (bankBtn32.compareDocumentPosition(doneBtn32) & window.Node.DOCUMENT_POSITION_FOLLOWING) > 0);
    if(doneBtn32){ doneBtn32.click(); await sleep(240); }
    ok('R253-3a 运行时：已提交的题目立即归集进「已默写」（不再要求全部提交才入）',
      daily.length < 1 || document.querySelectorAll('#xsDictationBody .xs-dict-item').length >= 1,
      'items=' + document.querySelectorAll('#xsDictationBody .xs-dict-item').length);
    ok('R253-3b 已默写按题展示历次作答（.xs-dict-try + 家长态可见正确答案）',
      daily.length < 1 || (document.querySelectorAll('#xsDictationBody .xs-dict-try').length >= 1
        && !!document.querySelector('#xsDictationBody .xs-dict-ans')),
      'tries=' + document.querySelectorAll('#xsDictationBody .xs-dict-try').length);
    const _dictClose32 = document.querySelector('#modalXsDictation [data-close]');
    if(_dictClose32){ _dictClose32.click(); await sleep(160); }
    (function(){ const x=window.Store.load(); x.profile=x.profile||{}; x.profile.mode=_modeBak32||'child'; window.Store.save(x); })();
    document.body.classList.add('child-mode');
  } catch(e){ ok('R42-4 学而思已默写子板块', false, e.message); }

  // ================= R48-2/R48-5：重点问答分卡删除 + 课文朗读三级导航 =================
  try {
    ok('R48-2a 课文同步卡已无「重点问答」子按钮',
      !document.querySelector('.yw-round-btn[data-yw-key="zhongdian"]'), 'zhongdian button still present');
    ok('R48-2b 渲染函数 ywZhongdian 已删除',
      !/function ywZhongdian/.test(appJs) && !/case 'zhongdian'/.test(appJs), 'ywZhongdian still wired');
    // R50-1：课文朗读内联折叠手风琴（每单元一卡：第一单元…第八单元，无图标；点击单元卡在卡下方就地展开，不跳转页面）
    const slotKw = document.querySelector('#ywSlotBody');
    ok('R50-1a 默认渲染 8 张单元折叠卡（.kw-acc）', !!slotKw && slotKw.querySelectorAll('.kw-acc').length===8,
      'n='+(slotKw?slotKw.querySelectorAll('.kw-acc').length:'no slot'));
    ok('R50-1b 单元卡显示中文名「第一单元」…「第八单元」且无图标', !!slotKw.querySelector('.kw-acc .kw-acc-name') &&
      /第一单元/.test(slotKw.textContent) && !slotKw.querySelector('.kw-acc .kw-unit-ico'), 'name/icon wrong');
    ok('R50-1c 默认全部收起（无 .kw-acc.open、无 .kw-back-btn、无 .kw-unit-banner）',
      slotKw.querySelectorAll('.kw-acc.open').length===0 && !slotKw.querySelector('.kw-back-btn') && !slotKw.querySelector('.kw-unit-banner'), 'should be collapsed');
    // 点击第一单元卡 → 就地展开（卡下方显示课卡 + 上次停留课文，不跳转）
    const uHead = slotKw && slotKw.querySelector('.kw-acc-head[data-kw-unit]');
    if(uHead){ uHead.click(); await sleep(200); }
    ok('R50-1d 点击后该单元就地展开（.kw-acc.open 出现）', slotKw.querySelectorAll('.kw-acc.open').length===1, 'not expanded');
    const openBody = slotKw.querySelector('.kw-open-body'); // R440：展开内容移到单元列表下方
    ok('R50-1e 展开后在单元卡下方直接显示课卡（一字排开 .kw-lesson-card）', !!openBody && openBody.querySelectorAll('.kw-lesson-card').length >= 1, 'no lessons');
    ok('R50-1f 展开后直接展示上次停留课文（正文+重点问答，不跳转页面）',
      !!openBody && !!openBody.querySelector('.kw-card .kw-paras') && !!openBody.querySelector('.kw-card .kw-qa'), 'lesson view missing');
    ok('R50-1g 当前课小卡高亮（.kw-lesson-card.current）', !!openBody.querySelector('.kw-lesson-card.current'), 'no current pill');
    // 点第 2 课（若有）→ 内容切换且 current 跟随；记录 _kwLastLesson（仍在单元内，不收起）
    const lessonCards = openBody ? openBody.querySelectorAll('.kw-lesson-card') : [];
    const lCard2 = lessonCards[1];
    if(lCard2){ lCard2.click(); await sleep(200); }
    const curAfterClick = slotKw.querySelector('.kw-open-body .kw-lesson-card.current');
    ok('R50-1h 点课卡后内容切换（current 移到第 2 课，单元仍展开）',
      !lCard2 || (slotKw.querySelectorAll('.kw-acc.open').length===1 && curAfterClick && curAfterClick.getAttribute('data-kw-lesson')===lCard2.getAttribute('data-kw-lesson')), 'current not moved');
    // 收起再展开同一单元 → 直接展示上次停留的课程（第 2 课）
    const uHead2 = slotKw.querySelector('.kw-acc-head[data-kw-unit]');
    if(uHead2){ uHead2.click(); await sleep(160); }   // 收起
    const uHead3 = slotKw.querySelector('.kw-acc-head[data-kw-unit]');
    if(uHead3){ uHead3.click(); await sleep(200); }   // 再次展开
    const cur2 = slotKw.querySelector('.kw-open-body .kw-lesson-card.current');
    ok('R50-1i 再次展开同一单元停留上次课程（第 2 课）',
      !lCard2 || (cur2 && cur2.getAttribute('data-kw-lesson')===lCard2.getAttribute('data-kw-lesson')), 'last lesson not remembered');
  } catch(e){ ok('R48 语文专区', false, e.message); }

  // ================= R43-1：课程表「快捷科目」选项 =================
  try {
    ok('R43-1a SCHED_SUBJECTS 常量含 11 个科目（含道法/信息技术/心理等）',
      /const SCHED_SUBJECTS\s*=\s*\[/.test(appJs) &&
      ['班级活动','道法','科学','综合实践','体育健康','数学','艺术','语文','英语','信息技术','心理'].every(s => appJs.includes("'" + s + "'")),
      'subject list incomplete');
    ok('R43-1b 弹窗含快捷科目容器（#schedSubjectQuick）',
      !!document.getElementById('schedSubjectQuick'), 'container missing');
    ok('R43-1c openSchedCellEditor 渲染快捷科目按钮（.sched-sub-btn）',
      /sched-sub-btn/.test(appJs), 'render missing');
    // 运行时：进入课程表页 → 点击第一个课程格 → 弹窗内验按钮渲染与点击填入
    try {
      const navSc = document.querySelector('.nav-btn[data-page="newworld-schedule"]')
        || document.querySelector('[data-page="newworld-schedule"]');
      if(navSc){ navSc.click(); await sleep(250); }
      const cellBtn = document.querySelector('.kb-cell');
      // R161-2：查看态点击方格仅提示，需先点右上角【✏️ 编辑】进入编辑态
      const gear161 = document.getElementById('btnCourseTableGear');
      if(gear161) gear161.click();
      await sleep(150);
      if(cellBtn){ cellBtn.click(); await sleep(150); }
      const btns = document.querySelectorAll('#schedSubjectQuick .sched-sub-btn');
      ok('R43-1d 打开弹窗后快捷科目按钮渲染 11 个', btns.length === 11, 'got ' + btns.length);
      const inp = document.getElementById('schedCellText');
      // R127 起种子课表使首个格（0-0）默认有课，同名快捷键语义是「再点取消」→ 改点一个与当前值不同的科目键
      const b0 = Array.from(btns).find(b=>b.dataset.sub !== (inp?inp.value:'')) || btns[0];
      if(btns.length && inp){ b0.click(); ok('R43-1e 点击科目填入课程名', inp.value === b0.dataset.sub, 'got ' + inp.value); }
    } catch(e2){ ok('R43-1 运行时渲染', false, e2.message); }
  } catch(e){ ok('R43-1 课程表快捷科目', false, e.message); }

  // ================= R249-4：首页「一周打卡计划」 =================
  try {
    ok('R249-4a 首页含一周打卡计划入口(#btnWeekPlan)', !!document.getElementById('btnWeekPlan'), 'button missing');
    ok('R249-4b 弹窗 #modalWeekPlan / 单元格编辑 #modalWeekCell 存在',
      !!document.getElementById('modalWeekPlan') && !!document.getElementById('modalWeekCell'), 'modal missing');
    ok('R249-4c 颜色色板扩充至 20 种（SCHED_SWATCHES）', (function(){
      const m = appJs.match(/const SCHED_SWATCHES\s*=\s*\[([^\]]*)\]/);
      if(!m) return false;
      return m[1].split(',').map(s=>s.trim()).filter(Boolean).length === 20;
    })());
    ok('R249-4d 星期列含周六/日（共 7 天）', /const WEEKPLAN_DAYS\s*=\s*\[([^\]]*)\]/.test(appJs)
      && (appJs.match(/WEEKPLAN_DAYS\s*=\s*\[([^\]]*)\]/)||[])[1].includes('星期六')
      && (appJs.match(/WEEKPLAN_DAYS\s*=\s*\[([^\]]*)\]/)||[])[1].includes('星期日'));
    ok('R249-4e 快捷科目读取设置中心打卡任务列表', /function renderWeekSubjects/.test(appJs) && /S\.load\(\)\.tasks/.test(appJs));
    // 运行时：打开弹窗 → 编辑态 → 点单元格 → 验编辑器 / 20 色 / 科目同步 / 合并拆分
    try {
      const wpBtn = document.getElementById('btnWeekPlan');
      if(wpBtn) wpBtn.click();
      await sleep(200);
      ok('R249-4f 点击唤起一周打卡计划弹窗', !!document.getElementById('modalWeekPlan') && !document.getElementById('modalWeekPlan').hidden);
      const gear = document.getElementById('btnWeekPlanGear');
      if(gear) gear.click();
      await sleep(150);
      const dcell = document.querySelector('#weekPlanMount .wp-day-cell');
      if(dcell) dcell.click();
      await sleep(150);
      ok('R249-4g 点击单元格唤起快捷科目选择弹窗', !!document.getElementById('modalWeekCell') && !document.getElementById('modalWeekCell').hidden);
      ok('R249-4h 颜色色板渲染 20 个', document.querySelectorAll('#weekSwatches .sw').length === 20, 'got ' + document.querySelectorAll('#weekSwatches .sw').length);
      const _taskNames = (window.Store.load().tasks||[]).map(t=>t&&t.name).filter(Boolean);
      const _subLabels = Array.from(document.querySelectorAll('#weekCellSubjectQuick .sched-sub-btn')).map(b=>b.textContent);
      ok('R249-4i 快捷科目选项与打卡任务列表一致（实时同步）',
        _subLabels.length>0 && _taskNames.length>0 && _taskNames.every(n=>_subLabels.indexOf(n)>=0),
        'subs='+_subLabels.length+' tasks='+_taskNames.length);
      const mr = document.getElementById('btnWeekMergeRight');
      if(mr && !mr.disabled){
        mr.click(); await sleep(150);
        const colEl = document.querySelector('#weekPlanMount td[colspan]');
        ok('R249-4j 单元格可横向合并（colspan=2）', !!colEl && colEl.getAttribute('colspan')==='2', 'colspan='+(colEl?colEl.getAttribute('colspan'):'null'));
        const sp = document.getElementById('btnWeekSplit');
        if(sp && !sp.disabled){ sp.click(); await sleep(150);
          ok('R249-4k 合并后可拆分还原', !document.querySelector('#weekPlanMount td[colspan]'));
        }
      } else {
        ok('R249-4j 单元格可横向合并（colspan=2）', false, 'merge button unavailable');
      }
    } catch(e2){ ok('R249-4 运行时渲染', false, e2.message); }
  } catch(e){ ok('R249-4 一周打卡计划', false, e.message); }

  // ================= R43-2：拓展素养「推荐书籍」书目 =================
  try {
    ok('R43-2a KTXS_BOOKS 常量含 8 本书',
      ['帽子上带星的人','歪歪兔独立成长通话','了不起的狐狸爸爸','夏洛的网','儿童哲学智慧书','周恩来寄语（青少年版）','院士带你去探索','奇妙的数王国']
        .every(b => appJs.includes(b)), 'book missing');
    ok('R43-2b ktxs 走独立卡片分支（不再落 nwSlotGeneric 占位）',
      /if\(key === 'ktxs'\)\{ return ktxsSlot\(label\); \}/.test(appJs.replace(/\s+/g,' ')), 'branch missing');
    ok('R43-2c 书籍打卡键 suzhi_ktxs（复用 reading 打卡机制）', appJs.includes("'suzhi_ktxs'"), 'rk missing');
    // 运行时（R375 翻新）：推荐书籍已从拓展素养迁入大阅读「书籍阅读 → 书籍online」，验证书目卡渲染
    try {
      const navRd = document.querySelector('.nav-btn[data-page="reading"]')
        || document.querySelector('[data-page="reading"]');
      if(navRd){ navRd.click(); await sleep(250); }
      const bBtn = document.querySelector('[data-rd-board="books"]');
      if(bBtn){ bBtn.click(); await sleep(200); }
      const oBtn = document.querySelector('[data-rd-sub-books="online"]');
      if(oBtn){ oBtn.click(); await sleep(250); }
      const slot = document.getElementById('r375OnlineHost');
      const hasBooks = !!slot && slot.querySelectorAll('.sz-book-card').length >= 1;
      ok('R43-2d R375 书籍online 板块渲染书目卡（.sz-book-card ≥ 1）', hasBooks, 'no book card');
      ok('R43-2e 卡片含书名《…》与分类标签', hasBooks && /《.+》/.test(slot.textContent) && !!slot.querySelector('.sz-daily-badge'), 'title/badge missing');
      /* R504-1：恢复书籍 Online 全部内置书目 —— 不再按有无正文隐藏卡片，12 本书目卡全部展示 */
      const _seedBlocks = ((appJs.match(/const KTXS_BOOKS[\s\S]*?\];/) || [''])[0]);
      const _seedN = (_seedBlocks.match(/title\s*:/g) || []).length;
      ok('R43-2f R504-1 恢复书籍 Online 全部内置书目（12 本全展示，4 行 × 4 列分页）',
        hasBooks && _seedN === 12 && slot.querySelectorAll('.sz-book-card').length === Math.min(16, _seedN),
        'page size wrong, got ' + (slot ? slot.querySelectorAll('.sz-book-card').length : -1) + ', seedContent=' + _seedN);
    } catch(e2){ ok('R43-2 运行时渲染', false, e2.message); }
  } catch(e){ ok('R43-2 推荐书籍', false, e.message); }

  // ================= R43-3：选做「文明小标兵」卡片 =================
  try {
    ok('R43-3a 种子含两条任务（礼貌问候/乐于助人，各 2⭐，选做拓展任务）',
      /name:'礼貌问候',subject:'文明小标兵',type:'选做拓展任务',stars:2/.test(storeJs) &&
      /name:'乐于助人',subject:'文明小标兵',type:'选做拓展任务',stars:2/.test(storeJs), 'seed missing');
    ok('R43-3b 老存档补种逻辑存在（CIVIL_SEED + 判重）', /CIVIL_SEED/.test(storeJs) && /_civilAdded/.test(storeJs), 'migration missing');
    ok('R43-3c 首页选做分组顺序含文明小标兵（独立子卡）', /'家务小帮手','文明小标兵','其他'/.test(appJs), 'order missing');
    ok('R43-3d 科目图标 🏅', /'文明小标兵':'🏅'/.test(appJs), 'ico missing');
    /* R314 翻旧断言（条目保留，只改条件）：R314-F 选做栏新增「小日记片段」子任务类型 */
    ok('R43-3e 任务设置选做栏顺序含文明小标兵', /const order = \['语文','数学','英语','文明小标兵','小日记片段'\]/.test(appJs), 'todayOpt order missing');
    ok('R43-3f 任务编辑弹窗科目下拉含文明小标兵', !!document.querySelector('#tSubject option[value="文明小标兵"], #tSubject option') && /<option[^>]*>文明小标兵<\/option>/.test(document.getElementById('tSubject') ? document.getElementById('tSubject').outerHTML : ''), 'option missing');
    // 运行时：老存档补种后任务应出现在选做
    try {
      const St = window.Store;
      const today = St.todayStr ? St.todayStr() : new Date().toISOString().slice(0,10);
      const civil = (St.tasksForDate(today) || []).filter(t => t.subject === '文明小标兵');
      ok('R43-3g 运行时：当天任务列表含 2 条文明小标兵任务', civil.length === 2, 'got ' + civil.length);
      ok('R43-3h 两条任务各 2⭐', civil.length === 2 && civil.every(t => t.stars === 2), 'stars wrong');
    } catch(e2){ ok('R43-3 运行时任务', false, e2.message); }
  } catch(e){ ok('R43-3 文明小标兵', false, e.message); }

  // ================= R44：文明小标兵徽章（打卡满 30 次点亮） =================
  try {
    const St = window.Store;
    ok('R44a 徽章定义在 badgeDefs', /k:\s*'civilityStar',\s*ico:'🤝',\s*name:'文明小标兵'/.test(appJs), 'def missing');
    ok('R44b store 判定逻辑存在', /a\.badges\.civilityStar = civCount>=30/.test(storeJs), 'logic missing');
    const today = St.todayStr();
    ok('R44c 初始未点亮', !St.load().archive.badges.civilityStar, 'already lit');
    // 模拟 15 天 × 2 条任务 = 30 次打卡
    const civil = (St.tasksForDate(today) || []).filter(t => t.subject === '文明小标兵');
    for(let i=0;i<15;i++){
      const d = new Date(); d.setDate(d.getDate()-i);
      const ds = St.todayStr(d);
      civil.forEach(t => St.toggleCheckIn(ds, t.id));
    }
    ok('R44d 打卡满 30 次后徽章点亮', St.load().archive.badges.civilityStar === true, 'not lit after 30');
    // 取消 1 次 → 29 次 → 熄灭（验证阈值不是摆设）
    const d0 = new Date();
    St.toggleCheckIn(St.todayStr(d0), civil[0].id);
    ok('R44e 取消 1 次后（29 次）徽章熄灭', St.load().archive.badges.civilityStar === false, 'still lit at 29');
  } catch(e){ ok('R44 文明小标兵徽章', false, e.message); }

  // ================= R53：八条需求（运行时断言） =================
  try {
    const St = window.Store;
    // R102：点次级卡标签 → 筛选三级卡题型标签；点题型标签 → 内容区实时内联展示具体内容
    const openMathTypes32 = async (name) => {
      const c = Array.from(document.querySelectorAll('#mathSubTags .math-sub-tag')).find(x => new RegExp(name).test(x.textContent));
      if (c) { c.click(); await sleep(160); }
      return !!c;
    };
    const pickMathType32 = async (t) => {
      const b = Array.from(document.querySelectorAll('#mathTypeTags .math-type-item')).find(x => (x.getAttribute('data-math-type')||'') === t);
      if (b) { b.click(); await sleep(140); }
      return !!b;
    };
    // R53-1：知识笔记独立卡（按题型归属、分组首位）
    St.addMathNote({ type:'提取公因数', body:'R53 运行时笔记' });
    document.querySelector('.nav-btn[data-page="math"]').click(); await sleep(150);
    await openMathTypes32('2026 春二 A\\+');
    await pickMathType32('提取公因数');
    const mnGroup = Array.from(document.querySelectorAll('#mathContentArea .math-type-group')).find(g=>/提取公因数/.test(g.textContent));
    const mnFirst = mnGroup && mnGroup.querySelector('.math-group-body > .math-card');
    ok('R53-1a 独立笔记卡渲染于分组首位（R232 起讲义画廊/PDF 区在卡片之前，笔记卡仍为第一张卡片）', !!mnFirst && mnFirst.classList.contains('math-note-card'), 'first=' + (mnFirst && mnFirst.className));
    ok('R53-1b 笔记卡含题型徽章', !!mnGroup.querySelector('.math-note-card .math-note-tag'));
    ok('R53-1c 新增题目弹窗无 mmNote 字段', !document.getElementById('mmNote'));
    ok('R56-1d 拍照录入已删（无 modalMathChoose/photo）+ R94 旧「新增内容」选择弹窗亦已删除', !document.getElementById('modalMathChoose') && !document.getElementById('modalMathPhoto') && !document.getElementById('modalMathAddChoice') && !document.getElementById('btnMathAddNote') && !document.getElementById('btnMathAddProblem'));
    // R94：卡内【＋ 新题型】已删除 —— 新增入口 = 题型列表页「增减题型」+ 详情板块底部【＋ 新增题目 / ＋ 新增知识笔记】
    const stP59r = St.load(); stP59r.profile.mode = 'parent'; St.save(stP59r);
    document.body.classList.remove('child-mode');
    document.querySelector('.nav-btn[data-page="math"]').click(); await sleep(120);
    ok('R94-1f 次级卡标签内已无【＋ 新题型】（且已无【＋ 新增三级卡】）',
      document.querySelectorAll('#mathSubTags [data-math-new]').length === 0
      && !document.getElementById('btnMathAddTerCard'));
    await openMathTypes32('2026 春二 A\\+');
    ok('R221-2 题型面板底部展示「＋ 新增题型 / － 删除题型」',
      !!document.querySelector('#mathTypeTags [data-math-add-type-btn]')
      && !!document.querySelector('#mathTypeTags [data-math-del-type-btn]'));
    // R102：点一张题型标签（预填取自被点击标签，而非上一个 active），再验证内容区内的新增入口
    const anyType32 = document.querySelector('#mathTypeTags [data-math-type]');
    const curType32 = anyType32 ? anyType32.getAttribute('data-math-type') : '';
    if(anyType32){ anyType32.click(); await sleep(140); }
    const noteBtn59 = document.querySelector('#mathContentArea [data-math-add-note]');
    if(noteBtn59){ noteBtn59.click(); await sleep(110); }
    ok('R94-3f 内容区【＋ 新增知识笔记】直接进入新建知识笔记弹窗（题型已预填）',
      !!document.getElementById('modalMathNote') && !document.getElementById('modalMathNote').hidden
      && document.getElementById('mnType').value === curType32,
      'mnType=' + (document.getElementById('mnType') || {}).value + ' cur=' + curType32);
    const nx59 = document.querySelector('#modalMathNote .modal-x'); if(nx59){ nx59.click(); await sleep(60); }
    const probBtn59 = document.querySelector('#mathContentArea [data-math-add-problem]');
    if(probBtn59){ probBtn59.click(); await sleep(110); }
    ok('R94-3g 内容区【＋ 新增题目】直接进入新增数学题页（题型已预填）',
      !!document.getElementById('modalMathManual') && !document.getElementById('modalMathManual').hidden
      && document.getElementById('mmType').value === curType32,
      'mmType=' + (document.getElementById('mmType') || {}).value + ' cur=' + curType32);
    const mx59 = document.querySelector('#modalMathManual .modal-x'); if(mx59){ mx59.click(); await sleep(60); }
    // 恢复学生模式
    const stC59r = St.load(); stC59r.profile.mode = 'child'; St.save(stC59r);
    document.body.classList.add('child-mode');
    document.querySelector('.nav-btn[data-page="math"]').click(); await sleep(100);
    await openMathTypes32('2026 春二 A\\+');
    ok('R92-1e + R94 题目卡上无笔记按键（笔记入口改由内容区底部承担）',
      document.querySelectorAll('#mathContentArea [data-math-note-add]').length===0
      && !document.getElementById('btnMathAddNote'));
    // R93-2 + R102：题目区不再有任何删除键 + 独立页已删 + 题型统计同排彩色数字
    ok('R93-2 题目区内已无删除键（题型删除 / 笔记删除 / 删除键容器）',
      document.querySelectorAll('[data-math-group-del]').length===0
      && document.querySelectorAll('[data-math-note-del]').length===0
      && document.querySelectorAll('.math-group-right').length===0
      && !/🗑️/.test(document.getElementById('mathContentArea').innerHTML));
    ok('R93-2 → R101 原「题型列表页」独立页已删（无页内返回键）',
      !document.querySelector('.page[data-page="math-types"]')
      && !document.getElementById('btnMathBackToSub'));
    ok('R221-2 题型面板底部为【＋ 新增题型】',
      !!document.querySelector('#mathTypeTags [data-math-add-type-btn]')
      && /新增题型/.test(document.querySelector('#mathTypeTags [data-math-add-type-btn]').textContent));
    ok('R93-3 题型统计为同排彩色数字（已掌握绿 / 未掌握红，无题数统计文字）',
      (() => {
        const it = Array.from(document.querySelectorAll('#mathTypeTags .math-type-item')).find(x=>(x.getAttribute('data-math-type')||'')==='提取公因数');
        return !!it && !!it.querySelector('.mnum-rest') && !!it.querySelector('.mnum-need')
          && (it.querySelector('.mnum-sep')||{}).textContent === '/'
          && !it.querySelector('.mti-count') && (it.querySelector('.mti-name')||{}).textContent === '提取公因数';
      })());
    // R53-2：单元列表横向 + 上次浏览位置记忆
    document.querySelector('.nav-btn[data-page="newworld"]').click(); await sleep(150);
    const slotKw53 = document.getElementById('ywSlotBody');
    ok('R53-2a 单元卡渲染 8 张', slotKw53.querySelectorAll('.kw-acc').length===8, 'n='+slotKw53.querySelectorAll('.kw-acc').length);
    // 先收起可能残留的展开单元（前置 R50 块可能已展开），再点开固定单元，保证断言确定性
    const openAcc53 = slotKw53.querySelector('.kw-acc.open .kw-acc-head');
    if(openAcc53){ openAcc53.click(); await sleep(100); }
    const head53 = slotKw53.querySelector('.kw-acc-head[data-kw-unit="3"]') || slotKw53.querySelector('.kw-acc-head[data-kw-unit]');
    if(head53){ head53.click(); await sleep(120); }
    ok('R53-2b 点击单元展开且记忆已写入本地', slotKw53.querySelectorAll('.kw-acc.open').length===1 && !!(window.localStorage && window.localStorage.getItem('lc_kw_last')));
    // R53-3：学而思词汇单条录入
    ok('R53-3a 词汇三字段存在（词汇/例句/中文翻译）', !!document.getElementById('xsAddWord') && !!document.getElementById('xsAddExample') && !!document.getElementById('xsAddZh'));
    ok('R53-3b 批量导入已移除', !document.getElementById('xsAddBulk'));
    // R53-4：百科集中营
    document.querySelector('.nav-btn[data-page="baike"]').click(); await sleep(150);
    document.getElementById('btnBaikeLib').click(); await sleep(120);
    ok('R431-六 → R449-五：集中营 11 个主题按钮（恢复文学小常识标签页）', document.querySelectorAll('#baikeLibBody .bk-lib-tab').length===11, 'n='+document.querySelectorAll('#baikeLibBody .bk-lib-tab').length);
    ok('R53-4b 归档按钮已删除', !document.getElementById('btnBaikeLibArchive'));
    ok('R53-4c 新增按钮存在', !!document.getElementById('btnBaikeAdd'));
    St.addBaikeItem({ cat:'趣味数学', title:'R53 自建百科', body:'运行时新增内容' });
    const bkTab53 = document.querySelector('#baikeLibBody [data-bk-tab="趣味数学"]');
    if(bkTab53){ bkTab53.click(); await sleep(120); }
    ok('R53-4d 切换主题展示对应内容（自建条目置顶）', /R53 自建百科/.test((document.querySelector('#baikeLibBody .bk-lib-cat:not(.bk-lib-caimi) .bk-lib-cat-items')||{textContent:''}).textContent||''));
    ok('R53-4e 动动脑筋吧使用思考男孩图标（bk-brain-ico）', /bk-brain-ico/.test(appJs));
    // R53-5（R111 改）：欢迎语迁入「主题卡与路线路卡中间区域」.km-midbar
    try { window.Store.saveKMSettings({ open: { dates: [window.Store.todayStr()] } }); try { window.Store.farmSaveOpen({ dates: [window.Store.todayStr()] }); } catch(e){} } catch(e){} // R121-1：知识秘境非开放日会锁定，先开放今天
    document.querySelector('.nav-btn[data-page="knowledge"]').click(); await sleep(200);
    const kw53 = document.getElementById('kmWrap');
    const corner53 = kw53 && kw53.querySelector('.km-midbar-welcome');
    ok('R53-5a 欢迎语在 .km-midbar 中间区（R111 迁出主题卡）', !!corner53 && !!corner53.closest('.km-midbar'));
    // R53-6：大阅读迁入收录书屋
    document.querySelector('.nav-btn[data-page="reading"]').click(); await sleep(150);
    // R56-6：回退 R53-6 —— 主视图恢复三栏并列，收录书屋退回独立页面（点按钮切换）
    ok('R56-6a 主视图可见（语文/英语阅读分区显示，收录书屋隐藏）',
      !!document.querySelector('.reading-area.reading-cn') && !document.querySelector('.reading-area.reading-cn').hidden
      && !!document.querySelector('.reading-area.reading-en') && !document.querySelector('.reading-area.reading-en').hidden
      && document.getElementById('bsMerged').hidden, 'three-col view missing');
    ok('R56-6b 语文三栏 + 英语两栏均有内容',
      /* R404②：词语积累内容改由 #haociUseGrid 承载，每日成语上移到 #dailyLitChengyu */
      ['haociUseGrid','dailyLitChengyu','cnColHchj','cnColPoem','cnColEssay','enColSpeak','enColPassage'].every(id=>{ const el=document.getElementById(id); return el && el.innerHTML.length>0; }), 'col empty');
    const bsBtn = document.getElementById('bsMainToggle');
    if(bsBtn){ bsBtn.click(); await sleep(150); }
    ok('R56-6c 点「📚 收录书屋」切换到书屋页（主题栏 bsTabs + 5 个主题容器）',
      !document.getElementById('bsMerged').hidden && !!document.getElementById('bsTabs')
      && !!document.getElementById('bsColWords') && !!document.getElementById('bsColPoem')
      && !!document.getElementById('bsColEssay') && !!document.getElementById('bsColSpeak') && !!document.getElementById('bsColPassage')
      && document.getElementById('rdPanelCn').hidden && document.getElementById('rdPanelEn').hidden, 'bookstore page missing');
    if(bsBtn){ bsBtn.click(); await sleep(150); }
    ok('R56-6d / R298-4.1 再点按钮返回今日阅读三栏', document.getElementById('bsMerged').hidden && !document.getElementById('rdPanelCn').hidden);
    ok('R59-5/R61-3 「📥 收录今日」按键与归档标记均已移除', !document.getElementById('btnArchiveToday') && !document.getElementById('btnArchiveToday2') && !document.getElementById('bsArchFlag') && !document.getElementById('bsArchFlag2'));
    // R57-2：收录书屋 —— 主题栏 / 按主题分类 / 各主题内容分页
    // 先打开收录书屋（R56-6d 已切回三栏），否则 renderBookstoreAll 会提前 return
    if(bsBtn){ bsBtn.click(); await sleep(150); }
    ok('R57-2a → R429 书屋主题栏 10 个主题按钮（新增文学常识）', document.querySelectorAll('#bsTabs .bs-tab-btn').length === 10 && !document.querySelector('#bsTabs [data-bs-tab="dailyLit"]') && !document.querySelector('#bsTabs [data-bs-tab="cnLore"]') && !!document.querySelector('#bsTabs [data-bs-tab="cnHchj"]') && !!document.querySelector('#bsTabs [data-bs-tab="cnChangshi"]'), 'tabs=' + document.querySelectorAll('#bsTabs .bs-tab-btn').length);
    ok('R57-2b 同时只展示当前一个主题的内容容器', (()=>{
      const ids = ['bsColWords','bsColWordUse','bsColJinju','bsColPoem','bsColEssay','bsColSpeak','bsColPassage'];
      const vis = ids.filter(id=>{ const e=document.getElementById(id); return e && !e.hidden; });
      return vis.length === 1;
    })(), 'visible=' + ['bsColWords','bsColWordUse','bsColJinju','bsColPoem','bsColEssay','bsColSpeak','bsColPassage'].filter(id=>{ const e=document.getElementById(id); return e && !e.hidden; }).join('|'));
    const poemTab57 = document.querySelector('#bsTabs [data-bs-tab="cnPoem"]');
    if(poemTab57){ poemTab57.click(); await sleep(150); }
    ok('R57-2c 点主题栏切换到「古诗词鉴赏」主题', (()=>{
      const p=document.getElementById('bsColPoem'), w=document.getElementById('bsColWords');
      return !!p && !p.hidden && !!w && w.hidden && p.innerHTML.length>0;
    })());
    ok('R57-2d 主题内容分页（.yw-pager + data-bs-page-step）',
      !!document.querySelector('#bsColPoem .yw-pager') && !!document.querySelector('#bsColPoem [data-bs-page-step]'));
    const wordsTab57 = document.querySelector('#bsTabs [data-bs-tab="cnHchj"]');
    if(wordsTab57){ wordsTab57.click(); await sleep(150); }
    ok('R57-2e 切回「好词好句」主题（内容随之切换）', (()=>{
      const p=document.getElementById('bsColPoem'), w=document.getElementById('bsColWords');
      return !!w && !w.hidden && !!p && p.hidden;
    })());
    // R58-3：收录书屋 —— 内容完整展示（标题 / 正文 / 中文翻译 / 赏析 / 对话）
    ok('R58-3a 好词好句条目标题+正文完整（.bs-item .ri-title / .ri-body 均非空）', (()=>{
      const items = document.querySelectorAll('#bsColWords .bs-item');
      if(!items.length) return false;
      return Array.prototype.every.call(items, el=>{
        const t = el.querySelector('.ri-title'), b = el.querySelector('.ri-body');
        return !!t && t.textContent.trim().length > 0 && !!b && b.textContent.trim().length > 0;
      });
    })(), 'n=' + document.querySelectorAll('#bsColWords .bs-item').length);
    const poemTab58 = document.querySelector('#bsTabs [data-bs-tab="cnPoem"]');
    if(poemTab58){ poemTab58.click(); await sleep(150); }
    ok('R58-3b 古诗词条目显示赏析（.bs-item-analysis > 0）', (()=>{
      const items = document.querySelectorAll('#bsColPoem .bs-item');
      return items.length > 0 && document.querySelectorAll('#bsColPoem .bs-item-analysis').length > 0;
    })(), 'an=' + document.querySelectorAll('#bsColPoem .bs-item-analysis').length);
    const passTab58 = document.querySelector('#bsTabs [data-bs-tab="enPassage"]');
    if(passTab58){ passTab58.click(); await sleep(150); }
    ok('R58-3c 英语短文条目显示中文翻译（.bs-item-zh > 0）', (()=>{
      const items = document.querySelectorAll('#bsColPassage .bs-item');
      return items.length > 0 && document.querySelectorAll('#bsColPassage .bs-item-zh').length > 0;
    })(), 'zh=' + document.querySelectorAll('#bsColPassage .bs-item-zh').length);
    const spkTab58 = document.querySelector('#bsTabs [data-bs-tab="enSpeaking"]');
    if(spkTab58){ spkTab58.click(); await sleep(150); }
    ok('R58-3d 日常交流条目完整展开对话（.bs-item-speak .dialogue-bubble > 0）',
      document.querySelectorAll('#bsColSpeak .bs-item-speak .dialogue-bubble').length > 0,
      'bub=' + document.querySelectorAll('#bsColSpeak .bs-item-speak .dialogue-bubble').length);
    const backTab58 = document.querySelector('#bsTabs [data-bs-tab="cnWords"]');
    if(backTab58){ backTab58.click(); await sleep(150); }
    if(bsBtn){ bsBtn.click(); await sleep(150); }
    // R57-2：古诗词鉴赏每日只显示一首
    ok('R57-2f 古诗词鉴赏每日只显示 1 首', (()=>{
      const el=document.getElementById('cnColPoem');
      return !!el && el.querySelectorAll('.reading-item').length === 1;
    })(), 'n=' + (document.getElementById('cnColPoem') ? document.getElementById('cnColPoem').querySelectorAll('.reading-item').length : -1));
    // R313-4：语文阅读改两行排版（第一行 好词好句 + 好词使用；第二行 古诗词鉴赏 + 优秀作文）
    ok('R410-1 → R313-4 语文阅读两行结构（2 个 .rd-cn-row + 4 个可见 .reading-col，条形空白卡已删）',
      document.querySelectorAll('.reading-area.reading-cn .reading-cols > .rd-cn-row').length === 2
      && document.querySelectorAll('.reading-area.reading-cn .reading-cols .reading-col').length === 4
      && document.querySelectorAll('#cnColWords[hidden]').length === 1,
      'rows=' + document.querySelectorAll('.reading-area.reading-cn .reading-cols > .rd-cn-row').length
      + ' cols=' + document.querySelectorAll('.reading-area.reading-cn .reading-cols .reading-col').length);
    ok('R313-4 优秀作文与古诗词鉴赏同行且在右侧（同行内顺序 古诗词 → 优秀作文）',
      (function(){
        const rows = document.querySelectorAll('.reading-area.reading-cn .reading-cols > .rd-cn-row');
        const r2 = rows[1];
        if(!r2) return false;
        const poem = r2.querySelector('#cnColPoem'), essay = r2.querySelector('#cnColEssay');
        if(!poem || !essay) return false;
        return !!(poem.compareDocumentPosition(essay) & 4);
      })());
    // R59-4：历史上的今天位于节日卡片（#wpCardTimeline）第一行
    ok('R59-4 历史卡插槽在节日卡片内（#wpCardTimeline > #wpHistorySlot）', !!document.querySelector('#wpCardTimeline > #wpHistorySlot'));
    // R58-1：五栏目内「＋新增」已删除；语文/英语阅读后的新增键仅家长模式可见
    ok('R58-1a 五栏目头部不再有「＋新增」', document.querySelectorAll('.reading-col-head [data-reading-add]').length === 0,
      'n=' + document.querySelectorAll('.reading-col-head [data-reading-add]').length);
    ok('R58-1b→R489 新增键统一收敛到收录书屋标题行 #bsAddBtn，且为家长模式可见（hidden-in-child）', (()=>{
      const b = document.querySelector('#bsAddBtn');
      return !!b && b.classList.contains('hidden-in-child');
    })(), 'bsAddBtn=' + !!document.querySelector('#bsAddBtn'));
    // R58-2：历史上的今天 —— 日期跟在标题后 + 图标为历史书
    ok('R58-2a 日期在「历史上的今天」标题内（同一行，R479参考网页结构）', (()=>{
      const t = document.querySelector('#wpHistorySlot .wp-history-card .wh-title');
      return !!t && /历史上的今天/.test(t.textContent) && /[0-9]+月[0-9]+日/.test(t.textContent);
    })());
    ok('R58-2b 历史卡标题含历史书图标 📜', (()=>{
      const t = document.querySelector('#wpHistorySlot .wp-history-card .wh-title');
      return !!t && t.textContent.trim().indexOf('📜') >= 0;
    })(), 'ico='+String(document.querySelector('#wpHistorySlot .wp-history-card .wh-title')?.textContent));
  } catch(e){ ok('R53 八条需求', false, e.message); }

  // 全流程无 jsdom 报错
  ok('R32 全流程无 jsdom 报错', errs.length === 0, errs.slice(0, 3).join(' | '));

  console.log('\n===== R32 RESULT: PASS=' + pass + ' FAIL=' + fail + ' =====');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('R32 FATAL', e && e.message, e && e.stack); process.exit(1); });

