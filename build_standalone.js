/* Build a single-file standalone HTML (inline CSS + JS) for iPad file:// usage.
   Uses FUNCTION replacements so '$$' in app.js is never mangled by String.replace. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const DIR = __dirname;

function r407MinJs(code, label, aggressive) {
  if (!code || code.length < 4096) return code;
  try {
    const terser = require('terser');
    const opts = aggressive === false
      /* 数据种子：只去注释 / 折叠空白。数据体量大、语义敏感，不做任何表达式折叠。 */
      ? { compress: false, mangle: false, format: { comments: false, quote_style: 1 } }
      : { compress: { passes: 1, keep_fargs: true, keep_fnames: true }, mangle: false, format: { comments: false, quote_style: 1 } };
    const out = terser.minify_sync(code, opts);
    if (!out || !out.code || out.code.length >= code.length) return code;
    new Function(out.code);                       // 语法自检：坏代码不出门
    console.log('  [r407] 压缩 ' + label + ' ' + (code.length / 1024 | 0) + 'KB → ' + (out.code.length / 1024 | 0) + 'KB');
    return out.code;
  } catch (e) {
    console.warn('  [r407] ' + label + ' 压缩失败，保持原样：' + e.message);
    return code;
  }
}
function r407MinCss(css) {
  if (!css) return css;
  try {
    let out = '', i = 0;
    const n = css.length;
    while (i < n) {
      const ch = css[i];
      if (ch === '/' && css[i + 1] === '*') {          // 注释
        const e = css.indexOf('*/', i + 2);
        i = e < 0 ? n : e + 2;
        continue;
      }
      if (ch === '"' || ch === "'") {                   // 字符串原样
        let j = i + 1;
        while (j < n && css[j] !== ch) { if (css[j] === '\\') j++; j++; }
        out += css.slice(i, Math.min(j + 1, n)); i = j + 1;
        continue;
      }
      if (/\s/.test(ch)) {
        let j = i;
        while (j < n && /\s/.test(css[j])) j++;
        /* 只在「分词安全」的位置去掉空白：{ ; : , 之后、} 之前。
           组合符（> + ~）与括号两侧一律保留 —— 缩进折叠到 1 个空格即可省下大头，
           又不会把 calc(100% - 2px)、url(x) center 这类语法改坏。 */
        const prev = out[out.length - 1] || '';
        const next = css[j] || '';
        if ('{;:,'.indexOf(prev) >= 0 || next === '}') { i = j; continue; }
        out += ' '; i = j;
        continue;
      }
      out += ch; i++;
    }
    return out.length < css.length ? out : css;
  } catch (e) { return css; }
}

/* R407-1：源码 index.html 给 40 个脚本加了 defer（首屏先画、脚本按序后执行）。
   单文件版 / 外置版的脚本内联与外置逻辑都是按 `<script src="x.js"></script>` 精确匹配的，
   这里统一去掉 defer 再参与匹配；ghpages 分支在写回标签时按需要重新加 defer。 */
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8')
  .replace(/<script defer src=/g, '<script src=');
