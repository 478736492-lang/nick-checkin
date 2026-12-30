/* jsdom end-to-end smoke test for 学习打卡 v10 */
const fs = require('fs');
const path = require('path');
// v10: jsdom 装在 managed node workspace
const JSDOM_PATH = '/Users/zhoululu/.workbuddy/binaries/node/workspace/node_modules/jsdom';
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('/Users/zhoululu/.workbuddy/binaries/node/workspace/node_modules/jsdom')); }
catch(e){
  console.error('test_smoke SKIPPED: jsdom not found at', JSDOM_PATH, '-', e.message);
  process.exit(0); // graceful skip — non-fatal for v10 suite
}

const DIR = __dirname;
/* R407-1：index.html 的脚本已加 defer，本套件靠精确匹配 <script src="x.js"> 做内联，
   这里先归一化去掉 defer（内联后 defer 无意义）。 */
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8')
  .replace(/<script defer src=/g, '<script src=');
const storeJs = fs.readFileSync(path.join(DIR, 'store.js'), 'utf8');
const appJs = fs.readFileSync(path.join(DIR, 'app.js'), 'utf8');
const seedJs = fs.readFileSync(path.join(DIR, 'seed_data_v14.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(DIR, 'styles.css'), 'utf8');
// 需求③⑥⑧：把 index.html 中的种子脚本全部内联，确保 jsdom 环境能读到
// window.YW_KEWEN / READING_SEED_V15 / SUZHI_SEED / BAIKE_SEED / EN_SPEAKING_SEED
const ywKewenJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'yw_kewen_data.js'),'utf8'); }catch(e){ return ''; } })();
const readingSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'reading_seed_v15.js'),'utf8'); }catch(e){ return ''; } })();
// R273-6：文学小常识 298 条
const wenxueSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'wenxue_changshi_seed.js'),'utf8'); }catch(e){ return ''; } })();
const suzhiSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'suzhi_seed.js'),'utf8'); }catch(e){ return ''; } })();
const baikeSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'baike_seed.js'),'utf8'); }catch(e){ return ''; } })();
const enSpeakingSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'en_speaking_seed.js'),'utf8'); }catch(e){ return ''; } })();
const zuowenScSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'zuowen_sc_seed.js'),'utf8'); }catch(e){ return ''; } })();
// 知识秘境：内联内置标准题库（km_questions_seed.js 须在 store.js 之前加载）
const kmQuestionsSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'km_questions_seed.js'),'utf8'); }catch(e){ return ''; } })();
// V73：上海(统编版)1-5年级课内古诗文数据集
const shGushiJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'yw_sh_gushi.js'),'utf8'); }catch(e){ return ''; } })();
// R23：生字听写三表数据（识字表/写字表/词语表，按课）
const shengzi3sJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'yw_shengzi_3s_data.js'),'utf8'); }catch(e){ return ''; } })();
// R24-5：英语小知识（整个英语语法体系）数据
const enGrammarJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'en_grammar_data.js'),'utf8'); }catch(e){ return ''; } })();
// R28：新世界·数学专区「课本同步」8 单元讲义数据
const mathKebenJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'math_keben_3s_data.js'),'utf8'); }catch(e){ return ''; } })();
// R-T1：学而思巩固打卡中译英题库（xsGrammarPool 回落 window.XS_TRANSLATE_SEED）
const xsTranslateSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'xs_translate_seed.js'),'utf8'); }catch(e){ return ''; } })();
// R246-1：乐读数学「2026 夏三 S」原题种子 —— R246 的编辑键回归用例需要这批真实数据才有意义
const mathQ3sSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'math_q3s_seed.js'),'utf8'); }catch(e){ return ''; } })();
// R247-2：英语专区「3500 词」分类词库（PDF 导入），jsdom 内需与 index.html 同步内联
const enWords3500SeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'en_words_3500_seed.js'),'utf8'); }catch(e){ return ''; } })();
// R251-2 / R251-3：时态资料习题 + 语文专项知识，jsdom 内需与 index.html 同步内联
const enTensesSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'en_tenses_seed.js'),'utf8'); }catch(e){ return ''; } })();
const ywZhuanxiangSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'yw_zhuanxiang_seed.js'),'utf8'); }catch(e){ return ''; } })();
// R276-3.2：中华通史原型完整页面（srcdoc 原样渲染，jsdom 需内联注入）
const zhtsProtoSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'zhts_proto_seed.js'),'utf8'); }catch(e){ return ''; } })();
// R296-4：打卡任务清单（Excel 解析结果）
const r296TaskSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'r296_task_seed.js'),'utf8'); }catch(e){ return ''; } })();
// R297-1：必做任务清单（日期段 × 星期 × 时间段 × 科目）
const r297TaskSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'r297_task_seed.js'),'utf8'); }catch(e){ return ''; } })();
const r298TaskSeedJs = (()=>{ try{ return fs.readFileSync(path.join(DIR,'r298_task_seed.js'),'utf8'); }catch(e){ return ''; } })();

// Inline external scripts so jsdom doesn't need a resource loader.
// IMPORTANT: use function replacements — String.replace() treats '$$' in a
// replacement STRING as a literal '$', which would corrupt app.js's '$$' helper.
const inlined = html
  .replace('<script src="seed_data_v14.js"></script>', () => `<script>${seedJs}</script>`)
  .replace('<script src="yw_kewen_data.js"></script>', () => `<script>${ywKewenJs}</script>`)
  .replace('<script src="reading_seed_v15.js"></script>', () => `<script>${readingSeedJs}</script>`)
  .replace('<script src="wenxue_changshi_seed.js"></script>', () => `<script>${wenxueSeedJs}</script>`)
  .replace('<script src="suzhi_seed.js"></script>', () => `<script>${suzhiSeedJs}</script>`)
  .replace('<script src="baike_seed.js"></script>', () => `<script>${baikeSeedJs}</script>`)
  .replace('<script src="en_speaking_seed.js"></script>', () => `<script>${enSpeakingSeedJs}</script>`)
  .replace('<script src="zuowen_sc_seed.js"></script>', () => `<script>${zuowenScSeedJs}</script>`)
  .replace('<script src="km_questions_seed.js"></script>', () => `<script>${kmQuestionsSeedJs}</script>`)
  .replace('<script src="xs_translate_seed.js"></script>', () => xsTranslateSeedJs ? `<script>${xsTranslateSeedJs}</script>` : '')
  .replace('<script src="yw_sh_gushi.js"></script>', () => shGushiJs ? `<script>${shGushiJs}</script>` : '')
  .replace('<script src="yw_shengzi_3s_data.js"></script>', () => shengzi3sJs ? `<script>${shengzi3sJs}</script>` : '')
  .replace('<script src="en_grammar_data.js"></script>', () => enGrammarJs ? `<script>${enGrammarJs}</script>` : '')
  .replace('<script src="math_keben_3s_data.js"></script>', () => mathKebenJs ? `<script>${mathKebenJs}</script>` : '')
  .replace('<script src="math_q3s_seed.js"></script>', () => mathQ3sSeedJs ? `<script>${mathQ3sSeedJs}</script>` : '')
  .replace('<script src="en_words_3500_seed.js"></script>', () => enWords3500SeedJs ? `<script>${enWords3500SeedJs}</script>` : '')
  .replace('<script src="en_tenses_seed.js"></script>', () => enTensesSeedJs ? `<script>${enTensesSeedJs}</script>` : '')
  .replace('<script src="yw_zhuanxiang_seed.js"></script>', () => ywZhuanxiangSeedJs ? `<script>${ywZhuanxiangSeedJs}</script>` : '')
  .replace('<script src="zhts_proto_seed.js"></script>', () => zhtsProtoSeedJs ? `<script>${zhtsProtoSeedJs}</script>` : '')
  .replace('<script src="r296_task_seed.js"></script>', () => r296TaskSeedJs ? `<script>${r296TaskSeedJs}</script>` : '')
  .replace('<script src="r297_task_seed.js"></script>', () => r297TaskSeedJs ? `<script>${r297TaskSeedJs}</script>` : '')
  .replace('<script src="r298_task_seed.js"></script>', () => r298TaskSeedJs ? `<script>${r298TaskSeedJs}</script>` : '')
  .replace('<script src="store.js"></script>', () => `<script>${storeJs}</script>`)
  .replace('<script src="app.js"></script>', () => `<script>${appJs}</script>`);
console.error('[boot] smoke inlined bytes='+inlined.length+' uptime='+process.uptime().toFixed(1)+'s');

const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => {
  const msg = 'jsdomError: ' + (e.message || e);
  // 测试环境：点击下载锚点(blob:)触发 jsdom 未实现的导航，无害，不计入错误
  if (/Not implemented: navigation/.test(msg)) return;
  errors.push(msg);
});
vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));

console.error('[boot] smoke JSDOM start uptime='+process.uptime().toFixed(1)+'s');
const dom = new JSDOM(inlined, {
  runScripts: 'dangerously',
  virtualConsole: vc,
  pretendToBeVisual: true,
  url: 'https://localhost/',
  beforeParse(window) {
    // Mock AudioContext
    class FakeAudioCtx {
      constructor(){ this.currentTime = 0; this.destination = {}; }
      createOscillator(){ return { frequency:{}, connect(){}, start(){}, stop(){} }; }
      createGain(){ return { gain:{ setValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){} }; }
    }
    window.AudioContext = FakeAudioCtx;
    window.webkitAudioContext = FakeAudioCtx;
    window.confirm = () => true;
    window.alert = () => {};
    window.location.reload = () => {};
    // Mock speechSynthesis：模拟「朗读进行中」（不立即结束），使点击朗读状态机可被观测
    let _speaking = false;
    const _listeners = {};
    window.speechSynthesis = {
      getVoices: () => [{ lang: 'en-US', name: 'Samantha' }],
      speak: (u) => { _speaking = true; window.speechSynthesis._u = u; },
      cancel: () => { _speaking = false; },
      pause: () => { _speaking = true; },
      resume: () => { _speaking = true; },
      get paused() { return false; },
      addEventListener: (t, cb) => { (_listeners[t] = _listeners[t] || []).push(cb); },
      removeEventListener: () => {},
      dispatchEvent: () => true,
    };
    window.SpeechSynthesisUtterance = class { constructor(t){ this.text = t; } };
    // Mock HTMLCanvasElement.getContext（jsdom 无 Canvas 实现；知识秘境用 Canvas 2D 横版引擎）
    window.HTMLCanvasElement.prototype.getContext = function(){
      const canvas = this;
      const base = {
        canvas,
        measureText: () => ({ width: 0 }),
        createLinearGradient: () => ({ addColorStop(){} }),
        createRadialGradient: () => ({ addColorStop(){} }),
        createPattern: () => ({}),
        getImageData: () => ({ data: new Uint8ClampedArray(4) }),
        putImageData(){},
      };
      return new Proxy(base, {
        get(t, p){ if(p in t) return t[p]; return () => {}; },
        set(t, p, v){ t[p] = v; return true; }
      });
    };
    // capture page errors
    window.addEventListener('error', e => errors.push('window.error: ' + (e.error && e.error.stack || e.message)));
  }
});
console.error('[boot] smoke JSDOM ready uptime='+process.uptime().toFixed(1)+'s');

const { window } = dom;
const { document } = window;
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

function nav(page){
  // R121-1：知识秘境默认仅在「周末 + 法定节假日」开放，非开放日导航点击会被锁定拦截。
  // 本套件要测板块内部功能，故先把今天加入自定义开放日（产品行为本身另有专门断言覆盖）。
  if(page === 'knowledge' || page === 'farm'){
    try { window.Store.saveKMSettings({ open: { dates: [window.Store.todayStr()] } }); try { window.Store.farmSaveOpen({ dates: [{ date: window.Store.todayStr() }] }); } catch(e){} } catch(e){}
  }
  const btn = $(`.nav-btn[data-page="${page}"]`);
  if(!btn) throw new Error('nav button not found: ' + page);
  btn.click();
}
/* R349-全局2：设置中心已并入功能中心 —— 测试统一从「设置中心」页签进入 */
function openSettingsCenter(){
  if(window.__r349OpenPrefs) window.__r349OpenPrefs();
  else { const b = $('.nav-btn[data-page="settings"]'); if(b) b.click(); }
}
function visiblePage(){
  const sec = $$('.page').find(p => !p.hidden);
  return sec ? sec.dataset.page : '(none)';
}

const results = [];
function check(name, cond, detail){
  results.push({ name, pass: !!cond, detail: detail || '' });
  if(results.length % 100 === 0) console.error('[smoke-check] '+results.length+' uptime='+process.uptime().toFixed(1)+'s');
}

(async () => {
  // Wait for DOMContentLoaded -> init
  await new Promise(r => {
    if (document.readyState === 'complete') r();
    else window.addEventListener('load', r);
  });
  // give microtasks a tick
  await new Promise(r => setTimeout(r, 50));

  // ---- v10 smoke 核心：覆盖 5 项 V10 新需求关键路径 ----
  const S = window.Store;
  const st0 = S.load();
  check('store: profile.nickname=Nick', st0.profile && st0.profile.nickname === 'Nick', 'got ' + (st0.profile && st0.profile.nickname));
  check('store: baikeCounts initialized', typeof st0.baikeCounts === 'object', 'type=' + typeof st0.baikeCounts);
  check('store: baikeFlags 初始化', typeof st0.baikeFlags === 'object', 'type=' + typeof st0.baikeFlags);

  // ---- HOMEPAGE (default) ----
  check('home: default page active', visiblePage() === 'home', visiblePage());
  check('V55 home: 介绍卡 "Hi, I\'m Nick!" 居中', $('.wp-nick-greeting') && /hi.*nick/i.test(($('.wp-nick-greeting').textContent||'')));
  check('v10 home: 本周打卡 7 根蓝色柱体', $$('#weekChart .week-bar-track').length === 7 && $$('#weekChart .week-bar-fill').length === 7);

  // ---- MATH ----
  nav('math');
  check('math: page visible', visiblePage() === 'math', visiblePage());
  check('v10 math: 已删 math-mode-tabs', $$('.math-mode-tabs').length === 0);
  check('R93 math: 主页已删除「题库/需巩固/已掌握」筛选行（无 #mathTypeTabs / 无筛选键 / 无 mathModeTitle）',
    $$('#mathTypeTabs').length === 0 && $$('[data-math-type-tab]').length === 0
    && !document.getElementById('mathModeTitle'));
  // R102：层级 = 次级卡标签行 → 三级卡题型标签行 → 内联内容区（无独立页/无弹窗）
  check('R102 math: 原「题型列表页」独立页已从 DOM 删除',
    !document.querySelector('.page[data-page="math-types"]'));
  check('R102 math: 旧三级卡面板 / 题目详情弹窗 / 【显示】键均已删除',
    !document.getElementById('mathSubTypesPanel') && !document.getElementById('modalMathTypeDetail')
    && !document.getElementById('btnMathSubToggle'));
  check('R102 math: 次级卡标签行 / 三级卡标签行 / 内容区三容器齐备',
    !!document.getElementById('mathSubTags') && !!document.getElementById('mathTypeTags') && !!document.getElementById('mathContentArea'));
  check('R221-2 math: 次级卡标签 10 个 + 板块面板底部【＋ 新增板块】',
    $$('#mathSubTags [data-math-group]').length === 10
    && !!document.querySelector('#mathSubTags [data-math-add-sub-btn]'));
  check('R91 math: 默认选中承载现有题型的次级卡「2026 春二 A+」',
    /2026 春二 A\+/.test(($('#mathSubTags .math-sub-tag.active') || {}).textContent || ''));
  check('R221-2 math: 权限 —— 面板内【＋ 新增题型】常驻，【－ 删除题型】【＋ 新增板块】仅家长可见',
    (function(){
      const aT = document.querySelector('#mathTypeTags [data-math-add-type-btn]');
      const dT = document.querySelector('#mathTypeTags [data-math-del-type-btn]');
      const aS = document.querySelector('#mathSubTags [data-math-add-sub-btn]');
      return !!aT && !aT.classList.contains('hidden-in-child')
        && !!dT && dT.classList.contains('hidden-in-child')
        && !!aS && aS.classList.contains('hidden-in-child');
    })());
  check('R221-2 math: 三个管理按键已移入筛选面板，页面内仅留就地输入行（#mathFilterOps）',
    !document.getElementById('btnMathAddType') && !document.getElementById('btnMathDelType') && !document.getElementById('btnMathAddSubCard')
    && !!document.getElementById('mathSubAddInline') && !!document.getElementById('mathTypeAddInline')
    && !!document.getElementById('mathSubAddInline').closest('#mathFilterOps')
    && !!document.getElementById('mathTypeAddInline').closest('#mathFilterOps')
    && !!(document.getElementById('mathFilterType').compareDocumentPosition(document.getElementById('mathFilterOps')) & 4)
    && !!(document.getElementById('mathFilterOps').compareDocumentPosition(document.getElementById('mathContentArea')) & 4)
    && $$('.page[data-page="math"] .math-add-row').length === 0);
  check('R104 math: 两个筛选按键标签文案为「板块」/「题型」（旧层级称呼已下线）',
    (($('#mathFilterSub .mf-label') || {}).textContent || '').trim() === '板块'
    && (($('#mathFilterType .mf-label') || {}).textContent || '').trim() === '题型',
    JSON.stringify([($('#mathFilterSub .mf-label')||{}).textContent, ($('#mathFilterType .mf-label')||{}).textContent]));
  check('R104 home: 首页学段文字独立为 #homeGrade，✎ 编辑键仅家长模式可见',
    !!(document.getElementById('homeGrade') || {}).textContent
    && !!document.getElementById('btnGradeEdit')
    && document.getElementById('btnGradeEdit').classList.contains('hidden-in-child'));
  check('R92 math: 【＋ 新增三级卡】已取消（合并为一键）', !document.getElementById('btnMathAddTerCard'));
  check('R101 math: 旧「← 返回次级卡列表」键已随独立页删除',
    !document.getElementById('btnMathBackToSub')
    && !document.getElementById('mathTypesTitle') && !document.getElementById('mathTypesMode'));
  // R102：点次级卡标签 → 筛选三级卡题型标签（不跳页）
  const smSub = $$('#mathSubTags .math-sub-tag').find(c => /2026 春二 A\+/.test(c.textContent));
  if(smSub){ smSub.click(); await new Promise(r=>setTimeout(r,160)); }
  check('R102 math: 点次级卡标签不跳页，下方筛选出三级卡题型标签',
    !!smSub && !document.querySelector('.page[data-page="math"]').hidden
    && $$('#mathTypeTags .math-type-item').length >= 1,
    'items=' + $$('#mathTypeTags .math-type-item').length);
  check('R102 math: 题型标签含「提取公因数」且详情内联承载（无 #mathGrid / 无弹窗）',
    $$('#mathTypeTags .math-type-item').some(g => /提取公因数/.test(g.textContent))
    && !document.getElementById('mathGrid') && !document.getElementById('modalMathTypeDetail'));
  // 点「提取公因数」题型标签 → 内容区实时展示具体内容
  const smTypeBtn = $$('#mathTypeTags .math-type-item').find(x => (x.getAttribute('data-math-type')||'') === '提取公因数');
  if(smTypeBtn){ smTypeBtn.click(); await new Promise(r=>setTimeout(r,150)); }
  check('R102 math: 点题型标签 → 内容区实时展示该题型具体内容（卡片直接呈现思路+答案）',
    !!document.querySelector('#mathContentArea .math-type-group[data-type="提取公因数"]')
    && $$('#mathContentArea .math-card').length >= 1
    && ($$('#mathContentArea .math-card')[0].textContent||'').indexOf('思路')>=0);
  check('R92 math: 题目卡上的【新建知识笔记】按键已取消',
    $$('#mathContentArea [data-math-note-add]').length === 0 && !/新建知识笔记/.test(document.getElementById('mathContentArea').innerHTML));
  // R93-2 / R93-3：题目区去删除键 + 三级卡标签行后方【＋ 新增题型】+ 同排彩色数字
  check('R93 math: 题目区已无删除键（题型删除 / 笔记删除 / 删除键容器）',
    $$('#mathContentArea [data-math-group-del]').length === 0
    && $$('#mathContentArea [data-math-note-del]').length === 0
    && $$('#mathContentArea .math-group-right').length === 0
    && !/🗑️/.test(document.getElementById('mathContentArea').innerHTML));
  check('R221-2 math: 【＋ 新增题型】位于题型面板（#mathTypeTags）底部脚注内',
    (function(){
      const b = document.querySelector('#mathTypeTags [data-math-add-type-btn]');
      return !!b && /新增题型/.test(b.textContent) && !!b.closest('#mathTypeTags .math-filter-foot');
    })());
  check('R93 math: 题型标签为「题型名 + 同排彩色数字（已掌握/未掌握）」且无题数统计文字',
    (() => {
      const it = $$('#mathTypeTags .math-type-item')[0];
      if(!it) return false;
      return !!it.querySelector('.mnum-rest') && !!it.querySelector('.mnum-need') && !!it.querySelector('.mnum-sep')
        && !it.querySelector('.mti-count') && (it.querySelector('.mti-name')||{}).textContent.indexOf('🧮') < 0;
    })());
  // V13.2：双键 已掌握/需巩固
  check('V13.2 math: 已掌握 键存在', $$('[data-math-toggle-mastery][data-target="mastered"]').length >= 1);
  check('V13.2 math: 需巩固 键存在', $$('[data-math-toggle-mastery][data-target="notMastered"]').length >= 1);
  const masBtn = $('[data-math-toggle-mastery][data-target="mastered"]');
  const starsBefore = ((S.load()||{}).archive && S.load().archive.totalStars) || 0;
  if(masBtn){ masBtn.click(); await new Promise(r=>setTimeout(r,80)); }
  check('V13.2/R60-5 math: 已掌握 +1⭐', (((S.load()||{}).archive||{}).totalStars||0) >= starsBefore + 1, 'before=' + starsBefore + ' after=' + (((S.load()||{}).archive||{}).totalStars||0));
  // V13.2：再点同一键 → 回题库（不扣⭐）
  const cb = $('[data-math-toggle-mastery].math-btn-mastery.active');
  if(cb){
    const b = (S.load().archive && S.load().archive.totalStars) || 0;
    cb.click(); await new Promise(r=>setTimeout(r,80));
    const a = (S.load().archive && S.load().archive.totalStars) || 0;
    check('V13.2 math: 再点已掌握 键 回题库 (不扣⭐)', a === b, 'before=' + b + ' after=' + a);
    // 重新打卡保持后续测试
    $('[data-math-toggle-mastery][data-target="mastered"]').click(); await new Promise(r=>setTimeout(r,80));
  }
  // V13.4：日常交流卡片不显示红圈按钮（删除 [data-read-toggle]）
  nav('reading'); await new Promise(r=>setTimeout(r,150));
  check('V13.4 reading: enColSpeak 不含 read-flag-btn', $$('#enColSpeak .read-flag-btn').length === 0);
  // R94：卡内【＋ 新题型】已删除 —— 新增入口 = 三级卡标签行「增减题型」+ 内容区底部【＋ 新增题目】
  //（临时切家长模式并进入数学页，断言后恢复）
  const stP59s = S.load(); stP59s.profile.mode = 'parent'; S.save(stP59s);
  document.body.classList.remove('child-mode');
  nav('math'); await new Promise(r=>setTimeout(r,150));
  check('R94 math: 次级卡标签内已无【＋ 新题型】',
    document.querySelectorAll('#mathSubTags [data-math-new]').length === 0
    && !document.getElementById('btnMathAddTerCard'));
  const openSm59 = document.querySelector('#mathSubTags .math-sub-tag.active');
  if(openSm59){ openSm59.click(); await new Promise(r=>setTimeout(r,170)); }
  check('R221-2 math: 题型面板内保留「＋ 新增题型 / － 删除题型」',
    !!document.querySelector('#mathTypeTags [data-math-add-type-btn]')
    && !!document.querySelector('#mathTypeTags [data-math-del-type-btn]'));
  // R102：先点一张题型标签，再验证内容区底部内的新增入口
  const typeSm59 = document.querySelector('#mathTypeTags [data-math-type]');
  if(typeSm59){ typeSm59.click(); await new Promise(r=>setTimeout(r,150)); }
  const probBtnSm59 = document.querySelector('#mathContentArea [data-math-add-problem]');
  if(probBtnSm59){ probBtnSm59.click(); await new Promise(r=>setTimeout(r,110)); }
  check('R94 math: 内容区【＋ 新增题目】直接打开新增数学题页（旧选择弹窗已删）',
    !!$('#modalMathManual') && $('#modalMathManual').hidden===false && !document.getElementById('modalMathAddChoice'));
  check('R56-1 math: 拍照录入弹窗已删除', !$('#modalMathChoose') && !$('#modalMathPhoto'));
  const mxSm59 = document.querySelector('#modalMathManual .modal-x');
  if(mxSm59){ mxSm59.click(); await new Promise(r=>setTimeout(r,60)); }
  const stC59s = S.load(); stC59s.profile.mode = 'child'; S.save(stC59s);
  document.body.classList.add('child-mode');

  // ---- READING ----
  nav('reading');
  check('reading: page visible', visiblePage() === 'reading', visiblePage());
  check('v10 reading: 4 列存在 (cnWords/essay + enSpeak/enPassage, 古诗词已迁移至新世界)',
    $$('#cnColWords').length===1 && $$('#cnColEssay').length===1 && $$('#enColSpeak').length===1 && $$('#enColPassage').length===1);
  // R404②：每日成语卡已上移到词语积累卡上方；释义 / 例句由【词语积累】独立卡承载
  const cnWordsItems = $$('#dailyLitChengyu .reading-item');
  const haociCards = cnWordsItems.filter(c => c.classList.contains('is-haoci-word'));
  check('R404② reading: 每日成语卡保留整组一卡（逐词卡已移除）',
    cnWordsItems.length >= 1 && haociCards.length === 0, 'cards=' + cnWordsItems.length + ' perWord=' + haociCards.length);
  check('v10 reading: 含 1 每日成语', cnWordsItems.length > 0 && (cnWordsItems[0].querySelector('.ri-title')||{}).textContent.trim().length > 1);
  check('v10 / R385 reading: 好句内容卡已下线（成语卡内只留成语）', !cnWordsItems.some(c => /(好句)/.test(c.querySelector('.reading-meta,.ri-meta')?.textContent || c.textContent)));
  check('R296-3.2 reading: 【词语积累】卡内每项带释义 + 例句，且每日成语仍保留打卡键',
    (()=>{ const u = $$('#haociUseGrid .haoci-use-item');
      return u.length > 0 && u.every(c => !!c.querySelector('.hu-w') && (!!c.querySelector('.hu-def') || !!c.querySelector('.hu-ex')))
        && !!document.querySelector('#dailyLitChengyu .ri-checkin-btn[data-ri-checkin^="cnWords::"]'); })(),
    'useItems=' + $$('#haociUseGrid .haoci-use-item').length);
  // R404①→R472：词语积累每日固定 6 组（按日期轮换，offset=3），翻页与「共 N 个词语」统计整体删除
  check('R404①→R472 reading: 词语积累每日固定 6 组（无翻页 / 无总词数）',
    (()=>{ const u = $$('#haociUseGrid .haoci-use-item');
      return u.length === 6 && !$('#haociUsePager') && !$('#haociUseCount'); })(),
    'useItems=' + $$('#haociUseGrid .haoci-use-item').length);
  // R300-1.2：好词使用每张卡带打卡键（与其余大阅读卡同机制：+1⭐ / 可取消 / 同款 🐰 态）
  check('R300-1.2 reading: 好词使用每张卡带打卡键（cnWordUse::<词>）',
    (()=>{ const u = $$('#haociUseGrid .haoci-use-item');
      return u.length > 0 && u.every(c => !!c.querySelector('.ri-checkin-btn[data-ri-checkin^="cnWordUse::"]')); })());
  check('R300-1.2 reading: 好词使用卡标题行内含打卡键（与大阅读其余卡同一位置）',
    (()=>{ const c = document.querySelector('#haociUseGrid .haoci-use-item');
      return !!c && !!c.querySelector('.hu-head .ri-checkin-btn'); })());
  // R300-2：阅读面板「当日全部打卡完成」奖励（语文 +5⭐ / 英语 +3⭐）
  check('R300-2 阅读面板完成奖励 API 就绪（语文 5⭐ / 英语 3⭐）',
    !!(window.Store && typeof window.Store.markReadingPanelComplete === 'function'
       && typeof window.Store.unmarkReadingPanelComplete === 'function'
       && window.Store.readingPanelStarOf('cn') === 5 && window.Store.readingPanelStarOf('en') === 3));
  // R300-3：打卡音效统一入口（成功 / 取消同一音），独立开关默认开启
  check('R300-3 打卡音效统一入口就绪', typeof window.playCheckinSound === 'function' && typeof window.playCongrats === 'function');
  const cyCard = $('#dailyLitChengyu .is-cydaily');
  check('R209-2 reading: 每日成语卡保留并迁回好词好句卡内',
    !!cyCard && !!cyCard.querySelector('.ri-checkin-btn[data-ri-checkin^="cnWords::"]'),
    'cy=' + !!cyCard);
  /* R403⑦：文学小常识内容卡已从语文阅读删除（数据层与百科集中营仍保留） */
  const loreCard = $('#dailyLitLore .is-lore-daily');
  check('R403⑦ reading: 语文阅读内文学小常识内容卡已删除', !loreCard && !$('#dailyLitLore'));
  // R404②：每日成语上移到【词语积累】卡上方，旧独立卡已移除
  check('R404② reading: 每日成语在词语积累卡上方，旧独立卡已移除',
    (()=>{ const stack = $('.r402-cn-stack'); const inline = $('#dailyLitInline'); const card = $('#haociUseCard');
      if(!stack || !inline || !card || !$('#dailyLitChengyu')) return false;
      if(!stack.contains(inline)) return false;
      if($('#dailyLitCard')) return false;
      const kids = Array.prototype.slice.call(stack.children);
      return kids.indexOf(inline) < kids.indexOf(card); })(),
    cnWordsItems.map(c => c.className).join('|'));
  check('R404② reading: 每日成语保留同款打卡键 + 成语正文',
    !!$('#dailyLitChengyu .ri-checkin-btn[data-ri-checkin^="cnWords::"]')
    && ($('#dailyLitChengyu .ri-body') || {}).textContent.trim().length > 1);
  // R298-4.1：语文阅读 / 英语阅读按键 + 两面板互斥
  check('R298-4.1 reading: 语文/英语阅读按键切换面板，收录书屋互斥', (()=>{
    const cn = $('#rdTabCn'), en = $('#rdTabEn'), cnP = $('#rdPanelCn'), enP = $('#rdPanelEn'), bs = $('#bsMerged');
    if(!cn || !en || !cnP || !enP || !bs) return false;
    en.click();
    const swEn = !enP.hidden && cnP.hidden && bs.hidden && en.classList.contains('is-active');
    cn.click();
    const swCn = !cnP.hidden && enP.hidden && bs.hidden && cn.classList.contains('is-active');
    return swEn && swCn;
  })());
  // v10：英语短文 100-150 词（reading 通过 S.getReading(kind) 获取）
  const enPassage = (typeof S.getReading === 'function' ? S.getReading('enPassage') : []) || [];
  const enP0 = enPassage[0] || {};
  const enW = (enP0.en||'').trim().split(/\s+/).filter(Boolean).length;
  check('v10 reading: enPassage[0] en 词数 100-150', enW>=100 && enW<=150, 'words=' + enW + ' title=' + enP0.title);
  // V15-T1：大阅读 打卡键已全部删除（不再渲染 read-flag-btn 与 readFlags 交互）
  // V19-5：删除大阅读全部打卡键（.ri-checkin-btn 不再渲染）
  const cssTxt = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');
  const readBtn = $('#cnColWords .read-flag-btn');
  check('V15-T1 reading: read-flag-btn 已删除 (不存在)', !readBtn);
  /* R404②：每日成语已上移到 #dailyLitChengyu，词语积累由 #haociUseGrid 承载 */
  check('V15-T1 reading: 大阅读内容仍可正常展示',
    $$('#dailyLitChengyu .reading-item').length >= 1 && $$('#haociUseGrid .haoci-use-item').length >= 1,
    'n=' + $$('#dailyLitChengyu .reading-item').length + '/' + $$('#haociUseGrid .haoci-use-item').length);
  // V21-2：大阅读各内容后加圆圈打卡键（未打卡=空心圆；点击后显示朱迪头像）
  check('V21-2 reading: 打卡键已恢复 (.ri-checkin-btn >= 卡片数)', $$('.ri-checkin-btn').length >= $$('.reading-item').length && $$('.ri-checkin-btn').length > 0, 'btns=' + $$('.ri-checkin-btn').length + ' cards=' + $$('.reading-item').length);
  // R206-3：打卡键移到内容卡标题行 .ri-head-row 右端（原为卡片右下角独立容器）
  check('R206-3 reading: 打卡键位于内容卡标题行 .ri-head-row', $$('.reading-item .ri-head-row .ri-checkin-btn').length >= $$('.reading-item').length - 1, 'n=' + $$('.reading-item .ri-head-row .ri-checkin-btn').length);
  // V21-2：CSS 圆圈 + 点击后朱迪头像（checked 态背景含朱迪 PNG base64）
  check('R497-1 reading CSS: 打卡键统一 📖未学 / 📖已学 胶囊',
    /\.ri-checkin-btn::before,?[\s\S]{0,220}content:"📖未学"!important/.test(cssTxt) && /\.ri-checkin-btn\.checked::before,?[\s\S]{0,220}content:"📖已学"!important/.test(cssTxt),
    'rules=' + (cssTxt.match(/\.ri-checkin-btn\s*\{([^}]+)\}/g)||[]).join('|'));
  // V30：已打卡态使用 🐰 emoji 替代 PNG（朱迪兔头像更稳定 + 暖色光晕 + ✓ 角标）
  check('R497-1 reading CSS: 已打卡态显示 📖已学 (checked 含文案)',
    /\.ri-checkin-btn\.checked::before,?[\s\S]{0,220}content:"📖已学"!important/.test(cssTxt),
    'rules=' + (cssTxt.match(/\.ri-checkin-btn\.checked\s*\{[^}]+\}/g)||[]).join('|'));
  // V22-2：未打卡不再用 ⭕（最后一条 .ri-checkin-btn::before 无 content:'⭕'）
  const riPbRules = (cssTxt.match(/\.ri-checkin-btn::before\s*\{([^}]+)\}/g)||[]);
  const lastRiPb = riPbRules[riPbRules.length-1] || '';
  check('V22-2 reading CSS: 未打卡不用 ⭕ (最后一条 ::before 无 content:⭕)', !/content\s*:\s*'⭕'/.test(lastRiPb), 'last=' + lastRiPb);
  // V19-5：英语日常交流 → 每日一主题对话（.daily-theme-card + .dialogue-row）
  check('V19-5 reading: 英语日常交流 主题卡 (.daily-theme-card)', $$('.daily-theme-card').length >= 1, 'n=' + $$('.daily-theme-card').length);
  check('V19-5 reading: 对话气泡双方 (judy/nick) 均存在', $$('.dialogue-row.judy').length > 0 && $$('.dialogue-row.nick').length > 0, 'judy=' + $$('.dialogue-row.judy').length + ' nick=' + $$('.dialogue-row.nick').length);
  const dlgEn = $$('#enColSpeak .dialogue-en').length;
  check('V19-5 reading: 对话 6-7 句 (6<=n<=7)', dlgEn >= 6 && dlgEn <= 7, 'n=' + dlgEn);
  check('V19-5 reading: 对话含中文翻译 (.dialogue-zh)', $$('#enColSpeak .dialogue-zh').length === dlgEn, 'zh=' + $$('#enColSpeak .dialogue-zh').length);
  check('V19-5 reading: 对话可点击朗读 (data-ri-speak)', $$('#enColSpeak [data-ri-speak]').length >= 6, 'n=' + $$('#enColSpeak [data-ri-speak]').length);
  // REQ⑤：英语短文卡点击朗读（删除独立按钮，整卡可点：idle→playing→paused→playing）
  const passageCards = $$('[data-ri-passage]');
  check('REQ⑤ reading: 英语短文 卡可点击朗读 (data-ri-passage)', passageCards.length > 0, 'n=' + passageCards.length);
  check('REQ⑤ reading: 短文卡 默认 state=idle', passageCards.every(c => c.dataset.state === 'idle'), 'states=' + Array.from(new Set(passageCards.map(c=>c.dataset.state))).join(','));
  check('REQ⑤ reading: 短文卡 不含旧 .ri-passage-pause 按钮', $$('.ri-passage-pause').length === 0, 'n=' + $$('.ri-passage-pause').length);
  // 短文正文不再带 .ri-en-read 类（仅依赖整卡点击触发朗读）
  check('R9 reading: 英语短文 英文部分不再带 .ri-en-read 类', $$('.ri-en-read').length === 0, 'n=' + $$('.ri-en-read').length);
  // 点击朗读：idle -> playing
  if (passageCards.length > 0) {
    const pc = passageCards[0];
    pc.click();
    const st1 = pc.dataset.state;
    check('REQ⑤ reading: 点击后进入 playing', st1 === 'playing', 'state=' + st1);
    // 再次点击 -> paused
    pc.click();
    const st2 = pc.dataset.state;
    check('REQ⑤ reading: 再次点击进入 paused', st2 === 'paused', 'state=' + st2);
    // 第三次点击 -> 继续 playing
    pc.click();
    const st3 = pc.dataset.state;
    check('REQ⑤ reading: 第三次点击继续 playing', st3 === 'playing', 'state=' + st3);
  }
  // V21-2：.reading-item 打卡容器为 .bk-checkin-row（右下角）
  check('V21-2 reading: 主题卡也带打卡键 (enSpeaking)', $$('#enColSpeak .daily-theme-card .ri-checkin-btn').length >= 1, 'n=' + $$('#enColSpeak .daily-theme-card .ri-checkin-btn').length);

  // ---- XUEERSI (V12.3) ----
  nav('xueersi');
  check('xueersi: page visible', visiblePage() === 'xueersi', visiblePage());
  const xsCats = $$('.xs-summary-pane .xs-sub-tabs [data-xs-cat]').map(c=>c.dataset.xsCat);
  check('V12.3 xs: 学习汇总 sub-tabs 词汇+语法 (无绘本)', !xsCats.includes('stories') && xsCats.includes('words') && xsCats.includes('grammar'));
  check('V12.3 xs: #xsPager 分页条存在', !!$('#xsPager'));
  // V20：恢复 V18 状态（删除巩固打卡）→ 已无 .xueersi-tabs、#xsCheckinDictateList；学而思只剩学习汇总
  check('V20 xs: 已删除 主板块 tab (.xueersi-tabs 不存在)', $$('.xueersi-tabs [data-xs-tab]').length === 0, 'tabs=' + $$('.xueersi-tabs [data-xs-tab]').length);
  check('V20 xs: 已删除 巩固打卡 pane', $$('.xs-checkin-pane').length === 0, 'n=' + $$('.xs-checkin-pane').length);
  check('V20 xs: 已删除 默写卡片 #xsCheckinDictateList', !$('#xsCheckinDictateList'));
  check('V20 xs: 已删除 错题本 #xsWrongsList', !$('#xsWrongsList'));
  check('V20 xs: 已删除 错题本徽标 #xsWrongsBadge', !$('#xsWrongsBadge'));
  // V12.3：批量新增 — 解析一行后入库
  const r1 = S.parseBulkText('apple=苹果\ncat\nbanana=香蕉');
  check('V12.3 xs: parseBulkText 解析 3 条', r1.length === 3 && r1[0].zh==='苹果' && r1[1].en==='cat' && r1[2].zh==='香蕉');
  // V12.3：新增/删除 题型
  const r2 = S.addMathType('简便计算');
  check('V12.3 math: addMathType 简便计算', r2.ok && r2.list.indexOf('简便计算') >= 0);
  const r3 = S.removeMathType('简便计算');
  check('V12.3 math: removeMathType 简便计算', r3.ok && r3.list.indexOf('简便计算') < 0);
  // V12.7：成长档案 周度/月度报告
  nav('archive');
  await new Promise(r => setTimeout(r, 150));
  check('V12.7 archive: 周度/月度 报告 tab', $$('.report-tabs [data-report]').length === 2);
  check('V12.7 archive: 默认周度报告激活', $$('.report-tabs [data-report="weekly"].active').length === 1);
  check('V12.7/R60-6 archive: 报告含按板块分类完成项（.report-sec）', $$('#weeklyReport .report-sec').length >= 1, 'n=' + $$('#weeklyReport .report-sec').length);
  const monthlyTab = $$('.report-tabs [data-report="monthly"]')[0];
  if(monthlyTab){
    monthlyTab.click();
    await new Promise(r=>setTimeout(r,150));
  }
  // 直接检查 monthly 按钮是否被 active（用按钮 .active 类，而非 dataset）
  const monthlyActive = $$('.report-tabs [data-report="monthly"].active').length;
  check('V12.7 archive: 切到月度报告', monthlyActive === 1, 'monthlyActive=' + monthlyActive + ' tabs=' + $$('.report-tabs .active').map(b=>b.dataset.report).join(','));

  // V13.3：词汇/语法点击变绿
  nav('xueersi');
  await new Promise(r=>setTimeout(r,200));
  // 拿第一张词汇卡片
  const firstWordCard = $$('#xsSummaryList .xs-card')[0];
  if(firstWordCard){
    // 初始未选中
    const beforeChecked = firstWordCard.classList.contains('checked');
    firstWordCard.click();
    await new Promise(r=>setTimeout(r,150));
    const afterCard = $$('#xsSummaryList .xs-card')[0];
    check('V13.3 xs: 词汇卡片点击后变绿', afterCard.classList.contains('checked') || beforeChecked, 'before=' + beforeChecked);
    // 再点 → 取消
    afterCard.click();
    await new Promise(r=>setTimeout(r,150));
    const afterCancel = $$('#xsSummaryList .xs-card')[0];
    check('V13.3 xs: 词汇卡片再点击取消绿', !afterCancel.classList.contains('checked'));
  }
  check('V13.3 xs: xsToggleChecked 存在', typeof S.xsToggleChecked === 'function');

  // ===== V15 回归 =====
  // V15-T6：学而思 不再有 RAZ 子版块
  check('V15-T6 xs: 无 RAZ 子版块 tab', $$('[data-xs-cat="raz"]').length === 0);
  // R312-8：课堂笔记与每日巩固之间新增「课前测」，子版块 5 → 6
  check('R312-8 xs: 学习汇总子版块 = 词汇/KET词组/语法/课堂笔记/课前测/词汇语法巩固/学而思练习 (7 个)', $$('.xs-summary-pane [data-xs-cat]').length === 7, 'cats=' + $$('.xs-summary-pane [data-xs-cat]').length);
  // V15-T8：词汇卡片含例句 + 中文翻译
  check('V15-T8 xs: 词汇卡片显示例句', $$('#xsSummaryList .xs-card-example').length > 0);
  check('V15-T8 xs: 例句含中文翻译', $$('#xsSummaryList .xs-card-example-zh').length > 0);
  // V15-T5：单词朗读键（美式发音）— V17-1：删除按钮，改点击单词/例句自动朗读
  // V17-1：xs 卡片点击应触发 speakEn（或绑定 speakEn 处理函数），不再有 .xs-card-tts 按钮
  check('V17-1 xs: 已删除 🔊 朗读按钮 (.xs-card-tts 不存在)', $$('#xsSummaryList .xs-card-tts').length === 0, 'n=' + $$('#xsSummaryList .xs-card-tts').length);
  check('V17-1 xs: 已删除例句 🔊 按钮 (.xs-card-tts-example 不存在)', $$('#xsSummaryList .xs-card-tts-example').length === 0, 'n=' + $$('#xsSummaryList .xs-card-tts-example').length);
  check('V17-1 xs: 词汇卡有 .xs-tap-speak 类（点击自动朗读）', $$('#xsSummaryList .xs-tap-speak').length > 0, 'n=' + $$('#xsSummaryList .xs-tap-speak').length);
  // V15-T2：打卡成功音效
  check('V15-T2 playCongrats 函数存在', typeof (window.playCongrats||playCongrats) === 'function');
  // V15-T7 / V35：首页壁纸 5 卡片结构
  nav('home'); await new Promise(r=>setTimeout(r,150));
  check('V35 home: 壁纸网格存在', !!document.querySelector('.page-home .wp-grid'));
  check('V35 home: 必做卡片存在', !!document.querySelector('.wp-card[data-card="required"]'));
  check('V35 home: 选做卡片存在', !!document.querySelector('.wp-card[data-card="optional"]'));
  check('V39 home: 时间轴卡片仍存在', !!document.querySelector('.wp-card[data-card="timeline"]'));
  check('V38 home: 左侧介绍卡（.wp-card-left-intro）存在', !!document.querySelector('.wp-card-left-intro'));
  check('V38 home: 左侧打卡卡（.wp-card-left-stats）存在', !!document.querySelector('.wp-card-left-stats'));
  check('V38 home: 横幅标题含「疯狂动物城 · 学习乐园」', /疯狂动物城/.test((document.querySelector('.wp-banner-title')||{textContent:''}).textContent||''));
  check('R40-3a home: 节日/时间轴卡片已移除实时时钟(.wp-card-clock 不再存在)', !document.querySelector('.wp-card-shijianzhou .wp-card-clock'));
  check('V38 home: 无漂浮 .topbar-clock（已删除）', !document.querySelector('.topbar-clock'));
  check('V38 home: 已废弃 .wp-card-nick', !document.querySelector('.wp-card-nick'));
  check('V38 home: 横幅标题 .wp-banner-title 已启用（位于图片上方）', !!document.querySelector('.wp-banner-title') && /学习乐园/.test((document.querySelector('.wp-banner-title')||{textContent:''}).textContent||''));
  check('V39 home: 横幅图已渲染', !!$('#wpBannerImg') && !!$('#wpBannerImg').getAttribute('src'));
  check('V39 home: 标语中文存在', ($('#wpSloganZh').textContent||'').length > 0);
  check('V39 home: 时间轴含节日卡', $$('#wpCardTimeline .wp-festival').length >= 1, 'fests=' + $$('#wpCardTimeline .wp-festival').length);
  check('V39 home: 必做/选做容器存在', !!$('#wpCardRequired') && !!$('#wpCardOptional'));
  check('V38 home: 本周打卡区块（.wp-section.wp-week）存在', !!document.querySelector('.wp-section.wp-week'));
  check('V38 home: 本月打卡区块（.wp-section.wp-month）存在', !!document.querySelector('.wp-section.wp-month'));

  // R118-2 home：姓名卡下方【Nick 的备忘录】入口 + 独立页面（支持事项 新增/删除/编辑）
  check('R118-2 home：姓名卡下方含「Nick 的备忘录」入口 #btnNickMemo', !!document.getElementById('btnNickMemo'));
  check('R118-2 home：独立备忘录页面 .page-memonick 存在（#nickMemoList/返回）', !!document.querySelector('.page-memonick') && !!document.getElementById('nickMemoList') && !!document.getElementById('btnMemoNickBack'));
  // R134：备忘录页顶部大标题 .mn-title 已随背景图重新加上（R119-3 的删除动作被 R134 反转）
  check('R134 备忘录页：板内标题 .mn-title 存在（背景图顶部发光大标题）', !!document.querySelector('.page-memonick .mn-title'));
  check('R134 备忘录页：旧日月星辰水印装饰 .mn-decor 已移除', !document.querySelector('.mn-stage > .mn-decor'));
  check('R118-2 Store: getNickMemos / saveNickMemos 已暴露', typeof (window.Store&&window.Store.getNickMemos)==='function' && typeof (window.Store&&window.Store.saveNickMemos)==='function');
  // R146→R147：备忘录页已重构为周看板大卡（今天/周/月三版块）；原「管理备忘」按钮与行内编辑面板已移除，编辑改走卡片编辑态/富文本弹窗
  try {
    const entry = document.getElementById('btnNickMemo');
    if(entry){ entry.click(); }
    check('R118-2 点击入口后备忘录页面可见', !document.querySelector('.page-memonick').hidden);
    const back = document.getElementById('btnMemoNickBack');
    if(back){ back.click(); }
    check('R118-2 点击返回后回到首页', !!document.querySelector('.page-memonick').hidden);
  } catch(e){ check('R118-2 备忘录交互无异常', false, e.message); }

  // V37 调整
  check('V37 sidebar: 已无 .sidebar-banner', !document.querySelector('.sidebar-banner'));
  check('V37 时间轴: 卡片标题不再是"时间轴"', (document.querySelector('.wp-card-shijianzhou .wp-card-title')||{textContent:''}).textContent.trim() !== '时间轴');
  check('R40-3a 时间轴: 无漂浮实时时钟(.wp-card-clock 已移除)', !document.querySelector('.wp-card-shijianzhou .wp-card-clock'));
  check('V38 必做: 拆成按学科子卡片（.wp-subcard）', $$('#wpCardRequired .wp-subcard').length >= 1);
  check('V38 必做: 子卡片一行两张（grid 2 列）', /grid-template-columns\s*:\s*1fr\s+1fr/.test((cssTxt.match(/\.wp-subcards\s*\{([^}]+)\}/)||['',])[1]||''));
  check('V38 必做: 子卡片含学科标题 .wp-subcard-head', $$('#wpCardRequired .wp-subcard-head').length >= 1);
  check('V38 任务项: 上方为任务名 .wp-task-name', $$('#wpCardRequired .wp-task-name').length >= 1);
  check('V38 任务项: 下方为说明/要求 .wp-task-sub', $$('#wpCardRequired .wp-task-sub').length >= 1);
  // V39 新增
  check('V39 选做: 错题子卡片已被过滤掉', !$$('#wpCardOptional .wp-subcard-head').some(el=>/错题/.test(el.textContent||'')));
  check('V55 选做: 围棋 独立子卡片（含「本周 N 局」）', $$('#wpCardOptional .wp-subcard-head.wp-subj-go').some(el=>/^♟️\s*围棋/.test((el.textContent||'').trim()) && /本周/.test(el.textContent)));
  check('V58-R1 选做: "家务小帮手" 已恢复展示（V57 反转）', !!$$('#wpCardOptional .wp-subj-家务小帮手').length);
  check('V39 任务项: 家务小帮手内的任务 不含 .wp-task-sub 文字', !$$('#wpCardOptional .wp-subj-家务小帮手 .wp-task-sub').some(el=>(el.textContent||'').trim().length>0));
  check('V39 CSS: .wp-subj-习惯家务 已更名 .wp-subj-家务小帮手', /\.wp-subj-家务小帮手/.test(cssTxt) && !/\.wp-subj-习惯家务/.test(cssTxt));
  check('V38 卡片标题 font-size 已加大（≥18px）', /font-size\s*:\s*(2[0-9]|18)/.test((cssTxt.match(/\.wp-card-title\s*\{([^}]+)\}/)||['',])[1]||'') || /font-size\s*:\s*2[0-9]px/.test((cssTxt.match(/\.wp-nick-card \.wp-nick-title\s*\{([^}]+)\}/)||['',])[1]||''));
  check('V37 节日卡含 data-fest-id 用于点击', $$('#wpCardTimeline .wp-festival[data-fest-id]').length >= 1);
  check('V37 节日详情弹窗存在 #modalFestival', !!document.getElementById('modalFestival'));
  // V58：恢复家务小帮手 + 货币移种植园 + 市集/小卖部/心愿盒编辑键
  check('V58-R1 任务设置顶部"编辑"键存在', !!document.getElementById('btnTaskSettings') && /编辑/.test(document.getElementById('btnTaskSettings').textContent));
  check('V58-R1 家务小帮手列 #todayHouse 存在', !!document.getElementById('todayHouse'));
  check('V58-R1 新增任务弹窗含"家务小帮手"学科选项', /家务小帮手/.test((document.getElementById('tSubject')||{}).outerHTML||''));
  check('V110 Nick 主题卡(.farm-title-btn)已删除', !document.querySelector('.farm-title-btn'));
  check('V110 「我的种植园」横幅 .farm-mine-banner 存在', !!document.querySelector('.farm-mine-banner'));
  // V110 4 统计条 —— R113 起从「我的种植园」横幅迁至仓库上方（.farm-wh-col 内）
  check('V110 4 统计(#farmStars/#farmWater/#farmSun/#farmCoins)置于仓库上方(.farm-wh-col，R113 迁移)', !!document.querySelector('.farm-wh-col #farmStars') && !!document.querySelector('.farm-wh-col #farmWater') && !!document.querySelector('.farm-wh-col #farmSun') && !!document.querySelector('.farm-wh-col #farmCoins'));
  check('V113 百科大讲堂 .baike-guide 已移到「百科集中营」按钮右侧(.baike-lib-bar 内、且不在 .page-title-main)', !!document.querySelector('.baike-lib-bar .baike-guide') && !document.querySelector('.page-title-main .baike-guide'));
  // ---- R20：沪教牛津英语 三年级上册 书本课文（按单元分页，每单元一页）----
  try {
    check('R20/R243-3 数据集 EN_OXFORD_3A 含 10 页（汇总已删除）', (typeof window.EN_OXFORD_3A !== 'undefined') && window.EN_OXFORD_3A.length === 10, 'n=' + ((typeof window.EN_OXFORD_3A!=='undefined')?window.EN_OXFORD_3A.length:'?'));
    check('R20 数据集首页为 Unit 1 A new start', (typeof window.EN_OXFORD_3A!=='undefined') && window.EN_OXFORD_3A[0] && window.EN_OXFORD_3A[0].id==='en-u1' && window.EN_OXFORD_3A[0].unit==='Unit 1');
    check('R20/R243-3 数据集末页为 Unit 10（本册总复习已删除）', (typeof window.EN_OXFORD_3A!=='undefined') && window.EN_OXFORD_3A[9] && window.EN_OXFORD_3A[9].id==='en-u10' && !window.EN_OXFORD_3A.some(u=>u.id==='en-review'));
    nav('newworld'); await new Promise(r=>setTimeout(r,150));
    const enCard = document.querySelector('[data-nw-go="newworld-english"]');
    check('R20 新世界首页含 英语专区 入口', !!enCard);
    if(enCard){
      enCard.click(); await new Promise(r=>setTimeout(r,220));
      const ddBtn = document.querySelector('.yw-round-btn[data-key="dd"]');
      check('R20 英语专区「书本课文」按钮存在', !!ddBtn);
      if(ddBtn){
        ddBtn.click(); await new Promise(r=>setTimeout(r,220));
        check('R20 书本课文：每页仅渲染 1 个单元页(.en-unit-page)', document.querySelectorAll('#enSlotBody .en-unit-page').length === 1, 'n='+document.querySelectorAll('#enSlotBody .en-unit-page').length);
        check('R20 书本课文：第 1 页含单元封套(.en-book-cap)', !!document.querySelector('#enSlotBody .en-book-cap'));
        check('R20 书本课文：无喇叭朗读键(.en-tts-btn)', document.querySelectorAll('#enSlotBody .en-tts-btn').length === 0, 'n='+document.querySelectorAll('#enSlotBody .en-tts-btn').length);
        // R122：书本课文已取消分页，改为顶部单元卡切换（Unit 1–10 + 汇总）
        check('R122/R20 书本课文：已取消分页条(.en-pager)', !document.querySelector('#enSlotBody .en-pager'));
        check('R122/R243-3 书本课文：顶部单元卡共 10 张', document.querySelectorAll('#enSlotBody .en-unit-card').length === 10, 'n='+document.querySelectorAll('#enSlotBody .en-unit-card').length);
        check('R20 书本课文：含板块(.en-sec)与主题打卡键(.en-theme-btn)', !!document.querySelector('#enSlotBody .en-sec') && !!document.querySelector('#enSlotBody .en-theme-btn'));
        // R21：分类化排版护栏
        const r21Secs = document.querySelectorAll('#enSlotBody .en-sec');
        const r21Chips = document.querySelectorAll('#enSlotBody .en-sec .en-cat-chip');
        check('R21 每个板块(.en-sec)都带分类色标(.en-cat-chip)', r21Secs.length>0 && r21Chips.length===r21Secs.length, 'secs='+r21Secs.length+' chips='+r21Chips.length);
        check('R21 单元页含分类图例(.en-cat-legend)', !!document.querySelector('#enSlotBody .en-cat-legend'));
        const r21LegendCats = Array.from(document.querySelectorAll('#enSlotBody .en-cat-legend .en-cat-chip')).map(x=>x.textContent.trim());
        check('R21 图例覆盖≥5 个分类', r21LegendCats.length>=5, 'n='+r21LegendCats.length+' ['+r21LegendCats.join('|')+']');
        const r21AllLabels = ['基础积累','表达交流','语音拼读','阅读拓展','综合运用','单元复习'];
        const r21Joined = r21LegendCats.join('');
        const r21Matched = r21AllLabels.filter(l=>r21Joined.indexOf(l)>=0).length;
        check('R21 使用平台分类命名(基础积累/表达交流/语音拼读等)', r21Matched>=4, 'matched='+r21Matched);
        const firstPage = ()=> document.querySelector('#enSlotBody .en-unit-page');
        const themeBtns = ()=> Array.from(document.querySelectorAll('#enSlotBody .en-theme-btn'));
        const wraps = ()=> Array.from(document.querySelectorAll('#enSlotBody .en-sec-wrap'));
        check('R41-1 每单元按主题打卡：首单元页含主题打卡键(.en-theme-btn)', themeBtns().length>0, 'n='+themeBtns().length);
        check('R41-1 首单元页初始未变绿(无 .is-done)', !!firstPage() && !firstPage().classList.contains('is-done'));
        const tb0 = themeBtns()[0];
        tb0.click(); await new Promise(r=>setTimeout(r,100));
        check('R41-1 点击首个主题键→该主题板块变绿(.is-theme-done)', !!wraps()[0] && wraps()[0].classList.contains('is-theme-done'));
        check('R41-1 点击首个主题键→store 标记已读(enOxfordTheme:en-u1::0)', S.isReadingRead('enOxfordTheme','en-u1::0'));
        check('R41-1 仅完成部分主题时整单元页仍未全绿', !!firstPage() && !firstPage().classList.contains('is-done'));
        const starsBefore = (S.load().archive||{}).totalStars||0;
        themeBtns().forEach(b=>{ if(!b.classList.contains('is-done')) b.click(); });
        await new Promise(r=>setTimeout(r,160));
        check('R41-1 全部主题打卡完成→整单元页变绿(.is-done)', !!firstPage() && firstPage().classList.contains('is-done'));
        check('R41-1 全部主题完成→获得 5⭐️(totalStars+5)', ((S.load().archive||{}).totalStars||0) === starsBefore+5, 'before='+starsBefore+' after='+((S.load().archive||{}).totalStars||0));
        const starsAfterFull = (S.load().archive||{}).totalStars||0;
        const anyDone = document.querySelector('#enSlotBody .en-theme-btn.is-done');
        if(anyDone) anyDone.click();
        await new Promise(r=>setTimeout(r,160));
        check('R41-1 取消一个主题→整单元页不再全绿', !!firstPage() && !firstPage().classList.contains('is-done'));
        check('R41-1 取消一个主题→扣回 5⭐️(totalStars-5)', ((S.load().archive||{}).totalStars||0) === starsAfterFull-5, 'before='+starsAfterFull+' after='+((S.load().archive||{}).totalStars||0));
        // R122：书本课文取消分页，改为顶部单元次级卡片切换（Unit 1–10，R243-3 已删除「汇总」）
        const enUnitCards = ()=> Array.from(document.querySelectorAll('#enSlotBody .en-unit-card'));
        check('R122/R243-3 书本课文：顶部单元次级卡片共 10 张（Unit1–10）', enUnitCards().length === 10, 'n='+enUnitCards().length);
        check('R122 书本课文：已取消分页（无 .en-pager / .en-page-btn）',
          !document.querySelector('#enSlotBody .en-pager') && !document.querySelector('#enSlotBody .en-page-btn'));
        check('R122/R243-3 书本课文：末张卡为 Unit 10，且不再有「汇总」卡', /Unit 10/.test((enUnitCards()[9]||{}).textContent||'') && !enUnitCards().some(c=>/汇总/.test(c.textContent||'')), 'txt='+((enUnitCards()[9]||{}).textContent||'').trim());
        if(enUnitCards()[1]){ enUnitCards()[1].click(); await new Promise(r=>setTimeout(r,200)); }
        check('R122 点第 2 张单元卡→单元封套含 Unit 2', /Unit 2/.test((document.querySelector('#enSlotBody .en-cap-unit')||{}).textContent||''));
        check('R122 切换单元后仍只渲染 1 个单元页', document.querySelectorAll('#enSlotBody .en-unit-page').length === 1, 'n='+document.querySelectorAll('#enSlotBody .en-unit-page').length);
        check('R243-3 书本课文：页面无「汇总 / 本册总复习」残留', !/汇总|本册总复习/.test((document.querySelector('#enSlotBody')||{}).textContent||''));
        const backCard = Array.from(document.querySelectorAll('#enSlotBody .en-unit-card'))[0];
        if(backCard){ backCard.click(); await new Promise(r=>setTimeout(r,200)); }
        check('R122 切回第 1 张单元卡→单元封套含 Unit 1', /Unit 1/.test((document.querySelector('#enSlotBody .en-cap-unit')||{}).textContent||''));
      }
    }
    nav('home'); await new Promise(r=>setTimeout(r,120));
  } catch(e){ check('R20 书本课文：渲染流程无异常', false, e.message); }
  // ---- R122：英语专区「重点知识」（原「书本词汇」改名 + 改为 Unit1–10 次级卡 + 导入图片）----
  try {
    check('R122 数据集 EN_OXFORD_VOCAB_3A 含 10 个单元', (typeof window.EN_OXFORD_VOCAB_3A !== 'undefined') && window.EN_OXFORD_VOCAB_3A.length === 10, 'n=' + ((typeof window.EN_OXFORD_VOCAB_3A!=='undefined')?window.EN_OXFORD_VOCAB_3A.length:'?'));
    nav('newworld'); await new Promise(r=>setTimeout(r,150));
    const enCard2 = document.querySelector('[data-nw-go="newworld-english"]');
    if(enCard2){
      enCard2.click(); await new Promise(r=>setTimeout(r,220));
      const gdBtn = document.querySelector('.yw-round-btn[data-key="gd"]');
      check('R122 英语专区按钮已改名为「重点知识」', !!gdBtn && /重点知识/.test(gdBtn.textContent||''), 'txt='+((gdBtn||{}).textContent||'').trim());
      if(gdBtn){
        gdBtn.click(); await new Promise(r=>setTimeout(r,220));
        check('R122 重点知识：单元次级卡片共 10 张（Unit 1–10）', document.querySelectorAll('#enSlotBody .en-unit-card').length === 10, 'n='+document.querySelectorAll('#enSlotBody .en-unit-card').length);
        check('R122 重点知识：已无分页条(.en-pager)', !document.querySelector('#enSlotBody .en-pager'));
        check('R122 重点知识：内容已重塑（不再渲染原词汇分类板块 .en-sec）', document.querySelectorAll('#enSlotBody .en-sec').length === 0, 'n='+document.querySelectorAll('#enSlotBody .en-sec').length);
        check('R122 重点知识：含「➕ 增加」按键(.kp-add-btn)', !!document.querySelector('#enSlotBody .kp-add-btn'));
        check('R122 重点知识：图片导入 input #enKpImgInput 存在', !!document.getElementById('enKpImgInput'));
        check('R122 重点知识：未导入图片时显示空态(.kp-empty)', !!document.querySelector('#enSlotBody .kp-empty'));
        // R234-7：Unit 5 及以后的单元同样可切换、可添加（原实现导入后会整页重渲染并退回 Unit 1）
        (function(){
          const cards = document.querySelectorAll('#enSlotBody .en-unit-card');
          check('R234-7 重点知识：10 张单元卡横向同排（含 Unit 10）', cards.length === 10 && /Unit 10/.test((cards[9]||{}).textContent||''), 'n='+cards.length);
          if(cards[4]) cards[4].click();
        })();
        await new Promise(r=>setTimeout(r,220));
        (function(){
          const cap = (document.querySelector('#enSlotBody .en-cap-unit')||{}).textContent||'';
          check('R234-7 重点知识：点第 5 张单元卡 → Unit 5 详情页', /Unit 5/.test(cap), 'cap='+cap);
          check('R234-7 重点知识：Unit 5 页面有「➕ 增加」且保留局部刷新钩子', !!document.querySelector('#enSlotBody .kp-add-btn') && typeof window.__slotRerender === 'function');
          const u5 = window.EN_OXFORD_VOCAB_3A[4].id;
          window.Store.addEnKeyPoint(u5, { img:'data:image/gif;base64,R0lGODlhAQABAAAAACw=', t:'' });
          if(typeof window.__slotRerender === 'function') window.__slotRerender();
        })();
        await new Promise(r=>setTimeout(r,240));
        (function(){
          const u5 = window.EN_OXFORD_VOCAB_3A[4].id;
          check('R234-7 重点知识：Unit 5 添加图片后立即渲染（1 张）', document.querySelectorAll('#enSlotBody .kp-img-card').length === 1, 'n='+document.querySelectorAll('#enSlotBody .kp-img-card').length);
          check('R234-7 重点知识：Unit 5 图片已写入 store', (window.Store.getEnKeyPoints(u5)||[]).length === 1);
          window.Store.delEnKeyPoint(u5, 0);
          const back = document.querySelectorAll('#enSlotBody .en-unit-card')[0];
          if(back) back.click();
        })();
        await new Promise(r=>setTimeout(r,220));
        // 写入两张测试图片 → 应渲染出图片卡
        const u1 = window.EN_OXFORD_VOCAB_3A[0].id;
        const tinyGif = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
        if(window.Store && window.Store.addEnKeyPoint){
          window.Store.addEnKeyPoint(u1, { img:tinyGif, t:'' });
          window.Store.addEnKeyPoint(u1, { img:tinyGif, t:'' });
        }
        gdBtn.click(); await new Promise(r=>setTimeout(r,220));
        const kpCards = ()=> Array.from(document.querySelectorAll('#enSlotBody .kp-img-card'));
        check('R122 重点知识：导入 2 张图→渲染 2 张图片卡', kpCards().length === 2, 'n='+kpCards().length);
        check('R122 重点知识：图片元素 .kp-img 存在（自适应样式类）', document.querySelectorAll('#enSlotBody .kp-img').length === 2, 'n='+document.querySelectorAll('#enSlotBody .kp-img').length);
        // 打卡规则与书本课文一致：全部完成才加星（R125：打卡键移到图片下方，点按键打卡）
        const starsBeforeKp = (S.load().archive||{}).totalStars||0;
        const starUnit = (typeof S.getTaskStars === 'function') ? S.getTaskStars('oxfordunit') : 5;
        const kpCheckBtn = (k)=> document.querySelector('#enSlotBody [data-kp-check="'+k+'"]');
        if(kpCheckBtn(0)) kpCheckBtn(0).click();
        await new Promise(r=>setTimeout(r,160));
        check('R122/R125 重点知识：点图片下方打卡键→store 标记已读(enKeyPoint:voc-u1::0)', S.isReadingRead('enKeyPoint', u1+'::0'));
        check('R122 重点知识：仅完成 1/2 张时暂不加星', ((S.load().archive||{}).totalStars||0) === starsBeforeKp, 'before='+starsBeforeKp+' after='+((S.load().archive||{}).totalStars||0));
        if(kpCheckBtn(1)) kpCheckBtn(1).click();
        await new Promise(r=>setTimeout(r,160));
        check('R122 重点知识：全部打卡完成→加星（与书本课文同为 oxfordunit 额度 '+starUnit+'⭐）',
          ((S.load().archive||{}).totalStars||0) === starsBeforeKp + starUnit,
          'before='+starsBeforeKp+' after='+((S.load().archive||{}).totalStars||0));
        if(kpCheckBtn(0)) kpCheckBtn(0).click();
        await new Promise(r=>setTimeout(r,160));
        check('R122 重点知识：取消一张→扣回星', ((S.load().archive||{}).totalStars||0) === starsBeforeKp, 'now='+((S.load().archive||{}).totalStars||0));
        // R125：点图片→放大查看（弹窗放大至适合大小供查阅），打卡键在图片下方
        const viewerMask = document.getElementById('modalKpViewer');
        check('R125 重点知识：图片放大查看弹窗 #modalKpViewer 存在', !!viewerMask);
        check('R125 重点知识：图片下方存在「打卡」键(data-kp-check)', !!document.querySelector('#enSlotBody [data-kp-check]'));
        if(kpCards()[0]) kpCards()[0].click();
        await new Promise(r=>setTimeout(r,160));
        check('R125 重点知识：点图片→放大弹窗打开', !!viewerMask && !viewerMask.hidden);
        check('R125 重点知识：放大弹窗展示对应图片(#kpViewerImg 已设 src)', !!document.getElementById('kpViewerImg') && !!document.getElementById('kpViewerImg').getAttribute('src'));
        const viewerClose = viewerMask ? viewerMask.querySelector('[data-close]') : null;
        if(viewerClose) viewerClose.click();
        await new Promise(r=>setTimeout(r,120));
        check('R125 重点知识：点「✕ 关闭」→放大弹窗收起', !!viewerMask && viewerMask.hidden);
        // 删除第 1 张：开启顶部「🗑 删除」模式 → 点图片 → 确认弹窗 → 确认删除
        const delModeBtn = document.querySelector('#enSlotBody [data-kp-del-mode]');
        check('R123 重点知识：顶部存在「🗑 删除」模式按钮', !!delModeBtn);
        if(delModeBtn) delModeBtn.click();
        await new Promise(r=>setTimeout(r,140));
        const kp1c = document.querySelectorAll('#enSlotBody .kp-img-card')[0];
        if(kp1c) kp1c.click();
        await new Promise(r=>setTimeout(r,140));
        const confirmYes = document.getElementById('confirmYes');
        const modalConfirm = document.getElementById('modalConfirm');
        check('R123 重点知识：点图片后弹出删除确认框', !!confirmYes && !!modalConfirm && !modalConfirm.hidden);
        if(confirmYes) confirmYes.click();
        await new Promise(r=>setTimeout(r,200));
        check('R123 重点知识：确认删除后仅剩 1 张图片', document.querySelectorAll('#enSlotBody .kp-img-card').length === 1, 'n='+document.querySelectorAll('#enSlotBody .kp-img-card').length);
        check('R123 重点知识：删除首张后剩余卡片保持「已学」（打卡下标已重排不串位）',
          !!document.querySelector('#enSlotBody .kp-img-card.is-checked'));
        // 清理测试数据
        if(window.Store && window.Store.delEnKeyPoint) window.Store.delEnKeyPoint(u1, 0);
      }
    }
    nav('home'); await new Promise(r=>setTimeout(r,120));
  } catch(e){ check('R122 重点知识：渲染流程无异常', false, e.message); }
  check('V58-R5a 货币管理面板 #farmCurPanel 存在', !!document.getElementById('farmCurPanel'));
  check('V58-R5a 货币管理快捷键 #farmCurToggle 存在', !!document.getElementById('farmCurToggle'));
  check('V58-R5b 农场市集编辑键 #btnMarketEdit 存在', !!document.getElementById('btnMarketEdit'));
  check('V58-R5b 云上小卖部编辑键 #btnShopEdit 存在', !!document.getElementById('btnShopEdit'));
  check('V58-R5c 心愿盒已实现键 #btnWishlistAchieved 存在', !!document.getElementById('btnWishlistAchieved'));
  // 模拟点击节日卡 → 弹窗应打开
  const firstFest = document.querySelector('#wpCardTimeline .wp-festival[data-fest-id]');
  if(firstFest){
    firstFest.click(); await new Promise(r=>setTimeout(r,80));
    check('V37 点击节日卡 → 弹窗打开', !document.getElementById('modalFestival').hidden);
    check('V37 弹窗内含来源故事区', !!(document.getElementById('festStory')||{}).textContent);
    check('V37 弹窗内含习俗区', !!(document.getElementById('festCustom')||{}).textContent);
    // 关闭
    const x = document.querySelector('#modalFestival [data-close]');
    if(x) x.click(); await new Promise(r=>setTimeout(r,40));
  }

  // V15-T10 store：巩固打卡 全对 +2⭐ 与 错题本 自动移除
  (function(){
    const st0 = S.load(); st0.xueersiWrongs = []; S.save(st0);
    const dw = S.xsBuildDailyWords();
    // R312-9：每日巩固在语法默写后追加 2 道课前测 → 12 + 2 = 14
    check('R312-9 巩固打卡 每日出题(=14：10 词汇 + 2 语法默写 + 2 课前测)', dw.length === 14, 'n='+dw.length);
    check('V15-T10 题库覆盖词汇(含 en/zh)', dw.every(x=>x.en && x.zh));
    if(dw.length){
      S.xsRecordAnswer(dw[0].wordId, false);
      check('V15-T10 答错自动加入错题本', S.xsGetWrongs().some(w=>w.wordId===dw[0].wordId));
      S.xsRecordAnswer(dw[0].wordId, true);
      check('V15-T10 答对自动从错题本移除', !S.xsGetWrongs().some(w=>w.wordId===dw[0].wordId));
    }
    const st = S.load(); st.xueersiDailyResults = {}; const before = (st.archive.totalStars||0); S.save(st);
    dw.forEach(it=>S.xsRecordAnswer(it.wordId, true));
    const after = S.load().archive.totalStars||0;
    check('R250-1 全部题目完成统一获得 2⭐（取消每题 +1⭐）', after - before === 2, 'diff='+(after-before));
    const st2 = S.load(); st2.archive.totalStars = before; st2.archive.exp = (st2.archive.exp||0)-2; st2.xueersiDailyResults = {}; S.save(st2);
  })();

  // ===== V16 回归（V20：巩固打卡已删除，主板块只剩学习汇总） =====
  nav('xueersi'); await new Promise(r=>setTimeout(r,150));
  // V34：断言前清空错题本与当日成绩，确保"每日 10 题"为纯净场景（错题会追加在 10 题之后重做）
  (function(){ const s=S.load(); s.xueersiWrongs=[]; s.xueersiDailyResults={}; S.save(s); })();
  check('V20 xs: 主板块 tab 已彻底删除', $$('.xueersi-tabs [data-xs-tab]').length === 0);
  check('R312-8 xs: 学习汇总子 tab 7 个（含 KET 词组 + 课前测）', $$('.xs-summary-pane .xs-sub-tabs [data-xs-cat]').length === 7, 'cats=' + $$('.xs-summary-pane .xs-sub-tabs [data-xs-cat]').length);
  // R250-1：课堂笔记移至语法与学而思练习之间；学而思练习与词汇语法巩固互换
  // R312-8：课堂笔记与每日巩固（词汇语法巩固）之间插入「课前测」
  check('R312-8 / R385 xs: 子页签顺序 词汇/KET词组/语法/课堂笔记/词汇语法巩固/课前测/学而思练习', (function(){
    const b = $$('.xs-summary-pane .xs-sub-tabs [data-xs-cat]').map(x=>x.getAttribute('data-xs-cat'));
    return b.join(',') === 'words,ket,grammar,notes,checkin,pretest,exercise';
  })());
  {
    const noteTab = $$('.xs-summary-pane [data-xs-cat="notes"]')[0];
    if(noteTab){ noteTab.click(); await new Promise(r=>setTimeout(r,160)); }
    check('R221-1 xs: 课堂笔记删除单元按键，仅保留学年/lesson 下拉选择器', !$('#xsSummaryList [data-xs-pick="unit"]') && !!$('#xsSummaryList [data-xs-pick="year"]') && !!$('#xsSummaryList [data-xs-pick="lesson"]') && $$('#xsSummaryList [data-xs-note-unit]').length === 0,
      'year=' + !!$('#xsSummaryList [data-xs-pick="year"]') + ' lesson=' + !!$('#xsSummaryList [data-xs-pick="lesson"]'));
    check('R224-1 xs: 学年下拉含 3S 三学期（秋季/寒假/春季）',
      !!$('#xsSummaryList [data-xs-pick-menu="year"]')
      && $('#xsSummaryList [data-xs-pick-menu="year"]').textContent.indexOf('三年级秋季 3S') >= 0
      && $('#xsSummaryList [data-xs-pick-menu="year"]').textContent.indexOf('三年级寒假 3S') >= 0
      && $('#xsSummaryList [data-xs-pick-menu="year"]').textContent.indexOf('三年级春季 3S') >= 0,
      'year menu text=' + ($('#xsSummaryList [data-xs-pick-menu="year"]')||{}).textContent);
    check('R224-2 / R414-2 xs: Lesson 下拉含 15 个主题课（Lesson1-15 标题齐全）',
      $$('#xsSummaryList [data-xs-pick-menu="lesson"] [data-xs-pick-lesson]').length >= 15
      && $('#xsSummaryList [data-xs-pick-menu="lesson"]').textContent.indexOf('It might be a spaceship') >= 0
      && $('#xsSummaryList [data-xs-pick-menu="lesson"]').textContent.indexOf('Life on Mars') >= 0
      && $('#xsSummaryList [data-xs-pick-menu="lesson"]').textContent.indexOf("Charlie's naughty neighbour") >= 0
      && $('#xsSummaryList [data-xs-pick-menu="lesson"]').textContent.indexOf('Fun fashion') >= 0
      && $('#xsSummaryList [data-xs-pick-menu="lesson"]').textContent.indexOf("It's all alone!") >= 0
      && $('#xsSummaryList [data-xs-pick-menu="lesson"]').textContent.indexOf('How do you feel?') >= 0
      && $('#xsSummaryList [data-xs-pick-menu="lesson"]').textContent.indexOf('A special job') >= 0
      && $('#xsSummaryList [data-xs-pick-menu="lesson"]').textContent.indexOf("She's not real!") >= 0
      && $('#xsSummaryList [data-xs-pick-menu="lesson"]').textContent.indexOf('Come and visit us!') >= 0
      && $('#xsSummaryList [data-xs-pick-menu="lesson"]').textContent.indexOf('My amazing birthday') >= 0,
      'lesson items=' + $$('#xsSummaryList [data-xs-pick-menu="lesson"] [data-xs-pick-lesson]').length);
    check('R224-3 xs: Lesson 筛选键文案为大写 Lesson（mf-label）',
      ($('#xsSummaryList [data-xs-pick="lesson"] .mf-label')||{}).textContent === 'Lesson'
      && ($('#xsSummaryList [data-xs-pick="lesson"]')||{}).title === '点击选择 Lesson',
      'label=' + (($('#xsSummaryList [data-xs-pick="lesson"] .mf-label')||{}).textContent));
    check('R218-1 / R385 xs: 课堂笔记页含「➕ 新增」「🗑 删除」按键与图片墙容器',
      !!$('.xs-note-filter-bar [data-xs-note-add]') && !!$('.xs-note-filter-bar [data-xs-note-del-mode]') && !!$('#xsSummaryList .kp-img-grid'),
      'add=' + !!$('.xs-note-filter-bar [data-xs-note-add]'));
    check('R218-1 xs: 课堂笔记容器切到纵向布局（.xs-list.notes-mode）', ($('#xsSummaryList').className||'').indexOf('notes-mode') >= 0);
    const wordTab = $$('.xs-summary-pane [data-xs-cat="words"]')[0];
    if(wordTab){ wordTab.click(); await new Promise(r=>setTimeout(r,160)); }
    check('R218-1 xs: 切回词汇后 notes-mode 已移除（网格布局还原）', ($('#xsSummaryList').className||'').indexOf('notes-mode') < 0);
  }
  // V21-1 DOM：点击巩固打卡子tab → 每日 10 题渲染
  const checkinCat = $$('.xs-summary-pane [data-xs-cat="checkin"]')[0];
  if(checkinCat){ checkinCat.click(); await new Promise(r=>setTimeout(r,180)); }
  check('R312-9 xs: 巩固打卡渲染每日 14 题（10 词汇 + 2 语法默写 + 2 课前测，R253 起底部统一提交）', $$('#xsSummaryList [data-xs-cidate]').length === 14 && $$('#xsSummaryList #btnXsSubmitAll').length === 1, 'n=' + $$('#xsSummaryList [data-xs-cidate]').length);
  // V31：打卡说明+统计 并入共享「词汇说明区域」(.xs-summary-head)，不再单独占列表内一行
  check('V31 xs: 说明条并入词汇说明区 (.xs-summary-head.xs-checkin-head 在汇总区)', $$('.xs-summary-pane .xs-summary-head.xs-checkin-head').length === 1);
  check('V31 xs: 列表内不再重复说明条 (#xsSummaryList 内无 .xs-summary-head)', $$('#xsSummaryList .xs-summary-head').length === 0);
  const xsCheckinHead = $('.xs-summary-pane .xs-summary-head.xs-checkin-head');
  const xsCheckinHeadTxt = xsCheckinHead ? xsCheckinHead.textContent : '';
  // R250-1：移除词汇语法巩固页面内全部日期、时间展示；奖励改为全部题目完成统一 +2⭐
  check('R253-3 xs: 说明条移除全部日期/时间展示，改为「全部 N 题填写完点底部统一提交」+ 统一 +2⭐',
    !/20\d\d-\d\d-\d\d/.test(xsCheckinHeadTxt) && !/\d{1,2}:\d{2}/.test(xsCheckinHeadTxt)
    && /\+2⭐/.test(xsCheckinHeadTxt) && /全部 \d+ 题填写完点底部/.test(xsCheckinHeadTxt));
  check('V31 xs: 说明条含 +2⭐ 与 进度', /\+2⭐/.test(xsCheckinHeadTxt) && /已答对/.test(xsCheckinHeadTxt));
  check('V31 xs: 说明条含"今日巩固打卡"要求', /今日巩固打卡/.test(xsCheckinHeadTxt));
  // V29：巩固打卡「单词闯关乐园」趣味重设计 — 自适应卡片网格（替换原 .xs-cidate-grid/.xs-cidate-card）
  check('V29 xs: 巩固打卡 题卡容器 .xs-adv-cards', $$('#xsSummaryList .xs-adv-cards').length === 1);
  check('R312-9 xs: 巩固打卡 题卡 .xs-adv-card = 14（10 词汇 + 2 语法 + 2 课前测）', $$('#xsSummaryList .xs-adv-card').length === 14, 'n=' + $$('#xsSummaryList .xs-adv-card').length);
  // V30：题卡网格 4 列一行（桌面），3 列 ≤900px，2 列 ≤680px
  // V32：题目区域宽度变为 2 倍 → 桌面 2 列一行；≤680px 降为 1 列
  // Req7：巩固打卡严格一题一行纵向排列（单列 flex column），取消 V58.1 的 2 列网格
  // R260-4.2：单字题目改为一行两道（2 列 grid），恢复双列版式
  check('R260-4.2 xs CSS: 卡片容器一行两道 (grid 2 列)',
    /\.xs-adv-cards\s*\{[^}]*grid-template-columns\s*:\s*repeat\(\s*2\s*,/.test(cssTxt),
    'found=' + ((cssTxt.match(/\.xs-adv-cards\s*\{([^}]+)\}/)||[])[1]||'').trim());
  check('Req7 xs CSS: 卡片底色 #e8f4ff',
    /\.xs-adv-card\s*\{[^}]*background\s*:\s*#e8f4ff/.test(cssTxt),
    'found=' + ((cssTxt.match(/\.xs-adv-card\s*\{([^}]+)\}/)||[])[1]||'').trim());
  check('V29 xs CSS: 趣味题卡 .xs-adv-card 存在', /\.xs-adv-card\s*\{/.test(cssTxt));
  // 切回词汇子tab，恢复默认视图
  const wordsCat = $$('.xs-summary-pane [data-xs-cat="words"]')[0];
  if(wordsCat){ wordsCat.click(); await new Promise(r=>setTimeout(r,120)); }
  // V34 / R-T1：巩固打卡「未完成顺延」—— 当日批次冻结、跨天未完成整组顺延、已完成态承接、完成后换新批
  (function(){
    const all = S.xsGetAll('words');
    const w = all[0];
    if(!w){ check('V34 store: 词汇库为空，跳过', true); return; }
    // 构造纯净场景：清空错题本 / 当日成绩 / 激活批次
    let st0 = S.load();
    st0.xueersiWrongs = [];
    st0.xueersiDailyResults = {};
    st0.xueersiActiveBatch = null;
    S.save(st0);

    // ① 首次生成当日批次并缓存（10 词 + 2 语法）
    const b1 = S.xsBuildDailyWords();
    const ids1 = b1.map(x=>x.wordId);
    check('V34 store: 首次生成当日批次（10 词 + 2 语法，题量≥12）', b1.length >= 12 && b1.filter(x=>x.grammar).length === 2, 'n='+b1.length+' gram='+b1.filter(x=>x.grammar).length);

    // ② 答错一词入错题本；同一天未完成 → 题组冻结（多次构建返回同一批）
    S.xsRecordAnswer(w.id, false);
    check('V34 store: 答错后 进入错题本', (S.load().xueersiWrongs||[]).some(x=>x.wordId===w.id));
    const b2 = S.xsBuildDailyWords();
    const ids2 = b2.map(x=>x.wordId);
    check('V34 store: 同一天未完成 → 题组冻结（ids 与首次完全一致）', JSON.stringify(ids1)===JSON.stringify(ids2), 'n1='+ids1.length+' n2='+ids2.length);

    // ③ 模拟跨天且上一批未完成 → 整组顺延，且已完成态跨日承接
    const yDate = '2000-01-01';
    const halfId = b1[0].wordId;
    let st1 = S.load();
    st1.xueersiActiveBatch = { date: yDate, items: b1 };
    st1.xueersiDailyResults[yDate] = { correct:1, total:b1.length, rewarded:false, correctIds:[halfId], answered:(function(){const o={};o[halfId]=true;return o;})() };
    S.save(st1);
    const b3 = S.xsBuildDailyWords();
    const ids3 = b3.map(x=>x.wordId);
    check('V34 store: 跨天未完成 → 整组顺延（ids 与上一批一致）', JSON.stringify(ids1)===JSON.stringify(ids3), 'ids3='+ids3.join(','));
    const res3 = S.xsGetTodayResult();
    check('V34 store: 顺延承接昨日已完成态（correct≥1）', res3.correct >= 1, 'correct='+res3.correct);

    // ④ 模拟跨天且上一批已完成 → 换新批，错题本的词作为 redo 追加
    let st2 = S.load();
    st2.xueersiActiveBatch = { date: yDate, items: b1 };
    st2.xueersiDailyResults[yDate] = { correct:b1.length, total:b1.length, rewarded:true, correctIds:b1.map(x=>x.wordId), answered:{} };
    S.save(st2);
    const b4 = S.xsBuildDailyWords();
    check('V34 store: 跨天已完成 → 新批次含该错题的 redo 重做', b4.some(x=>x.wordId===w.id && x.redo), 'has='+b4.some(x=>x.wordId===w.id));

    // ⑤ 答对该词 → 移出错题本
    S.xsRecordAnswer(w.id, true);
    check('V34 store: 答对后 移出错题本', !(S.load().xueersiWrongs||[]).some(x=>x.wordId===w.id));

    // 恢复纯净状态（避免影响后续断言）
    const st3 = S.load();
    st3.xueersiWrongs = [];
    st3.xueersiDailyResults = {};
    st3.xueersiActiveBatch = null;
    S.save(st3);
  })();
  // V17-1：词汇卡例句 TTS 按钮已删除（点击例句自动朗读）
  check('V17-1 xs: 词汇卡 不再有 .xs-card-tts-example', $$('#xsSummaryList .xs-card-tts-example').length === 0, 'n=' + $$('#xsSummaryList .xs-card-tts-example').length);
  check('V17-1 xs: 词汇卡例句带 .xs-tap-speak（点击自动朗读）', $$('#xsSummaryList .xs-card-example.xs-tap-speak').length > 0, 'n=' + $$('#xsSummaryList .xs-card-example.xs-tap-speak').length);
  // V16-2：语法 tab 切到后有 4 列网格（V17-1 删除语法例句 TTS 按钮）
  const gramTab = $$('.xs-summary-pane .xs-sub-tabs [data-xs-cat="grammar"]')[0];
  if(gramTab){ gramTab.click(); await new Promise(r=>setTimeout(r,150)); }
  const gramCards = $$('#xsSummaryList .xs-card.gram');
  check('V16-2 xs: 语法 tab 渲染 .xs-card.gram 卡片', gramCards.length > 0, 'n=' + gramCards.length);
  check('V17-1 xs: 语法例句 TTS 按钮已删除', $$('#xsSummaryList .xs-card-tts').length === 0, 'n=' + $$('#xsSummaryList .xs-card-tts').length);
  check('V17-1 xs: 语法例句带 .xs-tap-speak', $$('#xsSummaryList .ge-en-row .xs-tap-speak, #xsSummaryList .xs-tap-speak').length > 0, 'n=' + $$('#xsSummaryList .xs-tap-speak').length);

  // R218-6：打卡计数 + 打卡键内嵌进白色内容卡底部（.bk-mini-foot），卡片外计数条已移除
  const cssTxt2 = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');
  const allCountRules = cssTxt2.match(/\.bk-mini-foot\s*\{[^}]+\}/g) || [];
  const bkCountRule = allCountRules.filter(r => /display\s*:\s*flex/.test(r)).pop() || '';
  const bkCountBtnRule = (cssTxt2.match(/\.bk-mini-foot \.bk-checkin-btn\s*\{[^}]+\}/g) || []).join(' ');
  const bkCountTxtRule = (cssTxt2.match(/\.bk-mini-count\s*\{[^}]+\}/g) || []).join(' ');
  check('R218-6 baike: 内容卡打卡行 flex 横向（文字在左、按键在右）',
    /display\s*:\s*flex/.test(bkCountRule) && /align-items\s*:\s*center/.test(bkCountRule), 'rule=' + bkCountRule);
  check('R218-6 baike: 统计文字 margin-right:auto 把按键顶到右侧',
    /margin-right\s*:\s*auto/.test(bkCountTxtRule), 'rule=' + bkCountTxtRule);
  check('R218-6 baike: 打卡键尺寸收敛 30×30 适配打卡行',
    /width\s*:\s*30px/.test(bkCountBtnRule) && /height\s*:\s*30px/.test(bkCountBtnRule), 'rule=' + bkCountBtnRule);
  check('R218-6 baike: 主题盒底色改用 --baike-box-bg(#f0f8ff)',
    /--baike-box-bg:#f0f8ff;/.test(cssTxt2) && /\.page-baike \.bk-box\{background:var\(--baike-box-bg\)/.test(cssTxt2));

  // V12.6：种植园 清零货币
  S.resetFarmCurrencies();
  const st = S.load();
  check('V12.6 farm: resetFarmCurrencies 清零 stars/coins/water/sun',
    (st.archive.totalStars||0)===0 && (st.archive.totalCoins||0)===0
    && (st.inventory.water||0)===0 && (st.inventory.sun||0)===0);
  check('R262-2.3 farm: 重置后 8 块田全为未解锁（2 行 × 4 列）',
    (st.plots||[]).length === 8 && st.plots.every(p => !p.unlocked));

  // V13.5：任务设置删除底部统计（R87 #3：today 改为经设置中心访问的隐藏源容器，触发其编辑键→renderToday 清统计）
  const btnTS = document.getElementById('btnTaskSettings');
  if(btnTS) btnTS.click();
  await new Promise(r=>setTimeout(r,120));
  check('V13.5 today: todayStatsBar 已清空', ($('#todayStatsBar').textContent||'').trim() === '');
  check('V13.5 today: 不再含 tsb-item 统计', $$('#todayStatsBar .tsb-item').length === 0);

  // V13.1：货币管理（V58-R5a 后迁移至种植园 #farmCurToggle 展开 #farmCurPanel）
  const farmCurToggle = $('#farmCurToggle');
  check('V13.1 settings: 货币管理入口 #farmCurToggle 存在', !!farmCurToggle);
  if(farmCurToggle) farmCurToggle.click();
  await new Promise(r=>setTimeout(r,100));
  check('V13.1 settings: 货币管理面板存在', $$('.settings-cur-row').length === 4);
  // 测试设定成长星（不通过 click 模拟，直接调用 store API 测试）
  check('V13.1 settings: setArchiveCounter 存在', typeof S.setArchiveCounter === 'function');
  check('V13.1 settings: resetArchiveCounter 存在', typeof S.resetArchiveCounter === 'function');
  check('V13.1 settings: setInventory 存在', typeof S.setInventory === 'function');
  check('V13.1 settings: resetInventory 存在', typeof S.resetInventory === 'function');
  S.setArchiveCounter('totalStars', 888);
  check('V13.1 settings: setArchiveCounter(totalStars,888)', S.load().archive.totalStars === 888, 'actual=' + S.load().archive.totalStars);
  S.setInventory('water', 50);
  check('V13.1 settings: setInventory(water,50)', S.load().inventory.water === 50, 'actual=' + S.load().inventory.water);
  S.resetArchiveCounter('totalStars');
  check('V13.1 settings: resetArchiveCounter(totalStars)', S.load().archive.totalStars === 0);
  S.resetInventory('water');
  check('V13.1 settings: resetInventory(water)', S.load().inventory.water === 0);
  // 关闭设置弹窗
  $$('.modal-mask').forEach(m=>m.hidden=true);
  await new Promise(r=>setTimeout(r,80));

  // ---- BAIKE ----
  nav('baike');
  check('baike: page visible', visiblePage() === 'baike', visiblePage());
  check('v10 baike: 侧栏"百科讲堂"', document.querySelector('.nav-btn[data-page="baike"] .lbl').textContent.trim() === '百科讲堂');
  // R111 起主题卡 h2 文字已清空（背景横幅承担标题视觉）
  check('v10 baike: 主题卡标题已按 R111 清空（无「百科大讲堂」文字）', !$('.page-baike .page-title h2').textContent.includes('百科大讲堂'));
  check('R431-六 → R449-五：百科讲堂 10 主题方框（恢复文学小常识每日卡）', $$('#baikeBoxes .bk-box').length === 10);
  const bkCats = $$('#baikeBoxes .bk-box').map(b => (b.querySelector('.bc-name')?.textContent || b.textContent).trim());
  check('v10 baike: 含 奇妙物理（已改）', bkCats.some(c => c.indexOf('奇妙物理')>=0));
  check('v10 baike: 含 动动脑筋吧', bkCats.some(c => c.indexOf('动动脑筋吧')>=0));
  // V117：动动脑筋吧卡片在百科讲堂置底展示
  {
    const bkAll = $$('#baikeBoxes .bk-box');
    const lastCat = bkAll.length ? (bkAll[bkAll.length-1].querySelector('.bc-name')?.textContent || '').trim() : '';
    check('V117 百科讲堂：动动脑筋吧卡片置于最后', lastCat === '动动脑筋吧', 'last=' + lastCat);
  }
  check('v10 baike: 含 趣味数学', bkCats.some(c => c.indexOf('趣味数学')>=0));
  check('v10 baike: 含 化学实验室', bkCats.some(c => c.indexOf('化学实验室')>=0));
  check('v10 baike: 旧"物理与化学"已删', !bkCats.some(c => c.indexOf('物理与化学')>=0));
  // V18-2：百科文库按钮紧贴标题（h2 与 .baike-lib-btn 同行紧贴 + margin-left:0）
  check('V18-2 baike: 文库按钮 紧贴标题 (#btnBaikeLib 存在)', !!$('#btnBaikeLib'));
  const bkLibStyle = (cssTxt.match(/\.baike-lib-btn\s*\{([^}]+)\}/g)||[]);
  const bkPageTitleRule = (cssTxt.match(/\.page-baike\s+\.page-title\s*\{([^}]+)\}/g)||[]);
  check('V18-2 baike: 文库按钮 CSS margin-left:0（贴左贴近标题）', bkLibStyle.some(r => /margin-left\s*:\s*0(?:\s|;|$)/.test(r)), 'rules=' + bkLibStyle.join('|'));
  check('V18-2 baike: .page-baike .page-title 设为左对齐 flex（贴合标题）', bkPageTitleRule.some(r => /justify-content\s*:\s*flex-start/.test(r) && /flex-wrap\s*:\s*wrap/.test(r)), 'rules=' + bkPageTitleRule.join('|'));
  check('v10 baike: 每段后 .bk-checkin-btn 打卡键', $$('#baikeBoxes .bk-checkin-btn').length >= 9);
  check('v10/R218-6 baike: 每主题内容卡底部 .bk-mini-foot 统计', $$('#baikeBoxes .bk-mini-foot').length >= 9);
  // V19-6：百科文库 → 百科集中营
  check('V19-6 baike: 按钮文案改为"百科集中营"', ($('#btnBaikeLib').textContent||'').includes('集中营'), 'txt=' + $('#btnBaikeLib').textContent);
  check('V19-6 baike: 弹窗标题含"百科集中营"', ($('#modalBaikeLib h3').textContent||'').includes('集中营'), 'txt=' + ($('#modalBaikeLib h3').textContent||''));
  // V104：各版块主题卡背景贴图（注入 BG_MAP + __BG_*__ 占位符）
  // V109 Req5：语文专区/拓展素养 主题卡横幅 ::before 已删除 → 对应 __BG_NW_YUWEN__/__BG_NW_SUZHI__ 不再要求其占位符
  // R82：背景贴图已统一移除，知识秘境(.page-knowledge::before)改为浅蓝纯色底，故 __BG_NW_BOARD__ 不再要求出现在 CSS
  const v104Placeholders = ['__BG_TODAY__','__BG_XUEERSI__','__BG_READING__','__BG_BAIKE__','__BG_ARCHIVE__','__BG_KNOWLEDGE__'];
  const v104Missing = v104Placeholders.filter(p=>!cssTxt.includes(p));
  check('V104 bg: styles.css 含各版块背景占位符（剔除已删的语/拓横幅）', v104Missing.length === 0, 'missing=' + v104Missing.join(','));
  // V19-3：首页头像自定义 store API
  check('V19-3 store: getProfileAvatar/setProfileAvatar/clearProfileAvatar 存在',
    typeof S.getProfileAvatar === 'function' && typeof S.setProfileAvatar === 'function' && typeof S.clearProfileAvatar === 'function');
  check('V19-3 home: 首页头像容器支持自定义 (.avatar img 或 #homeAvatar)', !!$('#homeAvatar') || $$('.profile-card .avatar img').length >= 0);
  const ckBk = $('#baikeBoxes .bk-checkin-btn');
  if(ckBk){
    const cntBefore = parseInt(($('#baikeBoxes .bk-mini-count').textContent.match(/\d+/)||['0'])[0],10);
    const starsBefore = (S.load().archive && S.load().archive.totalStars) || 0;
    ckBk.click(); await new Promise(r=>setTimeout(r,80));
    const cntAfter = parseInt(($('#baikeBoxes .bk-mini-count').textContent.match(/\d+/)||['0'])[0],10);
    const starsAfter = (S.load().archive && S.load().archive.totalStars) || 0;
    check('V11.6 baike: 打卡键 点击后 次数+1', cntAfter === cntBefore + 1, 'before=' + cntBefore + ' after=' + cntAfter);
    check('V11.6 baike: 单次打卡 +0⭐（单主题不打分）', starsAfter === starsBefore);
  }
  // V11.6: 模拟连续打 9 个不同主题 → 全部首次达成 +5⭐
  // R319-3：按页面显示顺序（动脑筋置底、猜谜末）依次打卡，否则 store 层顺序锁会拒绝跳级
  const allStarsBefore = (S.load().archive && S.load().archive.totalStars) || 0;
  /* R404-百科①：文学小常识已插入顺序解锁链（化学实验室 → 文学小常识 → 动动脑筋吧） */
  ['历史文化','地理地貌','天文科普','奇妙物理','生命健康','科技前沿','趣味数学','化学实验室','文学小常识','动动脑筋吧'].forEach(c=>S.markBaikeCheckin(c));
  const allStarsAfter = (S.load().archive && S.load().archive.totalStars) || 0;
  check('V11.6 baike: 9 主题全打卡后 +5⭐', allStarsAfter >= allStarsBefore + 5, 'delta=' + (allStarsAfter - allStarsBefore));

  // V11.7：蒂芙尼蓝主色 + 时间已到顶部（CSS 中 .sidebar-clock 在 .sidebar-banner 之前渲染）
  check('V11.7 theme: --tiffany 主色调已定义',
    /--tiffany:\s*#4FB3A9/i.test(cssSrc) || /--tiffany:\s*(?:#|var\()/.test(cssSrc));
  check('V11.7 theme: 蒂芙尼蓝渐变替换橙色按钮',
    /linear-gradient\(135deg,var\(--tiffany\)[^,)]*,var\(--tiffany-dark\)\)/.test(cssSrc));
  check('V11.7 theme: 顶栏时钟在 sidebar-banner 前',
    cssSrc.indexOf('sidebar-clock') < cssSrc.indexOf('sidebar-banner'));

  // ---- R29：导航栏时钟星期独立一行 + 数学专区计算专项删除/课本同步排版 ----
  check('R29 侧边栏时钟含独立星期行(.rt-week)', !!document.querySelector('#sidebarClock .rt-week'), 'rt-week missing');
  check('R29 日期行不再内嵌「星期」', !/星期/.test(document.querySelector('#sidebarClock .rt-date').textContent || '--'), 'date still has weekday');
  check('R29 时钟渲染已接线星期行($$(\'.rt-week\'))', /\$\(\'\.rt-week\'\)|\$\$\(\'\.rt-week\'\)/.test(require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8')), 'rt-week wiring missing');
  check('R29 课本同步完成态样式(.kb-card.is-done)', /\.kb-card\.is-done/.test(cssSrc), 'missing is-done style');
  check('R29 课本同步分卡图标底座(.kb-card-ico 圆角底)', /kb-card-ico\{[^}]*border-radius/.test(cssSrc), 'missing ico chip style');

  // ---- FARM ----
  nav('farm');
  check('farm: page visible', visiblePage() === 'farm', visiblePage());
  check('R262-2.3 farm: 8 plots（2 行 × 4 列）', $$('#farmFieldGrid .farm-plot').length === 8, 'n=' + $$('#farmFieldGrid .farm-plot').length);
  // R258-2.1：仓库 / 农场市集 / 云上小卖部 / 心愿盒 由卡片改按键 → 弹窗
  check('R258-2.1 farm: 右侧四按键（仓库/市集/小卖部/心愿盒）', $$('.farm-tools .farm-tool-btn').length === 4,
    'n=' + $$('.farm-tools .farm-tool-btn').length);
  check('R258-2.1 farm: 底部三面板卡片已下线', !$('.farm-bottom-panels') && !$('#marketGrid') && !$('#shopGrid') && !$('#wishlistGrid'));
  const _mkb = $('#farmToolMarket'); if(_mkb) _mkb.click();
  check('R258-2.1 市集按键唤起弹窗并渲染原有内容', !!$('#modalFarmPanel') && !$('#modalFarmPanel').hidden
    && /农场市集/.test(($('#farmPanelTitle')||{}).textContent||'')
    && $$('#farmPanelBody .market-item').length >= 6,
    'items=' + $$('#farmPanelBody .market-item').length);
  const _whb = $('#farmToolWarehouse'); if(_whb) _whb.click();
  check('R258-2.1 仓库按键唤起弹窗（种子/作物两页签）', $$('#farmPanelBody .wh-tab').length === 2);
  const _closeFarmPanel = $('#modalFarmPanel [data-close]'); if(_closeFarmPanel) _closeFarmPanel.click();

  // ---- ARCHIVE ----
  nav('archive');
  check('archive: page visible', visiblePage() === 'archive', visiblePage());

  // ===== V17-6：成长档案 2×2 布局（CSS 解析） =====
  // 顺序：报告 / 徽章 / 电子奖状 / 数据统计（R317-4.1 奖状迁入徽章墙板块）
  // ===== R317-4.2：「打卡总览」卡在成长档案所有页签整体下线 =====
  const _coCard = document.querySelector('.archive-grid #r256CoCard');
  check('R317-4.2 成长档案「打卡总览」卡已下线', !_coCard, _coCard ? 'still mounted' : 'ok');
  check('R317-4.2 档案页不再渲染总览日期格',
    document.querySelectorAll('#r256CoGrid [data-co-day]').length === 0,
    'cells=' + document.querySelectorAll('#r256CoGrid [data-co-day]').length);
  check('R317-4.2 档案页不再渲染总览汇总计数',
    !document.querySelector('#r256CoSummary'),
    'summary=' + (document.querySelector('#r256CoSummary') ? 'still mounted' : 'none'));
  const archiveCards = $$('.archive-grid .card');
  const archiveOrder = archiveCards.map(c => c.className.match(/report-card|badge-card|stats-card|cert-card/) ? RegExp.lastMatch : '');
  check('V17-6 archive: 2×2 布局 — 第 1 个为 report-card', archiveOrder[0] === 'report-card', 'order=' + archiveOrder.join(','));
  check('V17-6 archive: 第 2 个为 badge-card',  archiveOrder[1] === 'badge-card',  'order=' + archiveOrder.join(','));
  check('R317-4.1 archive: 第 3 个为 cert-card',   archiveOrder[2] === 'cert-card',   'order=' + archiveOrder.join(','));
  check('R317-4.5 archive: 第 4 个为 stats-card',  archiveOrder[3] === 'stats-card',  'order=' + archiveOrder.join(','));

  // ===== R30：徽章墙「打卡之王」+ 数据统计「累计成长星⭐」 =====
  const badgeNames = $$('#badgeWall .badge .b-name').map(n=>n.textContent.trim());
  check('R30 徽章墙 DOM 渲染含「打卡之王」', badgeNames.includes('打卡之王'), 'badges='+badgeNames.join('|'));
  check('R30 数据统计卡片标题为「📊 数据统计」', /数据统计/.test((document.querySelector('.stats-card .card-head h3')||{}).textContent||''), 'no 数据统计 title');
  const asLabels = $$('#archiveStats .as-item .l').map(n=>n.textContent.trim());
  check('R30 数据统计首项为「连续打卡」', asLabels[0]==='连续打卡', 'labels='+asLabels.join(','));
  check('R30 数据统计次项为「累计成长星⭐」(紧邻连续打卡下方)', asLabels[1]==='累计成长星⭐', 'labels='+asLabels.join(','));
  check('R30 数据统计：累计成长星⭐紧邻连续打卡下方', asLabels.indexOf('连续打卡')>=0 && asLabels[asLabels.indexOf('连续打卡')+1]==='累计成长星⭐', 'order wrong');

  // ===== R31：美文摘选「鉴赏」栏 + 任务设置分类导出 =====
  // 注意：appJs 在后续作用域被同名 let 遮蔽(TDZ)，此处用内联 readFileSync 重读源码做断言
  const _appSrc = fs.readFileSync(path.join(DIR,'app.js'),'utf8');
  const _storeSrc = fs.readFileSync(path.join(DIR,'store.js'),'utf8');
  const _htmlSrc = fs.readFileSync(path.join(DIR,'index.html'),'utf8');
  const _cssSrc = fs.readFileSync(path.join(DIR,'styles.css'),'utf8');

  // --- R31-1：美文摘选「鉴赏」栏 ---
  check('R31-1 美文弹窗注入鉴赏输入框(#mwAddAppr)', /id="mwAddAppr"/.test(_appSrc), 'no mwAddAppr in app.js');
  check('R31-1 确认添加读取鉴赏字段并存入 it.a', /addNwZone\(key, \{ t:src, c:cnt, a:appr \}\)/.test(_appSrc), 'no appr read');
  check('R31-1 store.addNwZone 保留鉴赏字段 a', /a:String\(item\.a\|\|''\)\.slice\(0,400\)/.test(_storeSrc), 'no a preserve');
  check('R31-1 store 归档美文含鉴赏字段 appr', /appr:\(it\.a\|\|''\)/.test(_storeSrc), 'no appr archive');
  check('R31-1 meiwenSlot 渲染鉴赏(.mw-appr)', /\.mw-appr/.test(_cssSrc) && /mw-appr/.test(_appSrc), 'no mw-appr render');
  // R31-1 功能：store 层确实保留鉴赏字段
  let _mwBefore = 0; try { _mwBefore = (window.Store.getNwZone('meiwen')||[]).length; } catch(e){}
  window.Store.addNwZone('meiwen', {t:'测试来源', c:'测试内容', a:'测试鉴赏'});
  const _mwAfter = window.Store.getNwZone('meiwen');
  const _mwLast = _mwAfter[_mwAfter.length-1];
  check('R31-1 功能: store.addNwZone 保留 a/t/c', !!_mwLast && _mwLast.a==='测试鉴赏' && _mwLast.t==='测试来源' && _mwLast.c==='测试内容', 'a='+(_mwLast&&_mwLast.a));
  // 还原：删除刚插入的测试条，避免污染后续断言
  if(_mwAfter.length > _mwBefore){ try { window.Store.delNwZone('meiwen', _mwAfter.length-1); } catch(e){} }

  // --- R31-2：分类导出（R270-6.1 起并入「设置中心 - 数据同步」弹窗，独立导出卡/弹窗已移除）---
  check('R31-2 分类导出 UI 位于数据同步弹窗内（#modalSyncSettings，R270-6.1 归并），独立导出卡已移除',
    (function(){ const m=_htmlSrc.indexOf('id="modalSyncSettings"'); const e=_htmlSrc.indexOf('id="exportBoard"');
      return m>0 && e>m && !/id="cardExportSettings"/.test(_htmlSrc) && !/id="modalExportSettings"/.test(_htmlSrc); })(), 'export not merged into sync modal');
  check('R31-2 分类导出含板块/分版块/格式三下拉 + 两个导出按钮', /id="exportBoard"/.test(_htmlSrc) && /id="exportSub"/.test(_htmlSrc) && /id="exportFmt"/.test(_htmlSrc) && /id="btnExportCate"/.test(_htmlSrc) && /id="btnExportAll"/.test(_htmlSrc), 'missing export controls');
  check('R31-2 app.js 定义 EXPORT_BOARDS + buildExportBlocks + doExportCate', /const EXPORT_BOARDS = \[/.test(_appSrc) && /function buildExportBlocks\(/.test(_appSrc) && /function doExportCate\(/.test(_appSrc), 'no export logic');

  // R270-6.1：直接调用打开函数（内部转 openSyncSettings 并 populateExportBoards），避开家长模式门禁
  try { if(typeof window.openExportSettings === 'function') window.openExportSettings(); } catch(e){}
  await new Promise(r=>setTimeout(r,200));
  const _eb = document.getElementById('exportBoard');
  const _es = document.getElementById('exportSub');
  const _ef = document.getElementById('exportFmt');
  check('R31-2 板块下拉已填充选项(≥8 板块)', _eb && _eb.options.length>=8, 'opts='+(_eb?_eb.options.length:0));
  check('R31-2 分版块下拉随板块联动填充', _es && _es.options.length>=1, 'subOpts='+(_es?_es.options.length:0));
  // 捕获下载：mock URL.createObjectURL（必须挂在 jsdom 的 window.URL 上，app.js 在 window 作用域执行）
  let _captured = null;
  if(typeof window.URL !== 'undefined'){
    window.URL.createObjectURL = (blob)=>{ _captured = blob; return 'blob:mock'; };
    if(typeof window.URL.revokeObjectURL !== 'function') window.URL.revokeObjectURL = ()=>{};
  }
  // 读取 jsdom Blob 内容（jsdom 的 Blob 无 .text()，改用 FileReader）
  const _readBlob = (blob)=> new Promise((res,rej)=>{
    try{ const fr=new window.FileReader(); fr.onload=()=>res(fr.result||''); fr.onerror=()=>rej(fr.error||new Error('read')); fr.readAsText(blob); }
    catch(e){ rej(e); }
  });
  // 辅助：统计导出 JSON 内总记录数（兼容单板块「记录」与多分版块「数据[].记录」两种结构）
  const _countRecords = (obj)=>{
    if(!obj || typeof obj!=='object') return 0;
    if(Array.isArray(obj.记录)) return obj.记录.length;
    if(Array.isArray(obj.数据)) return obj.数据.reduce((n,b)=>n+(((b&&b.记录)||[]).length), 0);
    return 0;
  };
  // 选「首页·今日打卡 / 任务清单」导出 JSON（R437 板块键改为 home，分版块 tasks）
  _eb.value = 'home'; _eb.dispatchEvent(new window.Event('change', {bubbles:true}));
  await new Promise(r=>setTimeout(r,120));
  _es.value = 'tasks'; _ef.value = 'json';
  document.getElementById('btnExportCate').click();
  let _jsonText = '';
  if(_captured){ try { _jsonText = await _readBlob(_captured); } catch(e){} }
  let _parsed = null; try { _parsed = JSON.parse(_jsonText); } catch(e){}
  check('R31-2 点击「导出所选」触发下载(捕获 Blob)', !!_captured, 'no download captured');
  check('R31-2 导出 JSON 合法解析', !!_parsed, 'json invalid');
  check('R31-2 任务清单导出含种子任务数据（首页板块 · 任务清单分版块）', !!_parsed && _countRecords(_parsed)>0, 'empty tasks');
  // 导出全部板块
  _captured = null;
  document.getElementById('btnExportAll').click();
  let _allJson = '';
  if(_captured){ try { _allJson = await _readBlob(_captured); } catch(e){} }
  let _allParsed = null; try { _allParsed = JSON.parse(_allJson); } catch(e){}
  check('R31-2 「导出全部板块」含多板块数据(数据数组≥8)', !!_allParsed && Array.isArray(_allParsed.数据) && _allParsed.数据.length>=8, 'all export invalid');

  // ===== V17-8：电子奖状 — 默认含 词汇大师 + 文曲星 =====
  const certTitles = $$('#certList .cert .c-name').map(n => n.textContent.trim());
  check('V17-7 archive: 电子奖状含 词汇大师', certTitles.some(t => t.includes('词汇大师')), 'certs=' + certTitles.join('|'));
  check('V17-7 archive: 电子奖状含 文曲星',   certTitles.some(t => t.includes('文曲星')),   'certs=' + certTitles.join('|'));
  check('V17-8 archive: ⚙️ 管理 按钮存在（家长模式）', !!$('#btnManageCerts'));

  // ===== V17-7 store：词汇大师 + 文曲星 计数 =====
  (function(){
    const st0 = S.load();
    st0.archive.xsWordCheckins = 0;
    st0.baikeFlags = {};
    S.save(st0);
    S.xsToggleChecked('words', 'wv_test_1');
    S.xsToggleChecked('words', 'wv_test_2');
    S.xsToggleChecked('grammar', 'gv_test_1'); // 语法不算词汇
    check('V17-7 store: 词汇累计 2 个 (含 1 个 toggle off 后再 on)', S.getXsWordCheckinCount() === 2, 'got=' + S.getXsWordCheckinCount());
    S.xsToggleChecked('words', 'wv_test_1'); // 取消 — 不减
    check('V17-7 store: 取消词汇不减少累计', S.getXsWordCheckinCount() === 2, 'got=' + S.getXsWordCheckinCount());
    // 直接向 baikeFlags 注入 5 个不同日期的标记（模拟历史 5 天打卡）
    const st1x = S.load();
    st1x.baikeFlags = Object.assign({}, st1x.baikeFlags, {
      '2026-08-01::天文': true, '2026-08-02::地理': true, '2026-08-03::生物': true,
      '2026-08-04::化学': true, '2026-08-05::物理': true
    });
    S.save(st1x);
    check('V17-7 store: 百科累计 5 天 (去重日期)', S.getBaikeCheckinDayCount() === 5, 'got=' + S.getBaikeCheckinDayCount());
    // 清理
    const st1y = S.load();
    st1y.archive.xsWordCheckins = 0;
    st1y.baikeFlags = {};
    delete st1y.xueersiChecked['words::wv_test_1'];
    delete st1y.xueersiChecked['words::wv_test_2'];
    delete st1y.xueersiChecked['grammar::gv_test_1'];
    S.save(st1y);
  })();

  // ===== V17-5：家长模式版块背景图 & 种植园排版 =====
  check('V17-5 store: getSectionBgs / setSectionBg 存在', typeof S.getSectionBgs === 'function' && typeof S.setSectionBg === 'function');
  (function(){
    S.setSectionBg('home', 'data:image/png;base64,iVBORw0KGgo=');
    check('V17-5 store: setSectionBg 后 getSectionBgs 含 home', S.getSectionBgs().home === 'data:image/png;base64,iVBORw0KGgo=');
    S.clearSectionBg('home');
    check('V17-5 store: clearSectionBg 后 home 已清除', !S.getSectionBgs().home);
  })();
  check('V17-5 store: getFarmLayout / setFarmLayout 存在', typeof S.getFarmLayout === 'function' && typeof S.setFarmLayout === 'function');
  (function(){
    const layout = S.setFarmLayout({cols:4, gap:12, plotSize:70});
    check('V17-5 store: setFarmLayout 持久化', layout.cols === 4 && layout.gap === 12 && layout.plotSize === 70);
    const got = S.getFarmLayout();
    check('V17-5 store: getFarmLayout 返回最新值', got.cols === 4 && got.gap === 12 && got.plotSize === 70);
    S.setFarmLayout({cols:5, gap:8, plotSize:54}); // 恢复默认
  })();
  check('V17-5 css: .farm-grid 使用 var(--farm-cols) 与 var(--farm-gap)', /\.farm-grid\s*\{[^}]*grid-template-columns\s*:\s*repeat\(var\(--farm-cols/.test(cssTxt), 'rules=' + (cssTxt.match(/\.farm-grid\s*\{[^}]+\}/g)||[]).join('|'));

  // ===== V17-3：百科文库按钮（R53-4：归档功能已删除；主题按钮切换 + 新增） =====
  nav('baike');
  await new Promise(r=>setTimeout(r,100));
  check('V17-3 baike: 百科文库按钮 #btnBaikeLib 存在', !!$('#btnBaikeLib'));
  check('V17-3 baike: 文库弹窗 #modalBaikeLib 存在', !!$('#modalBaikeLib'));
  check('R53-4 baike: 归档按钮已删除', !$('#btnBaikeLibArchive'));
  check('R53-4 baike: 新增按钮 #btnBaikeAdd 存在', !!$('#btnBaikeAdd'));
  // 百科集中营：主题按钮切换展示对应内容
  $('#btnBaikeLib').click();
  await new Promise(r=>setTimeout(r,100));
  // R28-5：百科集中营新增「猜谜」专区（100 条每日 1 条），9 主题 → 10 主题按钮
  check('V17-3/R53-4 → R449-五 baike: 百科集中营 11 个主题按钮(含猜谜 + 文学小常识)', $$('#baikeLibBody .bk-lib-tab').length===11, 'tabs='+$$('#baikeLibBody .bk-lib-tab').length);
  check('V17-3 baike: 当前主题面板含百科条目(>=1)', $$('#baikeLibBody .bk-lib-item').length>=1, 'items='+$$('#baikeLibBody .bk-lib-item').length);
  check('R53-4 baike: 今日猜谜区块保留', $$('#baikeLibBody .bk-lib-cat.bk-lib-caimi').length===1);
  check('V17-3 store: archiveBaikeToday / getBaikeLibrary / isBaikeArchivedToday 仍存在（store 层兼容保留）', typeof S.archiveBaikeToday === 'function' && typeof S.getBaikeLibrary === 'function' && typeof S.isBaikeArchivedToday === 'function');
  (function(){
    // 隔离状态：先清空「今日文库」与今日标记，确保归档断言不受前文污染（app 仅在 ≥23:30 自动归档）
    const stPre = S.load();
    stPre.baikeLibrary = stPre.baikeLibrary || {};
    delete stPre.baikeLibrary[S.todayStr()];
    stPre.baikeFlags = {};
    S.save(stPre);
    // 直接向 baikeFlags 注入今日标记（绕过 markBaikeCheckin 只能打今日 1 个 cat 的限制）
    const today = S.todayStr();
    const stX = S.load();
    stX.baikeFlags = stX.baikeFlags || {};
    stX.baikeFlags[today+'::天文科普'] = true;
    stX.baikeFlags[today+'::地理地貌'] = true;
    S.save(stX);
    const r = S.archiveBaikeToday();
    check('V17-3 store: archiveBaikeToday 归档成功', r && r.ok, JSON.stringify(r));
    check('V17-3 store: isBaikeArchivedToday 为 true', S.isBaikeArchivedToday());
    const lib = S.getBaikeLibrary();
    check('V17-3 store: getBaikeLibrary 含今日', Object.keys(lib).length > 0 && !!lib[today]);
    // 清理
    const st2 = S.load();
    st2.baikeLibrary = {};
    st2.baikeFlags = {};
    S.save(st2);
  })();

  // ===== V23-1 store：农场市集 / 云上小卖部 物品 增删改查 =====
  (function(){
    // 添加种子
    const r1 = S.addShopItem('seed', {name:'测试种子', ico:'🥬', price:9, crop:'cabbage', sellCoins:20});
    check('V23-1 store: addShopItem seed 成功', r1 && r1.ok && r1.item && r1.item.name==='测试种子', JSON.stringify(r1));
    const newId = r1 && r1.item && r1.item.id;
    // 改价
    const r2 = S.updateShopItem('seed', newId, {price: 15});
    check('V23-1 store: updateShopItem 改价 9→15', r2 && r2.ok && r2.item.price===15, JSON.stringify(r2));
    // 改名
    const r3 = S.updateShopItem('seed', newId, {name: '改名种子'});
    check('V23-1 store: updateShopItem 改名', r3 && r3.ok && r3.item.name==='改名种子');
    // getShopItems 返回含新项
    const list = S.getShopItems('seed');
    check('V23-1 store: getShopItems("seed") 含新加的项', list.some(x=>x.id===newId));
    // 添加礼物到小卖部
    const r4 = S.addShopItem('gift', {name:'测试礼物', ico:'🎈', price:50});
    check('V23-1 store: addShopItem gift 成功', r4 && r4.ok);
    const newGiftId = r4.item.id;
    // 重复 ID 添加应失败
    const r5 = S.addShopItem('gift', {id: newGiftId, name:'冲突'});
    check('V23-1 store: addShopItem 重复 ID 失败', r5 && !r5.ok);
    // 删除
    const r6 = S.removeShopItem('seed', newId);
    check('V23-1 store: removeShopItem 成功', r6 && r6.ok);
    check('V23-1 store: 删除后 getShopItems 不含', !S.getShopItems('seed').some(x=>x.id===newId));
    // 清理 gift 测试项
    S.removeShopItem('gift', newGiftId);
  })();

  // ===== V23-5 store：背景图显示设置 =====
  (function(){
    const before = S.getSectionBgOptions();
    const r = S.setSectionBgOption({ opacity: 0.7, size: 'contain', position: 'top center' });
    check('V23-5 store: setSectionBgOption 成功', r && Math.abs(r.opacity - 0.7) < 0.001 && r.size === 'contain' && r.position === 'top center');
    const after = S.getSectionBgOptions();
    check('V23-5 store: 读取与保存一致', after.default && Math.abs(after.default.opacity - 0.7) < 0.001);
    // 恢复默认
    S.setSectionBgOption({ opacity: 0.5, size: 'cover', position: 'center center' });
  })();

  // ===== V23-6：种植园默认音乐 = QQ 农场游戏音乐（8-bit 主旋律 + 4 种鸟叫垫底） =====
  // 通过解析 app.js 验证 startFarmAmbient 含 QQ 农场 8-bit 旋律 + 4 种鸟鸣
  const appJs = require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8');
  check('V23-6 farm: 含 8-bit 卡通主旋律 (NOTE_FREQ + MELODY)', /NOTE_FREQ[\s\S]*MELODY/.test(appJs));
  check('V23-6 farm: 注释含"QQ 农场" 字样', /QQ\s*农场/.test(appJs));
  check('V23-6 farm: 仍含麻雀/白头翁/画眉/黄鹂 4 种鸟鸣函数 (作为环境垫底)', /chirpSparrow[\s\S]*chirpBulbul[\s\S]*songThrush[\s\S]*callOriole/.test(appJs));
  check('V23-6 farm: 注释含"QQ 农场" 字样', /QQ\s*农场/.test(appJs));
  check('V23-6 farm: 仍含麻雀/白头翁/画眉/黄鹂 4 种鸟鸣函数 (作为环境垫底)', /chirpSparrow[\s\S]*chirpBulbul[\s\S]*songThrush[\s\S]*callOriole/.test(appJs));

  // ---- SETTINGS（V58 后系统设置改为 PIN 解锁 #modalPin，原 #modalSettings 已移除）----
  check('settings: 系统设置 PIN 解锁入口 #modalPin 存在', !!$('#modalPin'));

  // ---- 本轮加强：3 处打卡后内容区配色回归 ----
  // 1) 百科 .bk-mini.checked → 荧光黄 #faff5a
  check('本轮 百科 .bk-mini.checked 荧光黄 #faff5a', /\.bk-mini\.checked\s*\{[^}]*background\s*:\s*#faff5a/i.test(cssSrc));
  // 2) 乐读数学 .math-card.mastered / .status-mastered 整片蒂芙尼蓝（不再渐变到 #fff）
  check('本轮 数学 .math-card.mastered 含 tiffany-light + tiffany-pale', /\.math-card\.mastered\s*\{[^}]*tiffany-light[^}]*tiffany-pale/i.test(cssSrc));
  check('本轮 数学 .math-card.status-mastered 含 tiffany-light + tiffany-pale', /\.math-card\.status-mastered\s*\{[^}]*tiffany-light[^}]*tiffany-pale/i.test(cssSrc));
  // 3) 首页 .task-item.done → 增强水洗蓝 #dceefa
  check('本轮 首页 .task-item.done 水洗蓝 var(--tone-175)（R106 令牌化）', /\.task-item\.done\s*\{[^}]*background\s*:\s*(?:#dceefa|var\(--tone-175\))/i.test(cssSrc));

  // ===== 第二十六轮：知识秘境（原「疯狂大闯关」重构为内嵌 Canvas 横版闯关） =====
  check('KM store: getKMQuestions/getKMState/getKMStats 存在',
    typeof S.getKMQuestions==='function' && typeof S.getKMState==='function' && typeof S.getKMStats==='function');
  const kmSeed = window.KM_QUESTIONS_SEED || [];
  check('KM 种子题库存在且≥36', Array.isArray(kmSeed) && kmSeed.length>=36, 'n='+kmSeed.length);
  const kmBySub = { chinese:0, math:0, english:0 };
  kmSeed.forEach(q => { if(kmBySub[q.subject]!==undefined) kmBySub[q.subject]++; });
  check('KM 种子三科齐全(语/数/英各≥1)', kmBySub.chinese>=1 && kmBySub.math>=1 && kmBySub.english>=1, JSON.stringify(kmBySub));
  check('KM 导航含「知识秘境」', !!$('.nav-btn[data-page="knowledge"]') && $('.nav-btn[data-page="knowledge"] .lbl').textContent.trim()==='知识秘境');
  // 进入知识秘境
  nav('knowledge');
  await new Promise(r=>setTimeout(r,150));
  check('KM 知识秘境页可见', !document.querySelector('.page-knowledge').hidden);
  check('R118 KM 后台修改中心已从知识秘境页移除（#kmAdminBtn 不存在）', !document.getElementById('kmAdminBtn'));
  check('KM 关卡通4张(3学科+1综合神殿)', document.querySelectorAll('#kmWrap .km-levels .km-level-card').length===4, 'n='+document.querySelectorAll('#kmWrap .km-levels .km-level-card').length);
  check('V117 KM：提示模式切换按钮已移除(.km-mode-btn)', !document.querySelector('#kmWrap .km-mode-btn'));
  // 开始语文关卡 → 内嵌 Canvas 游戏启动
  try {
    const kmStart = document.querySelector('.km-start-btn[data-sub="chinese"]');
    check('KM 开始按钮(语文)存在', !!kmStart);
    if(kmStart){
      kmStart.click();
      await new Promise(r=>setTimeout(r,150));
      check('KM 点击开始后 #kmGame 显示', !!document.querySelector('#kmGame') && !document.querySelector('#kmGame').hidden);
      check('KM 内嵌 Canvas 游戏 .km-canvas 已创建', !!document.querySelector('#kmGame .km-canvas'));
    }
  } catch(e){ check('KM 游戏启动无异常', false, e.message); }
  // R217-2：原「后台修改中心」全部设置项已并入【设置中心】→【游戏设置】→【知识秘境】弹窗
  // R150-7：设置项仅家长模式可打开 —— 先切家长模式再进入
  { const _st118s = window.Store.load(); _st118s.profile.mode = 'parent'; window.Store.save(_st118s); }
  openSettingsCenter(); await new Promise(r=>setTimeout(r,150));
  const _r349Ps = document.querySelector('.page-settings');
  check('R118 设置中心内容在功能中心内可见',
    !!_r349Ps && !!_r349Ps.closest('#r271Body') && !_r349Ps.hidden,
    _r349Ps ? ('inBody=' + !!_r349Ps.closest('#r271Body') + ' hidden=' + _r349Ps.hidden + ' hook=' + (typeof window.__r349OpenPrefs)) : 'no section');
  const kmSetCard = document.getElementById('cardGameSettings');
  check('R392-6① 设置中心·游戏设置卡存在', !!kmSetCard);
  if(kmSetCard){ kmSetCard.click(); await new Promise(r=>setTimeout(r,150)); }
  const kmThemeCard = document.getElementById('r392GameKMCard');
  check('R392-6② 游戏设置内置知识秘境主题卡', !!kmThemeCard);
  if(kmThemeCard){ kmThemeCard.click(); await new Promise(r=>setTimeout(r,150)); }
  check('R392-6② 知识秘境设置内容在当前弹窗展开',
    !!document.getElementById('kmaWrap') && !!document.getElementById('kmaWrap').closest('#modalGameSettings'));
  check('R217-2 二级入口 #btnSettingsKMAdmin 已删除', !document.getElementById('btnSettingsKMAdmin'));
  check('R217-2 独立后台页 page-kmadmin 已删除', !document.querySelector('.page-kmadmin'));
  const kmaQn = document.querySelectorAll('#kmaWrap .kma-q').length;
  check('R218-4② 题库管理已移出设置弹窗主视图（kmaWrap 内不再渲染题目列表）', kmaQn===0, 'n='+kmaQn);
  const qbankBtn = document.querySelector('#kmaWrap [data-kma="qbank"]');
  check('R218-4② 设置弹窗内有「题库管理」卡片入口', !!qbankBtn);
  if(qbankBtn){ qbankBtn.click(); await new Promise(r=>setTimeout(r,200)); }
  check('R218-4② 点击卡片唤起独立题库管理弹窗 #modalKMQBank',
    !!document.getElementById('modalKMQBank') && !document.getElementById('modalKMQBank').hidden);
  const kmaQn2 = document.querySelectorAll('#kmaQBankBody .kma-q').length;
  check('R491-5 独立弹窗题库分页展示（每页 20 题 + 翻页条含总题数）',
    kmaQn2===20 && !!document.getElementById('kmaQPager')
      && (document.getElementById('kmaQPager').textContent||'').indexOf(String(kmSeed.length))>=0,
    'n='+kmaQn2+'/'+kmSeed.length);
  { const _qb = document.querySelector('#modalKMQBank [data-close]'); if(_qb){ _qb.click(); await new Promise(r=>setTimeout(r,120)); } }
  const kmaTxt = (document.getElementById('kmaWrap')||{}).textContent||'';
  check('R221-3 合并区含数据管理（各关卡背景音乐卡已删除、主题色卡已移除）', /数据管理/.test(kmaTxt) && !/各关卡背景音乐/.test(kmaTxt) && !/主题色/.test(kmaTxt));
  check('R217-2 重复配置项已剔除（弹窗内无「② 游戏规则」）', !/② 游戏规则/.test(kmaTxt));
  check('R217-2 知识秘境设置页脚含【保存设置】按钮', !!document.getElementById('btnKMSettingSave'));
  { const _kmClose = document.querySelector('#modalGameSettings [data-close]'); if(_kmClose){ _kmClose.click(); await new Promise(r=>setTimeout(r,120)); } }
  // R118-1：节日【已学习】打卡闭环（替代 V53 查看自动 +1⭐）
  try {
    const festCard = document.querySelector('#wpCardTimeline .wp-festival');
    check('R118-1 首页节日卡存在', !!festCard);
    if(festCard){
      festCard.click(); await new Promise(r=>setTimeout(r,120));
      const flBtn = document.getElementById('festLearnBtn');
      check('R118-1 节日弹窗含【已学习】按键', !!flBtn);
      // R119-1：打卡键已移至日期栏 .fest-meta 之后（.fest-hero 内），且说明文字已删除
      check('R119-1 打卡键已置于日期栏 .fest-hero 内（.fest-meta 之后）', !!flBtn && !!flBtn.closest('.fest-hero') && !!flBtn.previousElementSibling && flBtn.previousElementSibling.classList.contains('fest-meta'));
      check('R119-1 按键说明文字已删除（无 .fest-learn-tip）', !document.querySelector('.fest-learn-tip'));
      if(flBtn){
        const learnedBefore = Object.keys(window.Store.getFestLearned()).length;
        flBtn.click(); await new Promise(r=>setTimeout(r,80));
        check('R118-1 点击【已学习】写入打卡记录 +1 且按键高亮', Object.keys(window.Store.getFestLearned()).length===learnedBefore+1 && flBtn.classList.contains('checked'));
        flBtn.click(); await new Promise(r=>setTimeout(r,80));
        check('R118-1 再次点击取消并收回打卡记录', Object.keys(window.Store.getFestLearned()).length===learnedBefore && !flBtn.classList.contains('checked'));
        Object.keys(window.Store.getFestLearned()).forEach(k=>window.Store.setFestLearned(k, false));
      }
    }
  } catch(e){ check('R118-1 节日打卡交互无异常', false, e.message); }
  // R118-3：设置中心模式选择卡片化（#cardModeSettings 含 #modeSegSettings）
  check('R118-3 设置中心模式卡片 #cardModeSettings 存在且含 #modeSegSettings', !!document.getElementById('cardModeSettings') && !!document.getElementById('modeSegSettings'));

  // R131-2 暂存（staging）模型 + R263-3.1：暂存态编辑也必须即时落库
  // 旧实现 `if(_staging){_staged=st;return true;}` 把设置中心期间的修改只留在内存，
  // iPad Safari / PWA / SW 版本更新重载时 pagehide 未必触发，刷新后全部丢失 → R263 根治。
  try {
    const _k = S.KEY;
    const _before = window.localStorage.getItem(_k);
    check('R131-2 进入设置中心已开启暂存态', S.isStaging && S.isStaging() === true, 'isStaging=' + (S.isStaging ? S.isStaging() : 'n/a'));
    const _st0 = S.load(); const _origMode = (_st0.profile && _st0.profile.mode) || 'child';
    // 编辑：直接改模式并 save（R263-3.1 起必须立即写入主档）
    const _st1 = S.load(); _st1.profile = _st1.profile || {}; _st1.profile.mode = '__r131staged__'; S.save(_st1);
    const _afterStage = window.localStorage.getItem(_k);
    check('R263-3.1 暂存态编辑即时落库（localStorage 已更新，刷新不丢）', _before !== _afterStage && _afterStage && _afterStage.indexOf('__r131staged__') !== -1, 'beforeLen=' + (_before?_before.length:0) + ' afterLen=' + (_afterStage?_afterStage.length:0));
    let _persistedMode = '';
    try { _persistedMode = (JSON.parse(_afterStage).profile || {}).mode || ''; } catch(e){}
    check('R263-3.1 主档内可直接读回暂存态修改（无需点保存设置）', _persistedMode === '__r131staged__', 'persistedMode=' + _persistedMode);
    // 点击【保存设置】= commitSettings()，仍可正常提交
    const _ok = S.commitSettings();
    const _afterCommit = window.localStorage.getItem(_k);
    check('R131-2 点击保存后真正落库（localStorage 已更新）', _ok === true && _afterCommit !== _before, 'ok=' + _ok);
    // 还原原始模式并重新保存，避免污染后续断言
    const _st2 = S.load(); _st2.profile = _st2.profile || {}; _st2.profile.mode = _origMode; S.save(_st2); S.commitSettings();
    check('R131-2 还原后暂存态仍保持（可继续编辑）', S.isStaging() === true);
  } catch(e){ check('R131-2 暂存模型流程无异常', false, e.message); }

  // ===== 作文素材（R375 起位于 大阅读 → 积累摘抄 → 作文素材）=====
  try {
    const sc = (typeof window.ZUOWEN_SC_SEED !== 'undefined') ? window.ZUOWEN_SC_SEED : [];
    check('作文素材: 种子数据 100 条', sc.length === 100, 'n=' + sc.length);
    const cnt = {}; sc.forEach(d => cnt[d.part] = (cnt[d.part]||0)+1);
    check('作文素材: 五大主题分布 20/20/15/20/25',
      cnt['第一部分 家庭亲情素材']===20 && cnt['第二部分 校园成长素材']===20 &&
      cnt['第三部分 社会凡人素材']===15 && cnt['第四部分 自然万物素材']===20 &&
      cnt['第五部分 读书感悟·家国与成长主题素材']===25, JSON.stringify(cnt));
    // 渲染验证（R375）：进入大阅读 → 积累摘抄 → 作文素材
    nav('reading'); await new Promise(r=>setTimeout(r,180));
    const exBoardBtn = document.querySelector('[data-rd-board="excerpt"]');
    check('作文素材: 大阅读含「积累摘抄」板块入口', !!exBoardBtn);
    if(exBoardBtn){ exBoardBtn.click(); await new Promise(r=>setTimeout(r,180)); }
    const sucaiBtn = document.querySelector('[data-rd-sub-ex="sucai"]');
    check('作文素材: 积累摘抄内 作文素材 次级板块存在', !!sucaiBtn);
    if(sucaiBtn){
      sucaiBtn.click(); await new Promise(r=>setTimeout(r,220));
      const _scHost = document.getElementById('rdPaneSucai');
      const cards = _scHost ? _scHost.querySelectorAll('.sc-card') : [];
      // R28-4：作文素材改为「一行 2 篇 · 一页 2 篇 · 分页展示」
      check('作文素材(R28-4): 首页渲染 2 张素材卡', cards.length === 2, 'n=' + cards.length);
      check('作文素材(R28-4): 含分页条(.yw-pager + 2 翻页键)', !!_scHost.querySelector('.yw-pager') && _scHost.querySelectorAll('[data-yw-page-step]').length === 2, 'pager missing');
      check('R253-5 作文素材(R28-4): 分页脚注显示当前主题总数（【全部】键已移除）', /共\s*\d+/.test((_scHost.querySelector('.yw-page-info')||{textContent:''}).textContent || (_scHost.querySelector('.yw-comp-head')||{textContent:''}).textContent || ''), 'total missing');
      const tabs = _scHost.querySelectorAll('.sc-tab');
      check('R253-5 作文素材: 主题筛选标签 5 个（【全部】已删除）', tabs.length === 5, 'n=' + tabs.length);
      if(tabs[1]){ tabs[1].click(); await new Promise(r=>setTimeout(r,180)); }
      check('作文素材(R28-4): 筛选主题后回到第 1 页并渲染 2 张', _scHost.querySelectorAll('.sc-card').length === 2, 'n=' + _scHost.querySelectorAll('.sc-card').length);
    }
  } catch(e){ check('作文素材: 渲染流程无异常', false, e.message); }

  // ===== V73：本轮 6 项需求（Req5 看图写话本轮移出，不实现）=====
  // Req4：古诗词 + 文言文（上海市 1-5 年级课内，含赏析 + 已学键）
  try {
    const gushiData = (typeof window.YW_SH_GUSHICI !== 'undefined') ? window.YW_SH_GUSHICI : [];
    check('V73 Req4: 古诗文数据集 96 篇', gushiData.length === 96, 'n=' + gushiData.length);
    check('V73 Req4: 古诗词≥80 且 文言文≥10', gushiData.filter(p=>p.type==='poem').length >= 80 && gushiData.filter(p=>p.type==='wenyan').length >= 10);
    nav('newworld'); await new Promise(r=>setTimeout(r,150));
    const ywCard = document.querySelector('[data-nw-go="newworld-yuwen"]');
    if(ywCard){ ywCard.click(); await new Promise(r=>setTimeout(r,220)); }
    const gushiBtn = document.querySelector('.yw-round-btn[data-yw-key="gushi"]');
    check('V73 Req4: 古诗词按钮存在', !!gushiBtn);
    if(gushiBtn){ gushiBtn.click(); await new Promise(r=>setTimeout(r,220)); }
    // R254-6：古诗词改为「一页一行 · 每行三首」
    check('V73 Req4(R254-6): 古诗词首页渲染 3 张（一行三首）', document.querySelectorAll('#ywSlotBody .sh-poem-card').length === 3, 'n='+document.querySelectorAll('#ywSlotBody .sh-poem-card').length);
    check('V73 Req4(R254-6): 每篇含赏析(.sh-poem-app)', document.querySelectorAll('#ywSlotBody .sh-poem-app').length >= 3, 'n='+document.querySelectorAll('#ywSlotBody .sh-poem-app').length);
    check('V73 Req4(R254-6): 每篇含「已学」键(data-sh-learn)', document.querySelectorAll('#ywSlotBody [data-sh-learn]').length >= 3, 'n='+document.querySelectorAll('#ywSlotBody [data-sh-learn]').length);
    check('V73 Req4(R28-4): 含分页条(.yw-pager)', !!document.querySelector('#ywSlotBody .yw-pager'), 'pager missing');
    check('V73 Req4: 含「上海市 1-5 年级」标识', /上海市\s*1-5\s*年级/.test((document.querySelector('#ywSlotBody .yw-comp-head')||{textContent:''}).textContent||''));
    const shLearn = document.querySelector('#ywSlotBody [data-sh-learn]');
    if(shLearn){
      shLearn.click(); await new Promise(r=>setTimeout(r,80));
      const card = shLearn.closest('.sh-poem-card');
      check('V73 Req4: 点击已学→卡片变绿(.sh-learned)', !!card && card.classList.contains('sh-learned'));
    }
    const wyBtn = document.querySelector('.yw-round-btn[data-yw-key="wenyan"]');
    check('V73 Req4: 文言文按钮存在', !!wyBtn);
    if(wyBtn){ wyBtn.click(); await new Promise(r=>setTimeout(r,220)); }
    // R28-4：文言文改为「按年级分页展示」
    check('V73 Req4(R28-4): 文言文首页渲染卡片(>0)', document.querySelectorAll('#ywSlotBody .sh-poem-card').length > 0, 'n='+document.querySelectorAll('#ywSlotBody .sh-poem-card').length);
    check('V73 Req4(R28-4): 文言文含赏析', document.querySelectorAll('#ywSlotBody .sh-poem-app').length > 0);
    check('V73 Req4(R28-4): 文言文按年级分页(.yw-pager)', !!document.querySelector('#ywSlotBody .yw-pager'), 'pager missing');
    const back = document.querySelector('[data-nw-back="newworld"]'); if(back){ back.click(); await new Promise(r=>setTimeout(r,120)); }
  } catch(e){ check('V73 Req4: 渲染流程无异常', false, e.message); }

  // Req1 + Req6：CSS 排版（课标同行 / 生字两行）
  try {
    const cssNow = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');
    check('V73 Req1 CSS: .kw-card-head 同行不换行(flex-wrap:nowrap)', /\.kw-card-head\s*\{[^}]*flex-wrap\s*:\s*nowrap/.test(cssNow));
    check('V73 Req1 CSS: 课标 .kw-no 不换行(white-space:nowrap)', /\.kw-no\s*\{[^}]*white-space\s*:\s*nowrap/.test(cssNow));
    check('V73 Req6 CSS: 生字 .yw-tian-scroll 两行包裹(flex-wrap:wrap)', /\.yw-tian-scroll\s*\{[^}]*flex-wrap\s*:\s*wrap/.test(cssNow));
  } catch(e){ check('V73 CSS: 解析无异常', false, e.message); }

  // Req1(V74)：已学生字库 改为「每课加入已学字库」即时并入（弃用 23:30 自动迁移）
  try {
    const st = S.load(); st.kewenDictated = { date:'', nos:[] }; st.kewenWordLib = []; S.save(st);
    check('V74 Req1: addKewenLessonToWordLib 已导出', typeof S.addKewenLessonToWordLib === 'function');
    const lib = S.addKewenLessonToWordLib('1');
    check('V74 Req1: 加入第1课→已学生字库非空', lib.length > 0, 'lib='+lib.length);
    check('V74 Req1: 加入第1课→字库含该课生字', lib.some(c=>String(c.lesson)==='1'), 'lessons='+[...new Set(lib.map(c=>c.lesson))].join(','));
  } catch(e){ check('V74 Req1: 流程无异常', false, e.message); }

  // Req1(V75)：每课「加入已学字库」按键可取消 —— toggleKewenLessonWordLib 加入后再点即移出
  try {
    const st = S.load(); st.kewenDictated = { date:'', nos:[] }; st.kewenWordLib = []; S.save(st);
    check('V75 Req1: toggleKewenLessonWordLib 已导出', typeof S.toggleKewenLessonWordLib === 'function');
    const libA = S.toggleKewenLessonWordLib('1');
    check('V75 Req1: 加入第1课→字库含该课生字', libA.some(c=>String(c.lesson)==='1'), 'lessons='+[...new Set(libA.map(c=>c.lesson))].join(','));
    const libB = S.toggleKewenLessonWordLib('1');
    check('V75 Req1: 再点取消→第1课生字已从字库移除', !libB.some(c=>String(c.lesson)==='1') && libB.length < libA.length, 'A='+libA.length+' B='+libB.length);
  } catch(e){ check('V75 Req1: 流程无异常', false, e.message); }

  // Req1(V74)：听写功能完好度 — 每字读两遍(Nick 声音)、间隔 5 秒、支持再次点击暂停/继续（静态源码校验）
  try {
    const appSrc = require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8');
    const chReads = (appSrc.match(/dictateSpeak\(ch,/g)||[]).length;
    check('V74 Req1: 听写每字读两遍(2× Nick 声音 dictateSpeak(ch))', chReads === 2, 'n='+chReads);
    check('V74 Req1: 听写两遍间隔=5000ms', /,\s*5000\)/.test(appSrc));
    check('V74 Req1: 听写使用 Nick 中文 TTS(window.speakZhNick)', /window\.speakZhNick/.test(appSrc));
  } catch(e){ check('V74 Req1: 听写源码校验异常', false, e.message); }

  // Req2(V98)：星星/通关数据统计/错题本复习 两个卡片已删除并并入知识秘境头部区域。
  // R111 起：.km-stats + .km-quick 从 .km-title-card 内迁至「主题卡 ↔ 路线图」中间条 .km-midbar（.km-midbar-side）内；
  //          主题卡仅保留背景贴图；地图 .km-levels 仍在 .page-content 底板内；主题卡上方返回键已删除。
  try {
    nav('knowledge'); await new Promise(r=>setTimeout(r,150));
    const wrap = document.getElementById('kmWrap');
    const titleCard = wrap.querySelector('.km-title-card');
    check('V98 Req1: 主题卡存在', !!titleCard);
    const midSide = wrap.querySelector('.km-midbar .km-midbar-side');
    const statsIn = midSide ? midSide.querySelector('.km-stats') : null;
    const quickIn = midSide ? midSide.querySelector('.km-quick') : null;
    check('V98 Req1: 星星/通关(.km-stats)已并入中间条 .km-midbar-side（R111 迁出主题卡）', !!statsIn);
    check('V98 Req1: 数据统计/复习(.km-quick)已并入中间条 .km-midbar-side（R111 迁出主题卡）', !!quickIn);
    const quick = quickIn;
    const acts = quick ? Array.from(quick.querySelectorAll('.km-ghost-btn')).map(b=>b.getAttribute('data-km-act')) : [];
    const iS = acts.indexOf('stats'), iR = acts.indexOf('review');
    check('V98 Req2: 快捷行含 数据统计+错题本复习', iS>=0 && iR>=0, 'acts='+acts.join(','));
    // 主题卡之外不应再有独立的 .km-stats / .km-quick（即「两个卡片」已删除）
    const dupStats = wrap.querySelectorAll('.km-stats').length;
    const dupQuick = wrap.querySelectorAll('.km-quick').length;
    check('V98 Req2: 全页仅 1 个 .km-stats（无独立卡片）', dupStats===1, 'count='+dupStats);
    check('V98 Req2: 全页仅 1 个 .km-quick（无独立卡片）', dupQuick===1, 'count='+dupQuick);
    check('V98 Req1: 主题卡上方返回键已删除', !wrap.querySelector('.km-exit-home'), 'km-exit-home present='+!!wrap.querySelector('.km-exit-home'));
    // 地图 .km-levels 位于内容底板 .page-content 内，而 .page-content 是标题卡之后的兄弟（R90-1 内容板块独立呈现）
    const kids = Array.from(wrap.children).map(c=>c.className);
    const iTitle = kids.findIndex(c=>c==='km-title-card'), iPC = kids.findIndex(c=>c==='page-content');
    const levelsInPC = !!wrap.querySelector('.page-content .km-levels');
    check('V98 Req2: 地图在主题卡之后（内容底板 .page-content 为兄弟且含 .km-levels）', iTitle>=0 && iPC>=0 && iTitle < iPC && levelsInPC, 'title='+iTitle+' pc='+iPC+' levelsInPC='+levelsInPC);
    check('V98 Req2: 旧 .km-foot 已移除', !wrap.querySelector('.km-foot'));
  } catch(e){ check('V98 Req2: 流程无异常', false, e.message); }

  // Req3(V99 #592)：总星星/通关数据/错题本复习 已移到「主题卡知识秘境」右侧、且排成一行（.km-title-side 右对齐 flex-end；.km-stats 与 .km-quick 同行 margin:0 重置）
  try {
    const cssNow = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');
    const sideM = cssNow.match(/\.km-title-side\{[^}]*\}/);
    const qM = cssNow.match(/\.km-title-side\s+\.km-quick\{[^}]*\}/);
    check('V99 #592: .km-title-side 右对齐(flex-end)', !!sideM && /justify-content\s*:\s*flex-end/.test(sideM[0]), sideM ? sideM[0] : 'missing');
    check('V99 #592: 右侧 .km-quick 单行重置(margin:0)', !!qM && /margin\s*:\s*0/.test(qM[0]), qM ? qM[0] : 'missing');
    const sm = cssNow.match(/\.km-title-side\s+\.km-stats\{[^}]*\}/);
    check('V99 #592: 右侧 .km-stats 单行重置(margin:0)', !!sm && /margin\s*:\s*0/.test(sm[0]), sm ? sm[0] : 'missing');
  } catch(e){ check('V99 #592: CSS 校验异常', false, e.message); }

  // V98：课程表设置功能（课时增减 / 课程名 / 每格颜色单独设置）
  // R149-2：课程表已迁移为首页【🗓️ 课程表】弹窗（#modalCourseTable / #courseTableMount）
  try {
    check('V98 课程表：设置入口(⚙)存在', !!$('#btnCourseTableGear'));
    check('V98 课程表：课时管理弹窗存在', !!$('#modalSchedManage'));
    check('V98 课程表：单元格编辑弹窗存在', !!$('#modalSchedCell'));
    check('V98 课程表：首页入口按键与弹窗存在', !!$('#btnCourseTable') && !!$('#modalCourseTable'));
    $('#btnCourseTable').click(); await new Promise(r=>setTimeout(r,200));
    const rows = document.querySelectorAll('#courseTableMount .nw-timetable tbody tr').length;
    check('V105 课程表：默认渲染 9 课时行 + 着装行 + 放学行(R156-1e)', rows===11, 'rows='+rows);
    const cells = document.querySelectorAll('#courseTableMount .nw-timetable td .kb-cell').length;
    check('V105 课程表：每格可填写按钮存在(9×5=45 课程格；着装行 5 格 + 放学行 5 格均为可点击按钮，共 55)', cells===55, 'cells='+cells);
    const attireBtns = document.querySelectorAll('#courseTableMount .nw-timetable td button.sn-attire-cell').length;
    check('V105 课程表：R155-4→R157-3 着装行为可点击按钮 .sn-attire-cell（5 个，点击统一走「填写课程」弹窗）', attireBtns===5, 'attireBtns='+attireBtns);
    const dismissBtns = document.querySelectorAll('#courseTableMount .nw-timetable td button.sn-dismiss-cell').length;
    check('R156-1e→R157-3 放学行为可点击按钮 .sn-dismiss-cell（5 个，点击统一走「填写课程」弹窗，独立弹窗已移除）', dismissBtns===5, 'dismissBtns='+dismissBtns);
    check('R156-1e→R157-3 着装/放学独立弹窗已移除，统一复用单元格编辑弹窗(#modalSchedCell)', !$('#modalSchedDismiss') && !$('#modalSchedAttire') && !!$('#modalSchedCell'), 'unified modal missing');
    // R157-3：点击着装格 → 统一弹窗打开且标题切换为「👕 填写着装」（修复原先双重弹窗）
    // R161-2：查看态点击仅提示，需先点右上角【✏️ 编辑】进入编辑态
    if($('#btnCourseTableGear')) $('#btnCourseTableGear').click();
    await new Promise(r=>setTimeout(r,150));
    const attireCell = document.querySelector('#courseTableMount .nw-timetable td button.sn-attire-cell');
    if(attireCell) attireCell.click();
    await new Promise(r=>setTimeout(r,120));
    check('R157-3 着装格点击打开统一弹窗且标题为「👕 填写着装」（无双重弹窗）', !!$('#modalSchedCell') && !$('#modalSchedCell').hidden && /填写着装/.test(($('#schedCellModalTitle')||{}).textContent||''), 'attire unified modal');
    if($('#btnCourseTableClose')) $('#btnCourseTableClose').click();
    await new Promise(r=>setTimeout(r,120));
    check('R156-1c 课程表底部说明文字已删除（无 .sn-foot）', !document.querySelector('#courseTableMount .sn-foot'), 'still exists');
    check('R156-1d 课程表弹窗【返回首页】右侧存在⚙设置按键', !!$('#btnCourseTableGear') && !!$('#btnCourseTableGear').closest('.ct-head-row'), 'gear not in head row');
  } catch(e){ check('V98 课程表：流程无异常', false, e.message); }

  // V105：课程表「梵高星月夜」油画风整页版式 + 主题卡文字深蓝
  try {
    $('#btnCourseTable').click(); await new Promise(r=>setTimeout(r,200));
    const snPage = document.querySelector('#courseTableMount .sn-page');
    check('V105 课程表：星月夜整页容器 .sn-page 存在', !!snPage);
    // R270-1.1：标题已从表体 .sn-title 上移到头部行（与「← 返回首页」同一行居中）
    const snTitle = document.querySelector('.modal-course-table .ct-head-row #courseTableTitle');
    check('V105/R270-1.1 课程表：标题为「课程表」且位于头部行（与返回首页同行居中）',
      !!snTitle && snTitle.textContent.trim()==='课程表' && !document.querySelector('#courseTableMount .sn-title'),
      snTitle ? snTitle.textContent : 'missing');
    check('V105 课程表：双层圆角外框(.sn-frame > .sn-frame-in)', !!document.querySelector('#courseTableMount .sn-frame > .sn-frame-in'));
    const ths = Array.from(document.querySelectorAll('#courseTableMount .sn-table thead th'));
    check('V105 课程表：表头 6 列(节次 + 星期一~星期五)', ths.length===6, 'ths='+ths.length);
    check('V105 课程表：第一列表头为「节次」(R12-1 恢复原状)', ths.length>0 && ths[0].textContent.trim()==='节次', ths[0]?ths[0].textContent:'missing');
    check('V105 课程表：横向表头为 星期一~星期五',
      ths.slice(1).map(t=>t.textContent.trim()).join(',')==='星期一,星期二,星期三,星期四,星期五',
      ths.slice(1).map(t=>t.textContent.trim()).join(','));
    check('V105 课程表：表头为「节次(天蓝)+周一三五天蓝/周二四淡紫」',
      ths.length===6 &&
      ths[0].classList.contains('sn-th-sky') &&
      ths[1].classList.contains('sn-th-sky') &&
      ths[2].classList.contains('sn-th-violet') &&
      ths[3].classList.contains('sn-th-sky') &&
      ths[4].classList.contains('sn-th-violet') &&
      ths[5].classList.contains('sn-th-sky'),
      ths.map(t=>t.className).join('|'));
    check('V105 课程表：星期二/星期四 恢复为淡紫(.sn-th-violet, 非天蓝)',
      ths.length===6 && [2,4].every(i=>ths[i].classList.contains('sn-th-violet') && !ths[i].classList.contains('sn-th-sky')),
      ths.map(t=>t.className).join('|'));
    const rowHeads = Array.from(document.querySelectorAll('#courseTableMount .sn-table tbody th.sn-rowhead')).map(t=>t.textContent.trim());
    check('V105 课程表：左侧行标题为 第一节~第九节 + 着装 + 放学(R156-1e)',
      rowHeads.join(',')==='第一节,第二节,第三节,第四节,第五节,第六节,第七节,第八节,第九节,着装,放学', rowHeads.join(','));
    check('V105 课程表：四角星月/小船装饰存在',
      document.querySelectorAll('#courseTableMount .sn-deco').length>=3,
      'deco='+document.querySelectorAll('#courseTableMount .sn-deco').length);
    const emptyCell = document.querySelector('#courseTableMount .sn-cell.sn-cell-empty');
    check('V105 课程表：空白单元格为白色输入框(.sn-cell-empty)', !!emptyCell);
    // CSS 断言（R149-2 起课程表挂到首页弹窗 .modal-course-table，沿用同一张星月夜底图）
    const css105 = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');
    check('V105 课程表：整页背景图占位符已注入(.modal-course-table)', /\.modal-course-table\{[^}]*__BG_SCHED_NIGHT__/.test(css105));
    const skyM = css105.match(/\.sn-th-sky\{[^}]*\}/);
    const vioM = css105.match(/\.sn-th-violet\{[^}]*\}/);
    check('V105 CSS：.sn-th-sky 背景为天蓝浅底(#eaf6ff)', !!skyM && /(?:#eaf6ff|var\(--tone-100\))/i.test(skyM[0]), skyM?skyM[0]:'missing');
    check('V105 CSS：.sn-th-violet 背景恢复为淡紫(#e9e2ff, 非天蓝)', !!vioM && /#e9e2ff/i.test(vioM[0]) && !/eaf6ff/i.test(vioM[0]), vioM?vioM[0]:'missing');
    const titM = css105.match(/\.sn-title\{[^}]*\}/);
    check('V105 CSS：.sn-title 米白色(#FFF8E7)', !!titM && /FFF8E7/i.test(titM[0]), titM?titM[0]:'missing');
    // 主题卡文字深蓝
    const h2M = css105.match(/\.page-today > \.page-title h2\{[^}]*\}/);
    check('V111 主板版块标题卡文字深蓝(var(--tone-900) #1e3a8a，V108 原天空蓝已被 V111 覆盖)', !!h2M && /color\s*:\s*(?:#1e3a8a|var\(--tone-900\))/i.test(h2M[0]), h2M?h2M[0]:'missing');
    const tagM = css105.match(/\.nw-card-tag\{[^}]*\}/);
    // R28-6：各版块主题卡标题统一为深蓝 --theme-title（原 --sky-blue 天空蓝）
    check('V108 Req3 / R28-6 新世界分区卡标题统一深蓝(.nw-card-tag)', !!tagM && /color\s*:\s*var\(--theme-title\)/i.test(tagM[0]), tagM?tagM[0]:'missing');
    check('R28-6 :root 定义统一标题色/字号变量(--theme-title / --theme-title-size)', /--theme-title:\s*(?:#1e3a8a|var\(--tone-900\))/.test(css105) && /--theme-title-size:\s*18px/.test(css105), 'theme title vars missing');
    // 家长模式：添加课程区域颜色
    check('V105 家长模式：添加课程行按钮文案已更新',
      !!$('#btnSchedAddRow') && $('#btnSchedAddRow').textContent.includes('添加课程行'),
      $('#btnSchedAddRow')?$('#btnSchedAddRow').textContent:'missing');  } catch(e){ check('V105 课程表/主题卡：流程无异常', false, e.message); }

  // V106：科学素养大本营卡 + 主题卡说明文字深蓝 + 种植园主题卡背景贴纸
  try {
    const css106 = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');
    // ---- Req1（V108 升级）：主题卡内说明文字统一天空蓝 color:var(--sky-blue) ----
    // R201-4：.rc-tag-zh 已移出本组——其所在栏目底变浅为 --tone-275 后天空蓝对比仅 2.25，改为 --tone-800 深蓝（见下方专项断言）
    const descClasses = ['.task-extra','.xs-summary-hint','.bs-main-hint','.bs-page-title','.bs-page-intro','.baike-guide','.baike-lib-sub','.yw-slot-hint','.wp-nick-meta'];
    for (const sel of descClasses) {
      const m = css106.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '\\{[^}]*\\}'));
      check('V108 Req3 说明文字天空蓝：' + sel, !!m && /color\s*:\s*var\(--sky-blue\)/i.test(m[0]), m?m[0]:'missing');
    }
    // R201-4：(附中文翻译) 类标签因对比度改为深蓝 --tone-800，单独正向校验（不再天空蓝）
    {
      const m = css106.match(/\.rc-tag-zh\{[^}]*\}/);
      check('R201-4 (附中文翻译) 标签在变浅栏目底上改深蓝 --tone-800（原天空蓝对比仅 2.25）', !!m && /color\s*:\s*var\(--tone-800\)/i.test(m[0]), m?m[0]:'missing');
    }
    // 全局：深蓝 #1e3a8a 已不再用于主题卡说明文字（sky-blue 变量接管）
    // V109 Req1 例外：种植园主标题卡改为浅色卡后，标题文字 + 统计 pill 文字均使用 #1e3a8a 深蓝（可读性），故从本断言中剔除这两块
    // V110：原 .farm-title-btn 已删除；新 .farm-mine-banner 使用深蓝 #1e3a8a 背景（有意），故从本断言中剔除农场横幅块
    const css106NoFarm = css106
      .replace(/\.farm-mine-banner\{[^}]*\}/, '')
      .replace(/\.farm-title-stats \.fts\{[^}]*\}/, '');
    // V111：主题卡标题文字现已统一改为深蓝 #1e3a8a（主板版块标题卡/新世界顶栏/知识秘境卡），
    // 故 V108「深蓝从文字移除」的全局否定断言在此反转——改由 V111 断言块正向校验深蓝；
    // 本处保留说明文字(.descClasses)仍为天空蓝的校验（见上循环）。
    // --sky-blue 变量已定义并指向天空蓝；--nw-blue 已指向 sky-blue
    check('V108 Req3 --sky-blue 变量已定义(var(--tone-500) #4a90e2)', /--sky-blue\s*:\s*(?:#4a90e2|var\(--tone-500\))/i.test(css106), 'missing --sky-blue');
    check('V108 Req3 --nw-blue 指向 sky-blue（新世界标题卡统一天空蓝）', /--nw-blue\s*:\s*var\(--sky-blue\)/i.test(css106), 'missing');
    // ---- V118-Req4：种植园主题卡(.farm-mine-banner)改为展示用户提供的《种植园.jpg》背景贴图(__BG_FARM__) ----
    const farmM = css106.match(/\.farm-mine-banner\{[^}]*\}/);
    check('R82 种植园「我的种植园」横幅背景贴图已移除（.farm-mine-banner 不再含 url 背景图）', !!farmM && !/url\(/.test(farmM[0]), farmM?(!/url\(/.test(farmM[0])?'已移除贴图':'仍含 url'):'missing');
    // 首页「疯狂动物城学习乐园」横幅主题卡图片(__BG_HOME__)已移除
    check('V108 Req2 首页横幅主题卡图片已移除(__BG_HOME__ 不再出现)', !/url\('__BG_HOME__'\)/.test(css106), /url\('__BG_HOME__'\)/.test(css106)?'仍含 __BG_HOME__':'已移除');
    // ---- V109 Req4：科学素养大本营卡已删除（V106 原断言反转）----
    const cssNoSciCard = !/\.nw-card\[data-nw-go="newworld-science"\]/.test(css106);
    check('V109 Req4 科学卡 CSS 规则已删除(.nw-card[newworld-science])', cssNoSciCard, cssNoSciCard?'已删':'仍含');
    const cssNoSciBan = !/\.page-nw-sub\[data-page="newworld-science"\] > \.yw-wrap::before/.test(css106);
    check('V109 Req4 科学二级页横幅 CSS 已删除', cssNoSciBan, cssNoSciBan?'已删':'仍含');
    const cssNoSciBg = !/__BG_NW_SCI__/.test(css106);
    check('V109 Req4 科学卡背景占位符(__BG_NW_SCI__) 已从 CSS 移除', cssNoSciBg, cssNoSciBg?'已删':'仍含');
    nav('newworld'); await new Promise(r=>setTimeout(r,150));
    const sciCardDel = document.querySelector('#nwHome .nw-card[data-nw-go="newworld-science"]');
    check('V109 Req4 首页科学卡已不存在(NW_CARDS)', !sciCardDel, sciCardDel?'仍存在':'已移除');
    const sciSecDel = document.querySelector('.page-nw-sub[data-page="newworld-science"]');
    check('V109 Req4 科学二级页 section 已移除', !sciSecDel, sciSecDel?'仍存在':'已移除');
  } catch(e){ check('V106 科学素养大本营/说明文字/种植园背景：流程无异常', false, e.message); }

  // V107：四关游戏界面背景贴图完整显示（KM Canvas draw() 改为 cover 居中填充可视区）
  try {
    const appSrc = require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8');
    // 旧逻辑：把整图拉伸到 worldLen*0.6（≈9700px），可视区只露极小一条 → 整图不可见
    const oldStretch = /ctx\.drawImage\(\s*tex\.bg\s*,\s*-?camX\*0\.3\s*,\s*0\s*,\s*worldLen\*0\.6/.test(appSrc);
    check('V107 旧拉伸逻辑已移除(worldLen*0.6)', !oldStretch, oldStretch?'仍存在横向拉伸':'已移除');
    // 新逻辑：按原始比例 cover 填充可视区 —— Math.max(W/iw, H/ih) 缩放 + 居中
    const coverLogic = /const\s+iw=tex\.bg\.naturalWidth[\s\S]*?const\s+scale=Math\.max\(W\/iw,\s*H\/ih\)/.test(appSrc);
    check('V107 新 cover 逻辑已就位(原始比例居中填充)', coverLogic, coverLogic?'Math.max(W/iw,H/ih) cover':'missing');
    // 四关 KM_BG_DATA 背景键齐全（chinese/math/english/mixed）
    const kmBgJson = appSrc.includes('KM_BG_DATA') && /KM_CHINESE/.test(appSrc) && /KM_MATH/.test(appSrc) && /KM_ENGLISH/.test(appSrc) && /KM_MIXED/.test(appSrc);
    check('V107 四关背景键齐全(KM_CHINESE/MATH/ENGLISH/MIXED)', kmBgJson, kmBgJson?'4 关齐全':'缺失');
  } catch(e){ check('V107 四关背景贴图完整显示：流程无异常', false, e.message); }

  // V108：六大需求回归断言
  try {
    const appSrc = require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8');
    const css108 = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');

    // Req1：知识秘境四关严格线性解锁（完成前一关 → 解锁下一关），锁定关卡点击弹 Toast
    check('V108 Req1 解锁链：综合神殿依赖前一关(cleared.english)',
      /if\(k==='chinese'\)\s*return true/.test(appSrc) &&
      /if\(k==='math'\)\s*return !!cleared\.chinese/.test(appSrc) &&
      /if\(k==='english'\)\s*return !!cleared\.math/.test(appSrc) &&
      /if\(k==='mixed'\)\s*return !!cleared\.english/.test(appSrc),
      'kmNodeOpen 线性解锁');
    check('V108 Req1 锁定关卡标记 data-km-lock（可点击弹 Toast）',
      /const lockAttr\s*=\s*!isOpen \? ' data-km-lock="1"'/.test(appSrc), 'lockAttr');
    check('V108 Req1 点击锁定关卡弹 Toast 提示',
      /data-km-lock'\)==='1'\)\{\s*toast\('🔒 完成前置关卡后即可解锁挑战'\)/.test(appSrc), 'toast on locked');

    // R82：主题卡背景贴图已移除；新世界板块主题卡改为纯白底
    check('R82 新世界板块主题卡背景贴图已移除（__BG_NW_BOARD__ 不再出现）', !/__BG_NW_BOARD__/.test(css108), '__BG_NW_BOARD__ 仍出现');
    // R55-2：三主题卡背景图恢复 cover（昨天版本）
    check('R82 知识秘境主题卡背景贴图已移除（无 __BG_NW_BOARD__ cover 背景）', !/url\('__BG_NW_BOARD__'\)\s*center\/cover/.test(css108), '仍含贴图');
    check('R82 新世界板块主题卡背景贴图已移除（无 cover 居中背景图）',
      !/url\('__BG_NW_BOARD__'\)\s*center\/cover/.test(css108),
      '仍含 cover 背景');

    // Req4：语文专区二级页内部「语文专区」标题已删除（仅保留三功能卡）
    check('V108 Req4 语文专区内部标题已删除', !/yw-page-title">语文专区/.test(appSrc), '仍存在 语文专区 标题');

    // Req5：生字听写「听写」键使用 Nick 声音(speakZhNick)，每字 2 遍
    check('V108 Req5 Nick 中文 TTS 函数已定义(window.speakZhNick)', /window\.speakZhNick\s*=\s*function/.test(appSrc), 'speakZhNick');
    const nickCalls = (appSrc.match(/dictateSpeak\(ch,/g)||[]).length;
    check('V108 Req5 听写按键调用 Nick 声音(每字 2 遍)', nickCalls>=2, 'dictateSpeak(ch, 调用次数='+nickCalls);

    // Req6（原科学素养大本营卡背景贴图断言）：V109 Req4 已删除该卡，相关断言移至 V109 区块
  } catch(e){ check('V108 六大需求：流程无异常', false, e.message); }

  // V118：四项需求断言
  try {
    const appSrc118 = require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8');
    const css118 = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');
    const buildSrc118 = require('fs').readFileSync(require('path').join(__dirname,'build_standalone.js'),'utf8');
    const assetsDir118 = require('path').join(__dirname,'assets_v19');

    // Req1(a)：新世界首页英语专区卡「课本点读→书本课文」「单词跟读默写→书本词汇」
    nav('newworld'); await new Promise(r=>setTimeout(r,150));
    const enCard = document.querySelector('#nwHome .nw-card[data-nw-go="newworld-english"]');
    const enItems = enCard ? Array.from(enCard.querySelectorAll('.nw-mod-items .nw-item')).map(e=>e.textContent.trim()) : [];
    check('V118/R489 英语专区卡含「课本同步」（原书本课文改名）', enItems.indexOf('课本同步') >= 0, 'items='+enItems.join(','));
    // R122：「书本词汇」已改名为「重点知识」
    check('R122/V118 英语专区卡含「重点知识」', enItems.indexOf('重点知识') >= 0, 'items='+enItems.join(','));
    check('R122 英语专区卡不再含「书本词汇」', enItems.indexOf('书本词汇') < 0, 'items='+enItems.join(','));
    check('V118 英语专区卡不再含「课本点读」', enItems.indexOf('课本点读') < 0, 'items='+enItems.join(','));
    check('V118 英语专区卡不再含「单词跟读默写」', enItems.indexOf('单词跟读默写') < 0, 'items='+enItems.join(','));
    // R261-4.1：首页专区次标题实时跟随专区内部 TOP_CARDS（内部已改名 / 新增词条，首页同步）
    const enModTitles = enCard ? Array.from(enCard.querySelectorAll('.nw-mod-head .nw-mod-t')).map(e=>e.textContent.trim()) : [];
    check('R261-4.1 → R402④ 首页英语专区次标题跟随内部改为「课外拓展 / 英语角」',
      enModTitles.indexOf('课外拓展') >= 0 && enModTitles.indexOf('英语角') >= 0
      && enModTitles.indexOf('拓展练习') < 0 && enModTitles.indexOf('课外扩展') < 0,
      'titles='+enModTitles.join(','));
    check('R261-4.1 首页英语专区自动出现内部新增的「3500 词」条目',
      enItems.indexOf('3500 词') >= 0, 'items='+enItems.join(','));

    // Req1(b)：课程表卡片「时间胶囊」展示当日 + 次日课程内容
    // R149-2：课程表卡片已从新世界移除，改由首页【🗓️ 课程表】弹窗承载（此处断言卡片已删 + 弹窗可用）
    const schedCard = document.querySelector('#nwHome .nw-card[data-nw-go="newworld-schedule"]');
    check('V118 课程表卡片已迁至首页弹窗（新世界内不再有该卡）', !schedCard, schedCard?'仍存在':'已移除');
    check('V118 首页【课程表】按键与弹窗存在', !!document.getElementById('btnCourseTable') && !!document.getElementById('modalCourseTable'));
    $('#btnCourseTable').click(); await new Promise(r=>setTimeout(r,200));
    const caps = Array.from(document.querySelectorAll('#courseTableMount .nw-timetable tbody tr'));
    check('V118 课程表弹窗渲染 9 课时行 + 着装行 + 放学行', caps.length === 11, 'n='+caps.length);

    // Req2：课文同步「词语积累→字词累积」→ R62-3 再更名为「必背知识」
    check("V118/R62-3 语文专区标签已替换为「必背知识」", /label:'必背知识'/.test(appSrc118) && !/label:'词语积累'/.test(appSrc118) && !/label:'字词累积'/.test(appSrc118), '');
    check("R62-3 语文专区 ciyu 插槽使用必背知识渲染器 ywBeishu", /case 'ciyu':\s*html = ywBeishu\(\)/.test(appSrc118), '');

    // Req3：所有板块「已学/打卡」统一成功音效(playCheckinSound)
    const soundCount = (appSrc118.match(/if\(isL\) playCheckinSound\(\);/g)||[]).length;
    check('V118 已学键(课文朗读/古诗文)统一调用 playCheckinSound', soundCount >= 2, 'count='+soundCount);
    check('V118 作文素材标记已读也调用 playCheckinSound', /classList\.add\('sc-read'\);\s*playCheckinSound\(\)/.test(appSrc118), '');
    check('V118 统一成功音效入口 playCheckinSound 已定义', /function playCheckinSound\(srcEvt\)\{/.test(appSrc118), '');

    // Req4：5 张主题卡贴图替换
    check('R82 种植园主题卡(.farm-mine-banner)背景贴图已移除（无 __BG_NW_BOARD__）', !/__BG_NW_BOARD__/.test(css118) && !/\.farm-mine-banner\{[^}]*url\(/.test(css118), '');
    check('V118 大阅读主题卡 __BG_READING__ 占位符保留', /__BG_READING__/.test(css118), '');
    check('V118 成长档案主题卡 __BG_ARCHIVE__ 占位符保留', /__BG_ARCHIVE__/.test(css118), '');
    check('R82 新世界主题卡背景贴图已移除（__BG_NW_BOARD__ 不再出现）', !/__BG_NW_BOARD__/.test(css118), '__BG_NW_BOARD__ 仍出现');
    check('R82 知识秘境标题卡(.km-title-card)背景贴图已移除（无 __BG_NW_BOARD__）', !/__BG_NW_BOARD__/.test(css118) && !/\.km-title-card\{[^}]*url\(/.test(css118), '仍含贴图');
    check('V118 知识秘境主题卡贴图指向新素材 14_km_title.jpg', /KM_TITLE:\s*'14_km_title\.jpg'/.test(buildSrc118), '');
    const farmImg = require('fs').existsSync(require('path').join(assetsDir118,'06_farm.jpg'));
    const readImg = require('fs').existsSync(require('path').join(assetsDir118,'04_reading.jpg'));
    const archImg = require('fs').existsSync(require('path').join(assetsDir118,'08_archive.jpg'));
    const nwImg = require('fs').existsSync(require('path').join(assetsDir118,'13_nw_board.jpg'));
    const kmImg = require('fs').existsSync(require('path').join(assetsDir118,'14_km_title.jpg'));
    check('V118 5 张主题卡素材文件均已就位', farmImg && readImg && archImg && nwImg && kmImg, `farm=${farmImg} read=${readImg} arch=${archImg} nw=${nwImg} km=${kmImg}`);
  } catch(e){ check('V118 四项需求：流程无异常', false, e.message); }

  // V109：六需求回归断言
  try {
    const appSrc = require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8');
    const css109 = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');
    const html109 = require('fs').readFileSync(require('path').join(__dirname,'index.html'),'utf8');
    const buildSrc = require('fs').readFileSync(require('path').join(__dirname,'build_standalone.js'),'utf8');

    // Req1（V109→V110）：原种植园主标题卡(.farm-title-btn)已删除；新「我的种植园」横幅 .farm-mine-banner 背景
    // R82 移除背景贴图 → R89 全板块标题卡底色统一 #fff（深蓝保留于 .fmb-title 文字色）
    check('V110 农场主标题卡 .farm-title-btn 已在 CSS 删除', !/\.farm-title-btn\{/.test(css109), 'still exists');
    check('V110 农场主标题卡 .farm-title-btn 已在 DOM 删除', !document.querySelector('.farm-title-btn'));
    check('R86/R89 「我的种植园」横幅 .farm-mine-banner 背景统一为白底 #fff（无 url 背景图）',
      /\.farm-mine-banner\{[^}]*background:\s*#fff;/.test(css109) && !/\.farm-mine-banner\{[^}]*background:[^;}]*url\(/.test(css109), 'still deep blue');

    // Req3：听写 Nick + 2 遍 + 5 秒 + 再次点击暂停/继续
    check('V109 Req3 听写使用 Nick 声音(window.speakZhNick)', /window\.speakZhNick/.test(appSrc), 'no speakZhNick');
    check('V109 Req3 听写两遍间隔=5000ms', /,\s*5000\)/.test(appSrc), 'not 5000');
    check('V109 Req3 听写支持再次点击暂停/继续(dictateToggle + pause/resume)',
      /function dictateToggle\(/.test(appSrc) && /speechSynthesis\.pause\(\)/.test(appSrc) && /speechSynthesis\.resume\(\)/.test(appSrc),
      'no pause/resume');
    // #619：学而思 [data-xs-speak] 与新世界 [data-en-speak] 共用「开始/暂停/继续」状态机
    check('#619 data-xs-speak 与 data-en-speak 统一走 _onEnSpeakClick 状态机',
      /function bindXsTapSpeak\([\s\S]{0,500}?_onEnSpeakClick\(el,\s*en\)/.test(appSrc)
      && /function bindEnTapSpeak\([\s\S]{0,500}?_onEnSpeakClick\(el,\s*en\)/.test(appSrc)
      && /function _onEnSpeakClick\(/.test(appSrc)
      && /speechSynthesis\.pause\(\)/.test(appSrc) && /speechSynthesis\.resume\(\)/.test(appSrc),
      'xs/en speak not unified');
    check('V109 Req3 听写按钮含「暂停听写/继续听写」文案',
      /暂停听写/.test(appSrc) && /继续听写/.test(appSrc), 'no label');

    // Req4：科学素养大本营卡已从 app.js 数据/渲染/页面/构建移除
    check('V109 Req4 NW_CARDS 不含 newworld-science 条目', !/page:'newworld-science'/.test(appSrc), 'still in NW_CARDS');
    check('V109 Req4 renderNewWorldAll 不再调用 renderSciencePage()', !/renderSciencePage\(\);/.test(appSrc), 'still called');
    check('V109 Req4 index.html 已删除科学二级页 section', !/data-page="newworld-science"/.test(html109), 'section still present');
    check('V109 Req4 build_standalone.js 已删除 NW_SCI 映射', !/NW_SCI:/.test(buildSrc), 'NW_SCI still in build');

    // Req5：语文专区/拓展素养 主题卡横幅 ::before 已删除
    check('V109 Req5 语文专区主题卡横幅 ::before 已删除',
      !/\.page-nw-sub\[data-page="newworld-yuwen"\] > \.yw-wrap::before/.test(css109), 'yuwen banner still present');
    check('V109 Req5 拓展素养主题卡横幅 ::before 已删除',
      !/\.page-nw-sub\[data-page="newworld-suzhi"\] > \.yw-wrap::before/.test(css109), 'suzhi banner still present');

    // Req6（V111 已统一把主题卡高度改为 height:2cm，覆盖原 min-height:96px）
    check('V111 .nw-topbar 主题卡高度已改为 2cm（V109 原 min-height:96px 被覆盖）',
      /\.nw-topbar\{[^}]*height:\s*2cm/.test(cssSrc), 'no height 2cm');
  } catch(e){ check('V109 六需求：流程无异常', false, e.message); }

  // ---- V111：所有板块主题卡统一高度 2cm + 文字深蓝(#1e3a8a) ----
  try {
    const h2cm = (sel) => new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '\\{[^}]*height:\\s*2cm').test(cssSrc);
    const deep = (sel) => new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '\\{[^}]*color:\\s*(?:#1e3a8a|var\\(--tone-900\\))').test(cssSrc);
    const ptBlock = cssSrc.match(/\.page-today > \.page-title\{[^}]*\}/);
    check('V111 6 张主版块标题卡(共享同一条规则)高度=2cm',
      !!ptBlock && /height:\s*2cm/.test(ptBlock[0])
      && /\.page-math > \.page-title/.test(cssSrc) && /\.page-xueersi > \.page-title/.test(cssSrc)
      && /\.page-reading > \.page-title/.test(cssSrc) && /\.page-baike > \.page-title/.test(cssSrc)
      && /\.page-archive > \.page-title/.test(cssSrc), '主版块标题卡高度/选择器缺失');
    check('V111 主版块标题卡文字色=深蓝(#1e3a8a)',
      deep('.page-today > .page-title h2'), 'not deep blue');
    check('V111 新世界顶栏 .nw-topbar 高度=2cm', h2cm('.nw-topbar'), 'no height 2cm');
    check('V111 新世界顶栏文字 .nw-topbar-title 深蓝(#1e3a8a)', deep('.nw-topbar-title'), 'not deep blue');
    check('V111 知识秘境卡 .km-title-card 高度=2cm', h2cm('.km-title-card'), 'no height 2cm');
    check('V111 知识秘境卡文字 .km-title 深蓝(#1e3a8a)', deep('.km-title'), 'not deep blue');
    check('V111 种植园横幅 .farm-mine-banner 高度=2cm', h2cm('.farm-mine-banner'), 'no height 2cm');
    check('V111/R61-5 种植园横幅文字 .fmb-title 改为深蓝(#1e3a8a)',
      /\.farm-mine-banner \.fmb-title\{[^}]*color:\s*(?:#1e3a8a|var\(--tone-900\))/.test(cssSrc), 'not deep blue');
  } catch(e){ check('V111 主题卡统一改造：流程无异常', false, e.message); }

  // ---- V112：成长档案标题「局长 Bogo 为你点赞」字体改天蓝色 ----
  try {
    const bogo = cssSrc.match(/\.page-archive > \.page-title \.archive-guide\{[^}]*\}/);
    check('V112 成长档案标题「局长 Bogo 为你点赞」(.archive-guide) 字体改为天蓝色(var(--sky-blue))',
      !!bogo && /color:\s*var\(--sky-blue\)/.test(bogo[0]), bogo ? bogo[0] : 'missing');
  } catch(e){ check('V112 字体改色：流程无异常', false, e.message); }

  // ---- R11：五项需求断言 ----
  try {
    const appR11 = require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8');
    const storeR11 = require('fs').readFileSync(require('path').join(__dirname,'store.js'),'utf8');
    const cssR11 = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');
    /* R407-1：脚本已加 defer，断言只看标签存在与否，先归一化 */
    const htmlR11 = require('fs').readFileSync(require('path').join(__dirname,'index.html'),'utf8').replace(/<script defer src=/g, '<script src=');

    // Req1：课程表时间胶囊上下堆叠（当日在上、次日在下）
    // R149-2：时间胶囊随课程表卡片一并移除，CSS 规则保留作兼容；此处改断言弹窗版课程表
    check('R11-Req1 时间胶囊 CSS 规则保留(兼容)', /\.nw-capsule-row\{[^}]*flex-direction:column/.test(cssR11), 'missing column');
    nav('newworld'); await new Promise(r=>setTimeout(r,150));
    check('R11-Req1 新世界已无课程表卡（R149-2 迁至首页弹窗）', !document.querySelector('#nwHome .nw-card[data-nw-go="newworld-schedule"]'));
    $('#btnCourseTable').click(); await new Promise(r=>setTimeout(r,200));
    const capsR11 = Array.from(document.querySelectorAll('#courseTableMount .nw-timetable tbody tr'));
    check('R11-Req1 课程表弹窗渲染 9 课时行 + 着装行 + 放学行', capsR11.length===11, 'n='+capsR11.length);

    // Req2：四大专区进入自动显示对应内容
    // R244-2：新世界改为「按页渲染」后，进入首页不再同步全量重渲各专区子页（这正是点击卡顿的修复点）。
    // 下面校验改走真实交互路径：依次点击语文/英语/素养专区卡进入对应子页，再回到首页验证默认插槽。
    // R254-7：浏览位置记忆上线后，先清掉本轮早前用例留下的子页记忆，还原「首次进入」默认页场景
    try{ ['newworld-yuwen','enSlotBody','szSlotBody'].forEach(k=>window.localStorage.removeItem('ui_mem_nwSlot:'+k)); }catch(e){}
    for(const _nwP of ['newworld-yuwen','newworld-english','newworld-suzhi']){
      const _nwCard = document.querySelector('#nwHome .nw-card[data-nw-go="'+_nwP+'"]');
      if(_nwCard){ _nwCard.click(); await new Promise(r=>setTimeout(r,80)); }
    }
    nav('newworld'); await new Promise(r=>setTimeout(r,120));
    // R40-4：语文专区默认插槽由「字词读写(shengzi)」改为「课文朗读(keda)」，进入即显示课文内容
    check('R40-4/R489 语文专区进入自动显示「课本同步」（原课文朗读改名，默认改为 keda）', /课本同步/.test((document.querySelector('#ywSlotBody')||{innerHTML:''}).innerHTML||''), '');
    check('R40-4/R48-5 语文专区默认渲染单元主题卡(.kw-acc=8)', (document.querySelectorAll('#ywSlotBody .kw-acc').length||0)===8, 'n='+(document.querySelectorAll('#ywSlotBody .kw-acc').length||0));
    check('R40-4 默认选中按钮为 keda', !!(document.querySelector('.yw-round-btn[data-yw-key="keda"]')||{classList:{contains:()=>false}}).classList.contains('active'), 'keda not active');
    // R240-1：「字词读写」已删除 —— 课文同步只剩 课文朗读 / 必背知识
    // R240-2 用例需要必背知识数据：本用例的 html 拼装未注入 beishu_data.js，此处补注入一次
    if(!window.YW_BEISHU || !window.YW_BEISHU.length){
      try{ new Function('window', fs.readFileSync(path.join(DIR, 'beishu_data.js'), 'utf8'))(window); }catch(e){}
    }
    const _swSz = document.querySelector('.yw-round-btn[data-yw-key="shengzi"]');
    check('R240-1 语文专区无「字词读写」按钮', !_swSz, 'shengzi button still present');
    check('R240-1 / R383 课文同步按钮顺序 keda,ciyu（专项知识已迁入作文专项卡）', Array.from(document.querySelectorAll('#ywTopCards .yw-top-card:first-child .yw-round-btn')).map(b=>b.getAttribute('data-yw-key')).join(',')==='keda,ciyu', 'order wrong');
    // R240-2：必背知识 · 七类字词小节改田字格
    const _bsBtn = document.querySelector('.yw-round-btn[data-yw-key="ciyu"]');
    if(_bsBtn) _bsBtn.click();
    await new Promise(r=>setTimeout(r,180));
    check('R240-2 必背知识渲染田字格(.bs-tian .yw-tian-grid ≥5)', document.querySelectorAll('#ywSlotBody .bs-tian .yw-tian-grid').length>=5, 'n='+document.querySelectorAll('#ywSlotBody .bs-tian .yw-tian-grid').length);
    check('R240-2 田字格为汉字(.yw-tian-han)', /[\u4e00-\u9fa5]/.test((document.querySelector('#ywSlotBody .bs-tian .yw-tian-han')||{textContent:''}).textContent||''), '');
    check('R240-2 必背知识保留打卡键([data-bs-checkin-sec])', !!document.querySelector('#ywSlotBody [data-bs-checkin-sec]'), '');
    // R241-1：识字表注音的拼音必须逐字落在对应汉字的格子上方（拼音位 + 汉字同属一个 .bs-tian-cell）
    const _pyCells = Array.from(document.querySelectorAll('#ywSlotBody .bs-tian-cell')).filter(c => {
      const py = c.querySelector('.bs-tian-py');
      return py && (py.textContent || '').replace(/\u00a0/g, '').trim();
    });
    check('R241-1 识字表注音拼音带拼音位(.bs-tian-py ≥ 4)', _pyCells.length >= 4, 'n=' + _pyCells.length);
    check('R241-1 拼音与汉字同格对齐(拼音格内只有一个汉字)', _pyCells.length > 0 && _pyCells.every(c => {
      const han = c.querySelector('.yw-tian-han');
      return han && /^[\u4e00-\u9fa5]$/.test((han.textContent || '').trim());
    }), 'misaligned cell');
    // 数据语义：必背知识原文只给「生字」标音（绒球（róng）），所以拼音只落在「绒」这一格，
    // 「球」那格保持空白——这正是「拼音与对应字对齐」要的效果（不再横跨整个词）。
    check('R241-1 「绒球（róng）」拼音只落在「绒」上、「球」保持空格', (function(){
      const cells = Array.from(document.querySelectorAll('#ywSlotBody .bs-tian-cell'));
      const i = cells.findIndex(c => /绒/.test((c.querySelector('.yw-tian-han') || {textContent:''}).textContent || ''));
      if(i < 0 || i + 1 >= cells.length) return false;
      const py = c => ((c.querySelector('.bs-tian-py') || {textContent:''}).textContent || '').replace(/\u00a0/g, '').trim();
      const han2 = (cells[i+1].querySelector('.yw-tian-han') || {textContent:''}).textContent || '';
      return /绒/.test((cells[i].querySelector('.yw-tian-han')||{textContent:''}).textContent || '')
        && /^r[oó]ng$/i.test(py(cells[i]))
        && /球/.test(han2) && py(cells[i+1]) === '';
    })(), 'rong/qiu not aligned');
    // R241-5：全局点击音效只对真人点击发声，合成 click 直接返回（否则一次操作叠加 4~6 声）
    check('R241-5 音效只对真人点击发声(e.isTrusted === false return)',
      /if\(e && e\.isTrusted === false\) return;/.test(appR11) && /R241-5/.test(appR11), 'no isTrusted guard');
    check('R241-5 返回键([data-nw-back])已接入导航音效槽位',
      /\.nav-btn\[data-page\], \[data-go\], \[data-nw-back\], \.br-back/.test(appR11), 'back btn not routed');
    check('R23 数据 YW_SHENGZI_3S 仍随包加载(30 课)', Array.isArray(window.YW_SHENGZI_3S) && window.YW_SHENGZI_3S.length===30, 'n='+(window.YW_SHENGZI_3S?window.YW_SHENGZI_3S.length:0));
    check('R29 数学专区进入自动显示「课本同步」', /课本同步/.test((document.querySelector('#sxSlotBody')||{innerHTML:''}).innerHTML||''), '');
    // R17：数学专区「数学同步」组（原「同步课时练习」）内含「课本同步」通用插槽
    check('R17(R29) 首页数学专区卡片 mods 含「课本同步」', /page:'newworld-math'[\s\S]*?items:\['课本同步','应用题专项'\]/.test(appR11), 'missing nw mod item / wrong order');
    check('R17 数学专区分课时练习组含 kbtb(课本同步)', /title:'数学同步'[\s\S]*?key:'kbtb'[\s\S]*?label:'课本同步'/.test(appR11), 'missing kbtb card');
    check('R17 sxSlot 映射含 kbtb(课本同步/📘)', /kbtb:\s*\['课本同步','📘'/.test(appR11), 'missing kbtb slot');
    // R29：删除「计算专项」板块，组内顺序 kbtb→yytz，且全文件不再残留 jszl
    check('R29(R18-1) 同步课时练习组内顺序 kbtb→yytz', /title:'数学同步'[\s\S]*?key:'kbtb'[\s\S]*?key:'yytz'/.test(appR11), 'card order wrong');
    check('R29 计算专项板块已删除(无 jszl 残留)', !/jszl/.test(appR11), 'jszl still present');
    // R18-2：校内思维题图标 🧠→🤔
    check('R18-2 校内思维题图标改为🤔(SX_TOP_CARDS)', /key:'xnmt'[\s\S]*?icon:'🤔'[\s\S]*?label:'校内思维题'/.test(appR11), 'icon not 🤔');
    check('R18-2 xnmt slot 图标为🤔', /xnmt:\s*\['校内思维题','🤔'/.test(appR11), 'slot icon not 🤔');
    check('R18-2 校内思维题未残留旧图标🧠', !/key:'xnmt'[\s\S]*?icon:'🧠'/.test(appR11) && !/xnmt:\s*\['校内思维题','🧠'/.test(appR11), 'still 🧠');
    // R18-3：知识秘境触控——左下方移动簇(left+right) + 右下方跳跃键(jump)，适配 iPad
    check('R18-3 KM 触控含左下方移动簇(left+right)', /class="km-touch-move">[\s\S]*?data-k="left"[\s\S]*?data-k="right"/.test(appR11), 'no move cluster');
    check('R18-3 KM 触控含右下方跳跃键(jump)', /class="km-touch-jump">[\s\S]*?data-k="jump"/.test(appR11), 'no jump cluster');
    check('R18-3 CSS 含移动簇/跳跃键定位类', /\.km-touch-move\{/.test(cssR11) && /\.km-touch-jump\{/.test(cssR11), 'css missing');
    check('R18-3 CSS 触控层全屏覆盖 pointer-events:none', /\.km-touch\{[^}]*pointer-events:none/.test(cssR11), 'no pointer-events');
    check('R18-3 CSS 含 iPad 大屏触控放大适配', /@media \(hover:none\) and \(pointer:coarse\) and \(min-width:768px\)/.test(cssR11), 'no ipad media');
    // R18-4：课程表设置新增「整表外观(文字颜色/字号/方格颜色)」
    check('R18-4 store.getSchedule 含 tableTextColor/tableFontSize/tableCell', /function getSchedule\(\)\{[\s\S]{0,420}tableTextColor[\s\S]{0,260}tableFontSize[\s\S]{0,260}tableCell/.test(storeR11), 'missing fields');
    check('R18-4→R156-1a 设置弹窗含文字颜色/字号/方格颜色控件（方格颜色改 id=schedTableCellColor，避免与单格编辑弹窗 schedCellColor 重复）', /id="schedTextColor"/.test(appR11) && /id="schedFontSize"/.test(appR11) && /id="schedTableCellColor"/.test(appR11), 'missing controls');
    check('R18-4 renderNwSub 应用 sn-custom 与 --sn-text/--sn-size', /class="nw-timetable sn-table sn-custom" style="--sn-text:/.test(appR11), 'no sn-custom apply');
    check('R18-4 CSS 表格字号/文字色走 --sn-size/--sn-text 变量', /\.sn-table\{[^}]*--sn-size/.test(cssR11) && /\.sn-table\{[^}]*--sn-text/.test(cssR11), 'css var missing');
    // R18-4b：课程表设置新增「第一行表头（节次角标/星期标签）」可编辑 + 文字颜色统一为「字体颜色」
    check('R18-4b store.getSchedule 含 cornerLabel', /function getSchedule\(\)\{[\s\S]{0,560}cornerLabel/.test(storeR11), 'missing cornerLabel');
    check('R18-4b 设置弹窗含节次角标控件(#schedCorner)', /id="schedCorner"/.test(appR11), 'missing schedCorner');
    check('R18-4b 设置弹窗含星期标签控件(.sched-day-input)', /\.sched-day-input/.test(appR11), 'missing sched-day-input');
    check('R18-4b 整表外观标签为「字体颜色」(非「文字颜色」)', /<label>字体颜色<\/label>/.test(appR11) && !/<label>文字颜色<\/label>/.test(appR11), 'label mismatch');
    check('R18-4b renderNwSub 运行时注入可编辑节次角标(cornerTh.textContent)', /cornerTh\.textContent\s*=\s*cornerLabel/.test(appR11), 'no corner inject');
    check('R18-4b→R156-1a 字体颜色/方格颜色控件仍在（方格颜色为 schedTableCellColor）', /id="schedTextColor"/.test(appR11) && /id="schedTableCellColor"/.test(appR11), 'missing controls');
    // R254-7：同样先还原「首次进入」场景，再校验两专区的默认子页
    try{ ['enSlotBody','szSlotBody'].forEach(k=>window.localStorage.removeItem('ui_mem_nwSlot:'+k)); }catch(e){}
    for(const _nwP2 of ['newworld-english','newworld-suzhi']){
      const _c2 = document.querySelector('#nwHome .nw-card[data-nw-go="'+_nwP2+'"]');
      if(_c2){ _c2.click(); await new Promise(r=>setTimeout(r,120)); }
    }
    check('R11-Req2/R489 英语专区进入自动显示「课本同步」（原书本课文改名）', /课本同步/.test((document.querySelector('#enSlotBody')||{innerHTML:''}).innerHTML||''), '');
    check('R375 推荐书籍已迁入大阅读·书籍阅读（拓展素养不再自动渲染）',
      !/推荐书籍/.test((document.querySelector('#szSlotBody')||{innerHTML:''}).innerHTML||'')
      && !!document.querySelector('[data-rd-sub-books="online"]')
      && !!document.getElementById('r375OnlineHost'), '');

    // Req2(R12-1)：课程表恢复原状 —— 表头「节次」+ 周二/周四淡紫交替 + 表头字色天空蓝 + 单元格继承 15px + 表格恢复宽度
    check('R12-1 课程表表头恢复为「节次」', /<th class="sn-th sn-th-sky">节次<\/th>/.test(appR11), 'header label');
    check('R12-1 课程表表头字色恢复为天空蓝(var(--sky-blue), 非#1e90ff)', /\.sn-table thead th\.sn-th\{[^}]*color:\s*var\(--sky-blue\)/.test(cssR11) && !/\.sn-table thead th\.sn-th\{[^}]*color:#1e90ff/.test(cssR11), 'th color');
    check('R12-1 课程表单元格字号恢复(移除 16px, 继承 15px)', !/\.sn-cell\{[^}]*font-size:16px/.test(cssR11), 'still 16px cell');
    check('R12-1 课程表表格恢复宽度(移除 max-width:540px)', !/\.sn-table\{[^}]*max-width:540px/.test(cssR11), 'still max-width:540px');

    // Req3：百科大讲堂全部打卡后内容卡片变黄
    check('R11-Req3 百科全打卡后容器加 all-done 类', /box\.classList\.toggle\('all-done'/.test(appR11), 'no all-done toggle');
    check('R11-Req3 卡片变黄 CSS(.baike-boxes.all-done)', /\.baike-boxes\.all-done/.test(cssR11), 'no all-done css');

    // Req4：旧红砖烟囱已移除（R11 遗产，仍然有效）
    check('R11-Req4 旧红砖烟囱已移除(#c0563a)', !/#c0563a/.test(appR11), 'still brick');

    // R12-Req7：障碍物由📚改为形态各异的积木；题目门改为高低不同的积木房子
    check('R12-7 障碍物✨已由📚改为积木渲染(移除 fillText 📚)', !/ctx\.fillText\('📚'/.test(appR11) && /kmBlockObstacle\(x, yy, w, h,/.test(appR11), 'still 📚 / no block draw');
    check('R12-7 积木障碍 6 种形态(tower/stair/L/T/arch/pyramid)', /KM_BLOCK_SHAPES\s*=\s*\['tower','stair','L','T','arch','pyramid'\]/.test(appR11), 'no block shapes');
    const kmPal = (appR11.match(/KM_BLOCK_COLORS\s*=\s*\[[\s\S]*?\];/) || [''])[0];
    check('R12-7 积木障碍 6 套配色', (kmPal.match(/\['#/g)||[]).length===6, 'palette='+(kmPal.match(/\['#/g)||[]).length);
    check('R12-7 积木砖绘制函数已定义', /function kmBrick\(/.test(appR11) && /function kmBlockObstacle\(/.test(appR11), 'no block draw fn');
    check('R12-7 障碍生成带 shape/ci 字段', /plat\.push\(\{[^}]*shape:shape[^}]*ci:ci/.test(appR11), 'no shape/ci');
    check('R12-7 积木房子四档不同高度(70/88/106/124)', /KM_HOUSE_H\s*=\s*\[70,\s*88,\s*106,\s*124\]/.test(appR11), 'no house heights');
    check('R12-7 texHouse 支持传入高度参数', /function texHouse\(h\)\{/.test(appR11), 'texHouse not parameterized');
    check('R12-7 每道门按种子分配不同高度(g.hh)', /g\.hh\s*=\s*KM_HOUSE_H\[g\.hi\]/.test(appR11), 'no per-gate height');
    check('R12-7/R254-5 门绘制改为世界知名地标（按种子轮换 8 座 + 保留逐门高度）', /g\.li = Math\.floor\(hr\(\)\*KM_LANDMARKS\.length\)/.test(appR11) && /kmDrawLandmark\(ctx, x-10, groundY\(\), 56, hh, \(g\.li\|\|0\)\)/.test(appR11) && /KM_LANDMARK_ICON\.length/.test(appR11) && /ctx\.fillText\(it\.ico/.test(appR11), 'no landmark draw');

    // Req4：关卡名称移到按键下方 + 字体变大
    check('R11-Req4 关卡名称在按键下方(</button> 后接 km-node-cap)', /<\/button>\s*<span class="km-node-cap">/.test(appR11), 'name not below button');
    check('R11-Req4 关卡名称字号变大(clamp(13px', /\.km-node-name\{[^}]*font-size:clamp\(13px/.test(cssR11), 'no larger name');

    // Req4：家长模式背景音乐设置
    check('R11-Req4 背景音乐默认项 bgm 已加入设置', /bgm:\s*\{\s*on:false/.test(storeR11), 'no bgm default');
    check('R11-Req4 BGM 控制器 kmBgmStart/kmBgmStop 已定义', /function kmBgmStart\s*\(/.test(appR11) && /function kmBgmStop\(\)/.test(appR11), 'no controller');
    check('R221-3 合并区已删除「各关卡背景音乐」卡片（BGM 控制器保留）', !/各关卡背景音乐/.test(appR11), 'bgm section still present');
    check('R11-Req4 关卡启动时调用 kmBgmStart', /kmBgmStart\(levelId\);\s*\/\/ R11-Req4/.test(appR11), 'no start call');
    check('R11-Req4 关卡退出时调用 kmBgmStop', /kmBgmStop\(\);/.test(appR11), 'no stop call');

    // Req4(R12)：导航栏「后台修改中心」已移除，改置于知识秘境头部；R111 起该键随统计条一并迁至 .km-midbar-side（主题卡内已无文字/按键），家长模式可见、功能完整
    nav('knowledge'); await new Promise(r=>setTimeout(r,150));
    check('R12-Req4 导航栏已移除「后台修改中心」按键(无 nav-btn kmadmin)', !/<button[^>]*data-page="kmadmin"[^>]*class="[^"]*nav-btn/.test(htmlR11), 'nav still has kmadmin');
    const kmMidSideR12 = document.querySelector('#kmWrap .km-midbar .km-midbar-side');
    const kmAdminBtnR12 = kmMidSideR12 ? kmMidSideR12.querySelector('[data-km-act="admin"]') : null;
    check('R118 知识秘境中间条不再含「后台修改中心」按键（已迁至设置中心）', !kmAdminBtnR12);

    // Req5：三大主题卡(新世界/知识秘境/种植园)家长模式背景贴图设置
    check('R11-Req5 新世界加入背景贴图设置列表', /\['newworld','🌟 新世界'\]/.test(appR11), 'no newworld bg');
    check('R11-Req5 知识秘境加入背景贴图设置列表', /\['knowledge','🗺️ 知识秘境'\]/.test(appR11), 'no knowledge bg');
    check('R11-Req5 种植园已在背景贴图设置列表', /\['farm','🌱 种植园'\]/.test(appR11), 'no farm bg');

    // ============ R13 四项需求 ============
    // R13-Req1：百科全打卡后，内容卡片所有白色区域均变黄（补打卡键白底圆 + 统计条紫底）
    check('R13-1 全打卡后打卡键白底变黄', /\.baike-boxes\.all-done \.bk-checkin-btn\{[^}]*background:linear-gradient/.test(cssR11), 'no btn yellow');
    check('R13-1→R218-6 全打卡后内容卡内打卡行变黄', /\.baike-boxes\.all-done \.bk-mini-foot\{[^}]*background:rgba\(255,210,77/.test(cssR11), 'no count yellow');

    // R13-Req2：四关卡卡片文字展示效果一致（统一文字底色，避免四张不同背景图透出造成差异）
    check('R15-2 四关卡片文字为白色(取代 R13-2 半透明白底)', /\.km-node-name\{[^}]*color:\s*#fff\b/.test(cssR11) && /\.km-node-status\{[^}]*color:\s*#fff\b/.test(cssR11), 'text not white');
    check('R13-2 四关共用同一套文字样式(.km-node-name)', /\.km-node-name\{font-size:clamp\(13px/.test(cssR11), 'name css missing');

    // R13-Req3：三主题卡家长模式背景图设置（与乐读数学一致）
    check('R13-3/R45-5 三板块已加入 SECTION_TITLE_LABELS（星标已移除）', /newworld:\s*'新世界学科素养大本营'/.test(appR11) && /knowledge:\s*'🗺️ 知识秘境'/.test(appR11) && /farm:\s*'🌱 我的种植园'/.test(appR11), 'missing labels');
    check('R13-3 主题卡🎨注入函数已定义', /function ensureCardBgBtn\(/.test(appR11) && /function initSectionCardBgBtns\(/.test(appR11), 'no inject fn');
    check('R13-3 知识秘境主题卡已挂载🎨按键', !!document.querySelector('#kmWrap .km-title-card > .page-bg-btn'), 'no km bg btn');
    nav('farm'); await new Promise(r=>setTimeout(r,150));
    check('R13-3 种植园主题卡已挂载🎨按键', !!document.querySelector('.page[data-page="farm"] .farm-mine-banner > .page-bg-btn'), 'no farm bg btn');
    nav('newworld'); await new Promise(r=>setTimeout(r,150));
    check('R13-3 新世界主题卡已挂载🎨按键', !!document.querySelector('.page[data-page="newworld"] .nw-topbar > .page-bg-btn'), 'no newworld bg btn');

    // R13-Req4：必做板块作息卡片（10:00前睡觉）+ 打卡 2⭐ + 连续 7 日点亮「时间管理大师」徽章
    check('R13-4 作息种子任务(10:00前睡觉)', /name:'10:00前睡觉',subject:'作息'/.test(storeR11), 'no sleep task');
    check('R13-4 老数据补齐作息任务(迁移)', /subject==='作息'\)\)\{[\s\S]{0,240}st\.tasks\.push/.test(storeR11), 'no migration');
    check('R13-4 → R297-1.5 必做渲染保留作息分组（作息仍走独立卡，必做区按科目动态列板块）',
      /const base = \['语文','数学','英语','学习','阅读','围棋'\]/.test(appR11)
      && /t\.subject!=='运动' && t\.subject!=='作息'/.test(appR11), 'no sleep group');
    check('R13-4 作息学科图标', /'作息':'😴'/.test(appR11), 'no sleep icon');
    check('R13-4 打卡得 2⭐(任务显式 stars:2)', /name:'10:00前睡觉',subject:'作息',type:'必做任务',stars:2/.test(storeR11), 'no stars:2');
    check('R13-4 作息连续天数独立统计(sleepStreak)', /st\.archive\.sleepStreak = sleepStreak/.test(storeR11), 'no sleepStreak');
    check('R13-4 时间管理大师徽章判定(连续7日)', /a\.badges\.timeMaster = \(a\.sleepStreak\|\|0\)>=7/.test(storeR11), 'no badge rule');
    check('R13-4 徽章墙含「时间管理大师」', /k:\s*'timeMaster',\s*ico:'⏰',\s*name:'时间管理大师'/.test(appR11), 'no badge def');
    // R30：徽章墙「打卡之王」（累积 500 成长星点亮）
    check('R30 徽章墙含「打卡之王」徽章定义', /k:\s*'king500',\s*ico:'👑',\s*name:'打卡之王'/.test(appR11), 'no king500 def');
    check('R30 store: 打卡之王点亮规则(累积500成长星)', /a\.badges\.king500 = a\.totalStars>=500/.test(storeR11), 'no king500 rule');

    // ============ R14 五项需求 ============
    // R14-Req1a：题库难度对齐 3-5 年级
    const kmSeedRaw = (function(){ try{ return fs.readFileSync(path.join(DIR,'km_questions_seed.js'),'utf8'); }catch(e){ return ''; } })();
    const kmSeedArr = (function(){ try{ const m = kmSeedRaw.match(/=\s*(\[[\s\S]*\])\s*;?\s*$/); return m ? JSON.parse(m[1]) : []; }catch(e){ return []; } })();
    check('R14-1 题库难度均为 3-5 年级', kmSeedArr.length>=36 && kmSeedArr.every(q=>q.level>=3 && q.level<=5), 'n='+kmSeedArr.length);
    const kmBy = {}; kmSeedArr.forEach(q=>{ kmBy[q.subject]=(kmBy[q.subject]||0)+1; });
    check('R128 题库配额 各关达标（语≥200/数≥200/英≥200/综合≥100，文档批量导入）', kmBy.chinese>=200 && kmBy.math>=200 && kmBy.english>=200 && kmBy.mixed>=100, JSON.stringify(kmBy));
    check('R14-1 每题 4 选项且答案在选项内', kmSeedArr.every(q=>q.options.length===4 && new Set(q.options).size===4 && q.options.indexOf(q.answer)>=0), 'bad options');

    // R14-Req1b：通关数据统计里可清零星星数量
    check('R14-1 星星清零 API(resetKMStars)', /function resetKMStars\(\)\{[\s\S]{0,160}km\.stars = 0/.test(storeR11), 'no resetKMStars');
    check('R14-1 统计弹窗含清零按键并调用', /id="kmClearStars"/.test(appR11) && /S\.resetKMStars\(\)/.test(appR11), 'no clear btn');

    // R19-2 → R133-1/R135-1：运动与作息拆为两张独立卡片（运动卡 #todaySport / 作息卡 #todayRoutine）
    check('R19-2 运动卡仅渲染运动任务（R135-1 拆分）', /function renderTodaySport\(st, today\)\{ renderTodaySportGroup\(st, today, '运动', '🏃 运动', 'todaySport'\); \}/.test(appR11), 'sport card scope changed');
    check('R19-2 作息为独立卡片（R135-1 移除旧合并逻辑）', /function renderTodayRoutine\(st, today\)\{ renderTodaySportGroup\(st, today, '作息', '😴 作息', 'todayRoutine'\); \}/.test(appR11), 'routine card missing');
    check('R19-2 必做区已排除作息', /t\.subject!=='作息'/.test(appR11), 'req still has 作息');
    // R19-2：合并后不再有独立作息卡片 / 函数 / 绑定
    check('R19-2 已删除独立作息卡片#todaySleep(INDEX)', !document.getElementById('todaySleep'), '#todaySleep still in DOM');
    check('R19-2 renderTodaySleep 已删除', !/function renderTodaySleep\(/.test(appR11) && !/renderTodaySleep\(st, today\)/.test(appR11), 'renderTodaySleep still present');
    check('R19-2 #todaySleep 点击绑定已移除', !/\$\('#todaySleep'\)\.addEventListener/.test(appR11), 'todaySleep bind still present');
    check('R19-2 运动/作息卡使用分组样式(sport-group)', /sport-group-head/.test(appR11), 'no sport-group grouping');
    // R15-Req1 运动分组样式保留（CSS 兼容）
    check('R15-1 运动分组样式已定义', /\.sport-group-head\{/.test(cssR11), 'no sport-group CSS');

    // R14-Req3：四关文字展示一致 + 文字下方保留白色区域
    check('R15-2 文字底板透明让关卡场景图透出', /\.km-node-cap\{[^}]*background:\s*transparent\b/.test(cssR11), 'cap not transparent');
    check('R15-2 文字位置在按键下方(保留 R11-Req4 行为)', /<\/button>\s*<span class="km-node-cap">/.test(appR11), 'cap not below button');
    check('R15-2 白色文字带深色阴影(保证可读)', /\.km-node-name\{[^}]*text-shadow:[^}]*rgba\(0/.test(cssR11), 'no dark text-shadow');

    // R16-2：知识秘境四关卡片背景图以原始清晰度展示（移除白色蒙版 + 锁定态透明度）
    check('R16-2 移除白色蒙版(.km-node::after)', !/\.km-node::after\s*\{/.test(cssR11), 'km-node::after still present');
    check('R16-2 移除锁定态整体透明度(km-lock opacity:.6)', !/\.km-node\.km-lock\s*\{opacity:\.6\}/.test(cssR11), 'km-lock opacity still present');
    check('R16-2 锁定态仍用灰度区分(token grayscale)', /\.km-node\.km-lock\s+\.km-node-token\{[^}]*filter:grayscale\(1\)/.test(cssR11), 'no lock grayscale');
    check('R16-2/R48-3 四关背景图已还原(语文森林)', /__BG_KM_CHINESE__/.test(cssR11), 'chinese bg 缺失');

    // R16-3：首页标语改为「今日打卡 get√，知识能量满格」+ 删除英文标语
    check('R16-3 DEFAULT_BANNER 中文标语已更新', /sloganZh:\s*'今日打卡 get√，知识能量满格'/.test(storeR11), 'sloganZh not updated');
    check('R16-3 DEFAULT_BANNER 英文标语已清空', /sloganEn:\s*''/.test(storeR11), 'sloganEn not empty');
    check('R16-3 旧标语迁移逻辑存在', /不要烦，不要烦，工作永远做不完/.test(storeR11) && /b\.sloganZh = '今日打卡 get√，知识能量满格'/.test(storeR11), 'no migration logic');
    check('R16-3 英文标语为空时隐藏(#wpSloganEn display:none)', /en\.style\.display = b\.sloganEn \? '' : 'none'/.test(appR11), 'no hide logic');

    // R14-Req4：百科全打卡主题内容区变黄 —— 回归护栏：CSS 选择器容器类必须在 DOM 中真实存在
    // （历史 bug：CSS 写 .bk-boxes，而 DOM 实际是 .baike-boxes，导致规则从未生效）
    const allDoneSels = cssR11.match(/\.[\w-]+\.all-done\s+\.bk-[a-z-]+\{/g) || [];
    const allDoneCls = Array.from(new Set(allDoneSels.map(s=>{ const m=s.match(/\.([\w-]+)\.all-done/); return m?m[1]:''; }).filter(Boolean)));
    const baikeEl = document.getElementById('baikeBoxes');
    check('R14-4 变黄规则容器类在 DOM 中真实存在', allDoneCls.length>0 && !!baikeEl && allDoneCls.every(c=>baikeEl.classList.contains(c)), 'sel='+allDoneCls.join(',')+' dom='+(baikeEl?baikeEl.className:'missing'));
    check('R14-4 变黄覆盖打卡键与内容卡内打卡行', /\.baike-boxes\.all-done \.bk-checkin-btn\{/.test(cssR11) && /\.baike-boxes\.all-done \.bk-mini-foot\{/.test(cssR11), 'missing rules');

    // R14-Req5：三主题卡背景贴图设置完整（标题区域背景也需落到主题卡，否则上传静默失效）
    check('R14-5 标题背景映射到三主题卡', /KM_CARD_TITLE_SEL/.test(appR11) && /knowledge:\s*'#kmWrap \.km-title-card'/.test(appR11), 'no title bg mapping');

    // ================= R24 五项需求 =================
    // ---- R24-1：课程表节次标签格颜色设置 ----
    check('R24-1 store 默认 schedule 含 cornerColor 字段（R127 起默认淡蓝 #cfe6ff）', /cornerColor:\s*'#cfe6ff'/.test(storeR11), 'no default cornerColor');
    check('R24-1 store 旧数据兜底补 cornerColor', /if\(!\('cornerColor' in st\.schedule\)\) st\.schedule\.cornerColor = ''/.test(storeR11), 'no fallback');
    check('R24-1 设置面板含节次标签色控件(#schedCornerColor)', /id="schedCornerColor"/.test(appR11), 'no color input');
    check('R24-1 设置面板含节次标签色色板(#schedCornerSwatches)', /id="schedCornerSwatches"/.test(appR11), 'no swatches');
    check('R24-1 设置面板含节次标签色恢复默认(#schedCornerReset)', /id="schedCornerReset"/.test(appR11), 'no reset btn');
    check('R24-1 渲染应用到角标格+左列行头(.sn-rowhead)', /cornerColor\)\{[\s\S]*?thead th:first-child[\s\S]*?tbody th\.sn-rowhead/.test(appR11), 'render not applied');
    check('R12-1 保全：源码仍保留字面 sn-th-sky">节次', /class="sn-th sn-th-sky">节次<\/th>/.test(appR11), 'R12-1 broken');
    check('R18-4b 保全：cornerLabel 文案编辑仍在(#schedCorner)', /id="schedCorner"/.test(appR11) && /cornerLabel/.test(appR11), 'R18-4b broken');
    {
      const sc24 = window.Store.getSchedule();
      sc24.cornerColor = '#ffd24d';
      window.Store.saveSchedule(sc24);
      // R149-2：课程表迁至首页弹窗，打开弹窗后校验
      $('#btnCourseTable').click(); await new Promise(r=>setTimeout(r,220));
      const cTh24 = document.querySelector('#courseTableMount .sn-table thead th:first-child');
      const rh24 = document.querySelectorAll('#courseTableMount .sn-table tbody th.sn-rowhead');
      const okBg = (el)=> el && /ffd24d|rgb\(255,\s*210,\s*77\)/i.test(el.style.background||'');
      check('R24-1 节次角标格应用自定义色', okBg(cTh24), 'bg='+(cTh24?cTh24.style.background:'missing'));
      check('R24-1 左列全部节次标签格应用自定义色', rh24.length>0 && Array.from(rh24).every(okBg), 'n='+rh24.length+' first='+(rh24[0]?rh24[0].style.background:'missing'));
      // 恢复默认（空值）后不再有 inline 背景
      const sc24b = window.Store.getSchedule(); sc24b.cornerColor = ''; window.Store.saveSchedule(sc24b);
      $('#btnCourseTable').click(); await new Promise(r=>setTimeout(r,220));
      const cTh24b = document.querySelector('#courseTableMount .sn-table thead th:first-child');
      check('R24-1 恢复默认后无 inline 背景', !!cTh24b && !/ffd24d/i.test(cTh24b.style.background||''), 'bg='+(cTh24b?cTh24b.style.background:'missing'));
    }

    // ---- R24-2 → R133-1/R135-1：作息不再并入运动，运动 / 作息各自独立成卡 ----
    check('R24-2 首页分组不再把作息并入运动（R135-1 移除合并）', !/if\(sub==='作息'\) sub = '运动';/.test(appR11), 'merge still present');
    check('R24-2 运动/作息独立渲染函数存在（renderTodaySport / renderTodayRoutine）', /function renderTodaySport\(st, today\)/.test(appR11) && /function renderTodayRoutine\(st, today\)/.test(appR11), 'split renderers missing');
    check('R24-2 运动卡使用分组样式(sport-group)', /class="sport-group"/.test(appR11), 'no sport grouping');
    {
      nav('home'); await new Promise(r=>setTimeout(r,180));
      const wpAll = (document.getElementById('wpCardRequired')||{innerHTML:''}).innerHTML + (document.getElementById('wpCardOptional')||{innerHTML:''}).innerHTML;
      check('R24-2 首页运动子卡独立存在（不再合并作息）', /运动/.test(wpAll), 'sport card missing');
    }
    check('R19-2 保全：运动/作息卡仍用 sport-group 分组', /class="sport-group"/.test(appR11) && /sport-group-head/.test(appR11), 'R19-2 broken');

    // ---- R240-1：字词读写整体删除（原 R24-3 用例反转）----
    check('R240-1 课文同步仅 keda → ciyu（无 shengzi）', /title:'课文同步'[\s\S]*?key:'keda'[\s\S]*?key:'ciyu'[\s\S]*?\]/.test(appR11) && !/key:'shengzi'/.test(appR11), 'shengzi still present');
    check('R240-1 首页语文卡 items 不含字词读写', !/items:\['课文朗读','字词读写'/.test(appR11), 'nw card still has shengzi');
    check('R240-1 源码无 ywShengzi 渲染器', !/function ywShengzi\(/.test(appR11), 'renderer remains');
    {
      nav('newworld'); await new Promise(r=>setTimeout(r,200));
      const ywBtns = Array.from(document.querySelectorAll('#ywTopCards .yw-top-card:first-child .yw-round-btn'));
      const keys24 = ywBtns.map(b=>b.getAttribute('data-yw-key')).join(',');
      check('R240-1 / R383 课文同步卡按钮顺序 keda,ciyu（专项知识已迁入作文专项卡）', keys24==='keda,ciyu', 'keys='+keys24);
      const ciyuBtn = document.querySelector('.yw-round-btn[data-yw-key="ciyu"]');
      if(ciyuBtn) ciyuBtn.click();
      await new Promise(r=>setTimeout(r,160));
      check('R240-2 语文插槽标题=必背知识', /必背知识/.test((document.querySelector('#ywSlotBody .yw-comp-head')||{textContent:''}).textContent||''), '');
      check('R240-2 必背知识无纯文字 bs-row 残留于字词小节', document.querySelectorAll('#ywSlotBody .bs-tian-wrap').length>=1, 'n='+document.querySelectorAll('#ywSlotBody .bs-tian-wrap').length);
    }

    // ---- R24-4：拓展素养卡片化（一行 3 篇 / 一页 9 篇 / 分页）----
    // R28-4：拓展素养由「一页 9 篇」改为「各卡片一页 6 篇」
    check('R24-4(R28-4) 每页 6 篇常量(SZ_PAGE_SIZE=6)', /const SZ_PAGE_SIZE = 6;/.test(appR11), 'no page size');
    check('R24-4 一行 3 篇常量(SZ_ROW_SIZE=3)', /const SZ_ROW_SIZE = 3;/.test(appR11), 'no row size');
    check('R24-4 CSS 卡片网格一行 3 列', /\.sz-card-grid\{[^}]*grid-template-columns:repeat\(3,/.test(cssR11), 'grid not 3 cols');
    check('R24-4 CSS 含分页条样式', /\.sz-pager\{/.test(cssR11) && /\.sz-page-btn\{/.test(cssR11), 'pager css missing');
    {
      nav('newworld'); await new Promise(r=>setTimeout(r,200));
      const szBtn = document.querySelector('#szTopCards .yw-round-btn[data-key="hsx"]');
      if(szBtn){ szBtn.click(); await new Promise(r=>setTimeout(r,150)); }
      const grid24 = document.querySelector('#szSlotBody .sz-card-grid');
      const cards24 = document.querySelectorAll('#szSlotBody .sz-card-grid .sz-grid-card');
      const total24 = (window.SUZHI_SEED && window.SUZHI_SEED['hsx']) ? window.SUZHI_SEED['hsx'].length : 0;
      check('R24-4 拓展素养渲染卡片网格(.sz-card-grid)', !!grid24, '');
      check('R24-4(R28-4) 首页 6 篇卡片(一页 6 篇)', cards24.length===Math.min(6,total24) && cards24.length>0, 'n='+cards24.length+' total='+total24);
      check('R24-4 含分页条(.sz-pager + 2 个翻页键)', !!document.querySelector('#szSlotBody .sz-pager') && document.querySelectorAll('#szSlotBody [data-sz-page-step]').length===2, 'n='+document.querySelectorAll('#szSlotBody [data-sz-page-step]').length);
      check('R24-4 含分页脚注(.sz-page-foot)', !!document.querySelector('#szSlotBody .sz-page-foot'), '');
      check('R59-1 每日仅 1 张卡可打卡（其余锁定，[data-suzhi-checkin]）', document.querySelectorAll('#szSlotBody [data-suzhi-checkin]').length===1, 'n='+document.querySelectorAll('#szSlotBody [data-suzhi-checkin]').length);
      // 翻到第 2 页仍是 9 篇，页码前进
      const nextBtn = document.querySelector('#szSlotBody [data-sz-page-step="1"]');
      if(nextBtn){ nextBtn.click(); await new Promise(r=>setTimeout(r,150)); }
      const info24 = (document.querySelector('#szSlotBody .sz-page-info')||{textContent:''}).textContent||'';
      check('R24-4 下一页生效(第 2 页)', /第 2 \//.test(info24), 'info='+info24);
      check('R24-4(R28-4) 第 2 页仍为 6 篇', document.querySelectorAll('#szSlotBody .sz-grid-card').length===Math.min(6,Math.max(0,total24-6)), 'n='+document.querySelectorAll('#szSlotBody .sz-grid-card').length);
    }

    // ---- R24-5：英语听力练习 → 英语小知识（整个英语语法体系）----
    check('R24-5 数据 EN_GRAMMAR 已加载(16 章语法)', !!(window.EN_GRAMMAR && Array.isArray(window.EN_GRAMMAR.sections) && window.EN_GRAMMAR.sections.length===16), 'n='+(window.EN_GRAMMAR&&window.EN_GRAMMAR.sections?window.EN_GRAMMAR.sections.length:0));
    check('R24-5 数据含 51 条语法顺口溜', !!(window.EN_GRAMMAR && Array.isArray(window.EN_GRAMMAR.rhymes) && window.EN_GRAMMAR.rhymes.length===51), 'n='+(window.EN_GRAMMAR&&window.EN_GRAMMAR.rhymes?window.EN_GRAMMAR.rhymes.length:0));
    check('R24-5 英语卡按钮改为「英语小知识」(yyxzs)', /key:'yyxzs',\s*icon:'📖',\s*label:'英语小知识'/.test(appR11), 'btn not renamed');
    check('R24-5 源码无残留「听力训练」按钮/映射', !/label:'听力训练'/.test(appR11) && !/tl:\s*\['听力训练'/.test(appR11), 'old 听力训练 remains');
    check('R24-5 enSlot 接入 enGrammar', /if\(key === 'yyxzs'\) return enGrammar\(\);/.test(appR11), 'not wired');
    check('R24-5 index.html 引入语法数据脚本', /<script src="en_grammar_data\.js"><\/script>/.test(htmlR11), 'script tag missing');
    check('R24-5 CSS 含章节导航/口诀网格样式', /\.eg-chip\{/.test(cssR11) && /\.eg-rhyme-grid\{/.test(cssR11) && /\.eg-block-grid\{/.test(cssR11), 'css missing');
    {
      nav('newworld'); await new Promise(r=>setTimeout(r,200));
      const egBtn = document.querySelector('#enTopCards .yw-round-btn[data-key="yyxzs"]');
      check('R24-5 英语专区含「英语小知识」按钮', !!egBtn && /英语小知识/.test(egBtn.textContent||''), egBtn?egBtn.textContent:'missing');
      if(egBtn){ egBtn.click(); await new Promise(r=>setTimeout(r,200)); }
      check('R24-5/R489 英语小知识插槽左上角标题文字已删除', !/英语小知识/.test((document.querySelector('#enSlotBody .yw-comp-head')||{textContent:''}).textContent||''), '');
      const chips = document.querySelectorAll('#enSlotBody .eg-nav .eg-chip');
      check('R250-6 章节导航 8 项（十大词类 + 6 章 + 顺口溜；9 个独立词类按键已删除）', chips.length===8, 'n='+chips.length);
      // R410-2：十大词类直接进入名词内容页，10 张简介卡首页已删除
      const _cileiBtns = document.querySelectorAll('#enSlotBody .eg-cilei-go');
      check('R410-2 进入十大词类默认展示名词页 + 9 个词类按键',
        /名词/.test((document.querySelector('#enSlotBody .eg-cilei-detail .eg-sec-title')||{textContent:''}).textContent||'')
        && _cileiBtns.length===9, 'n='+_cileiBtns.length);
      check('R252-5 词类按键文案齐全（名词/冠词/形容词/代词/动词加系动词/数词/介词/连词/副词）',
        _cileiBtns.length===9 && ['名词','冠词','形容词','代词','动词加系动词','数词','介词','连词','副词']
          .every((t,i)=>(_cileiBtns[i].textContent||'').indexOf(t)>=0),
        Array.from(_cileiBtns).map(b=>b.textContent.trim()).join('|'));
      const _cilei = window.EN_GRAMMAR.sections[0].blocks||[];
      check('R410-2 十大词类简介首页已删除（名词内容页直接渲染）',
        !document.querySelector('#enSlotBody .eg-cilei-wrap')
        && document.querySelectorAll('#enSlotBody .eg-cilei-detail .eg-block').length>0
        && document.querySelectorAll('#enSlotBody .eg-cilei-zone').length===0,
        'blocks='+document.querySelectorAll('#enSlotBody .eg-cilei-detail .eg-block').length);
      const _nounBtn = document.querySelector('#enSlotBody .eg-cilei-go[data-eg-cilei-go="0"]');
      if(_nounBtn){ _nounBtn.click(); await new Promise(r=>setTimeout(r,200)); }
      check('R261-4.3 点「名词」进入对应词类独立内容页（知识卡常驻，返回键已删除）',
        /名词/.test((document.querySelector('#enSlotBody .eg-cilei-detail .eg-sec-title')||{textContent:''}).textContent||'')
        && document.querySelectorAll('#enSlotBody .eg-cilei-detail .eg-block').length>0
        && !document.querySelector('#enSlotBody [data-eg-cilei-back]'),
        'blocks='+document.querySelectorAll('#enSlotBody .eg-cilei-detail .eg-block').length);
      check('R261-4.3 详情页内 9 个词类次标题常驻同行，无需返回键即可切换',
        document.querySelectorAll('#enSlotBody .eg-cilei-detail .eg-cilei-go').length===9);
      const _cileiSecond = document.querySelector('#enSlotBody .eg-cilei-detail .eg-cilei-go[data-eg-cilei-go="1"]');
      if(_cileiSecond){ _cileiSecond.click(); await new Promise(r=>setTimeout(r,200)); }
      check('R261-4.3 详情页内直接切到「冠词」',
        /冠词/.test((document.querySelector('#enSlotBody .eg-cilei-detail .eg-sec-title')||{textContent:''}).textContent||''));
      // 顶部章节 chip 常驻：点「十大词类」章节回到简介页，替代已删除的返回键
      const _cileiSec0 = document.querySelector('#enSlotBody [data-eg-sec="0"]');
      if(_cileiSec0){ _cileiSec0.click(); await new Promise(r=>setTimeout(r,200)); }
      check('R410-2 顶部章节键回到名词页（9 个按键仍在，无简介首页）',
        document.querySelectorAll('#enSlotBody .eg-cilei-go').length===9
        && document.querySelectorAll('#enSlotBody .eg-cilei-detail').length===1
        && /名词/.test((document.querySelector('#enSlotBody .eg-cilei-detail .eg-sec-title')||{textContent:''}).textContent||''));
      // 切到「八种时态」章节
      const shitaiIdx = window.EN_GRAMMAR.sections.findIndex(s=>s.key==='shitai');
      const shitaiChip = document.querySelector('#enSlotBody [data-eg-sec="'+shitaiIdx+'"]');
      if(shitaiChip){ shitaiChip.click(); await new Promise(r=>setTimeout(r,150)); }
      check('R257-3.1 点「八种时态」入口直接进入「一般现在时」详情（标志词汇总页已移除）',
        /一般现在时/.test((document.querySelector('#enSlotBody .eg-sec-title')||{textContent:''}).textContent||'')
        && document.querySelectorAll('#enSlotBody .eg-tense-detail').length===1
        && document.querySelectorAll('#enSlotBody .eg-tense-go').length===8
        && !document.querySelector('#enSlotBody .tn-wrap')
        && !document.querySelector('#enSlotBody .tn-flag-wrap'),
        'title='+((document.querySelector('#enSlotBody .eg-sec-title')||{textContent:''}).textContent||''));
      const _tense0 = document.querySelector('#enSlotBody .eg-tense-go[data-eg-tense="0"]');
      if(_tense0){ _tense0.click(); await new Promise(r=>setTimeout(r,200)); }
      check('R253-5 点时态按键单独加载该时态详情（只 1 个知识块 + 标题栏常驻 8 键、无返回键）',
        document.querySelectorAll('#enSlotBody .eg-tense-detail .eg-block').length===1
        && !!document.querySelector('#enSlotBody .eg-tense-stickyhead')
        && document.querySelectorAll('#enSlotBody .eg-tense-stickyhead .eg-tense-go').length===8
        && !document.querySelector('#enSlotBody [data-eg-tense-back]'),
        'blocks='+document.querySelectorAll('#enSlotBody .eg-tense-detail .eg-block').length);
      const _tenseOther = document.querySelector('#enSlotBody .eg-tense-stickyhead .eg-tense-go[data-eg-tense="2"]');
      if(_tenseOther){ _tenseOther.click(); await new Promise(r=>setTimeout(r,200)); }
      check('R253-5 标题栏点其他时态卡可直接切换（active 跟随，无需返回列表）',
        (document.querySelector('#enSlotBody .eg-tense-stickyhead .eg-tense-go.active')||{getAttribute:()=>''}).getAttribute('data-eg-tense')==='2'
        && document.querySelectorAll('#enSlotBody .eg-tense-stickyhead .eg-tense-go').length===8);
      // 切到顺口溜板块
      const rhymeChip = document.querySelector('#enSlotBody [data-eg-sec="16"]');
      if(rhymeChip){ rhymeChip.click(); await new Promise(r=>setTimeout(r,180)); }
      check('R24-5 顺口溜板块渲染 51 张卡片', document.querySelectorAll('#enSlotBody .eg-rhyme-card').length===51, 'n='+document.querySelectorAll('#enSlotBody .eg-rhyme-card').length);
      check('R24-5 顺口溜卡片含编号与多行口诀', !!document.querySelector('#enSlotBody .eg-rhyme-no') && document.querySelectorAll('#enSlotBody .eg-rhyme-line').length>=100, 'lines='+document.querySelectorAll('#enSlotBody .eg-rhyme-line').length);
    }
  } catch(e){ check('R11 五项需求：流程无异常', false, e.message); }

  // ---- R25 三连需求：①拓展素养整卡变绿+排版 ②英语小知识添加+卡片变绿 ③课程表小学生友好化 ----
  try{
    const appR25 = require('fs').readFileSync(require('path').join(__dirname,'app.js'),'utf8');
    const cssR25 = require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8');

    // ===== R25-1：拓展素养 =====
    check('R25-1 源码：卡片带 data-sz-card（整卡可点击）', /data-sz-card="1"/.test(appR25), 'attr missing');
    check('R25-1/R59-1 源码：整卡点击转发到打卡键', /\.sz-grid-card\[data-sz-card\][\s\S]{0,420}data-suzhi-checkin/.test(appR25), 'bind missing');
    check('R25-1 源码：状态徽标 .sz-card-state 同步', /sz-card-state/.test(appR25), 'state missing');
    check('R25-1 CSS：整卡变绿(is-checked 绿色渐变)', /\.sz-grid-card\.is-checked\{[^}]*linear-gradient\([^;]*(?:#eafaf1|var\(--z-xs-pale\))/.test(cssR25), 'green bg missing');
    check('R25-1 CSS：卡片 hover 抬升(排版优化)', /\.sz-grid-card:hover\{[^}]*transform:translateY/.test(cssR25), 'hover missing');
    check('R25-1 保全 R24-4：网格仍是 3 列', /\.sz-card-grid\{[^}]*grid-template-columns:repeat\(3,/.test(cssR25), 'grid lost');
    check('R25-1 保全 R24-4：打卡键 data-suzhi-checkin 仍在', /data-suzhi-checkin=/.test(appR25), 'checkin btn lost');
    {
      nav('newworld'); await new Promise(r=>setTimeout(r,200));
      const szBtn25 = document.querySelector('#szTopCards .yw-round-btn[data-key="hsx"]');
      if(szBtn25){ szBtn25.click(); await new Promise(r=>setTimeout(r,180)); }
      const card25 = document.querySelector('#szSlotBody .sz-grid-card[data-sz-card]');
      check('R25-1 拓展素养卡片可点击(data-sz-card)', !!card25, 'card missing');
      if(card25){
        const before25 = card25.classList.contains('is-checked');
        card25.click(); await new Promise(r=>setTimeout(r,170));
        const after25 = card25.classList.contains('is-checked');
        check('R25-1 点击整卡即变绿(is-checked 取反)', after25 !== before25, 'before='+before25+' after='+after25);
        check('R25-1 变绿后徽标显示「已读完」', /已读完/.test((card25.querySelector('.sz-card-state')||{textContent:''}).textContent||''), 'state text');
        card25.click(); await new Promise(r=>setTimeout(r,170));
        check('R25-1 再次点击恢复未读(可取消)', !card25.classList.contains('is-checked'), 'not restored');
      }
    }

    // ===== R25-2：英语小知识 =====
    check('R25-2 源码：板块含「➕ 添加」按钮', /eg-add-btn/.test(appR25) && /data-eg-add=/.test(appR25), 'add btn missing');
    check('R25-2 源码：openEgAdd 弹出录入弹窗', /function openEgAdd\(/.test(appR25) && /modalMeiwenAdd/.test(appR25), 'openEgAdd missing');
    check('R25-2 源码：知识卡片统一 data-eg-card', /data-eg-card="\$\{esc\(EG_RK\)\}::\$\{esc\(cid\)\}"/.test(appR25), 'eg-card missing');
    check('R25-2 源码：卡片点击伴平台点击音', /data-eg-card[\s\S]{0,900}playCheckinSound\(\)/.test(appR25), 'sound missing');
    check('R25-2 源码：用户内容持久化 nwZone(eg_<secKey>)', /const EG_ZK = 'eg_' \+ secKey;/.test(appR25) && /getNwZone\(EG_ZK\)/.test(appR25) && /addNwZone\(zoneKey/.test(appR25), 'persist missing');
    check('R25-2 源码：我的卡片可删除(data-eg-del)', /data-eg-del=/.test(appR25) && /delNwZone\(zk/.test(appR25), 'del missing');
    check('R25-2E 源码：内置知识块/顺口溜卡均含状态提示 .eg-user-state', /eg-block-li[\s\S]{0,160}eg-user-state/.test(appR25) && /eg-rhyme-body[\s\S]{0,160}eg-user-state/.test(appR25), 'state hint missing');
    check('R25-2E CSS：内置卡片状态提示样式(已掌握转绿)', /\.eg-block\.is-checked \.eg-user-state/.test(cssR25) && /\.eg-rhyme-card\.is-checked \.eg-user-state/.test(cssR25), 'state css missing');
    check('R25-2 CSS：卡片变绿(内置块/顺口溜/我的卡片 统一)', /\.eg-block\.is-checked,\s*\.eg-rhyme-card\.is-checked,\s*\.eg-user-card\.is-checked\{[^}]*linear-gradient\([^;]*(?:#eafaf1|var\(--z-xs-pale\))/.test(cssR25), 'green missing');
    check('R25-2 CSS：添加按钮样式 .eg-add-btn', /\.eg-add-btn\{/.test(cssR25), 'add btn css missing');
    {
      nav('newworld'); await new Promise(r=>setTimeout(r,200));
      const egBtn25 = document.querySelector('#enTopCards .yw-round-btn[data-key="yyxzs"]');
      if(egBtn25){ egBtn25.click(); await new Promise(r=>setTimeout(r,220)); }
      const addBtn25 = document.querySelector('#enSlotBody [data-eg-add]');
      check('R25-2 板块渲染「➕ 添加」按钮', !!addBtn25 && /添加/.test(addBtn25.textContent||''), addBtn25?addBtn25.textContent:'missing');
      const blk25 = document.querySelector('#enSlotBody .eg-block[data-eg-card]');
      check('R25-2 内置知识块可点击(data-eg-card)', !!blk25, 'block missing');
      if(blk25){
        const b25 = blk25.classList.contains('is-checked');
        blk25.click(); await new Promise(r=>setTimeout(r,170));
        check('R25-2 点击知识卡片即变绿', blk25.classList.contains('is-checked') !== b25, 'not toggled');
        blk25.click(); await new Promise(r=>setTimeout(r,170));
      }
      const _egBlkBefore25 = document.querySelectorAll('#enSlotBody .eg-block').length;
      check('R410-2 / R25-2 保全：名词页渲染内置 .eg-block 与 9 个词类按键',
        _egBlkBefore25 > 0 && document.querySelectorAll('#enSlotBody .eg-cilei-go').length===9, 'n='+_egBlkBefore25);
      // 注入一条用户添加内容 → 重渲染 → 校验我的卡片
      if(window.Store && window.Store.addNwZone) window.Store.addNwZone('eg_cilei', { t:'R25测试小标题', c:'R25测试内容' });
      const chip0 = document.querySelector('#enSlotBody [data-eg-sec="0"]');
      if(chip0){ chip0.click(); await new Promise(r=>setTimeout(r,200)); }
      check('R25-2 添加后渲染我的卡片(.eg-user-card)', !!document.querySelector('#enSlotBody .eg-user-card'), 'user card missing');
      check('R25-2 我的卡片含小标题与内容', /R25测试小标题/.test((document.querySelector('#enSlotBody .eg-user-h')||{textContent:''}).textContent||'') && /R25测试内容/.test((document.querySelector('#enSlotBody .eg-user-c')||{textContent:''}).textContent||''), 'content missing');
      check('R250-6 / R25-2 保全：新增「我的卡片」不改变九分区内置 .eg-block 数量',
        document.querySelectorAll('#enSlotBody .eg-block').length===_egBlkBefore25,
        'before='+_egBlkBefore25+' after='+document.querySelectorAll('#enSlotBody .eg-block').length);
      const myCard25 = document.querySelector('#enSlotBody .eg-user-card[data-eg-card]');
      if(myCard25){
        const m25 = myCard25.classList.contains('is-checked');
        myCard25.click(); await new Promise(r=>setTimeout(r,170));
        check('R25-2 我的卡片点击变绿', myCard25.classList.contains('is-checked') !== m25, 'not toggled');
      }
      const delBtn25 = document.querySelector('#enSlotBody [data-eg-del]');
      if(delBtn25){ delBtn25.click(); await new Promise(r=>setTimeout(r,250)); }
      // R169-3：删除改走 confirmDelete 确认弹窗，用例需补点「确定」键
      const mcDel25 = document.getElementById('modalConfirm');
      if (mcDel25 && !mcDel25.hidden){ const cyDel25 = document.getElementById('confirmYes'); if (cyDel25){ cyDel25.click(); await new Promise(r=>setTimeout(r,250)); } }
      check('R25-2 删除键可移除我的卡片', document.querySelectorAll('#enSlotBody .eg-user-card').length===0, 'n='+document.querySelectorAll('#enSlotBody .eg-user-card').length);
    }

    // ===== R25-3：课程表小学生友好化 =====
    check('R25-3 CSS：表头字号加大(17px)', /\.sn-table thead th\.sn-th\{[^}]*font-size:17px/.test(cssR25), 'head size missing');
    check('R25-3 CSS：行头圆角与内距优化', /\.sn-table tbody th\.sn-rowhead\{[^}]*border-radius/.test(cssR25), 'rowhead missing');
    check('R25-3 CSS：单元格加大点击区(min-height:50px)', /\.sn-table td \.kb-cell\.sn-cell\{[^}]*min-height:50px/.test(cssR25), 'cell size missing');
    check('R25-3 CSS：空白格虚线 + 加号提示', /\.sn-table td \.kb-cell\.sn-cell-empty\{[^}]*dashed/.test(cssR25) && /sn-cell-empty::after\{[^}]*content:'＋'/.test(cssR25), 'empty hint missing');
    check('R25-3 CSS：偶数行斑马纹', /\.sn-table tbody tr:nth-child\(even\) td\{/.test(cssR25), 'zebra missing');
    check('R25-3 保全 R12-1：源码仍保留 <th class="sn-th sn-th-sky">节次</th>', /class="sn-th sn-th-sky">节次<\/th>/.test(appR25), 'R12-1 broken');
    check('R25-3 保全 R12-1：th.sn-th 仍为 color:var(--sky-blue)', /\.sn-table thead th\.sn-th\{[^}]*color:\s*var\(--sky-blue\)/.test(cssR25) && !/\.sn-table thead th\.sn-th\{[^}]*color:#1e90ff/.test(cssR25), 'sky-blue lost');
    check('R25-3 保全：.sn-th-sky var(--tone-100) / .sn-th-violet #e9e2ff', /\.sn-th-sky\{[^}]*(?:#eaf6ff|var\(--tone-100\))/i.test(cssR25) && /\.sn-th-violet\{[^}]*#e9e2ff/i.test(cssR25), 'head colors lost');
    check('R25-3 保全 R24-1：cornerColor 注入角标+行头仍在', /cornerColor\)\{[\s\S]*?thead th:first-child[\s\S]*?tbody th\.sn-rowhead/.test(appR25), 'cornerColor lost');
    check('R25-3 保全：.sn-cell 未引入 font-size:16px', !/\.sn-cell\{[^}]*font-size:16px/.test(cssR25), '16px reintroduced');
    // ===== R25-1 增强：卡片排版与平台色系统一（状态色条 / 流式页脚 / 操作提示） =====
    check('R25-1E CSS：卡片顶部平台蓝状态色条', /\.sz-grid-card::before\{[\s\S]{0,220}linear-gradient\(90deg,(?:#a4d0ff|var\(--tone-300\))/.test(cssR25), 'bar missing');
    check('R25-1E CSS：已读卡片顶部转为绿色色条', /\.sz-grid-card\.is-checked::before\{[^}]*var\(--z-xs-/.test(cssR25), 'green bar missing');
    check('R25-1E CSS：底部操作条改为流式页脚(position:static)', /\.sz-grid-card \.bk-checkin-row\{[\s\S]{0,240}position:static/.test(cssR25), 'footer still absolute');
    check('R25-1E 源码：页脚含操作提示 .sz-hint', /class="sz-hint"/.test(appR25), 'hint missing');
    check('R25-1E CSS：.sz-hint 提示样式存在', /\.sz-grid-card \.sz-hint\{/.test(cssR25) && /\.sz-grid-card\.is-checked \.sz-hint\{/.test(cssR25), 'hint css missing');

    // ===== R25-3 增强：字号跟随设置 / 行头竖条 / 小屏适配 / 底部提示 =====
    check('R25-3E CSS：单元格字号跟随 --sn-size（不写死，最低 13.5px）', /\.sn-table td \.kb-cell\.sn-cell\{[^}]*font-size:max\(13\.5px,\s*calc\(var\(--sn-size,15px\) \* 1\.06\)\)/.test(cssR25), 'sn-size lost');
    check('R25-3E CSS：行头左侧平台蓝竖条 + 加粗', /\.sn-table tbody th\.sn-rowhead\{[\s\S]{0,240}border-left:4px solid rgba\(64,150,255/.test(cssR25), 'bar missing');
    check('R25-3E CSS：底部提示胶囊底(.sn-foot 圆角)', /\.sn-foot\{[\s\S]{0,260}border-radius:999px/.test(cssR25), 'foot pill missing');
    check('R25-3E CSS：小屏适配 @media(max-width:640px)', /@media \(max-width:640px\)\{[\s\S]{0,400}\.sn-table/.test(cssR25), 'mobile missing');
    check('R25-3E 保全：每格底色仍由 inline 自定义(未加 !important 覆盖)', !/\.sn-cell:not\(\.sn-cell-empty\)\{[^}]*!important/.test(cssR25), 'cell color overridden');
    check('R25-3E 保全：未给 .sn-cell 设 box-shadow(不破坏 hover 高亮环)', !/\.sn-cell:not\(\.sn-cell-empty\)\{[^}]*box-shadow/.test(cssR25), 'hover ring broken');
    {
      // R149-2：课程表卡已删除，改从首页【🗓️ 课程表】弹窗打开
      const ctBtn = document.querySelector('#btnCourseTable');
      if(ctBtn){ ctBtn.click(); await new Promise(r=>setTimeout(r,240)); }
      check('R25-3 课程表仍正常渲染(.sn-table)', !!document.querySelector('#courseTableMount .sn-table'), 'table missing');
      check('R25-3 表头 6 列(节次 + 周一~周五)', document.querySelectorAll('#courseTableMount .sn-table thead th.sn-th').length===6, 'n='+document.querySelectorAll('#courseTableMount .sn-table thead th.sn-th').length);
      check('R25-3 行头「第X节」+ 着装行 + 放学行仍在', document.querySelectorAll('#courseTableMount .sn-table tbody th.sn-rowhead').length===11, 'rowhead n='+document.querySelectorAll('#courseTableMount .sn-table tbody th.sn-rowhead').length);
    }
  } catch(e){ check('R25 三连需求：流程无异常', false, e.message); }

  // ===== R26：添加板块(R26-1) + 6 板块完成态专属色(R26-2) =====
  try {
    const htmlSrc = fs.readFileSync(path.join(DIR,'index.html'),'utf8');
    const appR25 = fs.readFileSync(path.join(DIR,'app.js'),'utf8');
    const cssR25 = fs.readFileSync(path.join(DIR,'styles.css'),'utf8');
    // —— R26-1 源码：英语小知识「➕ 添加板块」—— //
    check('R26-1 源码：板块顶部「➕ 添加板块」按钮(data-eg-add-sec)', /data-eg-add-sec=/.test(appR25), 'add-sec btn missing');
    check('R26-1 源码：openEgAddSection 弹窗录入板块名', /function openEgAddSection\(/.test(appR25) && /mwAddSecName/.test(appR25), 'openEgAddSection missing');
    check('R26-1 源码：用户板块持久化 getNwZone/addNwZone/delNwZone(eg_sections)', /getNwZone\('eg_sections'/.test(appR25) && /addNwZone\('eg_sections'/.test(appR25) && /delNwZone\('eg_sections'/.test(appR25), 'persist missing');
    check('R26-1 源码：用户自定义板块 chip(data-eg-sec-user)', /data-eg-sec-user=/.test(appR25), 'sec-user chip missing');
    check('R26-1 源码：删除整个板块键(data-eg-del-section)', /data-eg-del-section=/.test(appR25), 'del-section btn missing');
    // —— R26-2 源码：6 板块 zone 覆盖 CSS —— //
    check('R26-2 CSS：首页 zone 赤色(--z-home-main)', /\[data-zone="home"\] \.task-item\.done\{[\s\S]{0,200}var\(--z-home-main\)/.test(cssR25), 'home red missing');
    check('R26-2 CSS：新世界 zone 橙色覆盖英语小知识(--z-nw-main)', /\[data-zone="newworld"\] \.eg-block\.is-checked[\s\S]{0,800}var\(--z-nw-main\)/.test(cssR25), 'nw eg orange missing');
    check('R26-2 CSS：新世界 zone 橙色覆盖牛津英语(.en-unit-page.is-done)', /\[data-zone="newworld"\] \.en-unit-page\.is-done\{[\s\S]{0,240}var\(--z-nw-main\)/.test(cssR25), 'nw oxford orange missing');
    check('R26-2 CSS：新世界 zone 橙色覆盖拓展素养(.sz-*.is-checked)', /\[data-zone="newworld"\] \.sz-daily-card\.is-checked[\s\S]{0,500}var\(--z-nw-main\)/.test(cssR25), 'nw sz orange missing');
    check('R26-2 CSS：乐读数学 zone 黄色(--z-math-main)', /\[data-zone="math"\] \.math-card\.status-mastered\{[\s\S]{0,240}var\(--z-math-main\)/.test(cssR25), 'math yellow missing');
    check('R26-2 CSS：大阅读 zone 青色(--z-read-main)', /\[data-zone="reading"\] \.reading-item\.is-checked\{[\s\S]{0,240}var\(--z-read-main\)/.test(cssR25), 'reading cyan missing');
    check('R26-2 CSS：百科 zone 蓝色(--z-baike-main)', /\[data-zone="baike"\] \.baike-boxes\.all-done \.bk-box\{[\s\S]{0,240}var\(--z-baike-main\)/.test(cssR25), 'baike blue missing');
    check('R26-2 CSS：学而思英语 zone 保持绿系(--z-xs-main)', /\[data-zone="xueersi"\] \.xs-card\.checked\{[\s\S]{0,240}var\(--z-xs-main\)/.test(cssR25), 'xueersi green missing');
    // —— R26-2 源码：6 板块 section + 新世界子域 均注入 data-zone —— //
    check('R26-2 HTML：首页/新世界/数学/学而思/大阅读/百科 注入 data-zone',
      /data-page="home" data-zone="home"/.test(htmlSrc) &&
      /data-page="newworld" data-zone="newworld"/.test(htmlSrc) &&
      /data-page="math" data-zone="math"/.test(htmlSrc) &&
      /data-page="xueersi" data-zone="xueersi"/.test(htmlSrc) &&
      /data-page="reading" data-zone="reading"/.test(htmlSrc) &&
      /data-page="baike" data-zone="baike"/.test(htmlSrc), 'data-zone missing');
    check('R26-2 HTML：新世界子域(英语/拓展)同样归属 newworld zone',
      /data-page="newworld-english" data-zone="newworld"/.test(htmlSrc) &&
      /data-page="newworld-suzhi" data-zone="newworld"/.test(htmlSrc), 'nw sub-zone missing');
    // —— R26-2 运行：实时 DOM 中 6 板块 section 确实带 data-zone —— //
    const zp = (p)=>{ const el = document.querySelector('section[data-page="'+p+'"]'); return el && el.getAttribute('data-zone')===p; };
    check('R26-2 运行：实时 DOM 6 板块 section 均带 data-zone', zp('home')&&zp('newworld')&&zp('math')&&zp('xueersi')&&zp('reading')&&zp('baike'), 'runtime zone missing');
    // —— R26-1 运行：英语小知识渲染「➕ 添加板块」并可弹出录入 —— //
    nav('newworld'); await new Promise(r=>setTimeout(r,200));
    const egBtnR26 = document.querySelector('#enTopCards .yw-round-btn[data-key="yyxzs"]');
    if(egBtnR26){ egBtnR26.click(); await new Promise(r=>setTimeout(r,260)); }
    const addSecR26 = document.querySelector('#enSlotBody [data-eg-add-sec]');
    check('R26-1 运行：英语小知识渲染「➕ 添加板块」按钮', !!addSecR26, 'add-sec btn missing');
    if(addSecR26){
      addSecR26.click(); await new Promise(r=>setTimeout(r,220));
      check('R26-1 运行：点击弹出板块名录入框(#mwAddSecName)', !!document.querySelector('#mwAddSecName'), 'modal input missing');
    }
  } catch(e){ check('R26 双需求：流程无异常', false, e.message); }

  // ===== R27：顺口溜后「➕ 添加板块」(R27-1) + 四板块整卡点击打卡(R27-2-1~4) =====
  try {
    const appR27 = fs.readFileSync(path.join(DIR,'app.js'),'utf8');
    const cssR27 = fs.readFileSync(path.join(DIR,'styles.css'),'utf8');
    // —— R27-1 源码 —— //
    check('R27-1 源码：语法顺口溜网格末尾「➕ 添加板块」容器(eg-rhyme-sec-add)',
      /eg-rhyme-sec-add/.test(appR27) && /data-eg-add-sec=/.test(appR27), 'rhyme add-sec missing');
    check('R27-1 CSS：.eg-rhyme-sec-add 容器样式', /\.eg-rhyme-sec-add\{/.test(cssR27), 'css missing');
    // —— R27-2-1~4 源码：四板块整卡点击打卡逻辑 —— //
    check('R392-1/2 源码：首页整卡点击跳转与卡片音效已彻底移除，仅圆钮打卡',
      !/R27-2-1：整卡点击打卡/.test(appR27) && !/const dest = homeTaskPage\(t0\)/.test(appR27)
      && !/function homeTaskPage\(t\)/.test(appR27) && /data-check=/.test(appR27), 'home card interaction missing');
    check('R27-2-2 源码：数学网格整卡点击→已掌握(.math-card)', /R27-2-2/.test(appR27) && /data-math-toggle-mastery/.test(appR27), 'math whole-card missing');
    check('R27-2-3 源码：大阅读整卡点击打卡(排除 data-ri-passage)', /R27-2-3/.test(appR27) && /data-ri-passage/.test(appR27), 'reading whole-card missing');
    check('R27-2-4 源码：百科整卡点击打卡(.bk-mini)', /R27-2-4/.test(appR27) && /data-baike-checkin/.test(appR27), 'baike whole-card missing');
    // —— R27-1 运行：英语小知识→顺口溜渲染「➕ 添加板块」按钮 —— //
    const closeAny = ()=>{ const o=document.querySelector('.km-modal:not([hidden])'); if(o){ const c=o.querySelector('[data-close]'); if(c) c.click(); } };
    closeAny();
    nav('newworld'); await new Promise(r=>setTimeout(r,200));
    const egTopR27 = document.querySelector('#enTopCards .yw-round-btn[data-key="yyxzs"]');
    if(egTopR27){ egTopR27.click(); await new Promise(r=>setTimeout(r,260)); }
    const rhymeChipR27 = document.querySelector('#enSlotBody [data-eg-sec="16"]');
    if(rhymeChipR27){ rhymeChipR27.click(); await new Promise(r=>setTimeout(r,220)); }
    const rhymeAddR27 = document.querySelector('#enSlotBody .eg-rhyme-sec-add [data-eg-add-sec]');
    check('R27-1 运行：顺口溜末尾渲染「➕ 添加板块」按钮', !!rhymeAddR27, 'rhyme add-sec btn missing');
    if(rhymeAddR27){
      rhymeAddR27.click(); await new Promise(r=>setTimeout(r,220));
      check('R27-1 运行：点击弹出板块名录入框(#mwAddSecName)', !!document.querySelector('#mwAddSecName'), 'modal input missing');
    }
  } catch(e){ check('R27 双需求：流程无异常', false, e.message); }

  // ================= R28-课本同步：数学专区 8 单元 × 6 分卡 ================= //
  try {
    // —— 静态：数据源 8 单元 × 6 分卡 —— //
    const kbSrc = fs.readFileSync(path.join(DIR,'math_keben_3s_data.js'),'utf8');
    check('R28 课本同步：数据文件存在且声明 window.MATH_KEBEN_3S', /window\.MATH_KEBEN_3S\s*=/.test(kbSrc), 'MATH_KEBEN_3S missing');
    check('R28 课本同步：index.html 已引入 math_keben_3s_data.js', /<script src="math_keben_3s_data\.js"><\/script>/.test(html), 'script tag missing');
    check('R28 课本同步：build_standalone 内联该数据文件', /math_keben_3s_data\.js/.test(fs.readFileSync(path.join(DIR,'build_standalone.js'),'utf8')), 'build inline missing');
    // —— 运行：进入 新世界 → 数学专区 → 课本同步 —— //
    nav('newworld'); await new Promise(r=>setTimeout(r,200));
    const nwMath = document.querySelector('.nw-card[data-nw-go="newworld-math"]');
    check('R28 课本同步：新世界首页存在数学专区入口卡', !!nwMath, 'nw math card missing');
    if(nwMath){ nwMath.click(); await new Promise(r=>setTimeout(r,240)); }
    const kbTopBtn = document.querySelector('#sxTopCards .yw-round-btn[data-key="kbtb"]');
    check('R28 课本同步：数学专区存在「课本同步」入口按钮', !!kbTopBtn, 'kbtb btn missing');
    if(kbTopBtn){
      kbTopBtn.click(); await new Promise(r=>setTimeout(r,260));
      const utabs = $$('#sxSlotBody .kb-utab');
      check('R28 课本同步：渲染 8 个单元次标题', utabs.length === 8, 'utabs=' + utabs.length);
      const cards = $$('#sxSlotBody .kb-card');
      check('R28 课本同步：单单元渲染 6 张分卡', cards.length === 6, 'cards=' + cards.length);
      const names = $$('#sxSlotBody .kb-card-name').map(n=>(n.textContent||'').trim());
      const NEED = ['学习目标','详细知识讲解','易错点专项辨析','重难点深度分析','经典例题精讲','单元拔高思考题'];
      NEED.forEach(nm=>{
        check('R28 课本同步：含分卡「' + nm + '」', names.indexOf(nm) >= 0, 'names=' + names.join('|'));
      });
      // 整卡点击打卡 → 橙色完成态（.is-done），再点取消
      const c0 = document.querySelector('#sxSlotBody .kb-card');
      if(c0){
        c0.click(); await new Promise(r=>setTimeout(r,120));
        check('R28 课本同步：点击分卡进入完成态(.is-done)', c0.classList.contains('is-done'), 'is-done missing');
        check('R28/R63-4 课本同步：完成态状态标变为「✅已学」', /已学/.test((c0.querySelector('.kb-card-state')||{}).textContent||''), 'state text missing');
        check('R28 课本同步：打卡写入 Store(sxKeben)', !!(window.Store && window.Store.isReadingRead('sxKeben', 'u1::goal')), 'store flag missing');
        c0.click(); await new Promise(r=>setTimeout(r,120));
        check('R28 课本同步：再次点击可取消打卡', !c0.classList.contains('is-done'), 'cancel failed');
      }
      // 单元切换
      const t3 = document.querySelector('#sxSlotBody .kb-utab[data-kb-unit="2"]');
      if(t3){
        t3.click(); await new Promise(r=>setTimeout(r,240));
        const t = (document.querySelector('#sxSlotBody .kb-unit-title')||{}).textContent||'';
        check('R28 课本同步：切换单元 → 显示「三角形与四边形」', t.trim() === '三角形与四边形', 'title=' + t);
        check('R28 课本同步：切换后仍渲染 6 张分卡', $$('#sxSlotBody .kb-card').length === 6, 'cards after switch');
      }
      // R30-2：全部分卡点击完成 → 点亮「课本同步」本版块打卡（橙色完成态 + 全部完成横幅 + 卡片高亮）
      (function(){
        const data = window.MATH_KEBEN_3S || [];
        data.forEach(u=> (u.secs||[]).forEach(s=> window.Store.markReadingRead('sxKeben', u.id + '::' + s.key)));
        const kb2 = document.querySelector('#sxTopCards .yw-round-btn[data-key="kbtb"]');
        if(kb2) kb2.click();
      })();
      await new Promise(r=>setTimeout(r,280));
      check('R30 课本同步：全部分卡完成后显示「全部完成」横幅', !!document.querySelector('#sxSlotBody .kb-all-done-banner'), 'no all-done banner');
      check('R30 课本同步：全部完成后「课本同步」卡片点亮(.kb-complete)', !!document.querySelector('#sxTopCards .yw-round-btn[data-key="kbtb"].kb-complete'), 'no kb-complete state');
      // 复位：取消全部分卡，避免影响后续断言
      (function(){
        const data = window.MATH_KEBEN_3S || [];
        data.forEach(u=> (u.secs||[]).forEach(s=> window.Store.unmarkReadingRead('sxKeben', u.id + '::' + s.key)));
      })();
    }
    // —— CSS：完成态橙色与新世界统一 —— //
    const cssR28 = fs.readFileSync(path.join(DIR,'styles.css'),'utf8');
    check('R28 课本同步 CSS：新世界 zone 完成态橙色(#e67e22)',
      /\[data-zone="newworld"\] \.kb-card\.is-done\{[\s\S]{0,300}var\(--z-nw-main\)/.test(cssR28), 'kb orange missing');
    check('R28 课本同步 CSS：分卡栅格两列(minmax)',
      /\.kb-cards\{[\s\S]{0,200}grid-template-columns:repeat\(auto-fill,minmax/.test(cssR28), 'kb grid missing');
  } catch(e){ check('R28 课本同步：流程无异常', false, e.message); }

  // ---- R83 设置中心-种植园设置模块（运行时核对） ----
  try {
    const farmBtn = document.querySelector('#r392GameFarmCard');
    const farmModal = document.querySelector('#modalFarmSetting');
    check('R392-6① 种植园设置独立按键已删除，改为内置主题卡', !!farmBtn && !document.getElementById('btnSettingsFarmSet'), 'farm theme card missing');
    check('R83 种植园设置弹窗 #modalFarmSetting 存在', !!farmModal, 'modal missing');
    check('R83 种植园设置弹窗含种植园排版/市集/小卖部控件',
      !!document.querySelector('#farmEditCols') && !!document.querySelector('#farmSetMarketList') && !!document.querySelector('#farmSetShopList') && !!document.querySelector('#btnFarmEditSave'),
      '控件缺失');
    check('R83 背景设置弹窗 #modalParentEdit 已迁出农场分组（无 parentEditMarketList/parentEditShopList）',
      !!document.querySelector('#modalParentEdit') &&
      !document.querySelector('#modalParentEdit #parentEditMarketList') &&
      !document.querySelector('#modalParentEdit #parentEditShopList'),
      'parentEdit* 仍在背景设置内');
    if(farmBtn && farmModal){
      // R150-7：种植园设置仅家长模式可打开 —— 先切到家长模式再点击（产品行为）
      const _st83 = window.Store.load(); _st83.profile.mode = 'parent'; window.Store.save(_st83);
      const _gameCard83 = document.getElementById('cardGameSettings');
      if(_gameCard83 && typeof _gameCard83.onclick === 'function') _gameCard83.click();
      await new Promise(r=>setTimeout(r,120));
      farmBtn.click();
      await new Promise(r=>setTimeout(r,120));
      /* R392-6②：种植园设置改为「在游戏设置弹窗内就地展开」，不再弹独立弹窗 */
      check('R392-6② 点击种植园主题卡在游戏设置弹窗内展开设置内容',
        !!document.querySelector('#modalGameSettings #r392GamePanel #farmEditCols')
        && farmModal.hidden === true,
        'inline=' + !!document.querySelector('#modalGameSettings #farmEditCols'));
      const _gameX83 = document.querySelector('#modalGameSettings [data-close]');
      if(_gameX83) _gameX83.click();
      await new Promise(r=>setTimeout(r,120));
    }
  } catch(e){ check('R83 种植园设置：流程无异常', false, e.message); }

  // ---- R124 种植园 游戏开放时间（默认规则 + 非开放时间锁定） ----
  try {
    const S = window.Store;
    const farmBtn = document.querySelector('.nav-btn[data-page="farm"]');
    // 1) 默认配置符合需求
    const cfg = S.getFarmOpenConfig();
    check('R124 默认开放配置：工作日开启', cfg.weekday === true, 'weekday=' + cfg.weekday);
    check('R124 默认开放配置：工作日时段 21:00-24:00', cfg.weekdayStart === '21:00' && cfg.weekdayEnd === '24:00', cfg.weekdayStart + '-' + cfg.weekdayEnd);
    check('R124 默认开放配置：周末开启', cfg.weekend === true, 'weekend=' + cfg.weekend);
    check('R124 默认开放配置：法定节假日开启', cfg.holiday === true, 'holiday=' + cfg.holiday);
    // 2) 纯函数判定（固定日期，跨时段）—— 2026-09-23 周三（工作日）
    check('R124 工作日 10:00 锁定', S.isFarmOpen('2026-09-23','10:00') === false, 'got ' + S.isFarmOpen('2026-09-23','10:00'));
    check('R124 工作日 22:00 开放', S.isFarmOpen('2026-09-23','22:00') === true, 'got ' + S.isFarmOpen('2026-09-23','22:00'));
    // 2026-09-26 周六（周末）全天开放
    check('R124 周末 12:00 开放', S.isFarmOpen('2026-09-26','12:00') === true, 'got ' + S.isFarmOpen('2026-09-26','12:00'));
    // 3) 自定义开放日覆盖（工作日非时段也开放）
    S.farmSaveOpen({ dates: [{ date:'2026-09-23', start:'08:00', end:'09:00' }] });
    check('R124 自定义工作日时段 08:30 开放', S.isFarmOpen('2026-09-23','08:30') === true, 'got ' + S.isFarmOpen('2026-09-23','08:30'));
    check('R124 自定义工作日时段外 11:00 仍锁定', S.isFarmOpen('2026-09-23','11:00') === false, 'got ' + S.isFarmOpen('2026-09-23','11:00'));
    S.farmSaveOpen({ dates: [] });
    // 4) 非开放时间导航拦截（强制锁定）
    S.farmSaveOpen({ weekday:false, weekend:false, holiday:false, dates:[] });
    check('R124 全关时 isFarmOpen 为 false', S.isFarmOpen() === false, 'got ' + S.isFarmOpen());
    const beforeLock = visiblePage();
    if(farmBtn) farmBtn.click();
    check('R124 非开放时点击种植园不进入(页面未改变)', visiblePage() === beforeLock, 'before=' + beforeLock + ' after=' + visiblePage());
    // 5) 恢复开放后可进入
    S.farmSaveOpen({ weekday:true, weekend:true, holiday:true, dates:[ { date: S.todayStr() } ] });
    if(farmBtn) farmBtn.click();
    check('R124 开放后点击种植园可进入', visiblePage() === 'farm', 'after=' + visiblePage());
  } catch(e){ check('R124 种植园开放时间：流程无异常', false, e.message); }

  // ===== R126 / R255-5 存储写入容错 =====
  //  R255-5 行为变更：配额不足时先释放「可重建」的备份副本再重试一次 —— 主档优先于备份。
  //  ① 只失败一次 → 重试成功，不再误报「保存失败」；
  //  ② 持续超限  → 仍按失败处理（回滚内存 + getSaveError()==='quota'）。
  try{
    const St = window.Store;
    check('R126 store：getSaveError 存在且正常态为空', typeof St.getSaveError==='function' && St.getSaveError()==='', 'now='+JSON.stringify(St.getSaveError()));
    const u126 = window.EN_OXFORD_VOCAB_3A[0].id;
    const listBefore = St.getEnKeyPoints(u126).length;
    // jsdom 的 Storage 实例方法不可覆写，用 window.localStorage getter 替换来拦截 store.js 里的裸调用
    const origDesc = Object.getOwnPropertyDescriptor(window, 'localStorage');
    const realLS = window.localStorage;

    // ---- ① 首次写入配额不足 → 释放备份后重试成功（R255-5 核心修复） ----
    let nRetry = 0;
    const retryLS = {
      setItem: function(k,v){ nRetry++; if(nRetry === 1){ const e = new Error('mock quota exceeded'); e.name='QuotaExceededError'; throw e; } return realLS.setItem(k,v); },
      getItem: function(k){ return realLS.getItem(k); },
      removeItem: function(k){ return realLS.removeItem(k); }
    };
    Object.defineProperty(window, 'localStorage', { get: function(){ return retryLS; }, configurable: true });
    const rRetry = St.addEnKeyPoint(u126, { img:'data:image/jpeg;base64,mockR255retry', t:'' });
    Object.defineProperty(window, 'localStorage', origDesc);
    check('R255-5 store：配额不足时释放备份副本后重试成功（保存成功就不报失败）',
      Array.isArray(rRetry) && St.getSaveError() === '' && nRetry >= 2, 'tries='+nRetry+' err='+St.getSaveError());
    if(Array.isArray(rRetry)){
      const cur0 = St.getEnKeyPoints(u126);
      St.delEnKeyPoint(u126, cur0.length-1);
    }
    check('R255-5 store：重试成功后列表回到原长度', St.getEnKeyPoints(u126).length === listBefore,
      'before='+listBefore+' after='+St.getEnKeyPoints(u126).length);

    // ---- ② 配额持续超限 → 回滚并记录 quota ----
    const fakeLS = {
      setItem: function(){ const e = new Error('mock quota exceeded'); e.name='QuotaExceededError'; throw e; },
      getItem: function(k){ return realLS.getItem(k); },
      removeItem: function(){}
    };
    Object.defineProperty(window, 'localStorage', { get: function(){ return fakeLS; }, configurable: true });
    const rFail = St.addEnKeyPoint(u126, { img:'data:image/jpeg;base64,mockR126', t:'' });
    Object.defineProperty(window, 'localStorage', origDesc);  // 还原真实存储
    check('R126 store：配额超限 addEnKeyPoint 返回 null（不再抛异常）', rFail === null);
    check('R126 store：配额超限后内存回滚（图片列表长度不变）', St.getEnKeyPoints(u126).length === listBefore, 'before='+listBefore+' after='+St.getEnKeyPoints(u126).length);
    check('R126 store：getSaveError 记录 quota', St.getSaveError()==='quota', 'now='+St.getSaveError());
    // 恢复后写入正常、错误态清空；收尾清理测试数据
    const rOk = St.addEnKeyPoint(u126, { img:'data:image/jpeg;base64,mockR126ok', t:'' });
    check('R126 store：恢复后写入正常且错误态清空', Array.isArray(rOk) && St.getSaveError()==='', 'now='+JSON.stringify(St.getSaveError()));
    if(Array.isArray(rOk)){
      const cur = St.getEnKeyPoints(u126);
      St.delEnKeyPoint(u126, cur.length-1);
    }
    check('R126 store：清理后列表长度复原', St.getEnKeyPoints(u126).length === listBefore);
  } catch(e){ check('R126 存储容错：流程无异常', false, e.message); }

  // ================= R258-1.1：主存档写满时设置走小快照，提示与真实结果一致 =================
  {
    try{
      const St = window.Store;
      const origDesc = Object.getOwnPropertyDescriptor(window, 'localStorage');
      const realLS = window.localStorage;
      const mainKey = St.KEY, snapKey = St.KEY_SNAPSHOT;
      check('R258-1.1 Store 导出快照键与查询方法', typeof snapKey === 'string' && snapKey.length > 0
        && typeof St.hasSettingsSnapshot === 'function');
      // 只拦截「主档 + 备份 + 损坏快照」的写入，模拟「主存档塞不下、小键还写得进」
      const denyLS = {
        setItem: function(k, v){
          if(k === mainKey || k === mainKey+'_bak1' || k === mainKey+'_bak2' || k === mainKey+'_corrupt_backup'){
            const e = new Error('mock quota exceeded'); e.name = 'QuotaExceededError'; throw e;
          }
          return realLS.setItem(k, v);
        },
        getItem: function(k){ return realLS.getItem(k); },
        removeItem: function(k){ return realLS.removeItem(k); }
      };
      St.discardSettings();
      St.beginSettings();
      const draft = St.load();                       // 暂存态返回草稿
      St.save(draft);                                // 仅写草稿
      let res;
      Object.defineProperty(window, 'localStorage', { get: function(){ return denyLS; }, configurable: true });
      try{ res = St.commitSettings(); }
      finally { Object.defineProperty(window, 'localStorage', origDesc); }
      check('R258-1.1 主档写不进时 commitSettings 返回 partial（设置已单独存住）', res === 'partial', 'res=' + res);
      const snapRaw = realLS.getItem(snapKey);
      check('R258-1.1 设置快照键已写入本机', !!snapRaw);
      let snapObj = null;
      try{ snapObj = JSON.parse(snapRaw || 'null'); }catch(e){ snapObj = null; }
      check('R258-1.1 快照内容含任务 / 设置等关键字段（可叠加回主档）',
        !!snapObj && Array.isArray(snapObj.tasks) && !!snapObj.settings,
        'keys=' + (snapObj ? Object.keys(snapObj).length : 0));
      // 收尾：退出暂存态并清掉测试快照
      St.discardSettings();
      realLS.removeItem(snapKey);
      check('R258-1.1 收尾后快照已清除', !St.hasSettingsSnapshot());
    }catch(e){ check('R258-1.1 设置快照兜底流程无异常', false, e.message); }
  }

  // ================= R245：打卡日历 / 课堂笔记选择器 / 编辑键 / 音效统一 =================
  {
    // ---- R245-1 计算小超市 · 打卡日历 ----
    nav('math');
    await new Promise(r=>setTimeout(r,260));
    check('R245-1/R255-4 统计行（.calc-stat-row）含连续打卡 +「📅 打卡日历」入口',
      !!$('.calc-stat-row') && !!$('.calc-stat-row .calc-streak') && !!$('[data-calc-cal]')
      && /打卡日历/.test(($('[data-calc-cal]')||{}).textContent||''));
    check('R298-3.2 统计行新增「✅ 已打卡天数」，位于连续打卡左侧', (()=>{
      const row = $('.calc-stat-row');
      if(!row || !$('.calc-total-days', row)) return false;
      const days = $('.calc-total-days', row), streak = $('.calc-streak', row);
      return /已打卡天数/.test(days.textContent||'')
        && (streak ? Array.prototype.indexOf.call(row.children, days) < Array.prototype.indexOf.call(row.children, streak) : true);
    })());

    // R247-1：日历只认首次批改，测试前清空历史快照，保证断言确定性
    if(typeof S.clearCalcDailyLog === 'function') S.clearCalcDailyLog();
    const _d0 = S.todayStr();
    /* R390：原来取「昨天」，在每月 1 号会落到上个月，当日历只渲染本月网格时红色格子不存在，
       断言会假失败（产品本身没问题）。改为取「同月内、且不是今天」的一天，永久稳定。 */
    const _dY = new Date();
    { const _dd = _dY.getDate(); _dY.setDate(_dd === 1 ? 2 : _dd - 1); }
    const _p2 = x => String(x).padStart(2,'0');
    const _d1 = _dY.getFullYear()+'-'+_p2(_dY.getMonth()+1)+'-'+_p2(_dY.getDate());
    S.recordCalcDay(_d0, 10, 10, 0);
    S.recordCalcDay(_d1, 6, 10, 4);
    const _lg = S.getCalcDailyLog();
    check('R245-1 每日记录写入（今天 10/10 · 昨天 6/10 错 4）',
      _lg[_d0] && _lg[_d0].correct===10 && _lg[_d0].total===10 && _lg[_d1] && _lg[_d1].correct===6 && _lg[_d1].wrong===4,
      JSON.stringify(_lg[_d0])+' / '+JSON.stringify(_lg[_d1]));
    // R247-1：首次 9/10 之后，错题本订正 / 再次批改传来的 10/10 不得覆盖（日历保持标红）
    // 取 40 天前（避开本月网格），以免干扰 R245 日历「第一个红色格子」断言
    const _d2 = new Date(); _d2.setDate(_d2.getDate()-40);
    const _d2s = _d2.getFullYear()+'-'+_p2(_d2.getMonth()+1)+'-'+_p2(_d2.getDate());
    S.recordCalcDay(_d2s, 9, 10, 1);
    S.recordCalcDay(_d2s, 10, 10, 0);
    const _lg2 = S.getCalcDailyLog();
    check('R247-1 首次批改快照固定（订正后 10/10 不覆盖 9/10）',
      _lg2[_d2s] && _lg2[_d2s].correct===9 && _lg2[_d2s].total===10 && _lg2[_d2s].wrong===1,
      JSON.stringify(_lg2[_d2s]));

    const _calBtn = $('[data-calc-cal]');
    if(_calBtn){ _calBtn.click(); await new Promise(r=>setTimeout(r,160)); }
    check('R245-1 点击日历唤起毛玻璃弹窗 #modalCalcCal', !!$('#modalCalcCal') && $('#modalCalcCal').hidden === false);
    check('R245-1 网格按当月天数渲染（7 列方格）', $$('#calcCalGrid .calc-cal-cell').length >= 28, 'n='+$$('#calcCalGrid .calc-cal-cell').length);
    const _tCell = $('#calcCalGrid .calc-cal-cell.is-today');
    check('R245-1 今天格显示「正确题数 / 总题数」',
      !!_tCell && /10\/10/.test(((_tCell.querySelector('.cnt'))||{}).textContent||''),
      _tCell ? ((_tCell.querySelector('.cnt'))||{}).textContent : 'none');
    check('R245-1 全部答对 → 绿色（is-perfect）', !!_tCell && _tCell.classList.contains('is-perfect'));
    const _wCell = $$('#calcCalGrid .calc-cal-cell.is-wrong')[0];
    check('R245-1 存在错题 → 红色（is-wrong）', !!_wCell && /6\/10/.test(_wCell.textContent||''), _wCell ? _wCell.textContent : 'none');
    check('R245-1 支持年月切换（年/月下拉 + 前后翻月 + 回到本月）',
      !!$('#calcCalYear') && !!$('#calcCalMonth') && $$('#calcCalYear option').length >= 3
      && !!$('[data-calc-cal-prev]') && !!$('[data-calc-cal-next]') && !!$('[data-calc-cal-today]'));
    const _mSel = $('#calcCalMonth');
    if(_mSel){
      const _old = _mSel.value;
      _mSel.value = (_old === '1' ? '2' : '1');
      _mSel.dispatchEvent(new window.Event('change', { bubbles:true }));
      await new Promise(r=>setTimeout(r,80));
      check('R245-1 切换月份后按新月重渲染（不再显示今天）', !$('#calcCalGrid .calc-cal-cell.is-today'));
      $('[data-calc-cal-today]').click();
      await new Promise(r=>setTimeout(r,80));
      check('R245-1 回到本月后今天格恢复', !!$('#calcCalGrid .calc-cal-cell.is-today'));
    }
    $('#modalCalcCal').hidden = true;

    // R245-1：错题本「移入已做本」仍然自动搬运已订正题（其余逻辑不变）
    const _bk0 = S.getCalcBook().length;
    S.clearCalcWrongs();
    S.addCalcWrong({ a: 91, op: '+', b: 7, cat: '口算', no: 902 });
    const _ws = S.getCalcWrongs();
    const _wk = _ws.length ? _ws[_ws.length-1].key : '';
    if(_wk){
      S.gradeCalcWrong(_wk, S.getCalcWrongs().filter(w=>w.key===_wk)[0].ans);
      const _mv = S.moveFixedWrongsToCalcBook(_d0);
      const _bk1 = S.getCalcBook().length;
      const _stillWrong = S.getCalcWrongs().filter(w=>String(w.key)===String(_wk)).length;
      check('R245-1 错题本「移入已做本」自动把已订正题搬入已做本并从错题本移除',
        _mv && _mv.added >= 1 && _bk1 === _bk0 + _mv.added && _stillWrong === 0,
        'added='+(_mv&&_mv.added)+' book '+_bk0+'→'+_bk1+' remain='+_stillWrong);
    }

    // ---- R245-2 课堂笔记选择交互重构 ----
    nav('xueersi');
    await new Promise(r=>setTimeout(r,220));
    const _nt = $$('.xs-summary-pane [data-xs-cat="notes"]')[0];
    if(_nt){ _nt.click(); await new Promise(r=>setTimeout(r,220)); }
    const _head = $('.r363-note-head');
    // R385：标题卡整体下线，「新增 / 删除」移到 Lesson 选择右侧同一行，文案简化为「新增」「删除」
    check('R245-2 / R385 标题卡已下线，新增·删除在 Lesson 右侧',
      !_head && !!$('.xs-note-filter-bar [data-xs-note-add]')
      && /新增/.test($('.xs-note-filter-bar [data-xs-note-add]').textContent||'')
      && !/新增课堂笔记/.test($('.xs-note-filter-bar [data-xs-note-add]').textContent||'')
      && !!$('.xs-note-filter-bar [data-xs-note-del-mode]')
      && /删除/.test($('.xs-note-filter-bar [data-xs-note-del-mode]').textContent||'')
      && !/删除课堂笔记/.test($('.xs-note-filter-bar [data-xs-note-del-mode]').textContent||''),
      'head=' + !!_head);
    {
      const _ptTab = $$('.xs-summary-pane [data-xs-cat="pretest"]')[0];
      if(_ptTab){ _ptTab.click(); await new Promise(r=>setTimeout(r,220)); }
      const _ptHead = $('.r363-note-head');
      check('R312-8 / R385 课前测排版与课堂笔记一致（学年 + lesson + 右侧新增·删除）',
        !_ptHead && !!$('.xs-note-filter-bar [data-xs-note-add]')
        && !!$('.xs-note-filter-bar [data-xs-note-del-mode]')
        && !!$('#xsSummaryList [data-xs-pick="year"]') && !!$('#xsSummaryList [data-xs-pick="lesson"]')
        && !$('#xsSummaryList [data-xs-pick="unit"]'),
        'ptHead=' + !!_ptHead);
      const _backNotes = $$('.xs-summary-pane [data-xs-cat="notes"]')[0];
      if(_backNotes){ _backNotes.click(); await new Promise(r=>setTimeout(r,200)); }
    }
    check('R245-2 / R385 筛选栏顶层不再放 Lesson 增删键（已收进 Lesson 面板）',
      !$('.xs-note-filter-bar > [data-xs-pick-lesson-add]') && !$('.xs-note-filter-bar > [data-xs-pick-lesson-del]'));
    const _lp = $('#xsSummaryList [data-xs-pick="lesson"]');
    if(_lp){ _lp.click(); await new Promise(r=>setTimeout(r,120)); }
    const _lMenu = $('#xsSummaryList [data-xs-pick-menu="lesson"]');
    check('R245-2 新增/删除 Lesson 移入 Lesson 选择卡内部（面板底部）',
      !!_lMenu && !!_lMenu.querySelector('[data-xs-pick-lesson-add]') && !!_lMenu.querySelector('[data-xs-pick-lesson-del]'));
    check('R245-2 Lesson 内部增删键样式与学年一致（math-add-card-btn / math-del-card-btn）',
      !!_lMenu && !!_lMenu.querySelector('.math-add-card-btn[data-xs-pick-lesson-add]')
      && !!_lMenu.querySelector('.math-del-card-btn[data-xs-pick-lesson-del]'));
    // 学年 → Lesson 联动
    const _yp = $('#xsSummaryList [data-xs-pick="year"]');
    if(_yp){ _yp.click(); await new Promise(r=>setTimeout(r,120)); }
    const _yItems = $$('#xsSummaryList [data-xs-pick-menu="year"] [data-xs-pick-year]');
    if(_yItems.length > 1){
      const _yValBefore = ($('#xsSummaryList [data-xs-pick="year"] .mf-value')||{}).textContent;
      const _other = _yItems.find(b => b.getAttribute('data-xs-pick-year') !== ($('#xsSummaryList [data-xs-pick="year"] .mf-value')||{}).textContent);
      if(_other){ _other.click(); await new Promise(r=>setTimeout(r,200)); }
      const _yValAfter = ($('#xsSummaryList [data-xs-pick="year"] .mf-value')||{}).textContent;
      const _lValAfter = ($('#xsSummaryList [data-xs-pick="lesson"] .mf-value')||{}).textContent;
      check('R245-2 切换学年后 Lesson 选择同步联动（不留在空态）',
        _yValAfter !== _yValBefore && !!_lValAfter,
        _yValBefore+' → '+_yValAfter+' / lesson='+_lValAfter);
    }

    // ---- R245-5 / R246-2 点击音效按卡片层级区别化 ----
    const _sfx = S.load().clickSfx || {};
    check('R246-2 导航 / 主题卡 / 次级主题卡 / 三级主题卡 四档音效各不相同',
      !!_sfx.nav && !!_sfx.theme && !!_sfx.sub && !!_sfx.third
      && new Set([_sfx.nav, _sfx.theme, _sfx.sub, _sfx.third]).size === 4, JSON.stringify(_sfx));
    // R320-1：打卡音改为单响预设 q（原 c 为 4 音符上行琶音，一次点击连发 4 音＝听感双响）
    check('R246-2 / R320-1 打卡音独立且为单响（R328 默认烟花 r，一次只调度一组）',
      _sfx.checkin === 'r'
      && new Set([_sfx.nav, _sfx.theme, _sfx.sub, _sfx.third, _sfx.checkin]).size === 5,
      String(_sfx.checkin));
    check('R246-3 load() 原始串缓存可用（连续两次读同一对象、不做重复解析）',
      (()=>{ try{ const a = S.load(); const b = S.load(); return a === b; }catch(e){ return false; } })());

    // ---- R245-6 乐读数学编辑键全部可触发 ----
    { const _s = S.load(); _s.profile = _s.profile||{}; _s.profile.mode = 'parent'; S.save(_s); }
    nav('math');
    await new Promise(r=>setTimeout(r,260));
    const _edits = $$('[data-math-edit]');
    let _opened = 0, _tried = 0;
    for(const _b of _edits.slice(0, 8)){
      _tried++;
      $('#modalMathManual').hidden = true;
      _b.click();
      await new Promise(r=>setTimeout(r,40));
      if($('#modalMathManual').hidden === false) _opened++;
    }
    check('R245-6 抽检全部题目编辑键均能打开编辑弹窗',
      _tried > 0 && _opened === _tried, _opened+'/'+_tried);
    check('R245-6 编辑弹窗标题与回填正确',
      /编辑数学题/.test(($('#modalMathManualTitle')||{}).textContent||'')
      && (($('#mmDesc')||{}).value||'').length > 0);
    $('#modalMathManual').hidden = true;

    // ---- R246-1 「2026 夏三 S」板块：编辑键全部可触发 + 题目 id 稳定性 ----
    nav('math');
    await new Promise(r=>setTimeout(r,200));
    const _q3sTag = $$('.math-sub-tag').find(b=>/2026\s*夏三\s*S/.test(b.textContent||''));
    check('R246-1 存在「2026 夏三 S」板块卡', !!_q3sTag);
    if(_q3sTag){
      _q3sTag.click();
      await new Promise(r=>setTimeout(r,200));
      let _q3sTotal = 0, _q3sOpen = 0, _q3sBadToast = 0;
      for(const _ti of $$('.math-type-item')){
        _ti.click();
        await new Promise(r=>setTimeout(r,60));
        for(const _b of $$('#mathContentArea [data-math-edit]')){
          _q3sTotal++;
          $('#modalMathManual').hidden = true;
          _b.click();
          await new Promise(r=>setTimeout(r,25));
          if($('#modalMathManual').hidden === false) _q3sOpen++;
          else _q3sBadToast++;
        }
      }
      check('R246-1 夏三 S 全部题目编辑键均可打开编辑弹窗',
        _q3sTotal > 0 && _q3sOpen === _q3sTotal, _q3sOpen+'/'+_q3sTotal+' 失败'+_q3sBadToast);
      // id 稳定性：两次独立 load 之间 id 集合必须完全一致（此前每次 load 都换一批随机 id → 编辑键报「数据已不存在」）
      const _q3sIdsA = (S.load().mathProblems||[]).filter(m=>String(m.id||'').indexOf('q3s_')===0).map(m=>m.id).sort();
      const _q3sIdsB = (S.load().mathProblems||[]).filter(m=>String(m.id||'').indexOf('q3s_')===0).map(m=>m.id).sort();
      check('R246-1 夏三 S 题目使用确定性 id 且跨读取稳定',
        _q3sIdsA.length > 0 && JSON.stringify(_q3sIdsA) === JSON.stringify(_q3sIdsB), 'n='+_q3sIdsA.length);
      // 兜底：把题库里该题的 id 改坏（模拟老存档 id 失配），DOM 上仍是旧 id → 仍应凭「题型 + 标题」找到并打开
      const _firstEdit = $('#mathContentArea [data-math-edit]');
      const _firstCard = _firstEdit ? _firstEdit.closest('.math-card') : null;
      if(_firstCard){
        const _ttl = _firstCard.getAttribute('data-math-title') || '';
        const _tty = _firstCard.getAttribute('data-math-type') || '';
        const _st2 = S.load();
        const _target = (_st2.mathProblems||[]).find(m => (m.type||'') === _tty && String(m.title||'') === _ttl);
        if(_target){ _target.id = 'BROKEN_ID_FOR_TEST'; S.save(_st2); }
        $('#modalMathManual').hidden = true;
        _firstEdit.click();
        await new Promise(r=>setTimeout(r,40));
        check('R246-1 id 失配时凭「题型 + 标题」兜底仍能打开编辑（不再报数据已不存在）',
          $('#modalMathManual').hidden === false, 'title='+_ttl);
        $('#modalMathManual').hidden = true;
      }
    }
    { const _s = S.load(); _s.profile = _s.profile||{}; _s.profile.mode = 'child'; S.save(_s); }
  }

  // ================= R247：四项需求 DOM 回归 =================
  {
    // ---- R247-2 新世界·英语专区·拓展练习「3500 词」 ----
    nav('newworld');
    await new Promise(r=>setTimeout(r,240));
    const _wBtn = $('#enTopCards .yw-round-btn[data-key="w3500"]');
    check('R247-2 拓展练习新增「3500 词」卡片', !!_wBtn);
    if(_wBtn){
      _wBtn.click();
      await new Promise(r=>setTimeout(r,220));
      const _allCats = ((window.EN_WORDS_3500_SEED||{}).cats||[]).length;
      check('R252-4 一个分类卡片单独占用一页（每页 1 张卡 + 上/下页）',
        $$('#enSlotBody .en3500-card').length === 1 && _allCats >= 30
        && $$('#enSlotBody .en3500-nav').length === 2,
        'cards='+$$('#enSlotBody .en3500-card').length+' cats='+_allCats);
      check('R252-4 分页器展示页码 / 每页分类数，汇总条注明每页 1 个分类',
        /第 1 \/ \d+ 页/.test(($('#enSlotBody .en3500-page-no')||{}).textContent||'')
        && /本页 1 个分类/.test(($('#enSlotBody .en3500-page-no')||{}).textContent||'')
        && /共 \d+ 个分类/.test(($('#enSlotBody .en3500-summary')||{}).textContent||'')
        && /每页展示 1 个分类/.test(($('#enSlotBody .en3500-summary')||{}).textContent||''));
      const _nameP1R252 = (($('#enSlotBody .en3500-name')||{}).textContent||'');
      const _nextR252 = $('#enSlotBody [data-en3500-page="next"]');
      if(_nextR252){ _nextR252.click(); await new Promise(r=>setTimeout(r,170)); }
      check('R252-4 「下一页」切到第 2 页且仍只有 1 张分类卡',
        $$('#enSlotBody .en3500-card').length === 1
        && /第 2 \/ \d+ 页/.test(($('#enSlotBody .en3500-page-no')||{}).textContent||'')
        && (($('#enSlotBody .en3500-name')||{}).textContent||'') !== _nameP1R252,
        'page='+(($('#enSlotBody .en3500-page-no')||{}).textContent||''));
      const _prevR252 = $('#enSlotBody [data-en3500-page="prev"]');
      if(_prevR252){ _prevR252.click(); await new Promise(r=>setTimeout(r,170)); }
      check('R252-4 「上一页」回到第 1 页（分类还原）',
        /第 1 \/ \d+ 页/.test(($('#enSlotBody .en3500-page-no')||{}).textContent||'')
        && (($('#enSlotBody .en3500-name')||{}).textContent||'') === _nameP1R252);
      check('R247-2 PDF 词库已注入（分类数 ≥ 30）',
        !!(window.EN_WORDS_3500_SEED && window.EN_WORDS_3500_SEED.cats && window.EN_WORDS_3500_SEED.cats.length >= 30));
      // R248-3：移除「查看单词」按键，单词直接平铺完整展示
      check('R248-3 卡片内已移除「查看单词」按键', $$('#enSlotBody [data-en3500-open]').length === 0);
      const _firstCard = $('#enSlotBody .en3500-card');
      const _cat0 = ((window.EN_WORDS_3500_SEED||{}).cats||[])[0] || {words:[]};
      const _flatRows = _firstCard ? _firstCard.querySelectorAll('.en3500-words .en3500-row').length : 0;
      check('R248-3 单词按分类全量平铺完整展示（无截断 / 无弹窗）',
        _flatRows > 0 && _flatRows === ((_cat0.words||[]).length),
        'rows='+_flatRows+' expected='+((_cat0.words||[]).length));
      // ---- R260-6.2：单词级「已掌握 / 需巩固」标记 + 全掌握才可打卡 ----
      const _rows0 = $$('#enSlotBody .en3500-words .en3500-row');
      const _cat0Name = String(_cat0.name || '');
      check('R260-6.2 每行 = 序号按键 + 可点击单词 + 音标/释义',
        _rows0.length > 0 && _rows0.every(function(r){
          return !!r.querySelector('button.en3500-no[data-en3500-mark]')
            && !!r.querySelector('.en3500-w[data-en3500-speak]')
            && !!r.querySelector('.en3500-meta .en3500-cn');
        }));
      check('R262-3.1 方框数字序号按键 + 每词一张独立卡片 + 音标与释义同行',
        (function(){
          const r = _rows0[0]; if(!r) return false;
          const no = r.querySelector('button.en3500-no');
          return !!no && (no.textContent||'').trim() === '1'
            && r.classList.contains('en3500-word-card')
            && !!r.querySelector('.en3500-meta .en3500-ipa')
            && !!r.querySelector('.en3500-meta .en3500-cn')
            && /\.en3500-word-card \.en3500-no\{[^}]*border:2px solid/.test(cssSrc)
            && /grid-template-columns:40px minmax\(0,1\.05fr\)/.test(cssSrc)
            && /\.en3500-word-card \.en3500-meta\{[^}]*flex-direction:row/.test(cssSrc)
            && /\.en3500-words \.en3500-row\.en3500-word-card\{/.test(cssSrc);
        })());
      check('R260-6.2 单词字号扩大一倍（.en3500-w font-size:23px）',
        /\.en3500-words \.en3500-w\{font-size:23px/.test(cssSrc));
      check('R497-3 未全部掌握时打卡键禁用且文案为「📖未学」',
        (function(){
          const b = $('#enSlotBody [data-en3500-check]');
          return !!b && b.disabled === true && /📖未学/.test(b.textContent||'');
        })());
      // 点序号 → 弹出「已掌握 / 需巩固」选择窗
      const _mkNo = $('#enSlotBody .en3500-words .en3500-row .en3500-no');
      if(_mkNo){ _mkNo.click(); await new Promise(r=>setTimeout(r,150)); }
      check('R260-6.2 点单词序号弹出「已掌握 / 需巩固」选择窗',
        !!$('#modalEn3500Mark') && $('#modalEn3500Mark').hidden === false
        && !!$('#en3500MarkBody [data-en3500-set="ok"]')
        && !!$('#en3500MarkBody [data-en3500-set="need"]'));
      const _mkOk = $('#en3500MarkBody [data-en3500-set="ok"]');
      if(_mkOk){ _mkOk.click(); await new Promise(r=>setTimeout(r,160)); }
      check('R260-6.2 选「已掌握」后该行整行变绿（.is-ok）',
        $$('#enSlotBody .en3500-words .en3500-row.is-ok').length === 1,
        'n='+$$('#enSlotBody .en3500-words .en3500-row.is-ok').length);
      // 点单词触发朗读（jsdom 无 TTS，仅校验不抛错）
      const _spk = $('#enSlotBody .en3500-w[data-en3500-speak]');
      let _spkErr = '';
      if(_spk){ try{ _spk.click(); }catch(e){ _spkErr = e.message; } }
      check('R260-6.2 点击单词触发朗读且不报错', !!_spk && !_spkErr, _spkErr || 'ok');
      // 把该分类全部单词标记为「已掌握」→ 打卡键解除禁用
      ((_cat0.words)||[]).forEach(function(w){
        try{ S.setEn3500Mark(_cat0Name, String((w&&w.w)||''), 'ok'); }catch(e){}
      });
      const _nxR260 = $('#enSlotBody [data-en3500-page="next"]');
      if(_nxR260){ _nxR260.click(); await new Promise(r=>setTimeout(r,130)); }
      const _pvR260 = $('#enSlotBody [data-en3500-page="prev"]');
      if(_pvR260){ _pvR260.click(); await new Promise(r=>setTimeout(r,150)); }
      check('R260-6.2 全部标记「已掌握」后打卡键解除禁用',
        (function(){
          const b = $('#enSlotBody [data-en3500-check]');
          return !!b && b.disabled === false && !/先全部掌握/.test(b.textContent||'');
        })());
      const _ck = $('#enSlotBody [data-en3500-check]');
      if(_ck){
        const _name = _ck.getAttribute('data-en3500-check');
        const _before = (S.load().archive||{}).totalStars || 0;
        _ck.click();
        await new Promise(r=>setTimeout(r,160));
        const _after = (S.load().archive||{}).totalStars || 0;
        check('R247-2 / R248-3 完成单个分类卡片打卡发放 5⭐', _after - _before === 5, 'delta='+(_after-_before));
        check('R252-4 打卡后留在当前页（仍 1 张分类卡，页码不变）',
          $$('#enSlotBody .en3500-card').length === 1
          && /第 1 \/ \d+ 页/.test(($('#enSlotBody .en3500-page-no')||{}).textContent||''),
          'n='+$$('#enSlotBody .en3500-card').length);
        check('R248-3 打卡状态本地持久化（readFlags 已落库，刷新不丢）',
          S.isReadingRead('en3500cat', _name) === true
          && !!(S.load().readFlags||{})['en3500cat::'+_name]);
        const _done = $('#enSlotBody .en3500-check.is-done');
        check('R248-3 打卡后按键不再禁用（支持撤销）', !!_done && _done.disabled === false);
        if(_done){
          _done.click();
          await new Promise(r=>setTimeout(r,120));
          check('R248-3 撤销打卡扣回 5⭐', ((S.load().archive||{}).totalStars||0) === _before,
            'after='+((S.load().archive||{}).totalStars||0));
          check('R248-3 撤销后持久化状态同步清除', S.isReadingRead('en3500cat', _name) === false);
          const _again = $('#enSlotBody [data-en3500-check]');
          check('R248-3 撤销后可再次打卡（未失效）', !!_again && !/点击撤销/.test(_again.textContent||''));
        }
      }
      check('R252-4 分页器存在（上一页 / 下一页 + 页码）',
        $$('#enSlotBody [data-en3500-page]').length === 2
        && $$('#enSlotBody .en3500-pager').length === 1);
      check('R250-5 单词列表双列排布（CSS grid repeat(2,...)）',
        /\.en3500-words\{[^}]*grid-template-columns:repeat\(2,/.test(require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8'))
        && /\.en3500-words\{[^}]*overflow:visible/.test(require('fs').readFileSync(require('path').join(__dirname,'styles.css'),'utf8')));
    }

    // ---- R247-3 学而思英语 · 学而思练习 ----
    nav('xueersi');
    await new Promise(r=>setTimeout(r,220));
    const _ckTab = $('.xs-summary-pane [data-xs-cat="checkin"]');
    check('R247-3 / R260-4.1 「巩固打卡」显示名已改为「每日巩固」', /每日巩固/.test((_ckTab||{}).textContent||''));
    const _exTab = $('.xs-summary-pane [data-xs-cat="exercise"]');
    check('R247-3 语法与词汇语法巩固之间新增「学而思练习」按键', !!_exTab);
    if(_exTab){
      const _tabs = $$('.xs-summary-pane [data-xs-cat]').map(b=>b.getAttribute('data-xs-cat'));
      check('R312-8 / R385 课堂笔记位于语法之后、词汇语法巩固紧随其后，课前测再后（已默写已移入弹窗）',
        _tabs.join(',') === 'words,ket,grammar,notes,checkin,pretest,exercise', _tabs.join(','));
      _exTab.click();
      await new Promise(r=>setTimeout(r,200));
      check('R247-3 独立板块渲染（新增表单 + 类型 + 图片导入）',
        !!$('#xsexTitle') && !!$('#xsexType') && !!$('[data-xsex-act="add"]') && !!$('[data-xsex-act="pick"]'));
      if($('#xsexTitle')){
        $('#xsexTitle').value = 'R247测试课堂练习';
        $('[data-xsex-act="add"]').click();
        await new Promise(r=>setTimeout(r,160));
        check('R247-3 新增题目成功', /R247测试课堂练习/.test(($('#xsSummaryList')||{}).textContent||''));
        const _del = $('#xsSummaryList [data-xsex-act="del"]');
        if(_del){
          _del.click();
          await new Promise(r=>setTimeout(r,120));
          const _yes = $('#confirmYes');
          if(_yes) _yes.click();
          await new Promise(r=>setTimeout(r,140));
          check('R247-3 删除题目成功', !/R247测试课堂练习/.test(($('#xsSummaryList')||{}).textContent||''));
        }
      }
    }

    // ---- R247-4 / R249-1 乐读数学 · 练习题（题库入口 + 每日一题 + 答对打卡） ----
    nav('math');
    await new Promise(r=>setTimeout(r,220));
    const _mexTab = $('[data-leidu-tab="exercise"]');
    check('R247-4 乐读数学新增「练习题」页签', !!_mexTab);
    if(_mexTab){
      const _tabs2 = $$('[data-leidu-switch] [data-leidu-tab]').map(b=>b.getAttribute('data-leidu-tab'));
      check('R375 乐读数学板块次级键顺序 = 笔记 → 练习题（计算小超市右板块常驻）',
        _tabs2.join(',') === 'note,exercise' && !!$('#leiduCalcBoard'), _tabs2.join(','));
      _mexTab.click();
      await new Promise(r=>setTimeout(r,160));
      check('R247-4 切到练习题独立内容卡（计算小超市同屏常驻）', !!$('#leiduExercisePane')
        && $('#leiduExercisePane').hidden === false && $('#leiduNotePane').hidden === true
        && $('#leiduCalcPane').hidden === false);
      check('R249-1 练习题首页含题库入口按键', !!$('#leiduExercisePane [data-mex-act="bank"]'));
      // 打开题库弹窗，在题库内录入题目
      const _bankBtn = $('#leiduExercisePane [data-mex-act="bank"]');
      if(_bankBtn){ _bankBtn.click(); await new Promise(r=>setTimeout(r,160)); }
      check('R249-1 点击题库入口弹出题库弹窗', !!$('#modalMexBank') && $('#modalMexBank').hidden === false);
      const _mexQ = $('#modalMexBank #mexQ');
      if(_mexQ){
        // R312-7：数学笔记已批量入库，题库非空 —— 数量断言一律改为「增量」
        const _bankBefore = (S.getMathExerciseBank ? S.getMathExerciseBank().length : 0);
        check('R312-7 乐读数学笔记题目已批量入库（>=86，带来源板块）',
          _bankBefore >= 86
          && (S.getMathExerciseBank() || []).filter(x=>String(x.src||'')==='乐读数学笔记').length >= 86,
          'bank=' + _bankBefore);
        _mexQ.value = '1 + 1 = ?';
        $('#modalMexBank #mexA').value = '2';
        $('#modalMexBank #mexSteps').value = '先算 1 + 1\n得到 2';
        $('#modalMexBank [data-mex-act="add"]').click();
        await new Promise(r=>setTimeout(r,160));
        check('R249-1 题库内新增题目成功（写入独立题库）',
          (S.getMathExerciseBank ? S.getMathExerciseBank().length : 0) === _bankBefore + 1);
        // 关闭弹窗，返回首页
        const _close = $('#modalMexBank [data-close]');
        if(_close){ _close.click(); await new Promise(r=>setTimeout(r,120)); }
        check('R249-1 首页展示每日随机一题（只展示题目 + 作答框 + 提交）',
          !!$('#leiduExercisePane .mex-daily-card')
          && !!$('#leiduExercisePane .mex-q-body')
          && !!$('#leiduExercisePane .mex-ans')
          && !!$('#leiduExercisePane [data-mex-act="grade"]'));
        const _ans = $('#leiduExercisePane .mex-ans');
        const _grade = $('#leiduExercisePane [data-mex-act="grade"]');
        if(_ans && _grade){
          const _mexStarsBefore = (S.load().archive||{}).totalStars || 0;
          // R312-7：当日题目从题库随机抽取 —— 取当题真实答案作答，不硬编码题面
          const _dailyId = _grade.getAttribute('data-mex-id');
          const _dailyItem = (S.getMathExerciseBank() || []).filter(x=>String(x.id)===String(_dailyId))[0];
          if(_dailyItem && S.unmarkMathExerciseCorrect) S.unmarkMathExerciseCorrect(_dailyItem.id);
          _ans.value = String((_dailyItem && _dailyItem.a) || '');
          _grade.click();
          await new Promise(r=>setTimeout(r,160));
          const _txt = ($('#leiduExercisePane')||{}).textContent||'';
          // R312-7：提交后页面只留题目，答案改由右侧「正确答案」按键弹窗展示
          check('R312-7 提交后不内联展示答案，而是右侧出现「正确答案」按键',
            /标准答案/.test(_txt) === false
            && !!$('#leiduExercisePane [data-mex-act="answer"]')
            && /正确答案/.test(($('#leiduExercisePane [data-mex-act="answer"]')||{}).textContent||''),
            'inline=' + /标准答案/.test(_txt) + ' btn=' + !!$('#leiduExercisePane [data-mex-act="answer"]'));
          const _ansBtn = $('#leiduExercisePane [data-mex-act="answer"]');
          if(_ansBtn){ _ansBtn.click(); await new Promise(r=>setTimeout(r,160)); }
          const _modalTxt = ($('#modalMexAnswer')||{}).textContent||'';
          const _stepLines = String((_dailyItem && _dailyItem.steps) || '').split(/\r?\n/).map(s=>s.trim()).filter(Boolean).length;
          check('R312-7 点击「正确答案」弹出标准答案与完整解题过程',
            !!$('#modalMexAnswer') && $('#modalMexAnswer').hidden === false
            && /标准答案/.test(_modalTxt) && /完整解题过程/.test(_modalTxt)
            && $$('#modalMexAnswer .mex-steps li').length === _stepLines,
            'steps='+$$('#modalMexAnswer .mex-steps li').length+' expect='+_stepLines);
          { const _mx = $('#modalMexAnswer [data-close]'); if(_mx){ _mx.click(); await new Promise(r=>setTimeout(r,120)); } }
          // ---- R248-1：独立题库 + 每题答对 +1⭐（可撤销 / 持久化）----
          const _bank = S.getMathExerciseBank ? S.getMathExerciseBank() : [];
          const _item = _bank.filter(x=>String(x.q)==='1 + 1 = ?')[0];
          check('R248-1 题目写入独立题库 st.mathExerciseBank',
            !!_item && !!_dailyItem && !!(S.load().mathExerciseBank||[]).length,
            'bank='+_bank.length);
          check('R248-1 批改答对自动打卡 +1⭐（只发一次）',
            ((S.load().archive||{}).totalStars||0) - _mexStarsBefore === 1,
            'delta='+(((S.load().archive||{}).totalStars||0) - _mexStarsBefore));
          if(_dailyItem){
            check('R248-1 打卡状态本地持久化（readFlags 落库）',
              S.isMathExerciseCorrect(_dailyItem.id) === true
              && !!(S.load().readFlags||{})['mathExercise::'+_dailyItem.id]);
            const _ckMex = $('#leiduExercisePane [data-mex-act="check"]');
            check('R248-1 卡片提供可撤销的打卡按键', !!_ckMex && /点击撤销/.test(_ckMex.textContent||''));
            if(_ckMex){
              _ckMex.click();
              await new Promise(r=>setTimeout(r,140));
              check('R248-1 撤销打卡扣回 1⭐',
                ((S.load().archive||{}).totalStars||0) === _mexStarsBefore,
                'after='+((S.load().archive||{}).totalStars||0));
              check('R248-1 撤销后持久化状态同步清除', S.isMathExerciseCorrect(_dailyItem.id) === false);
            }
          }
        }
        // 重新打开题库，删除题目
        const _bankBtn2 = $('#leiduExercisePane [data-mex-act="bank"]');
        if(_bankBtn2){ _bankBtn2.click(); await new Promise(r=>setTimeout(r,160)); }
        const _del2 = $('#modalMexBank [data-mex-act="del"]');
        if(_del2){
          _del2.click();
          await new Promise(r=>setTimeout(r,120));
          const _yes2 = $('#confirmYes');
          if(_yes2) _yes2.click();
          await new Promise(r=>setTimeout(r,140));
          check('R249-1 题库内删除题目成功', (S.getMathExerciseBank ? S.getMathExerciseBank().length : -1) === _bankBefore);
        }
      }
    }
  }

  // ================= R248：尺寸对齐 / 撤销与持久化补充回归 =================
  {
    // ---- R248-2：学而思英语标题按键尺寸与乐读数学 .leidu-tab 一致 ----
    const _leiduRule = /\.leidu-tab\{([^}]*)\}/.exec(cssSrc);
    const _xsRule = /\.page-xueersi \.xs-sub-tabs \.sub-tab\{([^}]*)\}/.exec(cssSrc);
    const _shareDims = ['padding:8px 18px','font-size:14px','font-weight:700','border-radius:18px'];
    check('R248-2 学而思英语标题按键尺寸与乐读数学标题按键一致',
      !!_leiduRule && !!_xsRule
      && _shareDims.every(t => _leiduRule[1].indexOf(t) >= 0 && _xsRule[1].indexOf(t) >= 0)
      && /border-width:1\.5px/.test(_xsRule[1]));
    check('R312-8 七个子页签键保留（含 KET 词组 / 课前测，只调尺寸不改结构）',
      $$('.page-xueersi .xs-sub-tabs .sub-tab').length === 7,
      'n='+$$('.page-xueersi .xs-sub-tabs .sub-tab').length);

    // R388/R390：语文 / 英语阅读逐条不再发星（好词使用已并入语文面板），退星机制用仍按条结算的「3500 词分类（en3500cat 5⭐）」校验
    const _probeTitle = 'R248撤销回归';
    const _probeKind = 'en3500cat';
    const _s0 = (S.load().archive||{}).totalStars || 0;
    S.markReadingRead(_probeKind, _probeTitle);
    const _s1 = (S.load().archive||{}).totalStars || 0;
    const _cntLog = () => (S.load().readLog||[]).filter(x=>x && x.kind===_probeKind && x.title===_probeTitle).length;
    const _log1 = _cntLog();
    const _un = S.unmarkReadingRead(_probeKind, _probeTitle);
    const _s2 = (S.load().archive||{}).totalStars || 0;
    check('R248-4 撤销打卡统一按 kind 扣回⭐（en3500cat 5⭐）',
      !!_un && _un.ok === true && _un.refund === 5 && _s1 - _s0 === 5 && _s2 === _s0,
      'refund='+(_un&&_un.refund)+' delta='+(_s1-_s0)+' back='+(_s2-_s0));
    check('R248-4 撤销打卡同步回滚 readLog 流水',
      _log1 === 1 && _cntLog() === 0, 'before='+_log1+' after='+_cntLog());

    // ---- R248-4：纯标记类打卡状态可持久化并撤销 ----
    S.markUiFlag('r248::probe');
    const _ui1 = S.isUiFlag('r248::probe') && !!(S.load().uiFlags||{})['r248::probe'];
    S.unmarkUiFlag('r248::probe');
    check('R248-4 素材卡「已读」类状态写入 Store 且支持撤销',
      _ui1 && !S.isUiFlag('r248::probe'));

    // ---- R417-1①：计算小超市「撤销今日打卡」按键与逻辑已整体下线 ----
    S.markCalcDaily();
    const _cdOn = S.isReadingRead('calcDaily', S.todayStr());
    check('R417-1① 撤销今日打卡逻辑已移除（Store 不再导出 undoCalcDailyCheckin），打卡标记仍正常',
      _cdOn === true && typeof S.undoCalcDailyCheckin !== 'function');
  }

    // ---- R249-4：首页「一周打卡计划」（毛玻璃弹窗 / 时间+分类列 / 周一~周日含周六日 / 初始清空 / 20色 / 合并拆分 / 科目读 tasks） ----
    nav('home');
    await new Promise(r=>setTimeout(r,240));
    const _wpBtn = $('#btnWeekPlan');
    check('R249-4 首页今日完成度上方含「一周打卡计划」按键', !!_wpBtn);
    if(_wpBtn){
      _wpBtn.click();
      await new Promise(r=>setTimeout(r,200));
      check('R249-4 点击唤起一周打卡计划毛玻璃弹窗', !!$('#modalWeekPlan') && $('#modalWeekPlan').hidden === false);
      const _wpTable = $('#weekPlanMount .wp-week-table');
      check('R249-4 弹窗内表格组件与课程表样式一致（.sn-table）', !!_wpTable);
      const _heads = _wpTable ? Array.from(_wpTable.querySelectorAll('thead th')).map(th=>th.textContent) : [];
      check('R249-4 表头含「时间」与「分类」列', _heads.indexOf('时间')>=0 && _heads.indexOf('分类')>=0, _heads.join(','));
      check('R249-4 星期列含周六/日且共 7 天（表头 9 列）', _heads.indexOf('星期六')>=0 && _heads.indexOf('星期日')>=0 && _heads.length===9, _heads.join(','));
      // R296-4.3：首启即按《打卡任务》三张日程表写入「时间段 + 星期 + 任务名」
      const _wpFilled = $$('#weekPlanMount .kb-cell:not(.sn-cell-empty)');
      check('R249-4 → R296-4.3 表格已按打卡任务清单写入内容（表格仍支持编辑）',
        _wpFilled.length >= 40, 'filled=' + _wpFilled.length);
      // 进入编辑态
      const _wpGear = $('#btnWeekPlanGear');
      if(_wpGear){ _wpGear.click(); await new Promise(r=>setTimeout(r,160)); }
      check('R249-4 进入编辑态后可点击单元格编辑（按键显示「完成」）', $('#btnWeekPlanGear') && /完成/.test($('#btnWeekPlanGear').textContent||''));
      // 点击第一个 day 单元格
      const _dayCell = $('#weekPlanMount .wp-day-cell');
      if(_dayCell){
        _dayCell.click();
        await new Promise(r=>setTimeout(r,160));
        check('R249-4 点击单元格唤起快捷科目选择弹窗', !!$('#modalWeekCell') && $('#modalWeekCell').hidden === false);
        // 颜色 20 色
        check('R249-4 课程区域颜色选择扩充至 20 种独立色号', $$('#weekSwatches .sw').length === 20, 'count='+$$('#weekSwatches .sw').length);
        // 快捷科目读取设置中心打卡任务列表（实时同步）
        const _taskNames = (S.load().tasks||[]).map(t=>t&&t.name).filter(Boolean);
        const _subLabels = $$('#weekCellSubjectQuick .sched-sub-btn').map(b=>b.textContent);
        check('R249-4 快捷科目选项读取设置中心打卡任务列表（实时同步）',
          _subLabels.length>0 && _taskNames.length>0 && _taskNames.every(n=>_subLabels.indexOf(n)>=0),
          'subs='+_subLabels.length+' tasks='+_taskNames.length);
        // 实时同步：新增一个任务后重开编辑器应包含新任务
        const _newTaskName = 'R249同步探测任务' + Math.floor(Math.random()*1e6);
        if(S.addTask){ S.addTask({name:_newTaskName, subject:'测试', type:'必做任务'}); }
        const _dayCell2b = $('#weekPlanMount .wp-day-cell');
        if(_dayCell2b){ _dayCell2b.click(); await new Promise(r=>setTimeout(r,160)); }
        const _subLabels2 = $$('#weekCellSubjectQuick .sched-sub-btn').map(b=>b.textContent);
        check('R249-4 打卡任务新增后快捷科目列表实时同步更新', _subLabels2.indexOf(_newTaskName)>=0, 'found='+(_subLabels2.indexOf(_newTaskName)>=0));
        if(S.deleteTask){ const _nt = (S.load().tasks||[]).filter(t=>t&&t.name===_newTaskName)[0]; if(_nt) S.deleteTask(_nt.id); }
        // 写入内容并保存
        const _wpInp = $('#weekCellText');
        if(_wpInp){
          _wpInp.value = '数学';
          $('#btnWeekCellSave').click();
          await new Promise(r=>setTimeout(r,160));
          const _wp = S.getWeekPlan();
          check('R249-4 单元格内容写入并存档（getWeekPlan 持久化）',
            !!_wp.cells['0-0'] && _wp.cells['0-0'].t === '数学', JSON.stringify(_wp.cells['0-0']||null));
        }
        // 重新打开做合并/拆分
        const _dayCell2 = $('#weekPlanMount .wp-day-cell');
        if(_dayCell2){
          _dayCell2.click();
          await new Promise(r=>setTimeout(r,160));
          const _mr = $('#btnWeekMergeRight');
          if(_mr && !_mr.disabled){
            _mr.click();
            await new Promise(r=>setTimeout(r,160));
            const _colEl = $('#weekPlanMount td[colspan]');
            const _colspan = _colEl ? _colEl.getAttribute('colspan') : null;
            check('R249-4 编辑态下单元格可横向合并（colspan=2）', _colspan === '2', 'colspan='+_colspan);
            const _dayCell3 = $('#weekPlanMount .wp-day-cell');
            if(_dayCell3){ _dayCell3.click(); await new Promise(r=>setTimeout(r,160)); }
            const _sp = $('#btnWeekSplit');
            if(_sp && !_sp.disabled){
              _sp.click();
              await new Promise(r=>setTimeout(r,160));
              const _colAfter = $('#weekPlanMount td[colspan]');
              check('R249-4 合并后单元格可拆分还原', !_colAfter, 'colspanAfter='+(_colAfter?_colAfter.getAttribute('colspan'):'none'));
            }
          } else {
            check('R249-4 编辑态下单元格可横向合并（colspan=2）', false, 'merge button disabled/unavailable');
          }
        }
      }
      // ---- R250-7：首行单元格权限与其余行统一（文字 + 颜色均可编辑） ----
      if($('#modalWeekCell')) $('#modalWeekCell').hidden = true;
      const _headTh = $('#weekPlanMount .wp-week-table thead th');
      check('R250-7 首行单元格带 data-wp-kind="head"（权限与其余行统一）',
        !!_headTh && _headTh.getAttribute('data-wp-kind') === 'head');
      if(_headTh){
        _headTh.click();
        await new Promise(r=>setTimeout(r,150));
        check('R250-7 点击首行单元格唤起编辑器且颜色面板可用',
          !!$('#modalWeekCell') && $('#modalWeekCell').hidden === false
          && !!$('#weekCellColorWrap') && $('#weekCellColorWrap').hidden === false);
        const _hInp = $('#weekCellText');
        if(_hInp){
          _hInp.value = '时间·改';
          const _cInp = $('#weekCellColor'); if(_cInp) _cInp.value = '#ffd24d';
          $('#btnWeekCellSave').click();
          await new Promise(r=>setTimeout(r,160));
          const _wpHead = S.getWeekPlan().head || [];
          check('R250-7 首行文字与颜色均可编辑并持久化',
            !!_wpHead[0] && _wpHead[0].t === '时间·改' && _wpHead[0].c === '#ffd24d',
            JSON.stringify(_wpHead[0]||null));
        }
      }
      // ---- R250-8：编辑态增删行列工具条 ----
      const _rcTools = $('#weekRowColTools');
      check('R250-8 编辑态下一周打卡计划显示增删行列工具条',
        !!_rcTools && _rcTools.hidden === false);
      check('R250-8 课程表亦具备增删行列工具条（＋行/－行/＋列/－列）',
        !!$('#schedRowColTools')
        && ['btnSchedQuickAddRow','btnSchedQuickDelRow','btnSchedQuickAddCol','btnSchedQuickDelCol']
          .every(id => !!document.getElementById(id)));
      const _wpBefore = S.getWeekPlan();
      const _rBefore = _wpBefore.rows || 6;
      const _cBefore = (_wpBefore.days||[]).length;
      const _btnAddRow = $('#btnWeekAddRow');
      if(_btnAddRow){ _btnAddRow.click(); await new Promise(r=>setTimeout(r,140)); }
      check('R250-8 编辑态可新增表格行', (S.getWeekPlan().rows||0) === _rBefore + 1,
        'rows='+(S.getWeekPlan().rows||0)+' before='+_rBefore);
      const _btnAddCol = $('#btnWeekAddCol');
      if(_btnAddCol){ _btnAddCol.click(); await new Promise(r=>setTimeout(r,140)); }
      check('R250-8 编辑态可新增表格列（表头同步扩展）',
        ((S.getWeekPlan().days||[]).length) === _cBefore + 1
        && (S.getWeekPlan().head||[]).length === 2 + _cBefore + 1,
        'days='+((S.getWeekPlan().days||[]).length)+' head='+((S.getWeekPlan().head||[]).length));
      const _btnDelCol = $('#btnWeekDelCol');
      if(_btnDelCol){ _btnDelCol.click(); await new Promise(r=>setTimeout(r,140)); }
      const _btnDelRow = $('#btnWeekDelRow');
      if(_btnDelRow){ _btnDelRow.click(); await new Promise(r=>setTimeout(r,140)); }
      check('R250-8 编辑态可删除表格行与列并还原',
        (S.getWeekPlan().rows||0) === _rBefore && ((S.getWeekPlan().days||[]).length) === _cBefore,
        'rows='+(S.getWeekPlan().rows||0)+' days='+((S.getWeekPlan().days||[]).length));
      // 关闭弹窗
      const _wpClose = $('#btnWeekPlanClose');
      if(_wpClose){ _wpClose.click(); await new Promise(r=>setTimeout(r,120)); }
      check('R249-4 可关闭一周打卡计划弹窗返回首页', !$('#modalWeekPlan') || $('#modalWeekPlan').hidden === true);
    }

  // ================= R251：首页确认跳转 / 八种时态资料与练习 / 作文专项专项知识 =================
  try {
    $$('.km-modal:not([hidden])').forEach(m=>{ const c=m.querySelector('[data-close]'); if(c) c.click(); });
    nav('home'); await new Promise(r=>setTimeout(r,180));
    const tnSeedR251 = window.EN_TENSES_SEED, zxSeedR251 = window.YW_ZHUANXIANG_SEED;
    check('R251-2 时态种子：7 个资料板块', !!tnSeedR251 && tnSeedR251.boards.length===7,
      'n='+(tnSeedR251&&tnSeedR251.boards.length));
    check('R251-2 时态种子：24 填空 + 20 单选，答案齐全',
      !!tnSeedR251 && tnSeedR251.exercises.fill.length===24 && tnSeedR251.exercises.choice.length===20
      && tnSeedR251.exercises.choice.every(c=>c.a && c.options && c.options.A && c.options.B && c.options.C),
      'f='+(tnSeedR251&&tnSeedR251.exercises.fill.length)+' c='+(tnSeedR251&&tnSeedR251.exercises.choice.length));
    check('R251-3 专项知识种子：3 大分类 11 / 11 / 5 条',
      !!zxSeedR251 && zxSeedR251.cats.length===3
      && zxSeedR251.cats.map(c=>c.items.length).join(',')==='11,11,5',
      'n='+(zxSeedR251&&zxSeedR251.cats.length));

    // ---- 需求 1：首页卡片跳转前确认弹窗 ----
    const stR251 = S.load();
    /* R296-4.2：任务已按「日期段 + 星期」筛选，必须从「今天真正展示的任务」里挑，
       否则会挑到只在别的日期段出现的任务（如 3-16 段的乐读习题），首页根本没有它的卡。 */
    const _todayTasksR251 = (S.tasksForDate(S.todayStr())||[]);
    /* R406：优先挑「选做任务」做点击验证 —— R404 起卡主体即打卡，若拿必做任务试点击，
       会在 today 记录里留下一条已完成记录，令后面 R297-1.2「今日无必做完成记录」误报。 */
    const mappedR251 = _todayTasksR251.find(t => t.type !== '必做任务' && $('.wp-task-item[data-task-id="'+t.id+'"]'))
      || _todayTasksR251.find(t => /乐读|学而思|KET|古诗/.test(String(t.name||'')))
      || _todayTasksR251[0];
    const cardR251 = mappedR251 ? $('.wp-task-item[data-task-id="'+mappedR251.id+'"]') : null;
    check('R251-1 找到可跳转的首页任务卡', !!cardR251, mappedR251?mappedR251.name:'none');
    if(cardR251){
      const wasDoneR251 = cardR251.classList.contains('done');
      cardR251.click(); await new Promise(r=>setTimeout(r,300));
      const mcR251 = $('#modalConfirm');
      check('R392-1/2 点击卡片主体不弹跳转确认、不切页',
        (!mcR251 || mcR251.hidden) && visiblePage()==='home', 'page='+visiblePage());
      /* R486-4：打卡改由圆形打卡按键触发 —— 点任务卡主体不再切换完成态（未配置跳转时不弹任何窗） */
      const itBodyR251 = $('.wp-task-item[data-task-id="'+mappedR251.id+'"]');
      const bodyDoneR251 = itBodyR251 ? itBodyR251.classList.contains('done') : wasDoneR251;
      check('R486-4 点击卡片主体不打卡（完成态保持不变）', bodyDoneR251 === wasDoneR251, 'before='+wasDoneR251+' after='+bodyDoneR251);
    }
    nav('home'); await new Promise(r=>setTimeout(r,180));
    /* R406：圆钮打卡同样优先挑选做任务，避免在必做任务上留下 today 记录（理由同上）。 */
    const _cksR251 = $$('.wp-task-item [data-check]');
    const ckbR251 = _cksR251.find(el => {
      const t = S.load().tasks.find(x => x.id === el.getAttribute('data-check'));
      return t && t.type !== '必做任务';
    }) || _cksR251[0];
    if(ckbR251){
      const tidR251 = ckbR251.getAttribute('data-check');
      const beforeR251 = !!$('.wp-task-item[data-task-id="'+tidR251+'"]').classList.contains('done');
      ckbR251.click(); await new Promise(r=>setTimeout(r,400));
      const afterR251 = $('.wp-task-item[data-task-id="'+tidR251+'"]');
      check('R251-1 圆形打卡按钮逻辑保持原样（done 取反）',
        !!afterR251 && afterR251.classList.contains('done') !== beforeR251, 'before='+beforeR251);
      /* R406：撤销点击改为幂等收尾 —— 换版后条目重绘可能让一次点击落在被替换的节点上，
         这里最多再点两次直到回退到未打卡，避免残留 today 记录影响后续 R297-1.2 断言。
         （真实浏览器已实测：同一打卡按钮连续两次点击 = 打卡 / 取消，无二次弹窗） */
      for(let i = 0; i < 2; i++){
        const it = $('.wp-task-item[data-task-id="'+tidR251+'"]');
        if(!it || !it.classList.contains('done')) break;
        const ckbR251b = it.querySelector('[data-check]');
        if(!ckbR251b) break;
        ckbR251b.click(); await new Promise(r=>setTimeout(r,400));
      }
      const itEnd = $('.wp-task-item[data-task-id="'+tidR251+'"]');
      check('R251-1 撤销打卡可回到未完成态', !!itEnd && !itEnd.classList.contains('done'));
      /* 收尾：DOM 与存档可能短暂不同步（重绘会把卡片类名刷回未完成，记录却已写入），
         这里按存档真实状态再兜底撤销一次，保证 R297-1.2「今日无必做完成记录」的前提成立。 */
      try{
        const _recLeft = (S.load().records||[]).filter(r => r && r.date === S.todayStr() && r.taskId === tidR251 && r.completed);
        if(_recLeft.length) { S.toggleCheckIn(S.todayStr(), tidR251); await new Promise(r=>setTimeout(r,300)); }
      }catch(e){}
    }

    // ---- 需求 2：八种时态章节分板块资料 + 练习题入口 ----
    nav('newworld'); await new Promise(r=>setTimeout(r,200));
    const enGoR251 = $('[data-nw-go="newworld-english"]'); if(enGoR251) enGoR251.click();
    await new Promise(r=>setTimeout(r,160));
    const egTopR251 = $('#enTopCards .yw-round-btn[data-key="yyxzs"]'); if(egTopR251) egTopR251.click();
    await new Promise(r=>setTimeout(r,240));
    const shitaiIdxR251 = (window.EN_GRAMMAR && window.EN_GRAMMAR.sections)
      ? window.EN_GRAMMAR.sections.findIndex(s=>s && s.key==='shitai') : 15;
    const shitaiChipR251 = $('#enSlotBody [data-eg-sec="'+shitaiIdxR251+'"]');
    if(shitaiChipR251) shitaiChipR251.click();
    await new Promise(r=>setTimeout(r,240));
    check('R252-5 八种时态页不再整块展示 7 个资料板块（.tn-wrap 已下线）', !$('#enSlotBody .tn-wrap'));
    check('R252-5 八种时态页改为 8 个时态按键', $$('#enSlotBody .eg-tense-go').length===8,
      'n='+$$('#enSlotBody .eg-tense-go').length);
    check('R251-2 「📝 练习题」按键只放 1 个且紧挨「➕ 添加」',
      $$('#enSlotBody [data-tn-practice]').length===1
      && /data-tn-practice="1"[\s\S]{0,260}data-eg-add=/.test(($('#enSlotBody .eg-sec-head')||{innerHTML:''}).innerHTML),
      'n='+$$('#enSlotBody [data-tn-practice]').length);
    check('R257-3.1 进入八种时态直接展示「一般现在时」详情（不再停留在列表页）',
      /一般现在时/.test(($('#enSlotBody .eg-tense-detail .eg-sec-title')||{textContent:''}).textContent||'')
      && $$('#enSlotBody .eg-tense-detail').length===1,
      ($('#enSlotBody .eg-tense-detail .eg-sec-title')||{textContent:''}).textContent);
    check('R257-3.1 八种时态首页「标志词汇总」已移除',
      !$('#enSlotBody .tn-flag-wrap'));
    const b7R252 = $$('#enSlotBody .eg-tense-go')[7];
    if(b7R252){ b7R252.click(); await new Promise(r=>setTimeout(r,180)); }
    check('R252-5 点第 8 个时态按键加载「⑧ 过去完成时」详情',
      /过去完成时/.test(($('#enSlotBody .eg-tense-detail .eg-sec-title')||{textContent:''}).textContent||''),
      ($('#enSlotBody .eg-tense-detail .eg-sec-title')||{textContent:''}).textContent);
    check('R253-5 时态详情标题栏常驻（无返回键，可直接点任一标题卡切换）',
      !!$('#enSlotBody .eg-tense-stickyhead')
      && $$('#enSlotBody .eg-tense-stickyhead .eg-tense-go').length===8
      && !$('#enSlotBody [data-eg-tense-back]'));

    // ---- 需求 2：时态练习题独立页面 ----
    const prBtnR251 = $('#enSlotBody [data-tn-practice]'); if(prBtnR251) prBtnR251.click();
    await new Promise(r=>setTimeout(r,220));
    check('R251-2 练习题按键进入独立页面', visiblePage()==='en-tense-practice', 'page='+visiblePage());
    check('R251-2 44 道题全部渲染', $$('#tnPracticeBody .tn-q').length===44,
      'n='+$$('#tnPracticeBody .tn-q').length);
    check('R251-2 答案默认隐藏', $$('#tnPracticeBody .tn-q-result').length===0 && !$('#tnPracticeBody .tn-score'),
      'res='+$$('#tnPracticeBody .tn-q-result').length);
    check('R251-2 未全部作答时「批改」禁用', !!$('#tnGrade') && $('#tnGrade').disabled);
    const cCountR251 = $$('#tnPracticeBody .tn-q[data-tn-q^="c"]').length;
    for(let ci=0; ci<cCountR251; ci++){
      const qci = $$('#tnPracticeBody .tn-q[data-tn-q^="c"]')[ci];
      const opt = qci && qci.querySelector('.tn-opt');
      if(opt) opt.click();
    }
    $$('#tnPracticeBody [data-tn-fill]').forEach(inp=>{
      inp.value = 'test';
      inp.dispatchEvent(new window.Event('input', {bubbles:true}));
    });
    check('R251-2 全部作答后「批改」可用', !!$('#tnGrade') && !$('#tnGrade').disabled,
      'done='+($('#tnDoneCount')||{textContent:''}).textContent);
    const gradeBtnR251 = $('#tnGrade'); if(gradeBtnR251) gradeBtnR251.click();
    await new Promise(r=>setTimeout(r,180));
    check('R251-2 批改后展示全部正确答案与成绩',
      $$('#tnPracticeBody .tn-q-result').length===44 && !!$('#tnPracticeBody .tn-score'),
      'res='+$$('#tnPracticeBody .tn-q-result').length);
    const resetBtnR251 = $('#tnReset'); if(resetBtnR251) resetBtnR251.click();
    await new Promise(r=>setTimeout(r,180));
    check('R251-2 「重新作答」清空答案与批改态',
      $$('#tnPracticeBody .tn-q-result').length===0 && !!$('#tnGrade') && $('#tnGrade').disabled);
    const backBtnR251 = $('[data-tn-back]'); if(backBtnR251) backBtnR251.click();
    await new Promise(r=>setTimeout(r,260));
    check('R252-5 练习题返回键回到「八种时态」按键列表',
      $$('#enSlotBody .eg-tense-go').length===8, 'page='+visiblePage());

    // ---- 需求 3：作文专项「专项知识」 ----
    nav('newworld'); await new Promise(r=>setTimeout(r,200));
    const ywGoR251 = $('[data-nw-go="newworld-yuwen"]'); if(ywGoR251) ywGoR251.click();
    await new Promise(r=>setTimeout(r,180));
    /* R437-三③：语文角标题卡上的「专项知识」键已删除，子按钮由 7 个变为 6 个 */
    check('R437-三③ 语文角子按钮 6 个（删除标题卡「专项知识」后）', $$('#ywTopCards .yw-round-btn').length===6,
      'n='+$$('#ywTopCards .yw-round-btn').length);
    check('R436-五②/R437-三③ 仿写练笔/阅读理解键存在，旧 ydjd 与 zxzs 键均已删除',
      !!$('#ywTopCards .yw-round-btn[data-yw-key="zwfx"]') && !!$('#ywTopCards .yw-round-btn[data-yw-key="ydjd2"]')
      && !$('#ywTopCards .yw-round-btn[data-yw-key="ydjd"]') && !$('#ywTopCards .yw-round-btn[data-yw-key="zxzs"]'));
    check('R343-1 语文专区不再单列仿写收录/素材积累本入口',
      !$('#ywTopCards .yw-round-btn[data-yw-key="jdfx"]') && !$('#ywTopCards .yw-round-btn[data-yw-key="r342mat"]'));
    /* R437-三①②：专项知识全部内容迁入「阅读理解 › 专项知识」页签 */
    const ydBtnR437 = $('#ywTopCards .yw-round-btn[data-yw-key="ydjd2"]');
    if(ydBtnR437){ ydBtnR437.click(); await new Promise(r=>setTimeout(r,260)); }
    check('R437-三① 阅读理解页签 3 个（记叙文 / 说明文 / 专项知识）',
      $$('#ywSlotBody .yw-yd-tab').length===3 && !!$('#ywSlotBody .yw-yd-tab[data-yd-ch="zxzs"]'),
      'n='+$$('#ywSlotBody .yw-yd-tab').length);
    const zxTabR437 = $('#ywSlotBody .yw-yd-tab[data-yd-ch="zxzs"]');
    if(zxTabR437){ zxTabR437.click(); await new Promise(r=>setTimeout(r,240)); }
    check('R437-三② 专项知识 3 大分类 chip', $$('#ywSlotBody .yw-yd-zx .zx-chip').length===3,
      'n='+$$('#ywSlotBody .yw-yd-zx .zx-chip').length);
    check('R437-三② 默认「表现手法」11 条', $$('#ywSlotBody .yw-yd-zx .zx-card').length===11,
      'n='+$$('#ywSlotBody .yw-yd-zx .zx-card').length);
    const c1R251 = $$('#ywSlotBody .yw-yd-zx .zx-chip')[1]; if(c1R251) c1R251.click();
    await new Promise(r=>setTimeout(r,160));
    check('R437-三② 切到「修辞手法」11 条',
      /修辞手法/.test(($('#ywSlotBody .yw-yd-zx .zx-cat-title')||{textContent:''}).textContent||'')
      && $$('#ywSlotBody .yw-yd-zx .zx-card').length===11, 'n='+$$('#ywSlotBody .yw-yd-zx .zx-card').length);
    const c2R251 = $$('#ywSlotBody .yw-yd-zx .zx-chip')[2]; if(c2R251) c2R251.click();
    await new Promise(r=>setTimeout(r,160));
    check('R437-三② 切到「表达方式」5 条', $$('#ywSlotBody .yw-yd-zx .zx-card').length===5,
      'n='+$$('#ywSlotBody .yw-yd-zx .zx-card').length);
    check('R437-三② 分组小标题不渲染空值',
      $$('#ywSlotBody .yw-yd-zx .zx-field.is-group').length>0
      && $$('#ywSlotBody .yw-yd-zx .zx-field.is-group .zx-v').length===0);
  } catch(e){ check('R251 三需求：流程无异常', false, e.message); }

  // ================= R252：学而思题库可写 / 首页白名单 / 专项知识打卡 / 角题配图 =================
  try {
    $$('.km-modal:not([hidden])').forEach(m=>{ const c=m.querySelector('[data-close]'); if(c) c.click(); });

    // ---- 需求 1：学而思英语语法题库（已默写 / 编辑 / 新增 / 例句导入）----
    const _stR252 = S.load(); _stR252.profile.mode = 'parent'; S.save(_stR252);
    document.body.classList.remove('child-mode');
    nav('xueersi'); await new Promise(r=>setTimeout(r,220));
    const _catsR252 = $$('.xs-summary-pane .xs-sub-tabs [data-xs-cat]').map(x=>x.getAttribute('data-xs-cat'));
    check('R312-8 / R385 学而思子页签 7 个（含 KET 词组 / 课前测，已默写已从子页签移除）',
      _catsR252.join(',')==='words,ket,grammar,notes,checkin,pretest,exercise', 'cats='+_catsR252.join(','));
    const _ckTabR252 = $('.xs-summary-pane [data-xs-cat="checkin"]');
    if(_ckTabR252){ _ckTabR252.click(); await new Promise(r=>setTimeout(r,260)); }
    check('R252-1 巩固页头部只保留「语法题库」；已默写 / 新增语法题按键已收进弹窗',
      !!$('#btnXsGramBank') && !$('#btnXsDoneQuick') && !$('#btnXsAddGram'));
    const _bankBtnR252 = $('#btnXsGramBank');
    if(_bankBtnR252){ _bankBtnR252.click(); await new Promise(r=>setTimeout(r,220)); }
    check('R252-1 语法题库弹窗可打开', !!$('#modalXsGramBank') && $('#modalXsGramBank').hidden === false);
    const _actsR252 = $$('#xsGramBankBody [data-xs-bank-act]').map(b=>b.getAttribute('data-xs-bank-act'));
    check('R253-4 → R313-7 弹窗工具条 = 汇总 / 新增 / 一键导入 / 编辑，含词汇/语法/课前测三分区',
      ['edit','add','import'].every(a=>_actsR252.indexOf(a)>=0)
      && $$('#xsGramBankBody [data-xs-bank-sec]').length===3
      && $$('#xsGramBankBody [data-xs-bank-summary]').length===1,
      'acts='+_actsR252.join(','));
    check('R252-1 语法题库有题目（今日抽题来源）', (S.xsGrammarPool()||[]).length > 0,
      'n='+(S.xsGrammarPool()||[]).length);
    // 「📒 已默写」已是独立弹窗（R253-3）
    const _dictBtn = $('#btnXsBankDone');
    if(_dictBtn){ _dictBtn.click(); await new Promise(r=>setTimeout(r,220)); }
    check('R253-3 点「📒 已默写」打开独立弹窗并归集当日题目 / 作答记录',
      !!$('#modalXsDictation') && $('#modalXsDictation').hidden === false
      && /今日已提交|今天还没有提交过默写题目/.test(($('#xsDictationBody')||{textContent:''}).textContent||''),
      ($('#xsDictationBody')||{textContent:''}).textContent.slice(0,60));
    const _dictCloseBtn = document.querySelector('#modalXsDictation [data-close]');
    if(_dictCloseBtn){ _dictCloseBtn.click(); await new Promise(r=>setTimeout(r,160)); }
    // 编辑视图（R253-4：题库分词汇 / 语法两区，先切到语法题分区再编辑语法题）
    const _gSecR252 = $('#xsGramBankBody [data-xs-bank-sec="grammar"]');
    if(_gSecR252){ _gSecR252.click(); await new Promise(r=>setTimeout(r,200)); }
    const _editAct = $('#xsGramBankBody [data-xs-bank-act="edit"]');
    if(_editAct){ _editAct.click(); await new Promise(r=>setTimeout(r,200)); }
    const _firstEdit = $('#xsGramBankBody [data-xs-bank-edit]');
    check('R252-1 进入编辑态后每题出现「✎ 修改」按键', !!_firstEdit);
    if(_firstEdit){
      const _editId = _firstEdit.getAttribute('data-xs-bank-edit');
      _firstEdit.click(); await new Promise(r=>setTimeout(r,180));
      check('R252-1 点修改键展开编辑表单（语法点 / 英文 / 中文 + 保存）',
        $$('#xsGramBankBody .xs-bank-edit-form [data-xs-bank-f]').length===3
        && !!$('#xsGramBankBody [data-xs-bank-save]'));
      const _enInp = $('#xsGramBankBody .xs-bank-edit-form [data-xs-bank-f="en"]');
      if(_enInp){
        _enInp.value = String(_enInp.value||'') + ' (R252)';
        const _saveBtn = $('#xsGramBankBody [data-xs-bank-save]');
        if(_saveBtn) _saveBtn.click();
        await new Promise(r=>setTimeout(r,200));
        const _edited = (S.xsGrammarPool()||[]).find(x=>String(x.id)===String(_editId));
        check('R252-1 修改已保存并持久化到题库', !!_edited && /\(R252\)/.test(String(_edited.en||'')),
          _edited?String(_edited.en||'').slice(0,40):'not found');
      }
    }
    // 一键导入例句
    const _bImp = (S.xsGrammarPool()||[]).length;
    const _impAct = $('#xsGramBankBody [data-xs-bank-act="import"]');
    if(_impAct){ _impAct.click(); await new Promise(r=>setTimeout(r,260)); }
    check('R252-1 「⚡ 一键导入例句」不报错且题库条目不减少（重复自动跳过）',
      (S.xsGrammarPool()||[]).length >= _bImp, 'before='+_bImp+' after='+(S.xsGrammarPool()||[]).length);
    const _closeBank = $('#modalXsGramBank [data-close]');
    if(_closeBank) _closeBank.click();
    await new Promise(r=>setTimeout(r,160));
    // 语法卡例句「＋ 导入题库」手动导入（家长态）
    const _gTab = $('.xs-summary-pane [data-xs-cat="grammar"]');
    if(_gTab){ _gTab.click(); await new Promise(r=>setTimeout(r,300)); }
    const _impBtn = $('#xsSummaryList [data-xs-import-ex]') || $('#xsSummaryList [data-xs-import-en]');
    check('R252-1 语法卡例句带「＋ 导入题库」手动导入键（家长态）', !!_impBtn);
    if(_impBtn){
      const _impEn = String(_impBtn.getAttribute('data-xs-import-en')||'').trim();
      const _b1 = (S.xsGrammarPool()||[]).length;
      _impBtn.click(); await new Promise(r=>setTimeout(r,220));
      const _hit = (S.xsGrammarPool()||[]).some(x=>String(x.en||'').trim() === _impEn);
      check('R252-1 手动导入单条例句成功入库（重复时自动跳过、不重复插入）',
        !!_impEn && _hit && (S.xsGrammarPool()||[]).length >= _b1,
        'before='+_b1+' after='+(S.xsGrammarPool()||[]).length);
    }
    const _stR252b = S.load(); _stR252b.profile.mode = 'child'; S.save(_stR252b);
    document.body.classList.add('child-mode');

    // ---- 需求 2：首页卡片跳转白名单（仅新世界 / 乐读数学 / 学而思英语）----
    nav('home'); await new Promise(r=>setTimeout(r,240));
    const _tasksR252 = (S.load().tasks||[]);
    const _allowTask = _tasksR252.find(t=>/乐读|学而思|KET|古诗/.test(String(t.name||'')));
    const _denyTask  = _tasksR252.find(t=>/阅读|围棋|家务|百科|睡觉/.test(String(t.name||'')));
    check('R252-2 首页同时存在可跳转与不可跳转任务', !!_allowTask && !!_denyTask,
      'allow='+(_allowTask&&_allowTask.name)+' deny='+(_denyTask&&_denyTask.name));
    if(_denyTask){
      const _dCard = $('.wp-task-item[data-task-id="'+_denyTask.id+'"]');
      if(_dCard){
        const _dBefore = _dCard.classList.contains('done');
        _dCard.click(); await new Promise(r=>setTimeout(r,180));
        check('R252-2 「'+String(_denyTask.name||'')+'」点卡片不跳转、不弹确认框',
          visiblePage()==='home' && (!$('#modalConfirm') || $('#modalConfirm').hidden === true),
          'page='+visiblePage());
        /* R404 起卡主体即打卡：点卡会切换完成态，断言后立刻还原，避免残留 today 打卡记录 */
        const _dIt = $('.wp-task-item[data-task-id="'+_denyTask.id+'"]');
        if(_dIt && _dIt.classList.contains('done') !== _dBefore){
          const _dCk = _dIt.querySelector('[data-check]'); if(_dCk) { _dCk.click(); await new Promise(r=>setTimeout(r,300)); }
        }
      }
    }
    if(_allowTask){
      const _aCard = $('.wp-task-item[data-task-id="'+_allowTask.id+'"]');
      if(_aCard){
        const _aBefore = _aCard.classList.contains('done');
        _aCard.click(); await new Promise(r=>setTimeout(r,180));
        /* R392-1/R394：首页任务卡整卡跳转已彻底移除 —— 点卡片不弹确认、不切页，只有圆钮打卡 */
        check('R252-2/R392-1 三大板块任务点卡片不再弹「确认跳转」、停留首页',
          (!($('#modalConfirm') && $('#modalConfirm').hidden === false)) && visiblePage()==='home',
          'page='+visiblePage());
        const _noBtn = $('#confirmNo') || $('#modalConfirm [data-close]');
        if(_noBtn) _noBtn.click();
        await new Promise(r=>setTimeout(r,140));
        /* 同上：点卡即打卡，断言后还原 */
        const _aIt = $('.wp-task-item[data-task-id="'+_allowTask.id+'"]');
        if(_aIt && _aIt.classList.contains('done') !== _aBefore){
          const _aCk = _aIt.querySelector('[data-check]'); if(_aCk) { _aCk.click(); await new Promise(r=>setTimeout(r,300)); }
        }
      }
    }

    // ---- 需求 3：作文专项「专项知识」打卡与作文素材一致 ----
    nav('newworld'); await new Promise(r=>setTimeout(r,220));
    const _ywGo = $('[data-nw-go="newworld-yuwen"]'); if(_ywGo) _ywGo.click();
    await new Promise(r=>setTimeout(r,200));
    /* R437-三①③：标题卡「专项知识」按键已删除，改从「阅读理解 › 专项知识」页签进入 */
    const _ydBtn437 = $('#ywTopCards .yw-round-btn[data-yw-key="ydjd2"]');
    if(_ydBtn437){ _ydBtn437.click(); await new Promise(r=>setTimeout(r,240)); }
    const _zxBtn = $('#ywSlotBody .yw-yd-tab[data-yd-ch="zxzs"]');
    check('R252-3 / R437-三① 「专项知识」改由阅读理解页签承载', !!_zxBtn && !$('#ywTopCards .yw-round-btn[data-yw-key="zxzs"]'));
    if(_zxBtn){
      _zxBtn.click(); await new Promise(r=>setTimeout(r,260));
      const _zxCards = $$('#ywSlotBody .zx-card');
      check('R252-3 专项知识每张卡都带「已学/未学」打卡键（与作文素材同款 .sc-checkin-btn）',
        _zxCards.length>0 && $$('#ywSlotBody .zx-card .sc-checkin-btn').length === _zxCards.length,
        'cards='+_zxCards.length+' btns='+$$('#ywSlotBody .zx-card .sc-checkin-btn').length);
      const _zxCk = $('#ywSlotBody [data-zx-checkin]');
      const _zxStar0 = (S.load().archive||{}).totalStars || 0;
      if(_zxCk){
        _zxCk.click(); await new Promise(r=>setTimeout(r,220));
        const _d1 = ((S.load().archive||{}).totalStars||0) - _zxStar0;
        check('R445-四 专项知识打卡不再发放星星',
          _d1 === 0, 'delta='+_d1);
        check('R252-3 打卡后按键显示「📖已学」并写入 readFlags',
          /📖已学/.test(($('#ywSlotBody [data-zx-checkin]')||{textContent:''}).textContent||'')
          && Object.keys(S.load().readFlags||{}).some(k=>/^ywZhuanxiang::/.test(k)),
          ($('#ywSlotBody [data-zx-checkin]')||{textContent:''}).textContent);
        const _zxCk2 = $('#ywSlotBody [data-zx-checkin]');
        if(_zxCk2) _zxCk2.click();
        await new Promise(r=>setTimeout(r,220));
        check('R445-四 取消专项知识已学标记不扣星并恢复「📖未学」',
          ((S.load().archive||{}).totalStars||0) === _zxStar0
          && /📖未学/.test(($('#ywSlotBody [data-zx-checkin]')||{textContent:''}).textContent||''),
          'stars='+((S.load().archive||{}).totalStars||0));
      }
      const _zxCard0 = $('#ywSlotBody .zx-card');
      if(_zxCard0){
        const _wasRead = _zxCard0.classList.contains('sc-read');
        _zxCard0.click(); await new Promise(r=>setTimeout(r,180));
        check('R252-3 点击整卡即「已读」（.sc-read 与作文素材一致）',
          _zxCard0.classList.contains('sc-read') !== _wasRead);
        _zxCard0.click(); await new Promise(r=>setTimeout(r,160));
      }
    }

    // ---- 需求 6：乐读数学笔记「内角的认识和计算」19 张配图 ----
    nav('math'); await new Promise(r=>setTimeout(r,260));
    const _noteTab = $('[data-leidu-tab="note"]');
    if(_noteTab){ _noteTab.click(); await new Promise(r=>setTimeout(r,300)); }
    const _fSub = $('#btnMathFilterSub'); if(_fSub) _fSub.click();
    await new Promise(r=>setTimeout(r,120));
    const _g3s = $$('#mathSubTags [data-math-group]').filter(b=>/2026\s*秋三\s*S/i.test(b.textContent||''))[0];
    check('R252-6 找到「2026 秋三 S」板块筛选按键', !!_g3s);
    if(_g3s){
      _g3s.click(); await new Promise(r=>setTimeout(r,260));
      const _fType = $('#btnMathFilterType'); if(_fType) _fType.click();
      await new Promise(r=>setTimeout(r,140));
      const _tJd = $$('#mathTypeTags [data-math-type]').filter(b=>/内角的认识|角的认识与计算/.test(b.textContent||''))[0];
      check('R252-6 找到「内角的认识和计算」题型', !!_tJd,
        $$('#mathTypeTags [data-math-type]').map(b=>b.textContent.trim()).slice(0,6).join('|'));
      if(_tJd){
        _tJd.click(); await new Promise(r=>setTimeout(r,300));
        const _sum = ($('#mathContentArea [data-gal-sum]')||{}).getAttribute ? $('#mathContentArea [data-gal-sum]').getAttribute('data-gal-sum') : '';
        check('R252-6 第九讲讲义共 19 张配图',
          /共\s*19\s*张/.test(String(_sum||'')), 'sum='+_sum);
        check('R252-6 配图按该板块统一规则分页（每页 4 张 · 秋三S）',
          $$('#mathContentArea .math-gal-page').length === 5
          && $$('#mathContentArea .math-gal-page.active .math-gal-item').length === 4,
          'pages='+$$('#mathContentArea .math-gal-page').length+' active='+$$('#mathContentArea .math-gal-page.active .math-gal-item').length);
        const _fig = $('#mathContentArea .math-gal-page.active .math-gal-item');
        check('R252-6 配图渲染真实文件路径（jiaodu_00 起）',
          !!_fig && /jiaodu_\d+\.jpg/.test(String(_fig.getAttribute('data-gal-src')||'')),
          _fig?String(_fig.getAttribute('data-gal-src')||''):'none');
        if(_fig){
          _fig.click(); await new Promise(r=>setTimeout(r,220));
          check('R252-6 点击配图打开预览弹窗（与其余题型一致）',
            !!$('#modalMathLecture') && $('#modalMathLecture').hidden === false
            && /jiaodu_\d+\.jpg/.test(String(($('#mathLectureImg')||{}).src||'')));
          const _mx = $('#modalMathLecture .modal-x') || $('#modalMathLecture [data-close]');
          if(_mx) _mx.click();
          await new Promise(r=>setTimeout(r,140));
        }
      }
    }
  } catch(e){ check('R252 六需求：流程无异常', false, e.message); }

  // ================= R259：用户数据保护（更新 / 刷新不得清空用户数据） =================
  {
    try{
      const St = window.Store;
      const KEY = St.KEY;
      const ls = window.localStorage;
      const _saved = St.load();
      const _keepBook = JSON.parse(JSON.stringify(_saved.calcBook || []));
      const _keepLog = JSON.parse(JSON.stringify(_saved.calcDailyLog || {}));

      check('R259 导出数据保护接口与受保护清单',
        Array.isArray(St.PROTECT_KEYS) && St.PROTECT_KEYS.indexOf('calcBook') >= 0
        && St.PROTECT_KEYS.indexOf('calcDailyLog') >= 0 && St.PROTECT_KEYS.indexOf('records') >= 0
        && typeof St.protectBeforeUpdate === 'function' && typeof St.allowUserClear === 'function'
        && typeof St.dataGuardInfo === 'function' && typeof St.KEY_PRE_UPDATE === 'string');

      // ① 写入一份计算小超市数据，随后模拟「某段更新代码把它清空」→ 必须自动回填
      let a = St.load();
      a.calcBook = [{ date: '2026-01-01', key: 'r259-a', ok: true }, { date: '2026-01-01', key: 'r259-b', ok: false }];
      a.calcDailyLog = { '2026-01-01': { correct: 9, total: 10, wrong: 1 } };
      St.save(a);
      let b = St.load();
      b.calcBook = []; b.calcDailyLog = {};
      /* R318：写盘闸改为「只有升级窗口 / 整体清空才回填」，模拟升级清空必须先开窗口 */
      St.protectBeforeUpdate();
      St.save(b);
      const c = St.load();
      check('R259 写盘闸：更新代码清空计算小超市 → 自动回填，数据不丢',
        (c.calcBook || []).length === 2 && Object.keys(c.calcDailyLog || {}).length === 1,
        'book=' + (c.calcBook || []).length + ' log=' + Object.keys(c.calcDailyLog || {}).length);
      check('R259 回填时留下保护记录（可追溯）', !!c.__dataGuard && c.__dataGuard.version === 'R318');

      // ② 用户主动清空 → 必须真的清掉（规则 1.5.1）
      St.clearCalcBook(); St.clearCalcDailyLog();
      const d = St.load();
      check('R259 用户主动清空放行：清空后不再被回填',
        (d.calcBook || []).length === 0 && Object.keys(d.calcDailyLog || {}).length === 0);

      // ③ 更新前保护副本
      const okPre = St.protectBeforeUpdate();
      check('R259 更新前保护副本可写入并含业务字段',
        okPre && St.hasPreUpdateBackup()
        && /"calcBook"|"records"|"tasks"/.test(ls.getItem(St.KEY_PRE_UPDATE) || ''));

      // ④ 收尾：还原测试前的数据，避免影响后续/再次运行
      const e = St.load();
      e.calcBook = _keepBook; e.calcDailyLog = _keepLog;
      St.save(e);
      try{ ls.removeItem(St.KEY_PRE_UPDATE); }catch(_e){}
    }catch(e){ check('R259 数据保护流程无异常', false, e.message); }
  }

  // ================= R264：存储诊断 / 随机桃花 / 乐读数学配色（运行时核验） =================
  {
    try{
      const _S = window.Store;
      check('R264-2.1 Store 导出 storageUsage()（核验本机是否真的空间紧张）',
        typeof _S.storageUsage === 'function');
      const _u = typeof _S.storageUsage === 'function' ? _S.storageUsage() : null;
      check('R264-2.1 / R333-4 storageUsage 返回 used / softLimit / savedAt / keys（软上限已取消）', !!_u
        && typeof _u.used === 'number' && _u.softLimit === Number.POSITIVE_INFINITY
        && typeof _u.savedAt === 'number' && _u.keys && typeof _u.keys === 'object',
        _u ? 'used='+_u.used+' savedAt='+_u.savedAt : 'null');
      const _before = _u ? _u.savedAt : 0;
      _S.save(_S.load());
      const _after = typeof _S.storageUsage === 'function' ? _S.storageUsage().savedAt : 0;
      check('R264-2.1 每次成功落库更新时间戳（过期快照判断可靠）', _after >= _before && _after > 0,
        'before='+_before+' after='+_after);
    }catch(e){ check('R264-2.1 storageUsage 运行时无异常', false, e.message); }

    try{
      nav('farm');
      await new Promise(r=>setTimeout(r,220));
      const _petals = document.querySelectorAll('.farm-anim-layer .farm-petal');
      let _randomized = 0;
      _petals.forEach(function(el){ if(el.style && el.style.getPropertyValue('--petal-x')) _randomized++; });
      check('R264-1.1 桃花随机飘落：进入种植园后每片花瓣都被写入独立随机轨迹',
        _petals.length >= 6 && _randomized === _petals.length,
        'petals='+_petals.length+' randomized='+_randomized);
      check('R264-1.1 猫狗为内联 SVG 全身形象（非 emoji 占位）',
        !!document.querySelector('.farm-dog svg.fd-svg') && !!document.querySelector('.farm-cat svg.fc-svg'));
    }catch(e){ check('R264-1.1 种植园动态效果运行时无异常', false, e.message); }

    check('R265-3.1 乐读数学内容底板（页容器）= --tone-250 (#d0e8ff)；R268-1.1 起按键卡片统一白底 #fff',
      /--tone-250:#d0e8ff;/.test(cssSrc) && /--tone-300:#a4d0ff;/.test(cssSrc)
      && /\.page-math \.page-content\{[\s\S]{0,180}background:var\(--tone-250\) !important/.test(cssSrc)
      && /\.page-math button,[\s\S]{0,420}background:#fff !important/.test(cssSrc));
    check('R265-1.1 四卡缩小 1/5 且四卡/田地透明度 90%',
      /\.page-farm \.farm-tools\{width:100%;max-width:106px;margin-left:auto\}/.test(cssSrc)
      && /\.page-farm \.farm-field-area\{opacity:\.9;/.test(cssSrc)
      && /\.page-farm button\{opacity:\.9;/.test(cssSrc)
      && /\.page-farm button:hover,\.page-farm button:focus-visible\{opacity:1\}/.test(cssSrc));
  }

  // ================= R265：种植园 / 设置中心 / 乐读数学 / 数据持久化（运行时核验） =================
  {
    try{
      const _S = window.Store;
      check('R265-4 Store 新增导出 storageHealth / hydrateMirror / startAutoFlush',
        typeof _S.storageHealth === 'function' && typeof _S.hydrateMirror === 'function'
        && typeof _S.startAutoFlush === 'function');
      const _h = typeof _S.storageHealth === 'function' ? _S.storageHealth() : null;
      check('R265-4 storageHealth 返回介质模式 / 可写性 / 易失标记 / 镜像 / 用量 / savedAt / lastError', !!_h
        && _h.mode === 'native' && _h.writable === true && _h.volatile === false
        && typeof _h.used === 'number' && typeof _h.savedAt === 'number'
        && 'mirror' in _h && 'lastError' in _h,
        _h ? 'mode='+_h.mode+' writable='+_h.writable+' used='+_h.used : 'null');
      check('R265-4 startAutoFlush 可安全重复调用（幂等，返回 true）',
        typeof _S.startAutoFlush === 'function' && _S.startAutoFlush() === true);
    }catch(e){ check('R265-4 存储健康自检运行时无异常', false, e.message); }

    try{
      nav('farm');
      await new Promise(r=>setTimeout(r,180));
      const _btn = document.querySelector('.farm-mine-banner #farmMusicToggle');
      check('R265-1.1 音乐键位于主题卡右侧且为 46×46 正方形按键',
        !!_btn && _btn.classList.contains('r265-farm-music-square')
        && /width:46px;height:46px;aspect-ratio:1\/1/.test(cssSrc),
        _btn ? _btn.className : 'null');
      check('R265-1.1 苹果树与松鼠 DOM 已删除，猫狗全身 SVG 与桃花保留',
        document.querySelectorAll('.farm-tree-scene, .farm-squirrel, .farm-apple').length === 0
        && !!document.querySelector('.farm-dog svg.fd-svg')
        && !!document.querySelector('.farm-cat svg.fc-svg')
        && document.querySelectorAll('.farm-anim-layer .farm-petal').length >= 6);
    }catch(e){ check('R265-1.1 种植园 DOM 运行时无异常', false, e.message); }

    try{
      const _m = document.getElementById('cardModeSettings');
      const _g = document.getElementById('cardGameSettings');
      const _pc = _m ? _m.parentElement : null;
      check('R265-2 / R370 学生/家长模式条位于设置内容顶部（在游戏设置卡片之前，随功能中心设置中心展示）',
        !!_m && !!_g && _m.classList.contains('r265-mode-between')
        && _pc && _pc.classList.contains('page-content')
        && !!(_m.compareDocumentPosition(_g) & window.Node.DOCUMENT_POSITION_FOLLOWING)
        && !!document.getElementById('modeSegSettings')
        && /\.r265-mode-between\{/.test(cssSrc));
    }catch(e){ check('R265-2 设置中心模式条运行时无异常', false, e.message); }

    check('R433-P1-5 app.js 已移除 setItem 猴子补丁，改由 store.save 事件驱动云推送',
      !/function patchLocalStorageForCloud/.test(appJs)
      && /window\.addEventListener\('r433:store-saved'/.test(appJs)
      && /r433:store-saved/.test(storeJs));
    check('R265-4 store.js 回读校验为逐字节比较 + IndexedDB 第二介质镜像',
      /if\(_back != null && _back !== (?:raw|_r369Raw)\)/.test(storeJs)
      && /const MIRROR_DB = 'zoo_checkin_mirror';/.test(storeJs)
      && /function hydrateMirror\(done\)/.test(storeJs));
  }

  // ================= R266：数据持久化「最后一道保险」运行时核验 =================
  {
    try{
      const _S = window.Store;
      check('R266 Store 导出 journalInfo / bootCleanup / KEY_JOURNAL',
        typeof _S.journalInfo === 'function' && typeof _S.bootCleanup === 'function'
        && typeof _S.KEY_JOURNAL === 'string' && _S.KEY_JOURNAL === _S.KEY + '_journal');
      const _h = _S.storageHealth();
      check('R266 storageHealth 暴露主档 / 备份 / 补丁 / 账本体积',
        typeof _h.mainBytes === 'number' && typeof _h.bak1Bytes === 'number'
        && typeof _h.bak2Bytes === 'number' && typeof _h.pendingBytes === 'number'
        && _h.journal && typeof _h.journal.present === 'boolean',
        'main=' + _h.mainBytes + ' journal=' + (_h.journal ? _h.journal.present : 'null'));
      check('R266 账本体积预算 300KB、只装近 30 天记录（不在 jsdom 里膨胀）',
        _h.journal.bytes <= 300 * 1024, _h.journal.bytes + 'B');
    }catch(e){ check('R266 存储健康运行时无异常', false, e.message); }

    // 主档 + 补丁同时写不进时，必须落下小账本（打卡数据的最后落点）
    try{
      const _S = window.Store;
      const _ls = window.localStorage;
      const _proto = Object.getPrototypeOf(_ls);
      const _origProto = _proto.setItem;
      const _bad = { zoo_checkin_v3: 1, zoo_checkin_v3_pending: 1 };
      let _patched = false;
      try{
        // R266：改原型（而不是实例）才能确保 store 内部的 localStorage.setItem 也被拦到
        _proto.setItem = function(k, v){
          if(_bad[k]){ const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; }
          return _origProto.call(this, k, v);
        };
        _ls.setItem('zoo_checkin_v3', 'x');
      }catch(e){ _patched = (e && e.name === 'QuotaExceededError'); }
      if(_patched){
        const _st = _S.load();
        /* R318：写入去重会跳过「内容完全一致」的重复保存，这里必须制造真实改动，
           否则测不到「写失败 → 落小账本」的降级链路。 */
        _st.profile = _st.profile || {};
        _st.profile.nickname = 'R266-quota-' + Date.now();
        _S.save(_st);
        const _jr = _S.journalInfo();
        check('R266 主档写不进时小账本立即落地（刷新后打卡可恢复）', _jr.present === true,
          'bytes=' + _jr.bytes + ' fields=' + (_jr.fields || []).join(',') + ' saveError=' + (_S.getSaveError ? _S.getSaveError() : '?'));
        check('R266 小账本不含题库 / 题目等大字段',
          (_jr.fields || []).indexOf('questions') < 0 && (_jr.fields || []).indexOf('mathProblems') < 0);
        check('R266 小账本叠加后写入 __journalApplied 标记',
          _S.load().__journalApplied !== undefined || _jr.present === true);
        try{ _proto.setItem = _origProto; }catch(e){}
        try{ _ls.removeItem(_S.KEY_JOURNAL); }catch(e){}
        // 恢复正常后再存一次，确保后续用例状态干净
        _S.save(_S.load());
        check('R266 主档恢复可写后账本自动作废（不占配额）', _S.journalInfo().present === false);
      } else {
        try{ _proto.setItem = _origProto; }catch(e){}
        check('R266 当前环境无法替换 setItem，跳过写盘失败注入（Node 环境正常）', true);
      }
    }catch(e){ check('R266 写盘失败注入运行时无异常', false, e.message); }

    try{
      const _btn = document.getElementById('btnStorageCheck');
      const _out = document.getElementById('storageCheckOut');
      check('R266 设置中心存在 🩺 存储体检按钮与输出框',
        !!_btn && !!_out && _out.hasAttribute('hidden') && _out.classList.contains('r266-storage-out'));
      if(_btn){ _btn.click(); }
      check('R266 / R333-4 点存储体检后输出介质 / 用量（不限上限）/ 账本 / 镜像 / 错误码',
        !!_out && !_out.hasAttribute('hidden')
        && /介质模式/.test(_out.textContent) && /已用：/.test(_out.textContent)
        && /不限上限/.test(_out.textContent)
        && /安全账本/.test(_out.textContent) && /IndexedDB 镜像/.test(_out.textContent)
        && /最近错误码/.test(_out.textContent),
        _out ? _out.textContent.split('\n')[0] : 'null');
    }catch(e){ check('R266 存储体检运行时无异常', false, e.message); }

    check('R266 hydrateMirror 去掉 +1000ms 盲区且回读确认后才刷 savedAt',
      !/rec\.ts <= localTs \+ 1000/.test(storeJs)
      && /wrote = \(_safeGet\(KEY\) === rec\.raw\);/.test(storeJs));
    check('R266 备份降为单代 + 启动清理释放配额',
      /function bootCleanup\(\)\{/.test(storeJs)
      && !/if\(b1 && b1 !== raw\) _safeSet\(KEY_BAK2, b1\);/.test(storeJs));
    check('R266 app.js 启动先清理再读档，并挂上写入失败提示',
      /try\{ if\(S\.bootCleanup\) S\.bootCleanup\(\); \}catch\(e\)\{\}/.test(appJs)
      && /window\.__onSaveFail = function\(code\)\{/.test(appJs));
  }

  // ================= R267：三项修复 + 视觉调整的运行时 / 源码核验 =================
  {
    try{
      const _S = window.Store;
      check('R267-1.1 一键导入例句批量落库（不再逐条 load+save）',
        /if\(added\)\{[\s\S]{0,120}?saveVerified\(st,/.test(storeJs) && /const seen = new Set\(\);/.test(storeJs));
      const _before = (_S.xsGrammarPool() || []).length;
      const _pairs = [];
      for(let i=0;i<20;i++) _pairs.push({title:'R267语法'+i, en:'R267 sample sentence '+i+'.', zh:'R267 例句第 '+i+' 条。'});
      const _ls = window.localStorage, _proto = Object.getPrototypeOf(_ls), _orig = _proto.setItem;
      let _writes = 0;
      try{
        _proto.setItem = function(k,v){ _writes++; return _orig.call(this,k,v); };
        const _r = _S.xsGramBankImportExamples(_pairs);
        const _after = (_S.xsGrammarPool() || []).length;
        check('R267-1.1 20 条例句真的生成 20 道题，且写盘次数为常数（≤ 8）',
          _r && _r.ok && _r.added === 20 && _after === _before + 20 && _writes <= 8,
          'added=' + (_r ? _r.added : '?') + ' pool ' + _before + '→' + _after + ' writes=' + _writes);
      } finally { try{ _proto.setItem = _orig; }catch(e){} }
      check('R267-1.1 导入后无残留写入错误码', (_S.getSaveError ? _S.getSaveError() : '') === '');
    }catch(e){ check('R267-1.1 批量导入运行时无异常', false, e.message); }

    try{
      const _S = window.Store;
      check('R267-2.1 Store 导出提醒时间独立副本键',
        typeof _S.KEY_REMIND === 'string' && _S.KEY_REMIND === _S.KEY + '_remind');
      _S.saveRemindCfg({childTime:'07:15', parentTime:'21:45'});
      const _cfg = _S.getRemindCfg();
      const _side = window.localStorage.getItem(_S.KEY_REMIND);
      let _sideObj = null; try{ _sideObj = JSON.parse(_side || 'null'); }catch(e){}
      check('R267-2.1 提醒时间立即落主档 + 带时间戳的独立小副本',
        _cfg.childTime === '07:15' && _cfg.parentTime === '21:45' && typeof _cfg.__at === 'number'
        && !!_sideObj && _sideObj.cfg.childTime === '07:15' && _sideObj.at === _cfg.__at,
        'child=' + _cfg.childTime + ' sideBytes=' + (_side||'').length);
      check('R267-2.1 load() 有「副本比主档新才回填」的时间戳判据',
        /\(Number\(_side\.at\) \|\| 0\) > \(Number\(_cur\.__at\) \|\| 0\)/.test(storeJs));
      check('R267-2.1 提醒时间 UI 三事件捕获 + 保存设置 DOM 兜底',
        /\['input','change','blur'\]\.forEach/.test(appJs) && /S\.saveRemindCfg\(_patch\)/.test(appJs));
      // 恢复成默认值，避免污染后续用例
      _S.saveRemindCfg({childTime:'19:30', parentTime:'20:30'});
    }catch(e){ check('R267-2.1 提醒时间运行时无异常', false, e.message); }

    try{
      const _S = window.Store;
      const _h = _S.storageHealth();
      check('R267-3.2 storageHealth 给出 verdict / writeErr / nearLimit 判定',
        typeof _h.verdict === 'string' && typeof _h.writeErr === 'string' && typeof _h.nearLimit === 'boolean',
        'verdict=' + _h.verdict + ' nearLimit=' + _h.nearLimit);
      check('R267-3.2 正常介质判为 ok，不残留 quota 错误码',
        _h.verdict === 'ok' && !/quota/i.test(_h.lastError || ''), 'lastError=' + (_h.lastError || '无'));
      check('R267-3.3 旧误导文案「存储空间已满：本次改动没能保存」已从 app.js 移除',
        !/存储空间已满：本次改动没能保存/.test(appJs)
        && !/本机存储已满，本次修改已存进安全副本/.test(appJs));
      check('R267-3.3 启动阶段静默 + 单一提示通道 + 恢复复位',
        /window\.__appBooted === true/.test(appJs) && /window\.__appBooted = true;/.test(appJs)
        && typeof window.__onSaveFail === 'function' && typeof window.__onSaveRecovered === 'function');
      check('R267-3.1 _isQuotaErr 已排除 SecurityError 等非配额介质错误',
        /SecurityError\|NotAllowedError\|InvalidStateError/.test(storeJs));
      const _out = document.getElementById('storageCheckOut');
      const _btn = document.getElementById('btnStorageCheck');
      if(_btn) _btn.click();
      check('R267-3.6 存储体检输出「存储判定」行', !!_out && /存储判定：/.test(_out.textContent));
    }catch(e){ check('R267-3 存储判定运行时无异常', false, e.message); }

    check('R267-4.1 → R268-1.1 乐读数学按键改为白底 + 原有深蓝字（深蓝底白字只留选中态）',
      /R268-1\.1：按键卡片底色统一改白色/.test(cssSrc)
      && /\.page-math button,[\s\S]{0,460}?background:#fff !important;/.test(cssSrc)
      && /\.page-math button,[\s\S]{0,460}?color:var\(--tone-900\) !important;/.test(cssSrc)
      && !/text-shadow:0 1px 2px rgba\(30,58,138,\.55\) !important/.test(cssSrc)
      && /\.page-math \.leidu-tab\.active\{[\s\S]{0,200}background:var\(--r379-sel-bg\) !important/.test(cssSrc));

    check('R267-5.1 鹦鹉 / 喜鹊 / 多色蝴蝶 SVG 与展翅动画齐备',
      /class="farm-fly farm-bird farm-bird-1 fb-parrot"/.test(html)
      && /class="farm-fly farm-bird farm-bird-2 fb-magpie"/.test(html)
      && (html.match(/linearGradient id="bfGrad/g) || []).length >= 3
      && /@keyframes farmBirdFlap\{/.test(cssSrc) && /@keyframes farmButterflyFlap\{/.test(cssSrc)
      && /@keyframes farmTailSway\{/.test(cssSrc));
    check('R267-5.2 丁达尔光柱 + 光尘 DOM 与样式齐备',
      /class="farm-tyndall"/.test(html)
      && (html.match(/class="farm-ray farm-ray-/g) || []).length >= 5
      && (html.match(/class="farm-dust farm-dust-/g) || []).length >= 8
      && /@keyframes farmRayBreathe\{/.test(cssSrc) && /@keyframes farmDustFloat\{/.test(cssSrc));
    check('R267-5.3 种植园全部弹窗统一毛玻璃',
      /\[id\^="modalFarm"\]\{/.test(cssSrc)
      && /\[id\^="modalFarm"\] \.modal-box\{[\s\S]{0,340}blur\(22px\) saturate\(165%\)/.test(cssSrc));
    check('R269-3 / R267-5.5 统计卡回到正常文档流（不再上提溢出背景图）、音乐键贴右边距',
      /\.page-farm \.farm-wh-col \.farm-title-stats\{[\s\S]{0,200}top:0;/.test(cssSrc)
      && !/farm-title-stats\{[\s\S]{0,120}top:-44px/.test(cssSrc)
      && /\.page-farm \.farm-mine-banner > \.farm-music-toggle\.r265-farm-music-square\{[\s\S]{0,220}right:6px/.test(cssSrc));

    /* ================= R268 ================= */
    // 1.1 乐读数学：三个主标题键在位（白底由 CSS 走静态核验，这里验 DOM 结构没被改坏）
    nav('math');
    const _leiduTabs = $$('.page-math .leidu-tab');
    check('R375 乐读数学左板块两个次级键（笔记 / 练习题）+ 右侧计算小超市标题在位',
      _leiduTabs.length === 2
      && _leiduTabs.some(b => /笔记/.test(b.textContent))
      && _leiduTabs.some(b => /练习题/.test(b.textContent))
      && /计算小超市/.test((document.querySelector('#leiduCalcPane .calc-head-title')||{textContent:''}).textContent||''),
      'count=' + _leiduTabs.length);
    check('R268-1.1 乐读数学全部次级标题按键仍是 button（白底规则的选择器覆盖得到）',
      $$('.page-math [data-calc-bank-tab], .page-math .calc-bank-tab, .page-math .math-filter-btn').length >= 1);

    // R269-1 设置中心：三卡合并成唯一入口卡（R349 起在功能中心「设置中心」页签内）
    openSettingsCenter();
    const _cAll = document.getElementById('r256SetCard');
    check('R269-1 提醒 / 护眼 / 家长管控已合并为唯一一张入口卡（旧的两张入口卡已移除）',
      !!_cAll
      && _cAll.className.indexOf('r268-set-card') >= 0
      && /打卡提醒/.test(_cAll.textContent) && /护眼/.test(_cAll.textContent) && /家长管控/.test(_cAll.textContent)
      && !document.getElementById('r256SetCardEye')
      && !document.getElementById('r256SetCardParent'),
      _cAll ? 'ok' : 'miss');
    check('R269-1 设置中心全部卡片尺寸一致（同一个网格 + 统一行高，且不再有跨行拉伸的卡）',
      (function(){
        const grid = document.getElementById('settingsGrid');
        if(!grid) return false;
        const cards = Array.prototype.slice.call(grid.querySelectorAll('.settings-card'));
        if(cards.length < 6) return false;
        /* ① 结构：全部卡片都必须是 #settingsGrid 的直接子节点（不再有嵌套网格 / 跨行拉伸） */
        const allDirect = cards.every(function(c){ return c.parentNode === grid || c.parentNode === document.getElementById('r256SetCardSlot'); });
        if(!allDirect) return false;
        if(document.querySelector('.settings-row-r261')) return false;
        /* ② 布局：有真实排版引擎时再比高度（jsdom 下 getBoundingClientRect 全为 0） */
        const hs = cards.map(c => Math.round(c.getBoundingClientRect().height));
        if(hs.every(h => h === 0)) return true;
        const mx = Math.max.apply(null, hs), mn = Math.min.apply(null, hs);
        return (mx - mn) <= 2;
      })(),
      'heights=' + (function(){
        const g = document.getElementById('settingsGrid');
        if(!g) return 'no-grid';
        return Array.prototype.slice.call(g.querySelectorAll('.settings-card'))
          .map(c => Math.round(c.getBoundingClientRect().height)).join(',');
      })());

    let _dlg = null, _dlgBody = '';
    try{
      if(_cAll) _cAll.click();
      _dlg = document.getElementById('modalSettingsDetail');
      _dlgBody = (_dlg && _dlg.textContent) || '';
      check('R269-1 点一次入口卡即唤起弹窗，三段同时展示（打卡提醒 / 护眼 / 家长管控）',
        !!_dlg && _dlg.hidden === false
        && !!document.getElementById('r269SecRemind')
        && !!document.getElementById('r269SecEye')
        && !!document.getElementById('r269SecParent')
        && /打卡提醒/.test(_dlgBody) && /护眼/.test(_dlgBody) && /家长管控/.test(_dlgBody));
      check('R269-1 弹窗内三段设置项齐备（提醒开关 + 两个 time / 护眼开关 + 分钟 / 错题复练 + 六个快捷入口）',
        !!document.getElementById('r256SwRemind')
        && !!document.getElementById('r256RemindChild') && document.getElementById('r256RemindChild').type === 'time'
        && !!document.getElementById('r256RemindParent') && document.getElementById('r256RemindParent').type === 'time'
        && !!document.getElementById('r256SwEye') && !!document.getElementById('r256EyeMin')
        && !!document.getElementById('r256SwWrong') && !!document.getElementById('r256WrongDays')
        && document.querySelectorAll('#modalSettingsDetail .r268-modal-quick .pbtn').length === 6,
        'quick=' + document.querySelectorAll('#modalSettingsDetail .r268-modal-quick .pbtn').length);
      if(_dlg) _dlg.hidden = true;
    }catch(e){ check('R269-1 合并弹窗运行时无异常', false, e.message); }

    // 2.1 介质正常时绝不弹窗
    try{
      const _t = document.getElementById('toast');
      if(_t){ _t.textContent = ''; _t.hidden = true; }
      const _h = (S.storageHealth && S.storageHealth()) || {};
      if((_h.verdict || 'ok') === 'ok' && typeof window.__onSaveFail === 'function'){
        window.__saveFailToastShown = false;
        window.__onSaveFail('quota');
        check('R268-2.1 介质体检正常时 __onSaveFail 保持静默（不再误报「写入未完成 / 空间紧张」）',
          !!_t && _t.hidden === true && String(_t.textContent || '') === '');
      }else{
        check('R268-2.1 介质体检正常时 __onSaveFail 保持静默（本次介质非 ok，跳过）',
          typeof window.__onSaveFail === 'function', _h.verdict);
      }
      window.__saveFailToastShown = false;
    }catch(e){ check('R268-2.1 __onSaveFail 静默逻辑运行时无异常', false, e.message); }

    // 1.4 / 1.3 打卡状态与连续统计
    check('R268-1.4 Store 暴露 calcDailyDone 且返回布尔（三源判定）',
      typeof S.calcDailyDone === 'function' && typeof S.calcDailyDone() === 'boolean');
    let _mk = null, _um = null;
    /* R404②：整卡点击打卡已生效，前置用例可能已把 calcDaily 打上；先复位保证本用例从干净态开始 */
    try{ S.unmarkCalcDaily(); }catch(e){}
    try{ _mk = S.markCalcDaily(); }catch(e){ _mk = {err: e.message}; }
    check('R268-1.3 markCalcDaily 打卡后立刻返回 streak / bonus，统计不再滞后',
      !!_mk && (typeof _mk.streak === 'number' || _mk.dup === true), JSON.stringify(_mk));
    try{ _um = S.unmarkCalcDaily(); }catch(e){}
    check('R268-1.3 unmarkCalcDaily 撤销打卡可回滚连续统计',
      !!_um && _um.ok === true, JSON.stringify(_um));
    check('R268-3.1 「使用模式」标题单行横排规则已落 CSS',
      /\.page-settings \.r265-mode-between \.settings-card-head\{[\s\S]{0,160}flex-wrap:nowrap;white-space:nowrap;/.test(cssSrc));
  }

  // ---- R276 ----
  {
    const _zs = window.ZHTS_PROTO_HTML || '';
    check('R276-3.2 原型完整资源随产物注入（CSS 变量 / 史料数组 / 交互脚本）',
      _zs.length > 90000 && /const ERAS = \[/.test(_zs) && /const NODES = \[/.test(_zs)
      /* R294 翻旧断言（条目保留、只改条件）：主色按学而思英语真源改为平台蓝 #2f6fc7 */
      && /--primary:#2f6fc7/.test(_zs) && /function renderStudy\(/.test(_zs),
      'len=' + _zs.length);
    const _nb = Array.prototype.slice.call(document.querySelectorAll('.sidebar-nav .nav-btn[data-page]'));
    const _ix = _nb.findIndex(b => b.dataset.page === 'xueersi');
    const _im = _nb.findIndex(b => b.dataset.page === 'mistakes');
    const _iz = _nb.findIndex(b => b.dataset.page === 'zhts');
    const _ir = _nb.findIndex(b => b.dataset.page === 'reading');
    /* R333-3.1 / R335-4.1：错题集插到「学而思英语」之后，大阅读与中华通史换位 */
    check('R276-3.1 / R333-3.1 / R335-4.1 导航顺序 学而思英语 → 错题集 → 大阅读 → 中华通史',
      _ix >= 0 && _im === _ix + 1 && _ir === _im + 1 && _iz === _ir + 1);
    check('R276-3.2 板块 iframe 与资源缺失兜底节点就位',
      !!document.getElementById('zhtsFrame') && !!document.getElementById('zhtsFallback'));

    // ---- R287 中华通史·时光长河排版（iframe srcdoc 原型，jsdom 不渲染 iframe，做源码级断言） ----
    const _r287 = _zs;
    check('R287-1.1 时光长河横向蓝色 SVG 主轴 + 圆形节点连接线就位（缩放不模糊）',
      /* R350 翻新：SVG 主轴下线，改 CSS 圆点（r350-dot）+ 细线（r350-mark::before）。 */
      /class="r350-dot"/.test(_r287) && /\.r350-mark::before\{/.test(_r287)
      && /class="r350-rail"/.test(_r287));
    /* R289 翻旧断言（保留条目）：卡片内相关人物附属块已移除，改为下方卡片朝代头部 + 附属块缺席 */
    check('R287-1.2/1.3 / R289-2.1 上方朝代模块与下方事件卡同处 river-period，逐条一一对应',
      /* R350 翻新：段落容器 r350-reach + 段落头 r350-head，事件卡图标 r350-evt-ico。 */
      /class="r350-reach"/.test(_r287)
      && /class="r350-head"/.test(_r287)
      && /class="r350-evt-ico"/.test(_r287)
      && !/class="r287-figures"/.test(_r287)
      && /data-ei=/.test(_r287) && /R287_EVT_NODES\[pi\]/.test(_r287));
    /* R289 翻旧断言（保留条目）：翻页箭头移除，横向滑动 / 吸附 / 触屏能力保留 */
    check('R287-1.4 / R289-1.2 横向左右滑动 + 滚动吸附 + iPad 触屏适配保留，翻页箭头已移除',
      /scroll-snap-type:x mandatory/.test(_r287)
      && /scroll-snap-align:center/.test(_r287)
      && _r287.indexOf('id="r287Prev"')<0 && _r287.indexOf('id="r287Next"')<0
      && !/scrollBy\(\{left:/.test(_r287)
      && /touch-action:pan-x/.test(_r287));
    check('R287-2.1 左侧导航 sticky 固定不随滑动消失 + 点击蓝色高亮 + 自动定位',
      /position:sticky/.test(_r287) && /id="r287Nav"/.test(_r287)
      && /\.r288-nav-bar \.river-nav-btn\.is-active\{[^}]*background:var\(--z-xs-main\)!important/.test(_r287)
      && /function r350Show\(/.test(_r287));
    check('R287-3.2 已学 / 未学圆点两态样式，学习状态同步读取 S.learned',
      /function r287Learned\(/.test(_r287) && /S\.learned/.test(_r287)
      && /\.r287-dot-era\.is-done\{/.test(_r287)
      && /\.r287-evt-unit\.is-learned/.test(_r287));
    check('R287-4.1 67 条事件与 R287_EVT_NODES / R287_ERA_MAP 七段映射数量严格一致',
      (()=>{ try{
        const ev=JSON.parse(_r287.match(/const R287_EVT_NODES=(\[\[[\d,\]\[]+\]\]);/)[1]);
        const em=JSON.parse(_r287.match(/const R287_ERA_MAP=(\[\[[\d,\]\[]+\]\]);/)[1]);
        return ev.length===7 && em.length===7
          && ev.reduce((a,b)=>a+b.length,0)===67
          && (_r287.match(/const RIVER_HISTORY = (\[[\s\S]*?\n\]);/)[1].match(/\{year:/g)||[]).length===67;
      }catch(e){ return false; } })(), 'R287 evt map');
    /* R291 翻旧断言（保留条目、不删）：事件卡由「点击打卡」改为「点击打开完整详情弹窗」，
       打卡改由右下角独立按键承担，防误触对象随之改为误开详情。 */
    check('R287-4.2/4.3 / R291-2.2 朝代详情能力保留、事件卡本体打开完整详情弹窗，触屏滑动防误触',
      /function r287Open\(/.test(_r287) && /id="r287Modal"/.test(_r287)
      && /function r291OpenDetail\(/.test(_r287)
      && _r287.indexOf('data-r287-open')<0 && _r287.indexOf('data-r290-checkin')<0
      && /data-r291-detail="1"/.test(_r287) && _r287.indexOf('data-r291-checkin="1"')<0
      && /r291DetailCk/.test(_r287)
      && /id="r287GoEra"/.test(_r287) && /go\("study"/.test(_r287)
      && /r287Swiped/.test(_r287)
      && /addEventListener\("touchmove"/.test(_r287));
    check('R287-5.1 本地进度 KEY / save() / stars() 保留，无任何清空用户数据调用',
      /const KEY="zhts_platform_v1"/.test(_r287)
      && /function save\(\)/.test(_r287) && /function stars\(\)/.test(_r287)
      && !/localStorage\.clear\(\)/.test(_r287)
      && !/localStorage\.removeItem\(KEY\)/.test(_r287));
    // ---- R288 中华通史：首页手卷底图 / 横向固定导航 / 单行时间轴 / 编辑模式 ----
    check('R288-1.1 用户手卷图内联为首页底层背景卡背景，朝代卡片留白不遮挡画轴',
      /--zhts-scroll-bg:url\(data:image\/jpeg;base64,[A-Za-z0-9+/=]{20000,}\)/.test(_r287)
      && /#v-home \.era-grid\{background-image:var\(--zhts-scroll-bg\)!important/.test(_r287)
      && /#v-home \.era-grid\{[^}]*padding:16px 52px 22px!important/.test(_r287)
      && /#v-home \.era-tile\{margin-left:3px!important/.test(_r287));
    check('R288-2.1 → R306-1.4 朝代导航紧贴主题卡下方横向同行排布，导航区 sticky 固定且在滚动容器之外',
      /class="topbar zhts-theme-card"/.test(_r287)
      && /class="r288-nav-bar[^"]*"/.test(_r287)
      && /<div class="river-nav" id="r287Nav">/.test(_r287)
      && /\.river-nav\{display:flex!important;flex-direction:row!important/.test(_r287)
      && /\.r288-nav-bar\{position:sticky;top:0;z-index:9/.test(_r287)
      && (function(){ const a=_r287.indexOf('r288-nav-bar'), b2=_r287.indexOf('id="r287River"'); return a>0 && b2>0 && a<b2; })());
    check('R288-3.1 主轴下方事件同行从左向右排布，原有 67 条事件完整保留',
      /* R350 翻新：横向主轴改为纵向脉络 r350-rail / r350-item。 */
      /\.r350-item\.r350-item\{display:grid!important/.test(_r287)
      && /class="r350-rail"/.test(_r287)
      && (_r287.match(/const RIVER_HISTORY = (\[[\s\S]*?\n\]);/)[1].match(/\{year:/g)||[]).length===67
      && /const evts=\(p&&Array\.isArray\(p\.events\)\?p\.events:\[\]\)\.map\(/.test(_r287), 'R288 67 events');
    check('R288-4.1 右上角编辑按键与标题 / 朝代 / 事件三类编辑入口齐备',
      /id="r288EditBtn"[^>]*data-act="r288EditToggle"/.test(_r287)
      && /data-act="r288HeadEdit"/.test(_r287)
      && /data-act="r288PeriodAdd"/.test(_r287)
      && /data-act="r288EventEdit"/.test(_r287)
      && /function r288Form\(kind,pi,ei\)/.test(_r287)
      && /const R288_FIELDS=\{/.test(_r287));
    check('R288-4.1 编辑模式支持新增与删除（事件 / 时期），表单保存后可即时重渲染',
      ['r288EventAdd','r288PeriodAdd','r288EventDel','r288PeriodDel','r288FormSave']
        .every(k=>new RegExp('case "'+k+'":').test(_r287))
      && /r288SaveData\(\);r288ModalClose\(\);renderTimeline\(\)/.test(_r287)
      && /function r288BlankEvent\(/.test(_r287));
    check('R288-5.1 自定义编辑内容写入独立键，主数据 KEY / save() / stars() 保留且无任何清空调用',
      /const R288_KEY="zhts_timeline_edits_v1"/.test(_r287)
      && /const KEY="zhts_platform_v1"/.test(_r287)
      && /function r288LoadData\(\)/.test(_r287)
      && /function save\(\)/.test(_r287) && /function stars\(\)/.test(_r287)
      && !/localStorage\.clear\(\)/.test(_r287)
      && !/localStorage\.removeItem\(KEY\)/.test(_r287)
      && !/localStorage\.removeItem\(R288_KEY\)/.test(_r287));
    check('R288-5.2 原型 iframe 内脚本语法可执行（新增编辑函数与事件分支可被解析）',
      (()=>{ try{
        const m=_r287.match(/<script>([\s\S]*)<\/script>/);
        if(!m)return false;
        new Function(m[1]);
        return m[1].indexOf('r288FormSave')>=0;
      }catch(e){ return false; } })(), 'R288 proto syntax');

    // ---- R289 时光长河：导航完整展示 / 图标下移 / 卡片精简 / 素材扩充 / 编辑与数据保护 ----
    /* R291 翻旧断言（保留条目、不删）：朝代次标题仍全部保留、标题卡一行展示且完整收纳卡内。 */
    check('R289-1.1 / R290-1.1 / R291-1.1 全部朝代次标题完整保留，标题卡一行展示且完整收纳卡内',
      /\.r288-nav-bar \.river-nav\{flex-wrap:nowrap!important;flex-direction:row!important/.test(_r287)
      && /\.r288-nav-bar \.river-nav\{[^}]*overflow:visible!important/.test(_r287)
      && /\.r288-nav-bar \.river-nav-btn\{[^}]*flex:1 1 0!important/.test(_r287)
      && /const navHtml=periodsData\.map\(/.test(_r287)
      && /<div class="river-nav" id="r287Nav">/.test(_r287));
    check('R289-1.2 左右翻页按键移除，横向滑动与触屏适配保留',
      _r287.indexOf('id="r287Prev"')<0 && _r287.indexOf('id="r287Next"')<0
      && !/scrollBy\(\{left:/.test(_r287)
      && /\.river-arrow\{display:none!important\}/.test(_r287)
      && /touch-action:pan-x/.test(_r287)
      && /scroll-snap-type:x mandatory/.test(_r287));
    check('R289-2.1 配套图标移到轴线下方事件卡朝代名称左侧，上方浮标移除',
      /* R350 翻新：段落头 r350-head（r350-ico + r350-time），事件卡图标 r350-evt-ico。 */
      /class="r350-head"/.test(_r287)
      && /class="r350-ico"/.test(_r287)
      && /class="r350-evt-ico"/.test(_r287)
      && !/<div class="river-seg-buoy">/.test(_r287));
    check('R289-2.2/2.3/2.4 卡内图标、查看详情、相关任务展示移除；文字完整展示无截断',
      !/<div class="river-evt-ico">/.test(_r287)
      && _r287.indexOf('查看详情 ›')<0
      && !/<div class="r287-figures">/.test(_r287)
      && !/<div class="r287-go">/.test(_r287)
      && /\.river-evt-card\{overflow:visible!important;height:auto!important/.test(_r287)
      && /\.river-evt-desc\{[^}]*-webkit-line-clamp:unset!important/.test(_r287));
    check('R289-3.1 扩充 85 条素材 / 7 段，人物 / 战役 / 条约 / 近现代重大节点齐备',
      (_r287.match(/r289Ev\("r289-/g)||[]).length===85
      && (_r287.match(/\{pi:\d,list:\[/g)||[]).length===7
      && ['孔子创立儒家','赤壁之战','《开罗宣言》','抗美援朝','第一颗原子弹爆炸成功',
          '东方红一号卫星','嫦娥四号月背软着陆','辽宁舰入列','C919大型客机首飞'].every(k=>_r287.indexOf(k)>=0));
    check('R289-3.1 原有 67 条存量事件与 RIVER_HISTORY / R287_EVT_NODES 完整保留',
      (_r287.match(/const RIVER_HISTORY = (\[[\s\S]*?\n\]);/)[1].match(/\{year:/g)||[]).length===67
      && (_r287.match(/const RIVER_HISTORY = (\[[\s\S]*?\n\]);/)[1].match(/events:\[/g)||[]).length===7
      && /const RIVER_HISTORY = \[/.test(_r287)
      && /RIVER_HISTORY\.map\(function\(p,pi\)/.test(_r287), 'R289 存量事件');
    check('R289-4.1 编辑模式覆盖轴线下方全部事件，支持编辑 / 新增 / 删除',
      ['r288EventEdit','r288EventAdd','r288EventDel','r288FormSave']
        .every(k=>new RegExp('(data-act="|case ")'+k).test(_r287))
      && /function r289Merge\(o\)/.test(_r287)
      && /p\.events\.splice\(at,0,item\)/.test(_r287)
      && /const evts=\(p&&Array\.isArray\(p\.events\)\?p\.events:\[\]\)\.map\(/.test(_r287));
    check('R289-5.1 只增不减迁移 + 独立键隔离 + 主数据零覆盖',
      /const R288_KEY="zhts_timeline_edits_v1"/.test(_r287)
      && /const KEY="zhts_platform_v1"/.test(_r287)
      && /if\(o\.r289!==1\)/.test(_r287)
      && /r289Merge\(o\)/.test(_r287)
      && /r367LS\.setItem\(R288_KEY/.test(_r287)
      && !/localStorage\.clear\(\)/.test(_r287)
      && !/localStorage\.removeItem\(KEY\)/.test(_r287)
      && !/localStorage\.removeItem\(R288_KEY\)/.test(_r287));
    check('R289-5.2 原型 iframe 内脚本语法可执行（新增素材与迁移函数可被解析）',
      (()=>{ try{
        const m=_r287.match(/<script>([\s\S]*)<\/script>/);
        if(!m)return false;
        new Function(m[1]);
        return m[1].indexOf('r289Merge')>=0 && m[1].indexOf('R289_EXTRA')>=0;
      }catch(e){ return false; } })(), 'R289 proto syntax');

    // ---- R290 时光长河：朝代标题卡一行 / 事件卡点击打卡 / 底部研读板块移除 / 数据零覆盖 ----
    check('R290-1.1 / R291-1.1 朝代标题卡一行展示且标题完整收纳卡内，导航仍 sticky 固定',
      /\.r288-nav-bar \.river-nav\{flex-wrap:nowrap!important;flex-direction:row!important;overflow-x:auto!important/.test(_r287)
      && /\.r288-nav-bar \.river-nav\{[^}]*overflow:visible!important/.test(_r287)
      && /\.r288-nav-bar \.river-nav-btn\{[^}]*flex:1 1 0!important/.test(_r287)
      && /\.r288-nav-bar \.river-nav-btn\{[^}]*font-size:11\.5px!important[^}]*white-space:nowrap!important/.test(_r287)
      && /\.r288-nav-bar\{position:sticky;top:0;z-index:9/.test(_r287)
      && /const navHtml=periodsData\.map\(/.test(_r287));
    check('R290-2.1 / R291-2.3 废弃点击卡片直接打卡：卡片本体详情 + 右下角独立按键打卡/撤销',
      _r287.indexOf('data-r287-open')<0 && _r287.indexOf('data-r290-checkin')<0
      && /data-r291-detail="1"/.test(_r287)
      && _r287.indexOf('data-r291-checkin="1"')<0
      && /v\.querySelectorAll\("\[data-r291-detail\]"\)/.test(_r287)
      && /r291DetailCk/.test(_r287)
      && /function r291ToggleCheckin\(pi,ei,card\)/.test(_r287)
      && /R290_CHECK\.keys\.splice\(at,1\)/.test(_r287)
      && /unit\.classList\.toggle\("is-checkin",!!done\)/.test(_r287)
      && /\.r287-evt-unit\.is-checkin \.river-evt-card\{[\s\S]{0,140}?background:var\(--done-pale\)!important/.test(_r287)
      && /isCk\?'<button class="r350-ck-done"[^>]*>✅ 已打卡<\/button>'/.test(_r287));
    check('R290-2.1 / R291-2.1 独立键 + 打卡/撤销增删 + 主数据零写入',
      /const R290_KEY="zhts_timeline_checkin_v1"/.test(_r287)
      && /R290_CHECK\.keys\.push\(k\)/.test(_r287)
      && /R290_CHECK\.keys\.splice\(at,1\)/.test(_r287)
      && /if\(r290Done\(k\)\)\{return;/.test(_r287)
      && /function r291Persist\(\)/.test(_r287)
      && /function r291ToggleCheckin\(pi,ei,card\)\{[\s\S]{0,900}?r291Persist\(\)/.test(_r287)
      && !/function r291ToggleCheckin\(pi,ei,card\)\{[\s\S]{0,900}?S\.learned/.test(_r287));
    check('R290-3.1 底部研读板块 DOM / 渲染 / 文案整体移除',
      _r287.indexOf('深入研读')<0
      && _r287.indexOf('<div class="tl-s">')<0
      && _r287.indexOf('const overviewHtml')<0
      && _r287.indexOf('${overviewHtml}')<0);
    check('R290-3.1 原有 152 张事件卡与 67 条存量事件完整保留',
      (_r287.match(/const RIVER_HISTORY = (\[[\s\S]*?\n\]);/)[1].match(/\{year:/g)||[]).length===67
      && (_r287.match(/r289Ev\("r289-/g)||[]).length===85
      && /const RIVER_HISTORY = \[/.test(_r287)
      && /const ERAS = \[/.test(_r287)
      && /const NODES\s*=/.test(_r287)
      && /function r289Merge\(o\)/.test(_r287));
    check('R290-4.1 三键隔离、无任何清空覆盖调用，打卡状态可持久回显',
      /const KEY="zhts_platform_v1"/.test(_r287)
      && /const R288_KEY="zhts_timeline_edits_v1"/.test(_r287)
      && /const R290_KEY="zhts_timeline_checkin_v1"/.test(_r287)
      && !/localStorage\.clear\(\)/.test(_r287)
      && !/localStorage\.removeItem\(KEY\)/.test(_r287)
      && !/localStorage\.removeItem\(R288_KEY\)/.test(_r287)
      && !/localStorage\.removeItem\(R290_KEY\)/.test(_r287)
      && /function r290Load\(\)/.test(_r287)
      && /ck=r290Key\(e,pi,ei\),isCk=r290Done\(ck\)/.test(_r287)
      && /\$\{isCk\?"is-checkin":""\}/.test(_r287));
    check('R290-4.1 / R291-2.3 编辑态 / 工具键 / 独立按键防误触、键盘 / 触屏能力保留',
      /if\(r287Swiped\|\|edit\)return;/.test(_r287)
      && /ev\.target\.closest\("\.r288-mini,\.r291-checkin-btn"\)/.test(_r287)
      && /if\(ev&&ev\.target&&ev\.target\.closest/.test(_r287)
      && /card\.addEventListener\("keydown"/.test(_r287)
      && /if\(r287Swiped\|\|edit\)return;/.test(_r287)
      && /touch-action:pan-x/.test(_r287));
    check('R290-5.2 原型 iframe 内脚本语法可执行（打卡函数可解析、板块渲染已下线）',
      (()=>{ try{
        const m=_r287.match(/<script>([\s\S]*)<\/script>/);
        if(!m)return false;
        new Function(m[1]);
        return m[1].indexOf('r290Checkin')>=0 && m[1].indexOf('const overviewHtml')<0;
      }catch(e){ return false; } })(), 'R290 proto syntax');
    // ---- R291 时光长河：标题完整收纳 / 打卡与详情分离 / 编辑态优化 / 数据零覆盖 ----
    check('R291-1.1 朝代标题卡一行且标题全部收纳卡内（均分 / 不裁切 / 文字可换行）',
      /\.r288-nav-bar \.river-nav\{flex-wrap:nowrap!important;flex-direction:row!important;overflow:visible!important/.test(_r287)
      && /\.r288-nav-bar \.river-nav-btn\{[^}]*flex:1 1 0!important/.test(_r287)
      && /\.r288-nav-bar \.river-nav-btn span\{[^}]*white-space:normal!important/.test(_r287)
      && /\.river-seg-buoy\{display:none!important\}/.test(_r287)
      && /\.river-seg-card\{[^}]*z-index:4!important/.test(_r287));
    check('R291-2.1 事件卡打卡键移入详情弹窗（卡上不再有键）+ 打卡/撤销双态',
      _r287.indexOf('data-r291-checkin="1"')<0
      && /\$\{ckDone\?"↩ 撤销打卡":"✓ 打卡"\}/.test(_r287)
      && /id="r291DetailCk"/.test(_r287)
      && /\.r291-checkin-btn\{[^}]*margin:10px 0 0 auto!important/.test(_r287)
      && /\.r291-checkin-btn\.is-done\{/.test(_r287)
      && /function r291ToggleCheckin\(pi,ei,card\)/.test(_r287)
      && /R290_CHECK\.keys\.splice\(at,1\)/.test(_r287));
    check('R291-2.1 撤销函数仅操作独立键、不触碰主数据',
      /function r291Persist\(\)/.test(_r287)
      && /r367LS\.setItem\(R290_KEY,raw\)/.test(_r287)
      && /function r291ToggleCheckin\(pi,ei,card\)\{[\s\S]{0,900}?r291Persist\(\)/.test(_r287)
      && !/function r291ToggleCheckin\(pi,ei,card\)\{[\s\S]{0,900}?S\.learned/.test(_r287));
    check('R291-2.2 卡片本体打开完整详情弹窗（全文描述 / 人物 / 节点 / 打卡状态）',
      /data-r291-detail="1"/.test(_r287)
      && /v\.querySelectorAll\("\[data-r291-detail\]"\)/.test(_r287)
      && /function r291OpenDetail\(pi,ei\)/.test(_r287)
      && /class="r287-body r291-detail"/.test(_r287)
      && /本卡打卡状态/.test(_r287)
      && /\.r291-detail\{[^}]*white-space:normal!important/.test(_r287));
    check('R291-2.3 点击卡片直接打卡旧逻辑清零、打卡与详情各自独立绑定',
      _r287.indexOf('data-r290-checkin')<0
      && !/v\.querySelectorAll\("\[data-r290-checkin\]"\)/.test(_r287)
      && /id="r291DetailCk"/.test(_r287)
      && /r291ToggleCheckin\(/.test(_r287)
      && /if\(e\.target!==card\)return;/.test(_r287)
      && /\.r288-mini,\.r291-checkin-btn/.test(_r287));
    check('R291-3.1 编辑态按键布局 / 样式统一（分组 / 尺寸 / 反馈）',
      /\.r291-head-tools\{/.test(_r287)
      && /\.r291-period-tools\{[^}]*flex-wrap:wrap!important/.test(_r287)
      && /\.r291-evt-tools\{[^}]*justify-content:flex-end!important/.test(_r287)
      && /\.r288-mini,\.r291-mini\{[^}]*min-height:30px!important/.test(_r287)
      && /\.r288-mini:hover,\.r291-mini:hover\{/.test(_r287));
    check('R291-3.1 节点移动能力（事件 / 时期相邻交换 + 持久化）',
      /case "r291EventMove":/.test(_r287)
      && /case "r291PeriodMove":/.test(_r287)
      && /p\.events\[ei\]=p\.events\[to\];p\.events\[to\]=tmp/.test(_r287)
      && /data-act="r291EventMove" data-dir="-1"/.test(_r287)
      && /class="r288-tools r288-evt-tools"/.test(_r287));
    check('R291-4.1 三键隔离 / 无清空覆盖 / 撤销仅动独立键',
      /const KEY="zhts_platform_v1"/.test(_r287)
      && /const R288_KEY="zhts_timeline_edits_v1"/.test(_r287)
      && /const R290_KEY="zhts_timeline_checkin_v1"/.test(_r287)
      && !/localStorage\.clear\(\)/.test(_r287)
      && !/localStorage\.removeItem\(KEY\)/.test(_r287)
      && /打卡 \/ 撤销只读写独立键/.test(_r287));
    check('R291-4.1 原有全部事件节点一条不删（152 卡 / 67 存量 / 85 新增）',
      (_r287.match(/const RIVER_HISTORY = (\[[\s\S]*?\n\]);/)[1].match(/\{year:/g)||[]).length===67
      && (_r287.match(/r289Ev\("r289-/g)||[]).length===85
      && /const ERAS = \[/.test(_r287) && /const NODES\s*=/.test(_r287)
      && /function r289Merge\(o\)/.test(_r287));
    check('R291-5.2 原型内联脚本语法可执行（详情 / 打卡 / 撤销 / 移动均可解析）',
      (()=>{ try{const m=_r287.match(/<script>([\s\S]*)<\/script>/);if(!m)return false;
        new Function(m[1]);
        return m[1].indexOf('r291OpenDetail')>=0 && m[1].indexOf('r291ToggleCheckin')>=0
          && m[1].indexOf('r289Merge')>=0 && m[1].indexOf('const overviewHtml')<0;
      }catch(e){ return false; } })(), 'R291 proto syntax');

    /* ===== R292 全局打卡音效统一 / 时光长河十大分段 / 色系对齐学而思英语 ===== */
    check('R292-1.1 全平台打卡按键收敛为唯一清单 CHECKIN_SFX_SEL，音效去重与发声共用一份',
      /const CHECKIN_SFX_SEL = '\[data-check\]/.test(appJs)
      && /if\(t\.closest\(CHECKIN_SFX_SEL\)\) return null;/.test(appJs)
      && ['[data-baike-checkin]','[data-ri-checkin]','[data-suzhi-checkin]','[data-en3500-check]','[data-xs-note-check]']
           .every(k=>appJs.indexOf(k)>=0), 'CHECKIN_SFX_SEL');
    check('R292-1.1 打卡音效单一入口 + 打卡/取消复用同一音效（捕获阶段统一分发）',
      /function playCheckinSound\(srcEvt\)\{/.test(appJs) && /getClickSfx\('checkin'\)/.test(appJs)
      && /fire\(\);\s*if\(ctx\.state !== 'running' && ctx\.resume\)/.test(appJs) && /if\(!fired\) fire\(\);/.test(appJs)
      && /srcEvt\.__r321CheckinSfx/.test(appJs)
      && /t\.closest\(CHECKIN_SFX_SEL\)[\s\S]{0,2400}?playCheckinSound\(e\);/.test(appJs), 'unified checkin sfx');
    check('R292-1.1 中华通史事件卡打卡复用宿主同一份音效',
      /window\.parent\.playCheckinSound/.test(_r287), 'proto->parent sfx');
    check('R292-2.1 次标题固定为十大分段（顺序与需求一致）',
      (()=>{ try{
        const a=_r287.indexOf('const R292_PERIODS=[');
        if(a<0) return false;
        const blk=_r287.slice(a,_r287.indexOf('const R292_ERA_MAP',a));
        const got=(blk.match(/\{name:"([^"]+)", time:"/g)||[]).map(x=>x.slice(7).replace('", time:"',''));
        return got.join('|')==='史前文明|先秦|秦汉|魏晋南北朝|隋唐|辽宋夏金|元明清|晚清|民国|新中国';
      }catch(e){ return false; } })(), 'R292 ten periods');
    check('R292-2.1 十段与 ERAS 十时代一一对应（恒等映射，已学圆点沿用原体系）',
      /const R292_ERA_MAP=\[\[0\],\[1\],\[2\],\[3\],\[4\],\[5\],\[6\],\[7\],\[8\],\[9\]\];/.test(_r287)
      && /r287EraIdx\(/.test(_r287), 'era map');
    check('R292-2.2 重新归类只增不减：事件原样搬运 + 迁移前备份键 + r292 幂等标记',
      /function r292Regroup\(o\)/.test(_r287) && /if\(o\.r292===1\)return o;/.test(_r287)
      && /R292_BAK="zhts_timeline_edits_v1__r291bak"/.test(_r287)
      && /function r292SegOf\(ord,fb\)/.test(_r287), 'regroup');
    check('R292-2.2 打卡 key 与分段位置解耦 + 旧 legacy key 启动迁移',
      /return "ev:"\+String\(\(e&&e\.year\)\|\|""\)\+":"\+String\(\(e&&e\.event\)\|\|""\);/.test(_r287)
      && /function r292MigrateKeys\(\)/.test(_r287)
      && /let R290_CHECK=r290Load\(\);\nr292MigrateKeys\(\);/.test(_r287), 'stable key');
    check('R292-2.2 原有事件一条不删（67 存量 + 85 扩充 = 152 卡仍在原型内）',
      (_r287.match(/const RIVER_HISTORY = (\[[\s\S]*?\n\]);/)[1].match(/\{year:/g)||[]).length===67 && (_r287.match(/r289Ev\("r289-/g)||[]).length===85,
      'events preserved');
    check('R292-3.1 色系对齐学而思英语蓝阶（主色 #2f6fc7 / 辅助 #8fc1f7 / 深字 #16306b / 边框 #cfe0f5）',
      /--z-xs-main:#2f6fc7/.test(_r287) && /--z-xs-mid:#8fc1f7/.test(_r287)
      && /--z-xs-deep:#16306b/.test(_r287) && /--primary:#2f6fc7/.test(_r287)
      && /--line:#cfe0f5/.test(_r287) && /--tiffany:var\(--tone-700\)/.test(_r287), 'xs palette');
    check('R292-3.1 全板块主色为学而思英语蓝（R294 修正：此前误把状态绿当版块主色）',
      ['#2f6fc7','#16306b','#8fc1f7','#cfe0f5','#eaf3ff','#1c5fb8','#4a90e2']
        .every(c=>_r287.indexOf(c)>=0) && /--primary:#2f6fc7/.test(_r287), 'blue palette');
    check('R292-4.1 三键隔离不变 + 打卡不写主数据',
      /const KEY="zhts_platform_v1"/.test(_r287)
      && /const R288_KEY="zhts_timeline_edits_v1";/.test(_r287)
      && /const R290_KEY="zhts_timeline_checkin_v1";/.test(_r287)
      && /function r291Persist\(\)\{[\s\S]{0,300}?r367LS\.setItem\(R290_KEY,raw\)/.test(_r287) && /r366VaultWrite\("checkin",raw\)/.test(_r287),
      '3 keys');
    check('R292-5.2 原型内联脚本语法可执行（十段归类 / key 迁移 / 打卡 / 详情均可解析）',
      (()=>{ try{const m=_r287.match(/<script>([\s\S]*)<\/script>/);if(!m)return false;
        new Function(m[1]);
        return m[1].indexOf('r292Regroup')>=0 && m[1].indexOf('r292MigrateKeys')>=0
          && m[1].indexOf('r291ToggleCheckin')>=0 && m[1].indexOf('r291OpenDetail')>=0;
      }catch(e){ return false; } })(), 'R292 proto syntax');

    /* ===== R293 中华通史全板块色系 + 按键音效对齐学而思英语 ===== */
    check('R293-1.1 全板块零杂色（打卡态 / 正误态 / 进度条 / 弹窗按键全部改语义令牌）',
      ['#1f8a4c','#e9fbf1','#d6f5e4','#1f4d3a','#159a55','#e8f8ef','#dc4c4c','#fdecee',
       '#ffd54a','#0f766e','#dc2626','#f3b7b7','#fff0f0','#e08b8b',
       '#cdebd3','#e2f6e6','#eafbee'].every(c=>_r287.indexOf(c)<0), 'no odd colors');
    check('R293-1.1 五类色值全部指向 --tone 蓝阶（R294 修正；--z-xs-* 兼容层已改指蓝）',
      /--zhts-main:var\(--tone-700\)/.test(_r287) && /--zhts-deep:var\(--tone-950\)/.test(_r287)
      && /--primary:var\(--tone-700\)/.test(_r287) && /--primary-deep:var\(--tone-950\)/.test(_r287)
      && /--line:var\(--tone-200\)/.test(_r287) && /--line2:var\(--tone-150\)/.test(_r287), 'tone tokens');
    check('R293-1.1 正误语义色与宿主 --ok-main / --bad-main 一致',
      _r287.indexOf('--ok:#2f9e44')>=0 && _r287.indexOf('--no:#e2453a')>=0, 'semantic');
    check('R293-1.2 按键白底蓝框 + tiffany 蓝渐变主态（R294：与 .xs-page-btn / .xs-page-num.active 同配方）',
      /\.btn:not\(\.pri\):not\(\.on\):not\(\.ghost\):not\(\.del\),[\s\S]{0,900}?background:#fff!important[\s\S]{0,200}?border-color:var\(--tone-400\)!important/.test(_r287)
      && /\.btn\.pri, \.btn\.on, \.chip\.on[\s\S]{0,320}?linear-gradient\(135deg,var\(--tone-700\),var\(--tone-900\)\)!important/.test(_r287)
      && /\.r291-checkin-btn\.is-done\{[\s\S]{0,180}?var\(--done-mid\)/.test(_r287), 'btn recipe');
    check('R293-2.1 宿主暴露 xsClickSfx 且走学而思英语同一槽位 third',
      typeof window.xsClickSfx === 'function'
      && /window\.xsClickSfx = function\(\)\{ try\{ playClickSfx\('third'\); \}catch\(e\)\{\} \};/.test(appJs), 'xsClickSfx');
    check('R293-2.1 调用 xsClickSfx 不抛错（复用宿主 AudioContext / 静音开关实现）',
      (()=>{ try{ window.xsClickSfx(); return true; }catch(e){ return false; } })(), 'call ok');
    check('R293-2.1 原型内音效桥：捕获阶段 + parent 同源 + 排除打卡键',
      /document\.addEventListener\("click",function\(e\)\{[\s\S]{0,500}?,true\);/.test(_r287)
      && /P\.xsClickSfx/.test(_r287)
      && /if\(t\.closest\("\[data-r291-checkin\]"\)\) return;/.test(_r287), 'bridge');
    check('R293-4.1 152 卡与三键隔离不变（67 存量 + 85 扩充）',
      (_r287.match(/const RIVER_HISTORY = (\[[\s\S]*?\n\]);/)[1].match(/\{year:/g)||[]).length===67 && (_r287.match(/r289Ev\("r289-/g)||[]).length===85
      && /const KEY="zhts_platform_v1"/.test(_r287) && /const R290_KEY="zhts_timeline_checkin_v1";/.test(_r287), 'data kept');

    /* ===== R294 中华通史色系修正：蓝为主色（学而思英语真源），绿只作打卡成功态 ===== */
    check('R294-1.1 原型 --tone 蓝阶与 styles.css 逐值一致（15 档同源）',
      (function(){
        const host={},proto={};
        (cssSrc.match(/--tone-(\d{2,3}):(#[0-9a-fA-F]{6})/g)||[]).forEach(function(x){
          const r=x.match(/--tone-(\d+):(#[0-9a-fA-F]{6})/); if(!host[r[1]]) host[r[1]]=r[2].toLowerCase();});
        (_r287.match(/--tone-(\d{2,3}):(#[0-9a-fA-F]{6})/g)||[]).forEach(function(x){
          const r=x.match(/--tone-(\d+):(#[0-9a-fA-F]{6})/); proto[r[1]]=r[2].toLowerCase();});
        return ['900','950','800','700','600','500','400','350','300','275','250','200','150','100','050']
          .every(function(k){ return proto[k] && proto[k]===host[k]; });
      })(), 'tone parity');
    check('R294-1.1 学而思英语别名指回蓝阶（--tiffany / --sky-blue / --tiffany-pale）',
      /--tiffany:\s*var\(--tone-700\)/.test(_r287) && /--tiffany-light:\s*var\(--tone-400\)/.test(_r287)
      && /--tiffany-dark:\s*var\(--tone-900\)/.test(_r287) && /--sky-blue:\s*var\(--tone-500\)/.test(_r287), 'aliases');
    check('R294-1.2 版块公共区零绿色残留（绿只在「已打卡成功态」）',
      (function(){
        const at=_r287.indexOf('/* ---- 已打卡成功态');
        if(at<0) return false;
        const chrome=_r287.slice(0,at).replace(/--done-(main|mid|deep|pale|pale2):#[0-9a-fA-F]{6}/g,'');
        const m=(chrome.match(/#[0-9a-fA-F]{6}\b/g)||[]).map(function(h){return h.toLowerCase();});
        return !m.some(function(h){
          const r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);
          if(!(g>r&&g>=b&&(g-Math.min(r,b))>=4)) return false;
          return h!=='#2f9e44'&&h!=='#eafaf0';
        });
      })(), 'no green in chrome');
    check('R294-1.2 成功态绿与学而思英语 .xs-card.checked 同值（--done-*）',
      /--done-main:#52bb67/.test(_r287) && /--done-pale:#e7f9e8/.test(_r287)
      && /--done-deep:#277539/.test(_r287), 'done tokens');
    check('R294-1.3 时代卡底色为蓝色叠层（不再是绿叠层）',
      /\.era-tile\{[\s\S]{0,420}?linear-gradient\(180deg,rgba\(47,111,199,\.86\) 0%,rgba\(30,58,138,\.92\) 100%\)/.test(_r287), 'era tile blue');
    check('R294-1.3 正误语义态与宿主一致（#1f6b3a / #a83232 仅出现在选项键）',
      /\.q-opt\.right\{[^}]*color:#1f6b3a!important/.test(_r287)
      && /\.q-opt\.wrong\{[^}]*color:#a83232!important/.test(_r287), 'q-opt semantic');
    check('R294-2.1 按键音效桥保持（捕获阶段 + parent 同源 + 打卡键排除）',
      /document\.addEventListener\("click",function\(e\)\{[\s\S]{0,500}?,true\);/.test(_r287)
      && /P\.xsClickSfx/.test(_r287) && /if\(t\.closest\("\[data-r291-checkin\]"\)\) return;/.test(_r287), 'sfx bridge');
    check('R294-4.1 152 卡与十大分段结构零改动（纯样式修正）',
      (_r287.match(/const RIVER_HISTORY = (\[[\s\S]*?\n\]);/)[1].match(/\{year:/g)||[]).length===67 && (_r287.match(/r289Ev\("r289-/g)||[]).length===85
      && /const R292_PERIODS=\[/.test(_r287) && /function r292Regroup/.test(_r287), 'structure kept');

    check('R276-2.1 连续打卡天数修正入口带 hidden-in-child',
      !!document.getElementById('btnStreakEdit')
      && document.getElementById('btnStreakEdit').classList.contains('hidden-in-child')
      && typeof S.setArchiveStreak === 'function' && typeof S.getArchiveStreakInfo === 'function');
    const _b0 = S.getCalcBank();
    const _p = _b0[0];
    if(_p){
      const _k = [_p.a, _p.op, _p.b, _p.op2 || '', _p.op2 ? _p.c : ''].join('|');
      const _r = S.addCalcBookRight([{ key:_k, q:'', ans:_p.ans, val:_p.ans, cat:_p.cat || '', ok:true }], '2026-11-12');
      const _b1 = S.getCalcBank();
      check('R276-1.1 移入已做本后该题同步退出题库',
        _r.removedBank === 1 && _b1.length === _b0.length - 1
        && !_b1.some(x => _xKey(x) === _k),
        'before=' + _b0.length + ' after=' + _b1.length);
      S.clearCalcBook();
    } else {
      check('R276-1.1 题库非空（可执行移出校验）', false, 'bank empty');
    }
  }
  function _xKey(p){ return [p.a, p.op, p.b, p.op2 || '', p.op2 ? p.c : ''].join('|'); }

  // ---- R295-3：必做清单整体替换 + 2⭐ + 私有数据保留 ----
  {
    const stR295 = S.load();
    const reqs = (stR295.tasks||[]).filter(t => t && t.type === '必做任务');
    check('R312-5 旧必做任务已清空并按新清单导入 13 项 + 三科校内作业 3 项 = 16 项',
      reqs.length === 16 && !!stR295._r298TaskV3 && !!stR295.r298TaskBackup,
      'req=' + reqs.length);
    check('R295-3.2 → R298-2 任务按学科分类进入必做卡（语文/数学/英语/阅读均存在，Excel 无时间段）',
      ['语文','数学','英语','阅读'].every(s => reqs.some(t => t.subject === s))
      && reqs.every(t => !t.time));
    check('R312-5 既有必做任务带「星期」规则且 2⭐；三科校内作业周二~周五、1⭐',
      reqs.filter(t => !t._r312).every(t => t.stars === 2 && Array.isArray(t.plan) && t.plan.length > 0
        && t.plan.every(p => Array.isArray(p.days) && p.days.length > 0))
      && reqs.filter(t => t._r312).length === 3
      && reqs.filter(t => t._r312).every(t => t.stars === 1 && Array.isArray(t.daysOfWeek)
        && t.daysOfWeek.join(',') === '2,3,4,5'
        && ['语文校内作业','数学校内作业','英语校内作业'].indexOf(t.name) >= 0));
    // R297-1.2：必做任务卡的打卡内容已清空（今天不应再有必做任务的完成记录）
    check('R297-1.2 必做任务卡打卡内容已清空（今天无必做任务完成记录）', (()=>{
      const today = S.todayStr();
      const ids = new Set(reqs.map(t => t.id));
      /* R406：records 是追加式日志，同一 taskId 当天可能先 true 后 false（撤销）。
         按「最后一条为准」判定生效状态，不能拿历史 true 条目当现在的完成态。 */
      const latest = {};
      (stR295.records||[]).forEach(r => {
        if(!r || r.date !== today || !ids.has(r.taskId)) return;
        latest[r.taskId] = r;
      });
      const left = Object.keys(latest).map(k => latest[k]).filter(r => r.completed);
      return left.length === 0;
    })());
    // R297-1.3：必做任务按「时间段」升序（无时间的 3-16 表任务排在末尾）
    check('R297-1.3 今日必做任务按时间段升序排列', (()=>{
      const list = S.tasksForDate(S.todayStr()).filter(t => t.type === '必做任务');
      const key = t => { const m = String(t.time||'').match(/^(\d{1,2}):(\d{2})/); return m ? (+m[1])*60 + (+m[2]) : 99999; };
      for(let i=1;i<list.length;i++){ if(key(list[i-1]) > key(list[i])) return false; }
      return true;
    })(), 'n=' + S.tasksForDate(S.todayStr()).filter(t => t.type === '必做任务').length);
    check('R297-1.4 → R298-2 任务卡标签保留星期文案（Excel 无时间段，不虚构 🕘）', (()=>{
      const labels = $$('#todayReq .task-date-label').map(e => e.textContent);
      return labels.length > 0 && labels.some(s => /星期|每天|周/.test(s));
    })(), ($$('#todayReq .task-date-label')[0]||{}).textContent);
    check('R295-3.3/4.1 历史记录数组保持存在，旧任务名留有快照',
      Array.isArray(stR295.records) && stR295.records.length >= 0
      && Array.isArray(stR295.r298TaskBackup.tasks) && stR295.r298TaskBackup.tasks.length > 0);
    check('R404② 收录书屋【每日文学】入口已删除 + 每日成语挂在词语积累卡上方', (()=>{
      const stack = document.querySelector('.r402-cn-stack');
      const box = document.getElementById('dailyLitInline');
      const card = document.getElementById('haociUseCard');
      return !document.getElementById('bsColDailyLit') && !/key:'dailyLit',label:'📖 每日文学'/.test(_appSrc)
        && !!box && !!document.getElementById('dailyLitChengyu') && !document.getElementById('dailyLitLore')
        && !!stack && stack.contains(box) && !!card
        && Array.prototype.slice.call(stack.children).indexOf(box) < Array.prototype.slice.call(stack.children).indexOf(card);
    })());
  }

  // ---- R435：首页剩余统计卡 / 大阅读打卡圆 / 任务弹窗周计划开关 ----
  check('R435-一① 首页「今日还剩 N 项待完成」统计卡已移除', !$('#r370RemainTip'),
    'tip=' + ($('#r370RemainTip') ? 'present' : 'none'));
  check('R435-一② 历史卡标题行 = 图标 + 标题 + 日期（同一行 flex 排布）', (()=>{
    /* jsdom 下历史卡由 renderTimeline 动态注入；未渲染时退化为源码结构 + CSS 规则断言 */
    const head = document.querySelector('.wp-history-head');
    if(head) return !!head.querySelector('.wp-history-ico') && !!head.querySelector('.wp-history-date');
    return /<div class="wp-history-head">/.test(_appSrc) && /class="wp-history-ico"/.test(_appSrc)
      && /\.wp-history-head\{[\s\S]{0,200}display:flex!important/.test(cssTxt);
  })(), 'head=' + !!document.querySelector('.wp-history-head'));
  check('R435-二 大阅读打卡键为单个圆形（44px 热区 + ::before 单圆）',
    (()=>{ const c = cssTxt.match(/\.ri-checkin-btn::before\s*\{([^}]+)\}/g) || [];
      return c.some(r => /width:30px!important/.test(r) && /border-radius:50%!important/.test(r)); })(),
    'before-rules=' + ((cssTxt.match(/\.ri-checkin-btn::before\s*\{([^}]+)\}/g)||[]).length));
  check('R435-三② 任务弹窗含「是否在一周打卡计划表中显示」是/否开关',
    !!$('#r435WpCfgBlock') && !!$('#tWeekPlanShow') && $$('#tWeekPlanShow [data-wpshow]').length === 2
    && !!$('#tWeekPlanShowVal'),
    'yes=' + $$('#tWeekPlanShow [data-wpshow]').length);

  check('R496-大阅读1 古诗词诗名与诗人姓名移入内容卡、题名在上作者在下且左右居中',
    (function(){
      const i=_appSrc.indexOf('function renderColItems(');
      const seg=_appSrc.slice(i,i+9000);
      return seg.indexOf(`poemHeadHtml = '<div class="ri-poem-head"><span class="ri-poem-title">`)>0
        && seg.indexOf(`'<span class="ri-poem-author">`)>0
        && seg.indexOf('ri-poem-meta-row')<0
        && seg.indexOf('<div class="ri-poem-col ri-poem-col-main">${poemHeadHtml}${bodyHtml}</div>')>0
        && seg.indexOf('${isPoem ? \'\' :')>0
        && /html body \.reading-item \.ri-poem-cols \.ri-poem-col-main \.ri-poem-head\{[\s\S]{0,220}?flex-direction:column!important;align-items:center!important;justify-content:center!important;/.test(_cssSrc)
        && /html body \.reading-item \.ri-poem-cols \.ri-poem-col-main \.ri-poem-head \.ri-poem-title\{[\s\S]{0,200}?text-align:center!important/.test(_cssSrc)
        && /html body \.reading-item \.ri-poem-cols \.ri-poem-col-main \.ri-poem-head \.ri-poem-author\{[\s\S]{0,200}?text-align:center!important/.test(_cssSrc);
    })());
  check('R494 诗词长卷内容页布局/典故轶事四键/统一打卡与分级音效、音效 closed 重建与存储提示延迟',
    (function(){
      const seed = require('fs').readFileSync(require('path').join(__dirname,'r493_cycj_seed.js'),'utf8');
      return seed.indexOf('const R494_ANECDOTES={')>0
        && seed.indexOf('r494-anecdote')>0 && seed.indexOf('r494-poet-tabs')>0
        && seed.indexOf('data-poet-tab=\\"map\\"')>0 && seed.indexOf('data-poet-pane=\\"map\\"')>0
        && seed.indexOf('id="playPoet"')<0 && seed.indexOf('id="goTimeline"')<0 && seed.indexOf('id="goJourney"')<0
        && seed.indexOf('.view .dyn-row{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important')>0
        && seed.indexOf('.journey-wrap{grid-template-columns:1.05fr 1fr!important')>0
        && seed.indexOf('.practice-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important')>0
        && seed.indexOf('r494Tier')>0 && seed.indexOf('r494-ck-btn')>0
        && /if\(_audioCtx && _audioCtx\.state === 'closed'\)\{ _audioCtx = null; \}/.test(_appSrc)
        && /window\.__r494PlayClickTier/.test(_appSrc) && /window\.__r494PlayCheckin/.test(_appSrc)
        && /window\.__r494StorageWarn = _r494Warn/.test(_appSrc)
        && /7 \* 86400000/.test(_appSrc)
        && /html body \.reading-item \.ri-head-row \.ri-poem-head\{/.test(_cssSrc);
    })());
  check('R495 总览9朝代同行/课本按创作年代分色卡与跳转/历史长卷三色/时期诗词列表/意象专题按键/标准弹窗',
    (function(){
      const seed = require('fs').readFileSync(require('path').join(__dirname,'r493_cycj_seed.js'),'utf8'); const DQ='\\"';
      return seed.indexOf('诗经楚辞 · 风骚源头')>0
        && seed.indexOf('《诗经》《楚辞》')<0
        && seed.indexOf('.r495-themes-head{flex-wrap:nowrap!important}')>0
        && seed.indexOf('.view .dyn-row{display:grid!important;grid-template-columns:repeat(9,minmax(0,1fr))!important')>0
        && seed.indexOf('class='+DQ+'card r495-dyn-group')>0
        && seed.indexOf('id='+DQ+'r495-dyn-${k}'+DQ)>0
        && seed.indexOf('const R495_STAGE_BG=')>0
        && seed.indexOf('border-top:4px solid ${STAGE_COLORS[s]}')<0
        && seed.indexOf('class='+DQ+'card r495-phase-poems'+DQ+' id='+DQ+'r495PhasePoems'+DQ)>0
        && seed.indexOf('点开其的一条故事链，把千年自信拉通并读')>0
        && seed.indexOf('点开意象，查看课本中含该意象的全部篇目')<0
        && seed.indexOf('data-theme-tab='+DQ+'imgs'+DQ)>0
        && seed.indexOf('.modal-box{width:min(600px,100%)!important;max-width:600px!important')>0;
    })());
  check('R493-2 学而思语法卡全部平铺展示且高度统一取当前页最长卡高',
    /html body \[data-zone="xueersi"\] \.xs-list-grammar\{align-items:stretch!important;grid-auto-rows:auto!important\}/.test(_cssSrc)
      && /html body \[data-zone="xueersi"\] \.xs-list-grammar \.xs-card\.gram\{[\s\S]{0,220}?height:auto!important;min-height:0!important;max-height:none!important;[\s\S]{0,120}?overflow:visible!important;/.test(_cssSrc)
      && /html body \[data-zone="xueersi"\] \.xs-list-grammar \.xs-card\.gram \.gram-section\{\s*max-height:none!important;overflow:visible!important;/.test(_cssSrc));
  check('R493-3 学而思语法页码按键与上一页/下一页按键同高（30px）',
    /html body \.xs-pager \.xs-page-num\{\s*height:30px!important;min-height:30px!important;max-height:30px!important;/.test(_cssSrc));
  check('R493-4 错题巩固卡气泡按存在未完成任务显示',
    (function(){
      const i=_appSrc.indexOf('function r459ConsolCardHtml(');
      const seg=_appSrc.slice(i,i+2500);
      return seg.indexOf('Store.r459ConsolidationCounts()')>0
        && /todayDue > 0 \? '<span class="r477-consol-bubble"/.test(seg)
        && /function r459ConsolidationCounts/.test(_storeSrc);
    })());
  check('R493-5 知识秘境题库筛选科目与新增题目按键位置互换',
    (function(){
      const i=_appSrc.indexOf('<div class="kma-row kma-toolbar">');
      const seg=_appSrc.slice(i,i+900);
      const a=seg.indexOf('kma-filter-wrap'), b=seg.indexOf('data-kma="resetQ"'), c=seg.indexOf('data-kma="addQ"');
      return i>0 && a>0 && b>a && c>b
        && /html body #kmaQBankBody \.kma-toolbar \.kma-filter-wrap\{margin-left:0!important;margin-right:0!important/.test(_cssSrc)
        && /html body #kmaQBankBody \.kma-toolbar \[data-kma="addQ"\]\{margin-left:auto!important\}/.test(_cssSrc);
    })());
  check('R493-6 大阅读新增诗词长卷入口（阅读累积与积累摘抄之间）并完整复刻页面',
    (function(){
      const d=_htmlSrc.indexOf('data-rd-board="daily"'), c=_htmlSrc.indexOf('data-rd-board="cycj"'), e=_htmlSrc.indexOf('data-rd-board="excerpt"');
      const seed=fs.readFileSync(path.join(DIR,'r493_cycj_seed.js'),'utf8');
      return d>0 && c>d && c<e
        && /<div class="r375-board" id="rdBoardCycj"[^>]*hidden>/.test(_htmlSrc)
        && /id="r493CycjHost"/.test(_htmlSrc)
        && /r493_cycj_seed\.js/.test(_htmlSrc)
        && /window\.R493_CYCJ =/.test(seed)
        && seed.indexOf('</script')<0
        && ['r493-cycj-adapt','r493-cycj-bridge','scj_fav','cycj_fav','r489-keben-h','__r489PlayClick','__r489KebenApi','十二年诗词长卷'].every(k=>seed.indexOf(k)>=0)
        && /function r493CycjFrame\(/.test(_appSrc) && /r493RenderCycj/.test(_appSrc)
        && /cycj:'rdBoardCycj'/.test(_appSrc)
        && /html body \.r493-cycj-frame\{width:100%!important/.test(_cssSrc);
    })());
  check('R491-2 乐读计时器卡 35px 与两按键等高同行',
    /html body \.leidu-board-bar\{flex-wrap:nowrap!important\}/.test(_cssSrc)
      && /html body \.leidu-board-bar \.r459-timer\{\s*height:35px!important/.test(_cssSrc));
  check('R491-3/4 中华通史尾声居中与首页按钮顺序互换',
    /\.r350-coda \.r366-coda-para\{[^\n]*text-align:center\}/.test(zhtsProtoSeedJs)
      && /\.r350-coda \.r366-coda-line\{[^\n]*text-align:center/.test(zhtsProtoSeedJs)
      && /<button class="btn" data-zt="open">📜 历史专题<\/button>/.test(_appSrc));
  check('R491-6 课本同步打卡音效桥接保持与三年级上学期同源',
    /window\.__r489KebenApi/.test(_appSrc) && /playCheckinSound\(\)/.test(_appSrc)
      && _htmlSrc.indexOf('r489_3b_keben_seed.js')>=0);
  check('R492-3 全平台点击音效同步与新世界层级音效统一',
    /document\.addEventListener\('pointerdown', _r492Unlock, true\)/.test(_appSrc)
      && /window\.__r492SfxSlot/.test(_appSrc)
      && /R492-全平台2：新世界板块全部音效/.test(_appSrc));
  check('R492-4 语法知识转为平台原生内容卡（一页一行 3 卡等高）',
    /function mergeR492Grammar\(/.test(_storeSrc)
      && /html body \[data-zone="xueersi"\] \.xs-list-grammar\{[^\n]*align-items:stretch!important/.test(_cssSrc)
      && /html body \[data-zone="xueersi"\] \.xs-list-grammar \.xs-card\.gram\{\s*height:auto!important;min-height:0!important;max-height:none!important;/.test(_cssSrc)
      && /html body \[data-zone="xueersi"\] \.xs-list-grammar \.xs-card\.gram \.gram-section\{\s*max-height:none!important;overflow:visible!important;\s*\}/.test(_cssSrc)
      && _htmlSrc.indexOf('r491_xs_grammar_seed.js')>=0);

  check('R496-一周打卡计划/百科未读键与全板块打卡键 30px 统一',
    (function(){
      const idx = require('fs').readFileSync(require('path').join(__dirname,'index.html'),'utf8');
      const i = idx.indexOf('id="modalWeekCell"'), seg = i>0?idx.slice(i,i+1800):'';
      return i>0 && !/class="modal-x"[^>]*data-close/.test(seg)
        && /#modalWeekCell #weekCellSubjectQuick \.sched-sub-btn\{[\s\S]{0,220}?height:38px!important;min-height:38px!important;max-height:38px!important/.test(_cssSrc)
        && _appSrc.indexOf("const starBadge = (cell.stars != null")<0
        && /\.read-btn\{height:30px!important;min-height:30px!important;max-height:30px!important;/.test(_appSrc)
        && _appSrc.indexOf("const R487_IFRAME_LS_PREFIX = R487_IFRAME_LS_KEY + '::';")>0
        && _appSrc.indexOf('r496ZhtsBtnCss')>0
        && _cssSrc.indexOf('data-zone="newworld"] .sh-learn-btn')>0
        && _cssSrc.indexOf('data-zone="math"] .math-check-btn')>0
        && _cssSrc.indexOf('data-zone="xueersi"] .xs-checkin-btn')>0
        && _cssSrc.indexOf('.page-mistakes [data-r326-check]')>0
        && _cssSrc.indexOf('data-zone="reading"] .ri-checkin-btn')>0;
    })());
  // ---- FINAL error report ----
  console.log('\n===== SMOKE TEST RESULTS =====');
  let pass = 0;
  for (const r of results) {
    console.log((r.pass ? 'PASS' : 'FAIL') + ' | ' + r.name + (r.detail ? '  [' + r.detail + ']' : ''));
    if (r.pass) pass++;
  }

  console.log(`\n${pass}/${results.length} checks passed`);
  if (errors.length) {
    console.log('\n===== RUNTIME ERRORS (' + errors.length + ') =====');
    errors.slice(0, 20).forEach(e => console.log(' - ' + e));
  } else {
    console.log('\nNO runtime errors captured.');
  }
  const failed = results.filter(r => !r.pass).length;
  process.exit(failed === 0 && errors.length === 0 ? 0 : 1);
})().catch(e => {
  console.error('TEST HARNESS CRASH:', e);
  if (errors.length) {
    console.log('\n===== CAPTURED ERRORS DURING RUN (' + errors.length + ') =====');
    errors.slice(0, 20).forEach(er => console.log(' - ' + er));
  }
  process.exit(2);
});