let css = fs.readFileSync(path.join(DIR, 'styles.css'), 'utf8');
const storeJs = fs.readFileSync(path.join(DIR, 'store.js'), 'utf8');
const appJs = fs.readFileSync(path.join(DIR, 'app.js'), 'utf8');
// R272-1：统一持久化数据层必须先于 store.js 内联（它只提供异步事务能力，不改 UI）
const persistenceJs = (() => { try { return fs.readFileSync(path.join(DIR, 'r272_persistence.js'), 'utf8'); } catch(e){ return ''; } })();
// R320：图片专用 IndexedDB 存储层，必须先于 store.js（store 里会调用 window.ImgStore）
const imgStoreJs = (() => { try { return fs.readFileSync(path.join(DIR, 'img_store.js'), 'utf8'); } catch(e){ return ''; } })();
// R320-9：A2 Key Vocabulary 词表种子（《词汇.docx》导入）
const xsA2VocabSeedJs = (() => { try { return fs.readFileSync(path.join(DIR, 'xs_a2_vocab_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// R354：KET 固定搭配 204 组种子
const ketPhrasesSeedJs = (() => { try { return fs.readFileSync(path.join(DIR, 'ket_phrases_seed.js'), 'utf8'); } catch(e){ return ''; } })();
const zhongkaoPhrasesSeedJs = (() => { try { return fs.readFileSync(path.join(DIR, 'zhongkao_phrases_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// V14 种子数据（词汇 + 语法）
const seedData = (() => { try { return fs.readFileSync(path.join(DIR, 'seed_data_v14.js'), 'utf8'); } catch(e){ return ''; } })();
// V71：课文朗读数据
const kewenData = (() => { try { return fs.readFileSync(path.join(DIR, 'yw_kewen_data.js'), 'utf8'); } catch(e){ return ''; } })();
// R23：生字听写三表数据（识字表/写字表/词语表，按课）
const shengzi3sData = (() => { try { return fs.readFileSync(path.join(DIR, 'yw_shengzi_3s_data.js'), 'utf8'); } catch(e){ return ''; } })();
// R24-5：英语小知识（整个英语语法体系）数据
const enGrammarData = (() => { try { return fs.readFileSync(path.join(DIR, 'en_grammar_data.js'), 'utf8'); } catch(e){ return ''; } })();
// 需求③：大阅读扩展种子数据（每类 120+ 条，120 天每日不重复）
const readingSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'reading_seed_v15.js'), 'utf8'); } catch(e){ return ''; } })();
// R273-6：文学小常识 298 条（好词好句每日卡 + 收录书屋文学小常识详情）
const wenxueSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'wenxue_changshi_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// R385：金句 168 组（普通句子 / 高分金句成对，每日阅读金句卡 + 收录书屋高分金句）
const jinjuSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'jinju_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// 需求⑥：新世界·拓展素养种子数据（hsx/jnh/kx/df/shls 各 100 条）
const suzhiSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'suzhi_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// 百科大讲堂种子数据（9 主题各 100 条，baikeLib 读取 window.BAIKE_SEED）
const baikeSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'baike_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// 大阅读·日常交流种子数据（100 篇，getEnSpeakingTopics 读取 window.EN_SPEAKING_SEED）
const enSpeakingSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'en_speaking_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// R204：英语专区「英文作文」种子数据（100 篇，renderEnEssay 读取 window.EN_ESSAY_SEED）
const enEssaySeed = (() => { try { return fs.readFileSync(path.join(DIR, 'en_essay_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// R332-1.2：英语写作「作文300篇」种子（收录书屋短文 + 原英文作文整合去重精选 300 篇）
const enEssay300Seed = (() => { try { return fs.readFileSync(path.join(DIR, 'en_essay_300_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// R334-2.1：作文300篇追加批次（70 篇七年级范文 + 中文译文）
const enEssayR334Seed = (() => { try { return fs.readFileSync(path.join(DIR, 'en_essay_r334_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// 新世界·语文专区「作文素材」种子数据（100 条，ywSucai 读取 window.ZUOWEN_SC_SEED）
const zuowenScSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'zuowen_sc_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// V73-Req4：上海(统编版) 1-5 年级课内古诗文（ywGushi/ywWenyan 读取 window.YW_SH_GUSHICI）
const shGushiData = (() => { try { return fs.readFileSync(path.join(DIR, 'yw_sh_gushi.js'), 'utf8'); } catch(e){ return ''; } })();
// 知识秘境（原疯狂大闯关）题库种子（getKMQuestions 回落 window.KM_QUESTIONS_SEED）
const kmQuestionsSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'km_questions_seed.js'), 'utf8'); } catch(e){ return ''; } })();
const kmHardSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'km_questions_hard_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// R490：种子内是整份网页 HTML 字符串，含网页自带的 </script>；内联进 <script> 前必须把闭合标记转义成 <\/script>，
// 否则浏览器在字符串中间提前闭合脚本块，后续 HTML/JS 会以纯文本渲染到页面上（乱码页面）。
const r489KeBenSeed = (() => { try {
  return fs.readFileSync(path.join(DIR, 'r489_3b_keben_seed.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
} catch(e){ return ''; } })();
const r491XsGramSeed = (() => { try {
  return fs.readFileSync(path.join(DIR, 'r491_xs_grammar_seed.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
} catch(e){ return ''; } })();
// R493-大阅读：诗词长卷完整页面（完整复刻《十二年诗词长卷》），同样需转义 </script> 防内联截断
const r493CycjSeed = (() => { try {
  return fs.readFileSync(path.join(DIR, 'r493_cycj_seed.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
} catch(e){ return ''; } })();
// R-T1：学而思巩固打卡语法题库种子（xsGrammarPool 回落 window.XS_TRANSLATE_SEED，100 道中译英）
const xsTranslateSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'xs_translate_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// R247-2：新世界·英语专区·拓展练习「3500 词」分类词库（renderEnWords3500 读取 window.EN_WORDS_3500_SEED）
const enWords3500Seed = (() => { try { return fs.readFileSync(path.join(DIR, 'en_words_3500_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// R251-2：英语小知识「八种时态」资料 + 配套习题（enGrammar / renderEnTensePractice 读取 window.EN_TENSES_SEED）
const enTensesSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'en_tenses_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// R251-3：语文专区·作文专项「专项知识」（ywZhuanxiang 读取 window.YW_ZHUANXIANG_SEED）
const ywZhuanxiangSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'yw_zhuanxiang_seed.js'), 'utf8'); } catch(e){ return ''; } })();
const zwfxSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'zwfx_seed.js'), 'utf8'); } catch(e){ return ''; } })();
// R28：新世界·数学专区「课本同步」数据（8 单元 × 6 分卡，sxKeben 读取 window.MATH_KEBEN_3S）
const mathKebenData = (() => { try { return fs.readFileSync(path.join(DIR, 'math_keben_3s_data.js'), 'utf8'); } catch(e){ return ''; } })();
// R49-4：历史上的今天数据（window.HISTORY_TODAY，按 'MM-DD' 索引，366 天）
const historyTodayData = (() => { try { return fs.readFileSync(path.join(DIR, 'history_today.js'), 'utf8'); } catch(e){ return ''; } })();
const r479BaikeHtml = (() => { try { return fs.readFileSync(path.join(DIR, 'baike_hall_html.js'), 'utf8'); } catch(e){ return ''; } })();
const r479HistFull = (() => { try { return fs.readFileSync(path.join(DIR, 'hist_full_data.js'), 'utf8'); } catch(e){ return ''; } })();
// R62-3：必背知识数据（window.YW_BEISHU，26 课 + 语文园地，PDF 全量导入）
const beishuData = (() => { try { return fs.readFileSync(path.join(DIR, 'beishu_data.js'), 'utf8'); } catch(e){ return ''; } })();
// R316-2：《以诗词观人生》9 大母题 / 61 子主题（古诗词应用卡 + 收录书屋共用）
const poemLifeSeed = (() => { try { return fs.readFileSync(path.join(DIR, 'poem_life_seed.js'), 'utf8'); } catch(e){ return ''; } })();

// R242：讲义 PDF 上传/展示功能已删除，构建不再内联 PDF.js（vendor/ 保留未引用）

// V19：注入板块默认背景图 base64（assets_v19/ 下，支持 .jpg / .png 混合）
const BG_MAP = {
  HOME: '01_home.jpg',
  TODAY: '02_today.jpg',
  XUEERSI: '03_xueersi.jpg',
  READING: '04_reading.jpg',
  BAIKE: '05_baike.jpg',
  FARM: '06_farm.jpg',
  BAIKECAMP: '07_baikecamp.jpg',
  ARCHIVE: '08_archive.jpg',
  KNOWLEDGE: '09_knowledge.jpg',
  // V86：四关 Canvas 背景贴图改为用户新提供的 4 张整图「大闯关游戏创意设计 (13~16).png」
// 推断映射（用户未明确 1:1，可在本表直接改文件名调整）：
//   语文(文字森林) → (15).png  数学(逻辑峡谷) → (16).png  英语(语言海湾) → (14).png  综合(综合神殿) → (13).png
  // V90：四关 + 路线图背景贴图全部替换为用户指定的新素材，语义恢复 1:1 对应
  //   文字森林(语文) ← 文字森林.png
  //   逻辑峡谷(数学) ← 逻辑峡谷.png
  //   语言海湾(英语) ← 语言海湾.png
  //   综合神殿(综合) ← 综合神殿.png
  //   冒险路线图    ← 大背景.png
  KM_CHINESE: 'km_bg_chinese.jpg',
  KM_MATH: 'km_bg_math.jpg',
  KM_ENGLISH: 'km_bg_english.jpg',
  KM_MIXED: 'km_bg_mixed.jpg',
  // V90：冒险路线图卡片背景（大背景.png）
  // R107：按需求换成用户新提供的《知识秘境背景图3》（1920×1200，≈1.60:1，落在 R106 规格表建议的 1.65:1 上）
  KM_ROADMAP: 'km_bg_roadmap3.jpg',
  // R107：种植园整页底层背景（.page-farm .farm-bg）——用户新提供的《种植园背景图3》
  //      （1920×1600，≈1.20:1，落在 R106 规格表建议的 1.22:1 上）
  FARM_BG: 'farm_bg.jpg',
  // V104：语文专区/拓展素养 子页横幅
  NW_YUWEN: '10_nw_yuwen.jpg',
  NW_SUZHI: '11_nw_suzhi.jpg',
  // V105：课程表整页背景 —— 梵高《星月夜》油画风（天蓝/浅蓝/金黄 + 星云 + 水面小船）
  SCHED_NIGHT: '12_sched_night.jpg',
  // V118-Req4：知识秘境主题卡（.km-title-card）背景贴图 → 用户新提供《知识秘境.jpg》
  KM_TITLE: '14_km_title.jpg',
  // V108-Req3：新世界板块主题卡（.nw-topbar）背景贴图（WechatIMG1090）
  NW_BOARD: '13_nw_board.jpg',
  // R110：六板块主题卡背景贴图（用户提供，1920×194~200 横幅）
  //   乐读数学(.page-title@math) / 知识秘境(.km-title-card) / 学而思英语(.page-title@xueersi)
  //   大阅读(.page-title@reading) / 新世界(.nw-topbar) / 百科讲堂(.page-title@baike)
  //   R114：七张更换为用户新提供的「横幅」版贴图（1920×194/200）
  TITLE_MATH: 'title_math2.jpg',
  TITLE_KNOWLEDGE: 'title_knowledge2.jpg',
  TITLE_XUEERSI: 'title_xueersi2.jpg',
  TITLE_READING: 'title_reading2.jpg',
  TITLE_NEWWORLD: 'title_newworld2.jpg',
  TITLE_BAIKE: 'title_baike2.jpg',
  // R339-2.2：分科错题集主题卡背景图（整块铺图，文字与图标已移除）
  // R340-2.1：删除原背景图，改用用户新提供的「错题集横幅」（1920×194，自带标题与四个功能图标）
  TITLE_MISTAKES: 'title_mistakes3.jpg',
  // R113：种植园 / 成长档案 主题卡背景贴图（用户 2026-09-17 提供，1920×200）
  TITLE_FARM: 'title_farm2.jpg',   // R114：种植园更换为新「横幅」版
  TITLE_ARCHIVE: 'title_archive2.jpg',   // R116：成长档案更换为用户新「横幅」版
  // R114：设置中心主题卡背景贴图（新增，1920×200 横幅）→ .page[data-page="settings"] .page-title
  TITLE_SETTINGS: 'title_settings.jpg',
  // R164：Nick 的备忘录独立页背景贴图更换为上海天际线设计图（1968×1404，Lanczos 放大+锐化，自带「Nick的备忘录」标题）→ .mn-stage（占位符 __BG_MEMO_NICK__）
  // R169-4：再更换为动物城清新平铺图案（1024×894 无缝瓦片，薄荷绿→天蓝渐变 + 爪印/胡萝卜/叶/云/星散点）→ .mn-stage 自适应平铺
  MEMO_NICK: 'memo_nick_bg4.jpg',
  // R141：周看板卡片背景贴图 —— 高清薄荷叶带水珠自然摄影图（占位符 __BG_WEEK_BOARD__）
  WEEK_BOARD: 'week_board_bg.jpg',
  // R182-7：推荐书籍阅读器正文页背景贴图（用户提供图#2，1516×1082，压缩为 1400 宽）→ .ktxs-page 平铺适应页面（占位符 __BG_KTXS_READ_BG__）
  KTXS_READ_BG: 'ktxs_read_bg_web.jpg',
  // R260-2.1：种植园四个「方形农具按键」的图片背景（用户 2026-11-09 提供的 4 张方图，
  //           已统一压到 512px 宽 JPEG q78 ≈ 60KB/张）→ .farm-tool-btn.ftb-*
  FARM_BTN_WAREHOUSE: 'farm_btn_warehouse.jpg',
  FARM_BTN_MARKET: 'farm_btn_market.jpg',
  FARM_BTN_SHOP: 'farm_btn_shop.jpg',
  FARM_BTN_WISH: 'farm_btn_wish.jpg'
};
// 依据文件头 magic bytes 判定真实 MIME —— 不能只看扩展名：
// assets_v19/km_bg_roadmap.png 扩展名为 .png 但实际是 JPEG，按扩展名声明 image/png
// 会导致浏览器无法解码，路线图背景贴图静默失效。
function detectMime(buf){
  if(!buf || buf.length < 12) return 'application/octet-stream';
  if(buf[0]===0x89 && buf[1]===0x50 && buf[2]===0x4E && buf[3]===0x47) return 'image/png';
  if(buf[0]===0xFF && buf[1]===0xD8 && buf[2]===0xFF) return 'image/jpeg';
  if(buf[0]===0x47 && buf[1]===0x49 && buf[2]===0x46) return 'image/gif';
  if(buf[0]===0x52 && buf[1]===0x49 && buf[2]===0x46 && buf[8]===0x57) return 'image/webp';
  if(buf[0]===0x3C && buf[1]===0x73 && buf[2]===0x76 && buf[3]===0x67) return 'image/svg+xml';
  // 兜底：退回按扩展名判断
  return '';
}
function toDataUrl(file){
  const buf = fs.readFileSync(file);
  const ext = path.extname(file).toLowerCase();
  const fallback = (ext === '.png') ? 'image/png'
    : (ext === '.gif') ? 'image/gif'
    : (ext === '.webp') ? 'image/webp'
    : (ext === '.svg') ? 'image/svg+xml'
    : 'image/jpeg';
  const mime = detectMime(buf) || fallback;
  return 'data:' + mime + ';base64,' + buf.toString('base64');
}
const assetsDir = path.join(DIR, 'assets_v19');
for (const key of Object.keys(BG_MAP)) {
  const file = path.join(assetsDir, BG_MAP[key]);
  let dataUrl = '';
  try {
    dataUrl = toDataUrl(file);
  } catch(e) {
    console.warn('V19 bg missing:', file);
  }
  css = css.replace(new RegExp('__BG_' + key + '__', 'g'), dataUrl);
}
// V35：首页壁纸横幅（4 个疯狂动物城角色图）— 把 store.js 里的 __ZOOTOPIA_BANNER__ 占位符替换为 base64 dataURL，
// 避免在源码/工具调用里传递 325KB 的 base64 字符串。
let zootopiaB64 = '';
try {
  zootopiaB64 = toDataUrl(path.join(assetsDir, 'zootopia_banner.png'));
} catch(e) {
  console.warn('V35 zootopia banner missing');
}
const storeJsWithBanner = storeJs.replace(/__ZOOTOPIA_BANNER__/g, zootopiaB64);

// V53：Nick 默认头像（assets/nick.jpg）内联为 dataURL，通过 __NICK_AVATAR__ 占位符注入 app.js，
// 避免源码/工具调用里出现 160KB 的 base64 字符串。
let nickAvatarB64 = '';
try {
  nickAvatarB64 = toDataUrl(path.join(DIR, 'assets', 'nick.jpg'));
} catch(e) {
  console.warn('V53 nick avatar missing');
}
const appJsWithNick = appJs.replace(/__NICK_AVATAR__/g, nickAvatarB64);
// V85：知识秘境 Canvas 关卡背景贴图（四张板块图）内联为 KM_BG_DATA，供统一内核离线绘制
let kmBgJson = '{}';
try {
  const obj = {};
  for (const key of ['KM_CHINESE','KM_MATH','KM_ENGLISH','KM_MIXED']) {
    obj[key] = toDataUrl(path.join(assetsDir, BG_MAP[key]));
  }
  kmBgJson = JSON.stringify(obj);
} catch(e) { console.warn('V85 KM bg json build failed', e.message); }
// R132：KM 关卡背景 JSON 改为「头部注入一次 + 标识符引用」。
// 旧实现用全局 replace 把整份 JSON 原地展开到 4 处（app.js 注释 1 + typeof 判断 1 + 赋值 1，
// 外加 CSS 槽位 1），四张关卡图各重复 4 份、合计浪费约 4.5MB（16MB 单文件的主要元凶之一）。
// 现在 JSON 只在 app.js 头部出现一次，消费处统一读 window.__KM_BG_DATA_INLINE__；
// 开发版（未构建）该全局不存在 → KM_BG_DATA 退化为 {}，走程序化渐变，行为不变。
const KM_BG_REF = 'window.__KM_BG_DATA_INLINE__';
// R224-4：学而思英语·课堂笔记内置图片（assets_xs/xsn_*.jpg，18 张高清 JPEG）内联为 JSON，
// 经 app.js 头部 `window.__XS_NOTE_IMGS__` 引用；ghpages 构建时随图片外置流程落为 ./assets/<sha>.jpg。
let xsNoteImgJson = '{}';
try {
  const xsNoteKeys = ['l1_1','l1_2','l1_3','l2_1','l2_2','l2_3','l3_1','l3_2','l3_3','l4_1','l4_2','l4_3','l4_4','l4_5','l4_6','l6_1','l6_2','l6_3',
    'l7_1','l7_2','l7_3','l7_4','l7_5','l8_1','l8_2','l8_3','l8_4','l9_1','l9_2','l9_3','l11_1','l11_2','l11_3','l11_4','l11_5','l12_1','l12_2','l12_3',
    'l13_1','l13_2','l13_3','l14_1','l14_2'];
  const xsNoteObj = {};
  for (const k of xsNoteKeys) xsNoteObj[k] = toDataUrl(path.join(DIR, 'assets_xs', 'xsn_' + k + '.jpg'));
  xsNoteImgJson = JSON.stringify(xsNoteObj);
} catch(e) { console.warn('R224 xs note imgs build failed', e.message); }
const appJsFinal = 'window.__XS_NOTE_IMGS__=' + xsNoteImgJson + ';\n'
  + 'window.__KM_BG_DATA_INLINE__=' + kmBgJson + ';\n'
  + appJsWithNick.replace(/__KM_BG_JSON__/g, KM_BG_REF);

/* R265-4：存储启动自检（iPad 数据「始终丢失」第一根因根治）。
   旧实现只要探测写 __ls_test__ 抛错（iPad Safari 5MB 配额被本地副本挤满 / 隐私模式 /
   站点数据被禁用），就把 window.localStorage 整体替换成纯内存对象：
   ① 用户已存在真实 localStorage 里的整份存档当场「不可见」，页面回到初始态；
   ② 之后每一次 save 都只写内存，刷新必定全部丢失；
   ③ 之前的 R259/R261/R263/R264 都在 store.js 里修，永远碰不到这层构建期脚本。
   现在：只有「连访问 localStorage 都抛异常」才退到内存对象（并由 Store 的 IndexedDB
   镜像负责跨刷新持久化）；仅仅是「写不进」时先清掉应用自己产生的可重建大副本再重试，
   无论如何都保留真实 localStorage，绝不丢弃已有存档。 */
const lsPolyfill = `<script>(function(){
  var ls=null;
  try{ ls=window.localStorage; if(ls) ls.getItem('__ls_probe__'); }catch(e){ ls=null; }
  if(ls){
    var writable=false, warn='';
    try{
      var t='__ls_test__';
      try{ ls.setItem(t,t); ls.removeItem(t); writable=true; }
      catch(e1){
        warn='quota';
        var junk=['zoo_checkin_v3_preupdate','zoo_checkin_v3_corrupt_backup'];
        for(var i=0;i<junk.length;i++){ try{ ls.removeItem(junk[i]); }catch(e2){} }
        try{ ls.setItem(t,t); ls.removeItem(t); writable=true; }catch(e3){}
      }
    }catch(e4){}
    window.__STORAGE_BOOT__={mode:'native',writable:writable,warn:writable?'':warn};
    return;
  }
  var m={},s={
    getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null;},
    setItem:function(k,v){m[k]=String(v);},
    removeItem:function(k){delete m[k];},
    clear:function(){m={};},
    key:function(i){var ks=Object.keys(m);return (i>=0&&i<ks.length)?ks[i]:null;},
    get length(){return Object.keys(m).length;}
  };
  try{Object.defineProperty(window,'localStorage',{value:s,configurable:true,writable:true});}
  catch(e2){try{window.localStorage=s;}catch(e3){}}
  window.__STORAGE_BOOT__={mode:'shim',writable:true,warn:'blocked'};
})();</script>`;

function escRepl(s){ return () => s; } // function replacement avoids '$' pattern interpretation

let out = html
  // 1) inject polyfill as the very first thing in <head>
  .replace('<title>', lsPolyfill + '\n<title>')
  // 2) inline CSS（R28-8：正则容忍 link 标签尾部附加属性，如 data-page-node-id）
  .replace(/<link rel="stylesheet" href="styles\.css"[^>]*>/, escRepl(`<!--__GH_CORE_CSS__--><style>\n${css}\n</style>`))
  // 3) inline JS (function replacements preserve '$$')
  // R396：核心 CSS / JS 打标记，--ghpages 构建末段外置为可缓存静态文件，
  // 自包含单文件版仍保持内联（file:// / 小程序行为不变）。
  .replace('<script src="xs_a2_vocab_seed.js"></script>', xsA2VocabSeedJs ? escRepl(`<script>\n${xsA2VocabSeedJs}\n</script>`) : (s=>s))
  .replace('<script src="ket_phrases_seed.js"></script>', ketPhrasesSeedJs ? escRepl(`<script>\n${ketPhrasesSeedJs}\n</script>`) : (s=>s))
  .replace('<script src="zhongkao_phrases_seed.js"></script>', zhongkaoPhrasesSeedJs ? escRepl(`<script>\n${zhongkaoPhrasesSeedJs}\n</script>`) : (s=>s))
  .replace('<script src="img_store.js"></script>', imgStoreJs ? escRepl(`<!--__GH_CORE_IMG__--><script>\n${imgStoreJs}\n</script>`) : (s=>s))
  .replace('<script src="r272_persistence.js"></script>', persistenceJs ? escRepl(`<!--__GH_CORE_PERSIST__--><script>\n${persistenceJs}\n</script>`) : (s=>s))
  .replace('<script src="store.js"></script>', escRepl(`<!--__GH_CORE_STORE__--><script>\n${storeJsWithBanner}\n</script>`))
  .replace('<script src="app.js"></script>', escRepl(`<!--__GH_CORE_APP__--><script>\n${appJsFinal}\n</script>`))
  .replace('<script src="seed_data_v14.js"></script>', seedData ? escRepl(`<script>\n${seedData}\n</script>`) : (s=>s))
  .replace('<script src="yw_kewen_data.js"></script>', kewenData ? escRepl(`<script>\n${kewenData}\n</script>`) : (s=>s))
  .replace('<script src="yw_shengzi_3s_data.js"></script>', shengzi3sData ? escRepl(`<script>\n${shengzi3sData}\n</script>`) : (s=>s))
  .replace('<script src="en_grammar_data.js"></script>', enGrammarData ? escRepl(`<script>\n${enGrammarData}\n</script>`) : (s=>s))
  .replace('<script src="reading_seed_v15.js"></script>', readingSeed ? escRepl(`<script>\n${readingSeed}\n</script>`) : (s=>s))
  // R273-6：文学小常识 298 条内联
  .replace('<script src="wenxue_changshi_seed.js"></script>', wenxueSeed ? escRepl(`<script>\n${wenxueSeed}\n</script>`) : (s=>s))
  // R429：文学常识 200 条内联
  .replace('<script src="literacy_seed.js"></script>', fs.existsSync(path.join(DIR, 'literacy_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'literacy_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  // R385：金句 168 组内联
  .replace('<script src="jinju_seed.js"></script>', jinjuSeed ? escRepl(`<script>\n${jinjuSeed}\n</script>`) : (s=>s))
  .replace('<script src="suzhi_seed.js"></script>', suzhiSeed ? escRepl(`<script>\n${suzhiSeed}\n</script>`) : (s=>s))
  .replace('<script src="baike_seed.js"></script>', baikeSeed ? escRepl(`<script>\n${baikeSeed}\n</script>`) : (s=>s))
  .replace('<script src="en_speaking_seed.js"></script>', enSpeakingSeed ? escRepl(`<script>\n${enSpeakingSeed}\n</script>`) : (s=>s))
  .replace('<script src="zuowen_sc_seed.js"></script>', zuowenScSeed ? escRepl(`<script>\n${zuowenScSeed}\n</script>`) : (s=>s))
  .replace('<script src="yw_sh_gushi.js"></script>', shGushiData ? escRepl(`<script>\n${shGushiData}\n</script>`) : (s=>s))
  .replace('<script src="km_questions_seed.js"></script>', kmQuestionsSeed ? escRepl(`<script>\n${kmQuestionsSeed}\n</script>`) : (s=>s))
  .replace('<script src="km_questions_hard_seed.js"></script>', kmHardSeed ? escRepl(`<script>\n${kmHardSeed}\n</script>`) : (s=>s))
  .replace('<script src="r491_xs_grammar_seed.js"></script>', r491XsGramSeed ? escRepl(`<script>\n${r491XsGramSeed}\n</script>`) : (s=>s))
  .replace('<script src="r493_cycj_seed.js"></script>', r493CycjSeed ? escRepl(`<script>\n${r493CycjSeed}\n</script>`) : (s=>s))
  .replace('<script src="r489_3b_keben_seed.js"></script>', r489KeBenSeed ? escRepl(`<script>\n${r489KeBenSeed}\n</script>`) : (s=>s))
  .replace('<script src="xs_translate_seed.js"></script>', xsTranslateSeed ? escRepl(`<script>\n${xsTranslateSeed}\n</script>`) : (s=>s))
  .replace('<script src="math_keben_3s_data.js"></script>', mathKebenData ? escRepl(`<script>\n${mathKebenData}\n</script>`) : (s=>s))
  .replace('<script src="history_today.js"></script>', historyTodayData ? escRepl(`<script>\n${historyTodayData}\n</script>`) : (s=>s))
  // R479：百科讲堂完整 HTML + 历史上的今天完整数据（内联后由 externalizeSeed 外置）
  .replace('<script src="baike_hall_html.js"></script>', r479BaikeHtml ? escRepl(`<script>\n${r479BaikeHtml}\n</script>`) : (s=>s))
  .replace('<script src="hist_full_data.js"></script>', r479HistFull ? escRepl(`<script>\n${r479HistFull}\n</script>`) : (s=>s))
  .replace('<script src="beishu_data.js"></script>', beishuData ? escRepl(`<script>\n${beishuData}\n</script>`) : (s=>s))
  .replace('<script src="poem_life_seed.js"></script>', poemLifeSeed ? escRepl(`<script>\n${poemLifeSeed}\n</script>`) : (s=>s))
  .replace('<script src="mao_poems.js"></script>', fs.existsSync(path.join(DIR, 'mao_poems.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'mao_poems.js'), 'utf8')}\n</script>`) : (s=>s))
  .replace('<script src="wantong_stories.js"></script>', fs.existsSync(path.join(DIR, 'wantong_stories.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'wantong_stories.js'), 'utf8')}\n</script>`) : (s=>s))
  // R182-6：金波《童年琐记》正文数据内联（window.TONGNIAN_STORIES + window.KTXS_TONGNIAN_COVER）
  .replace('<script src="tongnian_stories.js"></script>', fs.existsSync(path.join(DIR, 'tongnian_stories.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'tongnian_stories.js'), 'utf8')}\n</script>`) : (s=>s))
  // R449-六：金波《美文晨读（金波）》正文数据内联（window.MEIWEN_JINBO，书籍online 内置书）
  .replace('<script src="meiwen_jinbo_seed.js"></script>', fs.existsSync(path.join(DIR, 'meiwen_jinbo_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'meiwen_jinbo_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  // R231-2：计算小超市 1250 题种子（口算/竖式/巧算，先于 store.js 加载，migrateCalcBank 一次性导入）
  .replace('<script src="seed_calc_bank.js"></script>', fs.existsSync(path.join(DIR, 'seed_calc_bank.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'seed_calc_bank.js'), 'utf8')}\n</script>`) : (s=>s))
  // R242-3：乐读数学「2026 夏三 S」43 题种子内联（先于 store.js 加载，一次性幂等导入）
  .replace('<script src="math_q3s_seed.js"></script>', fs.existsSync(path.join(DIR, 'math_q3s_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'math_q3s_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  // R247-2：3500 词分类词库内联（先于 store.js 加载）
  .replace('<script src="en_words_3500_seed.js"></script>', enWords3500Seed ? escRepl(`<script>\n${enWords3500Seed}\n</script>`) : (s=>s))
  // R251-2 / R251-3：时态资料习题 + 语文专项知识内联
  .replace('<script src="en_tenses_seed.js"></script>', enTensesSeed ? escRepl(`<script>\n${enTensesSeed}\n</script>`) : (s=>s))
  .replace('<script src="yw_zhuanxiang_seed.js"></script>', ywZhuanxiangSeed ? escRepl(`<script>\n${ywZhuanxiangSeed}\n</script>`) : (s=>s))
  // R436-五③：仿写练笔完整素材内联
  .replace('<script src="zwfx_seed.js"></script>', zwfxSeed ? escRepl(`<script>\n${zwfxSeed}\n</script>`) : (s=>s))
  // R204：英文作文 100 篇内联
  .replace('<script src="en_essay_seed.js"></script>', enEssaySeed ? escRepl(`<script>\n${enEssaySeed}\n</script>`) : (s=>s))
  // R332-1.2：作文300篇内联
  .replace('<script src="en_essay_300_seed.js"></script>', enEssay300Seed ? escRepl(`<script>\n${enEssay300Seed}\n</script>`) : (s=>s))
  // R334-2.1：作文300篇追加 70 篇内联
  .replace('<script src="en_essay_r334_seed.js"></script>', enEssayR334Seed ? escRepl(`<script>\n${enEssayR334Seed}\n</script>`) : (s=>s))
  // R276-3.2：中华通史原型完整页面（单文件离线版也要能打开）
  .replace('<script src="zhts_proto_seed.js"></script>', fs.existsSync(path.join(DIR, 'zhts_proto_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'zhts_proto_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  // R406⑤：中华通史【历史专题】页素材（单文件离线版同样可用）
  .replace('<script src="zhts_topic_seed.js"></script>', fs.existsSync(path.join(DIR, 'zhts_topic_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'zhts_topic_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  // R409⑤：三份完整专题网页素材（单文件离线版同样可用）
  .replace('<script src="zhts_topic_extra_seed.js"></script>', fs.existsSync(path.join(DIR, 'zhts_topic_extra_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'zhts_topic_extra_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  .replace('<script src="zootopia_game_seed.js"></script>', fs.existsSync(path.join(DIR, 'zootopia_game_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'zootopia_game_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  // R414⑤：奥数知识点完整素材（单文件离线版同样可用）
  .replace('<script src="asmst_seed.js"></script>', fs.existsSync(path.join(DIR, 'asmst_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'asmst_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  // R296-4：打卡任务清单（Excel 解析结果，先于 store.js 加载）
  .replace('<script src="r296_task_seed.js"></script>', fs.existsSync(path.join(DIR, 'r296_task_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'r296_task_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  // R297-1：必做任务清单（日期段 × 星期 × 时间段 × 科目，同一份 Excel 精确重解析）
  .replace('<script src="r297_task_seed.js"></script>', fs.existsSync(path.join(DIR, 'r297_task_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'r297_task_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  .replace('<script src="r298_task_seed.js"></script>', fs.existsSync(path.join(DIR, 'r298_task_seed.js')) ? escRepl(`<script>\n${fs.readFileSync(path.join(DIR, 'r298_task_seed.js'), 'utf8')}\n</script>`) : (s=>s))
  ;

// sanity: standalone must NOT contain external refs
const hasExternal = /(src|href)="(r272_persistence\.js|store\.js|app\.js|styles\.css|vendor\/pdf\.min\.js|seed_data_v14\.js|yw_kewen_data\.js|yw_shengzi_3s_data\.js|en_grammar_data\.js|reading_seed_v15\.js|wenxue_changshi_seed\.js|literacy_seed\.js|suzhi_seed\.js|baike_seed\.js|en_speaking_seed\.js|en_essay_seed\.js|en_essay_300_seed\.js|en_essay_r334_seed\.js|zuowen_sc_seed\.js|yw_sh_gushi\.js|km_questions_seed\.js|km_questions_hard_seed\.js|r489_3b_keben_seed\.js|r491_xs_grammar_seed\.js|r493_cycj_seed\.js|xs_translate_seed\.js|math_keben_3s_data\.js|history_today\.js|beishu_data\.js|tongnian_stories\.js|meiwen_jinbo_seed\.js|seed_calc_bank\.js|math_q3s_seed\.js|en_words_3500_seed\.js|en_tenses_seed\.js|yw_zhuanxiang_seed\.js|zhts_proto_seed\.js|zhts_topic_seed\.js|zhts_topic_extra_seed\.js|asmst_seed\.js|zwfx_seed\.js|r296_task_seed\.js|r297_task_seed\.js|r298_task_seed\.js|ket_phrases_seed\.js|zhongkao_phrases_seed\.js)"/.test(out);
if (hasExternal) { console.error('BUILD FAIL: external refs remain'); process.exit(1); }
// sanity: '$$' should be present (not corrupted to '$')
if (!/\$\$/.test(out)) { console.error('BUILD WARN: no "$$" found — possible corruption'); }

// sanity: 图片占位符必须全部替换为 base64，否则背景/头像/游戏贴图会静默失效。
// （曾因直接部署未构建的源码 index.html 导致线上全部贴图丢失，故加此门禁。）
const leftoverPlaceholders = (out.match(/__(BG_[A-Z_]+|NICK_AVATAR|KM_BG_JSON|ZOOTOPIA_BANNER)__/g) || []);
if (leftoverPlaceholders.length) {
  const uniq = [...new Set(leftoverPlaceholders)];
  console.error('BUILD FAIL: 未替换的图片占位符 ' + leftoverPlaceholders.length + ' 处: ' + uniq.join(', '));
  process.exit(1);
}
// sanity: 必须内联足够多的图片（当前应为 30+ 张 data URL），防止贴图整体缺失
const imgCount = (out.match(/data:image\/(png|jpeg|gif|webp);base64,/g) || []).length;
if (imgCount < 20) {
  console.error('BUILD FAIL: 内联图片仅 ' + imgCount + ' 张，疑似贴图缺失');
  process.exit(1);
}
console.log('  内联图片: ' + imgCount + ' 张，占位符残留: 0');

/* ================= R132：--ghpages 模式（图片外置的 Web 部署版） =================
 * 背景：自包含单文件约 16MB，其中 base64 图片约 10MB 且不可被 gzip/br 压缩，
 *       GitHub Pages 首屏要等整份下完才能渲染（实测抓全量 body 耗时以十分钟计）。
 * 方案：把 out 里所有 data:image 提取为 github-pages/assets/<sha1-12>.<ext>，
 *       HTML 内只留 ./assets/... 相对引用（约 300KB），
 *       · 首屏 ≈ 50KB HTML 立即可渲染，图片按需并行加载（HTTP/2 多路复用）；
 *       · CSS 背景图仅在对应页面渲染时才下载，未访问的板块不占首屏流量；
 *       · sw.js 对同源 GET 已是「缓存优先 + 后台更新」，二次访问秒开；
 *       · iPad / 微信小程序继续用默认模式产出的自包含 standalone，行为不变。
 * 用法：node build_standalone.js && node build_standalone.js --ghpages
 * ============================================================================== */
if (process.argv.includes('--ghpages')) {
  const ghDir = process.env.GH_OUT_DIR ? path.resolve(process.env.GH_OUT_DIR) : path.join(DIR, 'github-pages');
  const ghAssets = path.join(ghDir, 'assets');
  // 注：部分沙箱环境禁止 unlink 已存在文件（EPERM），这里容错——
  // 资产名按内容 sha1 寻址，同内容必然同名覆盖；陈旧孤儿图由部署脚本
  // 按「index.html 实际引用清单」在远端清理，本地残留不影响正确性。
  try { fs.rmSync(ghAssets, { recursive: true, force: true }); } catch (e) { /* 保留旧文件 */ }
  fs.mkdirSync(ghAssets, { recursive: true });

  // R203：先把内联种子数据外置为 ./assets/seed_*.js（必须在图片外置「之前」，
  // 否则种子正文里的 data:image/base64 字面量会被图片提取误当成图片，计数错位）。
  // 外置后种子内容不再进入图片提取流程；种子脚本按原顺序同步加载，app.js 读取
  // window.* 时机不变；二次访问由 sw.js 缓存优先秒开。
  const seedFiles = [
    ['window.BAIKE_SEED =', 'baike_seed.js'],
    ['window.READING_SEED_V15 =', 'reading_seed_v15.js'],
    // R273-6：文学小常识 298 条（约 20KB，外置避免撑大首屏 HTML）
    ['window.WENXUE_CHANGSHI_SEED =', 'wenxue_changshi_seed.js'],
    // R429：文学常识 200 条（文学常识.docx，约 10KB）
    ['window.LITERACY_SEED =', 'literacy_seed.js'],
    // R385：金句 168 组（普通句子 / 高分金句成对，外置避免撑大首屏）
    ['window.JINJU_SEED =', 'jinju_seed.js'],
    ['window.SUZHI_SEED =', 'suzhi_seed.js'],
    ['window.EN_SPEAKING_SEED =', 'en_speaking_seed.js'],
    ['window.EN_ESSAY_SEED =', 'en_essay_seed.js'],
    ['window.EN_ESSAY_300_SEED =', 'en_essay_300_seed.js'],
    // R334-2.1：作文300篇追加 70 篇（约 100KB，外置避免撑大首屏）
    ['window.EN_ESSAY_R334_SEED =', 'en_essay_r334_seed.js'],
    ['window.KM_QUESTIONS_SEED =', 'km_questions_seed.js'],
    ['window.KM_QUESTIONS_HARD_SEED =', 'km_questions_hard_seed.js'],
    ['window.R489_3B_KEBEN =', 'r489_3b_keben_seed.js'],
    ['window.R491_XS_GRAMMAR =', 'r491_xs_grammar_seed.js'],
    ['window.R493_CYCJ =', 'r493_cycj_seed.js'],
    ['window.XS_TRANSLATE_SEED =', 'xs_translate_seed.js'],
    ['window.YW_SH_GUSHICI =', 'yw_sh_gushi.js'],
    ['window.YW_BEISHU =', 'beishu_data.js'],
    // R316-2：古诗词应用主题种子（9 母题 61 子主题，约 47KB）
    ['window.POEM_LIFE_SEED=', 'poem_life_seed.js'],
    ['window.HISTORY_TODAY =', 'history_today.js'],
    ['window.MATH_KEBEN_3S =', 'math_keben_3s_data.js'],
    ['const VOCAB_SEED =', 'seed_data_v14.js'],
    ['window.ZHTS_TOPIC_SEED =', 'zhts_topic_seed.js'],
    // R409⑤：三份完整专题网页（约 132KB），只在进入中华通史时按需补种
    ['window.ZHTS_TOPIC_EXTRA_SEED =', 'zhts_topic_extra_seed.js'],
    // R414⑤：奥数知识点完整素材（约 315KB），按文件名内容寻址外置
    ['window.ASMST_SEED =', 'asmst_seed.js'],
    ['window.ZWFX_SEED =', 'zwfx_seed.js'],

    ['window.YW_KEWEN =', 'yw_kewen_data.js'],
    ['window.EN_GRAMMAR =', 'en_grammar_data.js'],
    ['window.YW_SHENGZI_3S =', 'yw_shengzi_3s_data.js'],
    ['window.ZUOWEN_SC_SEED =', 'zuowen_sc_seed.js'],
    ['window.MAO_POEMS =', 'mao_poems.js'],
    ['window.WANTONG_STORIES =', 'wantong_stories.js'],
    ['window.TONGNIAN_STORIES =', 'tongnian_stories.js'],
    // R449-六：金波《美文晨读（金波）》41 篇（约 38KB，外置避免撑大首屏 HTML）
    ['window.MEIWEN_JINBO =', 'meiwen_jinbo_seed.js'],
    ['window.CALC_BANK_SEED =', 'seed_calc_bank.js'],
    // R242-3：乐读数学「2026 夏三 S」题目种子（图片走 assets/math_q3s/ 相对路径，随目录整体拷贝）
    ['window.MATH_Q3S_SEED =', 'math_q3s_seed.js'],
    // R247-2：拓展练习「3500 词」分类词库（约 100KB，外置避免撑大首屏 HTML）
    ['window.EN_WORDS_3500_SEED =', 'en_words_3500_seed.js'],
    // R251-2 / R251-3：时态资料习题 + 语文专项知识
    ['window.EN_TENSES_SEED =', 'en_tenses_seed.js'],
    ['window.YW_ZHUANXIANG_SEED =', 'yw_zhuanxiang_seed.js'],
    // R276-3.2：中华通史原型完整页面（约 97KB，外置避免撑大首屏 HTML）
    ['window.ZHTS_PROTO_HTML =', 'zhts_proto_seed.js'],
    // R472：语法周周练完整原型（60KB，外置避免撑大首屏 HTML）
    ['window.ZYZR_PROTO_HTML =', 'zyzr_proto_seed.js'],
    // R354：KET 固定搭配 204 组（约 48KB，外置避免撑大首屏 HTML）
    ['window.KET_PHRASES_SEED =', 'ket_phrases_seed.js'],
    ['window.ZHONGKAO_PHRASES_SEED =', 'zhongkao_phrases_seed.js'],
    // R479：百科讲堂完整参考页 HTML + 历史上的今天完整数据（均按板块懒加载 / 应用内读取）
    ['window.R479_BAIKE_HTML =', 'baike_hall_html.js'],
    ['window.HIST_FULL =', 'hist_full_data.js'],
    // R501-7：疯狂动物城英语单词闯关完整离线版（约 4MB，点击卡片时懒加载）
    ['window.ZOOTOPIA_GAME_HTML =', 'zootopia_game_seed.js'],
  ];
  function externalizeSeed(html, marker, content, fname, lazy) {
    const mi = html.indexOf(marker);
    if (mi < 0) return html;
    const open = '<script>';
    const si = html.lastIndexOf(open, mi);
    if (si < 0) return html;
    const ci = html.indexOf('</script>', si + open.length);
    if (ci < 0) return html;
    /* R399：lazy = 进入对应板块时才动态加载（中华通史原型 1.8MB，占全站脚本 15%）。
       占位注释里保留 ./assets/ 路径，供 _deploy_gh_pages.js 的引用清单认出它、不被当孤儿删掉。 */
    /* 未知 type 的 script 不会被下载/执行，但保留 src 形态：
       ① 构建脚本的「种子引用 N/N」自检照常通过；
       ② _deploy_gh_pages.js 的引用清单能认出该文件，不会当孤儿删除。 */
    /* R399：种子脚本的 URL 带上「内容哈希」——?v=<内容 sha1 前 12 位>。
       为什么：SW 的缓存名绑定构建指纹，每次发版 activate 都会换一整套缓存，
       于是 31 个种子（约 7MB）在每次发版后的第一次打开都要整包重下，
       用户感受到的就是「一更新，打开就卡半天」。改成内容寻址后：
         · 内容没变的种子 → URL 不变 → 可以直接沿用上一版的缓存副本，零下载；
         · 内容变了的种子 → URL 变 → 缓存键天然隔离，绝不会拿到旧数据。
       配合 sw.js 的 ASSET_CACHE（跨版本保留 + 按本期引用清单裁剪）生效。 */
    const verTag = crypto.createHash('sha1').update(content).digest('hex').slice(0, 12);
    const src = './assets/' + fname + '?v=' + verTag;
    const tag = lazy
      ? '<script src="' + src + '" type="application/x-r399-lazy"></script>'
      : '<script defer src="' + src + '"></script>';
    return html.slice(0, si) + tag + html.slice(ci + '</script>'.length);
  }
  let seedWritten = 0;
  for (const [marker, file] of seedFiles) {
    const fp = path.join(DIR, file);
    if (!fs.existsSync(fp)) continue;
    const content = fs.readFileSync(fp, 'utf8');
    if (!content || content.indexOf(marker) < 0) { console.warn('  种子外置跳过（未命中标记）: ' + file); continue; }
    const fname = 'seed_' + file;
    /* R407-1：种子只做「去注释 / 折叠空白」的轻压缩（不动语义、不改数据），
       内容哈希按压缩后的字节算，保证 ?v= 与线上产物一致。 */
    const seedCode = r407MinJs(content, fname, false);
    fs.writeFileSync(path.join(ghAssets, fname), seedCode, 'utf8');
    /* R407-1：把「只在具体板块读取、且读取点都带 || [] / Array.isArray 兜底」的
       故事 / 诗词 / 素养种子也改为后台加载（童年琐记 316KB + 汪童 172KB +
       毛泽东诗词 148KB + 拓展素养 259KB ≈ 0.9MB），进一步压缩首屏要解析的字节。
       判断依据是「store.js 顶层有没有把它们抄成 const」——只有 app.js 运行时读取的才可懒加载，
       否则种子晚到会被永久缺省成空数组（en_speaking / reading_seed_v15 就属于这类，保持同步）。 */
    const _lazy = marker.indexOf('ZHTS_PROTO_HTML') >= 0
      || marker.indexOf('ZYZR_PROTO_HTML') >= 0
      || marker.indexOf('BAIKE_SEED') >= 0
      || marker.indexOf('EN_ESSAY_300_SEED') >= 0
      || marker.indexOf('EN_ESSAY_R334_SEED') >= 0
      || marker.indexOf('TONGNIAN_STORIES') >= 0
      || marker.indexOf('WANTONG_STORIES') >= 0
      || marker.indexOf('MAO_POEMS') >= 0
      || marker.indexOf('SUZHI_SEED') >= 0
      /* R407-1：大阅读的英语短文种子（1.55MB，占首屏 23%）只被 store.js 的
         r333PassageItems() 运行时读取，且该函数对「种子缺失」有 EN_ESSAY_300 兜底，
         不在 load() 迁移链上 —— 首屏不需要它，改后台补种。 */
      || marker.indexOf('READING_SEED_V15') >= 0
      /* R409⑤：三份专题网页只在【中国历史专题图谱】里点开对应卡片时才需要。 */
      || marker.indexOf('ZHTS_TOPIC_EXTRA_SEED') >= 0
      /* R415-PERF：奥数知识点（343KB）只在【数学角 → 奥数知识点】一页使用，
         由 sxAsmst() 进入该页时按需补种，首屏不再解析这 336KB。 */
      || marker.indexOf('ASMST_SEED') >= 0
      /* R479：百科讲堂 1.3MB / 历史今天 165KB 只在进入对应板块时才需要 */
      || marker.indexOf('R479_BAIKE_HTML') >= 0
      || marker.indexOf('ZOOTOPIA_GAME_HTML') >= 0;
    out = externalizeSeed(out, marker, seedCode, fname, _lazy);
    seedWritten++;
  }

  const MIME_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg' };
  const seen = new Map();          // sha1(解码字节) -> { file, bytes }
  const re = /data:(image\/[a-z+]+);base64,([A-Za-z0-9+\/=]+)/g;
  let out2 = '', last = 0, refs = 0, m;
  while ((m = re.exec(out)) !== null) {
    const buf = Buffer.from(m[2], 'base64');
    const sha = crypto.createHash('sha1').update(buf).digest('hex');
    let ent = seen.get(sha);
    if (!ent) {
      const ext = MIME_EXT[m[1]] || 'bin';
      const name = sha.slice(0, 12) + '.' + ext;
      fs.writeFileSync(path.join(ghAssets, name), buf);
      ent = { file: './assets/' + name, bytes: buf.length };
      seen.set(sha, ent);
    }
    out2 += out.slice(last, m.index) + ent.file;
    last = m.index + m[0].length;
    refs++;
  }
  out2 += out.slice(last);

  // R225：将导入的真实音频素材（assets_audio/）原样拷贝到发布目录，
  //       供 ghpages / 主链按相对路径 assets_audio/*.mp3 加载（零重编码，逐字节还原原曲）。
  const audioSrc = path.join(DIR, 'assets_audio');
  if (fs.existsSync(audioSrc)) {
    const audioDst = path.join(ghDir, 'assets_audio');
    fs.mkdirSync(audioDst, { recursive: true });
    let ac = 0;
    for (const f of fs.readdirSync(audioSrc)) {
      const sp = path.join(audioSrc, f);
      if (fs.statSync(sp).isFile()) { const _dp = path.join(audioDst, f); if (fs.existsSync(_dp) && fs.statSync(_dp).size === fs.statSync(sp).size) { ac++; continue; } try { fs.copyFileSync(sp, _dp); } catch (e) { fs.writeFileSync(_dp, fs.readFileSync(sp)); } ac++; }
    }
    console.log('  [ghpages] 拷贝音频素材 ' + ac + ' 个到 assets_audio/（' + (ac? (fs.statSync(audioDst).isDirectory()?'ok':'?'):'empty') + '）');
  }

  // R232-3：将乐读数学讲义图片（assets/math_notes/）原样拷贝到发布目录，供 ghpages / 主链按相对路径引用
  const mnSrc = path.join(DIR, 'assets', 'math_notes');
  if (fs.existsSync(mnSrc)) {
    const mnDst = path.join(ghAssets, 'math_notes');
    fs.mkdirSync(mnDst, { recursive: true });
    let mc = 0;
    for (const f of fs.readdirSync(mnSrc)) {
      const sp = path.join(mnSrc, f);
      if (fs.statSync(sp).isFile()) { const _dp = path.join(mnDst, f); if (fs.existsSync(_dp) && fs.statSync(_dp).size === fs.statSync(sp).size) { mc++; continue; } try { fs.copyFileSync(sp, _dp); } catch (e) { fs.writeFileSync(_dp, fs.readFileSync(sp)); } mc++; }
    }
    console.log('  [ghpages] 拷贝讲义图片 ' + mc + ' 张到 assets/math_notes/');
  }

  // R242-3：乐读数学「2026 夏三 S」题目配图（assets/math_q3s/）原样拷贝到发布目录，
  // 供种子内 [[IMG:assets/math_q3s/q3s_NN.jpg]] 相对引用（与 math_notes 同一策略）
  const q3sSrc = path.join(DIR, 'assets', 'math_q3s');
  if (fs.existsSync(q3sSrc)) {
    const q3sDst = path.join(ghAssets, 'math_q3s');
    fs.mkdirSync(q3sDst, { recursive: true });
    let qc = 0;
    for (const f of fs.readdirSync(q3sSrc)) {
      const sp = path.join(q3sSrc, f);
      if (fs.statSync(sp).isFile()) { const _dp = path.join(q3sDst, f); if (fs.existsSync(_dp) && fs.statSync(_dp).size === fs.statSync(sp).size) { qc++; continue; } try { fs.copyFileSync(sp, _dp); } catch (e) { fs.writeFileSync(_dp, fs.readFileSync(sp)); } qc++; }
    }
    console.log('  [ghpages] 拷贝夏三S题目配图 ' + qc + ' 张到 assets/math_q3s/');
  }

  // R242-3b：春二 A+ 补全配图（assets/leidu_cy2a/，3 张）——同样走相对路径引用
  const cy2Src = path.join(DIR, 'assets', 'leidu_cy2a');
  if (fs.existsSync(cy2Src)) {
    const cy2Dst = path.join(ghAssets, 'leidu_cy2a');
    fs.mkdirSync(cy2Dst, { recursive: true });
    let cc = 0;
    for (const f of fs.readdirSync(cy2Src)) {
      const sp = path.join(cy2Src, f);
      if (fs.statSync(sp).isFile()) { const _dp = path.join(cy2Dst, f); if (fs.existsSync(_dp) && fs.statSync(_dp).size === fs.statSync(sp).size) { cc++; continue; } try { fs.copyFileSync(sp, _dp); } catch (e) { fs.writeFileSync(_dp, fs.readFileSync(sp)); } cc++; }
    }
    console.log('  [ghpages] 拷贝春二A+补全配图 ' + cc + ' 张到 assets/leidu_cy2a/');
  }

  // R485：错题拍照/相册识别所需离线 OCR 资源（Tesseract.js 库 + wasm 核心 + chi_sim/eng 模型）
  const ocrSrc = path.join(DIR, 'assets', 'ocr');
  if (fs.existsSync(ocrSrc)) {
    const ocrDst = path.join(ghAssets, 'ocr');
    fs.mkdirSync(ocrDst, { recursive: true });
    let oc = 0, ob = 0;
    for (const f of fs.readdirSync(ocrSrc)) {
      const sp = path.join(ocrSrc, f);
      if (fs.statSync(sp).isFile()) {
        const _dp = path.join(ocrDst, f);
        if (!(fs.existsSync(_dp) && fs.statSync(_dp).size === fs.statSync(sp).size)) {
          try { fs.copyFileSync(sp, _dp); } catch (e) { fs.writeFileSync(_dp, fs.readFileSync(sp)); }
        }
        oc++; ob += fs.statSync(sp).size;
      }
    }
    console.log('  [ghpages] 拷贝离线 OCR 资源 ' + oc + ' 个到 assets/ocr/（' + (ob / 1048576).toFixed(1) + ' MB）');
  }

  // 门禁（保留自 R239 的截断校验）：外置/剥离过程一旦误伤 app.js，这里会直接 FAIL
  if (out2.indexOf('function renderMathContent') < 0 || out2.indexOf('function mathGalleryHtml') < 0) {
    console.error('BUILD FAIL: ghpages index 疑似被截断（app.js 片段丢失）');
    process.exit(1);
  }

  // 门禁：外置图片后不得残留任何 base64 实图；图片引用与去重数一致；种子脚本均已外置并各自被引用一次。
  const leftover = (out2.match(/data:image\/[a-z+]+;base64,/g) || []).length;
  const totalAssetRefs = (out2.match(/\.\/assets\//g) || []).length;
  const seedRefs = (out2.match(/\.\/assets\/seed_[^"]+/g) || []).length;
  const imgAssetRefs = totalAssetRefs - seedRefs;
  if (leftover !== 0 || imgAssetRefs !== refs || refs === 0 || seedRefs !== seedWritten) {
    console.error('BUILD FAIL: ghpages 外置异常（残留 data:image ' + leftover + ' 处，图片引用 ' + imgAssetRefs + '/' + refs + '，种子引用 ' + seedRefs + '/' + seedWritten + '）');
    process.exit(1);
  }

  /* 🔴 R407-1：首屏体积治理 —— 部署版做「安全压缩」。
     线上实测（iPad 视口、冷缓存）：index 349KB + 36 个资源共 9.4MB，
     而站点 CDN 不返回 Content-Encoding（全程裸传），于是 2.3MB 的 app_core.js
     和 1.0MB 的 app_core.css 原样下载 —— 这是「打开慢」的直接原因。
     这里在构建期压缩：
       · JS：terser 只做 compress、不改名（mangle:false），并保留字符串 / 正则原样；
         压缩前后做语法校验，任何一步抛错就退回「仅去注释空白」，绝不把坏代码发上线。
       · CSS：保守去注释 + 折叠空白（跳过字符串与 url()）。
     源码文件保持可读，压缩只作用于 github-pages / deploy 产物。 */
  /* R396：核心 CSS / JS 外置。图片引用已在上面替换为 ./assets/...，
     这些文件放在部署根目录，相对路径仍然正确；浏览器与 SW 可按文件缓存，
     二次打开只下载体积很小的 index.html，不再每次重下 3.5MB 内联代码。 */
  function externalizeCore(html, marker, file, tag) {
    const mi = html.indexOf(marker);
    if (mi < 0) return html;
    const open = tag === 'style' ? '<style>' : '<script>';
    const close = tag === 'style' ? '</style>' : '</script>';
    const si = html.indexOf(open, mi);
    const ci = html.indexOf(close, si + open.length);
    if (si < 0 || ci < 0) return html;
    let content = html.slice(si + open.length, ci);
    if (!content) return html;
    content = tag === 'style' ? r407MinCss(content) : r407MinJs(content, file);
    fs.writeFileSync(path.join(ghDir, file), content, 'utf8');
    const ref = tag === 'style'
      ? '<link rel="stylesheet" href="./' + file + '">'
      : '<script defer src="./' + file + '"></script>';
    return html.slice(0, mi) + ref + html.slice(ci + close.length);
  }
  const coreFiles = [
    ['<!--__GH_CORE_CSS__-->', 'app_core.css', 'style'],
    ['<!--__GH_CORE_IMG__-->', 'app_img_store.js', 'script'],
    ['<!--__GH_CORE_PERSIST__-->', 'app_persist.js', 'script'],
    ['<!--__GH_CORE_STORE__-->', 'app_store.js', 'script'],
    ['<!--__GH_CORE_APP__-->', 'app_core.js', 'script']
  ];
  let coreWritten = 0;
  coreFiles.forEach(function(item){
    const before = out2;
    out2 = externalizeCore(out2, item[0], item[1], item[2]);
    if (out2 !== before) coreWritten++;
  });
  if (coreWritten !== coreFiles.length) {
    console.error('BUILD FAIL: ghpages 核心代码外置异常（' + coreWritten + '/' + coreFiles.length + '）');
    process.exit(1);
  }
  /* R408：主链平台对「不带 sharecode 的子资源」一律 403。manifest 由浏览器在首访
     cookie 落地前发起 → 每次新打开必有一次 403（iPad 上还会污染控制台与缓存）。
     外置版改为 load 后动态注入带当前 sharecode 的 manifest；standalone 版继续用 data URI。 */
  const r408MfLink = '<link rel="manifest" href="manifest.webmanifest">';
  if (out2.indexOf(r408MfLink) >= 0) {
    const r408MfInject = '<scr' + 'ipt>window.addEventListener("load",function(){setTimeout(function(){' +
      'if(document.querySelector("link[rel=manifest]"))return;' +
      'var l=document.createElement("link");l.rel="manifest";' +
      'l.href="manifest.webmanifest"+(location.search||"");document.head.appendChild(l);' +
      '},1800);});<' + '/scr' + 'ipt>';
    out2 = out2.replace(r408MfLink, r408MfInject);
  }
  fs.writeFileSync(path.join(ghDir, 'index.html'), out2, 'utf8');
  /* R272-7：PWA manifest / 图标放部署根目录（不进 assets/ 计数，避免与图片外置门禁混淆）；
     静态资源与 IndexedDB 用户业务数据库完全隔离，这些文件永远不承载用户数据。 */
  const PWA_FILES = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
  let pwaCopied = 0;
  PWA_FILES.forEach(function(f){
    const sp = path.join(DIR, f);
    if(!fs.existsSync(sp)) return;
    try{ fs.copyFileSync(sp, path.join(ghDir, f)); pwaCopied++; }catch(e){ console.warn('  [ghpages] PWA 文件复制失败: ' + f + ' - ' + e.message); }
  });
  console.log('  [ghpages] PWA manifest / 图标 ' + pwaCopied + ' 个');
  try { fs.copyFileSync(path.join(DIR, 'sw.js'), path.join(ghDir, 'sw.js')); } catch (e) { console.warn('sw.js 复制失败:', e.message); }
  const nj = path.join(ghDir, '.nojekyll');
  if (!fs.existsSync(nj)) fs.writeFileSync(nj, '');
  const totalBytes = [...seen.values()].reduce((a, b) => a + b.bytes, 0);
  console.log('  [ghpages] 外置图片 ' + seen.size + ' 张（' + refs + ' 处引用，去重 ' + (refs - seen.size) + ' 处），合计 ' + (totalBytes / 1048576).toFixed(2) + ' MB');
  console.log('  [ghpages] index.html ' + (out2.length / 1024).toFixed(1) + ' KB（原 ' + (out.length / 1048576).toFixed(2) + ' MB，缩至 ' + (out2.length / out.length * 100).toFixed(2) + '%）');
  console.log('BUILD OK -> github-pages/index.html (+ assets/' + seen.size + ' 张)');
  process.exit(0);
}

/* R272-7：自包含单文件版把 PWA manifest 与图标内联成 data URI，
   file:// 下也能识别；Web（--ghpages）版保留根目录外链，由部署脚本上传。
   两者都只是静态资源，绝不参与 IndexedDB 用户业务数据读写。 */
try {
  const mfPath = path.join(DIR, 'manifest.webmanifest');
  if (fs.existsSync(mfPath)) {
    const mfB64 = Buffer.from(fs.readFileSync(mfPath, 'utf8'), 'utf8').toString('base64');
    out = out.replace(/<link rel="manifest" href="manifest\.webmanifest">/g,
      () => '<link rel="manifest" href="data:application/manifest+json;base64,' + mfB64 + '">');
  }
  const icoPath = path.join(DIR, 'apple-touch-icon.png');
  if (fs.existsSync(icoPath)) {
    const icoB64 = fs.readFileSync(icoPath).toString('base64');
    const icoHref = 'data:image/png;base64,' + icoB64;
    out = out.replace(/<link rel="apple-touch-icon" href="apple-touch-icon\.png">/g,
      () => '<link rel="apple-touch-icon" href="' + icoHref + '">');
    out = out.replace(/<link rel="icon" type="image\/png" href="icon-192\.png">/g,
      () => '<link rel="icon" type="image/png" href="' + icoHref + '">');
  }
} catch(e) { console.warn('  R272 PWA 内联跳过: ' + e.message); }

fs.writeFileSync(path.join(DIR, '学习打卡-standalone.html'), out, 'utf8');
console.log('BUILD OK -> 学习打卡-standalone.html (' + (out.length/1024).toFixed(1) + ' KB)');
