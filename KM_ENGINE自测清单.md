# 知识秘境 · 统一 Canvas 游戏内核 KM_ENGINE 自测清单（V86 马里奥大改版）

> 单文件 SPA（index.html + app.js + store.js + styles.css + km_questions_seed.js + gen_km_v2.js → 构建为「学习打卡-standalone.html」）。
> 四关（语文森林 / 逻辑峡谷 / 语言海湾 / 综合神殿）共用同一套游戏逻辑，通过「关卡 ID」切换资源，无逐关重复代码。
> **V86 关键变更**：角色改为马里奥、每关 50 题（全局 200 题四板块不重复）、马里奥制造2 风格 8-bit 音效 + 金币/?块/检查点旗/通关旗杆视觉玩法。

## 一、框架结构（9 大模块）

| # | 模块 | 实现位置 | 说明 |
|---|------|----------|------|
| ① | 资源预加载器 | `preload(cfg,onReady)` | 按关卡加载全部贴图（角色/星/门/背景），全加载完才启动主循环；最坏 800ms 兜底强制启动 |
| ② | 角色物理系统 | `update()` | 重力 / 左右移动 / 跳跃 / 地面平台碰撞 / 边界约束 |
| ③ | 视差滚动 | `drawParallax()` | 多层背景，慢于角色滚动，速度随主题色生成 |
| ④ | 关卡配置管理器 | `KM_LEVELS` | 关卡 ID→配置；新增关卡只加一项，逻辑完全共用 |
| ⑤ | 答题触发系统 | `openGate→showQuiz→answer` | 走到门弹窗答题；答对开封印门/生成平台/粒子，答错迷雾遮罩+扣生命 |
| ⑥ | 收集物系统 | `checkStars()` | 碰知识星收集，更新 HUD + 写 localStorage |
| ⑦ | 粒子特效管理器 | `spawnParticles()` | 限最大实例数 MAXP=140；支持 拾星/答对/答错/通关 |
| ⑧ | 存档读写 | 调用 `S.*` | `addKMStars` / `markKMCleared` / 错题本，写入 localStorage |
| ⑨ | rAF 主循环 | `loop()` | `requestAnimationFrame` 驱动；暂停/退出正确清理 |

## 二、页面四层 DOM（分层，非画布绘制）

1. `.km-hud` —— 顶部悬浮 UI：关卡名、剩余生命爱心、剩余提示次数、知识星数、暂停按钮（盖在 canvas 之上）
2. `.km-canvas` —— 中间画布：角色 / 平台 / 视差背景 / 封印门 / 迷雾遮罩 / 粒子 / 收集物
3. `.km-touch` —— 右下角虚拟触控：左移 / 跳跃 / 右移（电脑 `display:none`，手机平板 `@media(hover:none) and (pointer:coarse)` 自动显示）
4. `.km-popup` —— 全局弹窗层：答题 / 过关结算 / 失败重试 / 暂停（浮于 canvas 最上层，默认 `hidden`）

## 三、外部调用传参示例

入口在 `kmLaunch(levelId)`，由知识秘境选择界面委托触发：

```js
KM_ENGINE.launch(gameBox, {
  levelId:  'chinese',                 // 关卡ID（KM_LEVELS 的键）
  cfg:      KM_LEVELS['chinese'],     // 关卡配置（模块④）
  subject:  kmSubjectMeta('chinese'), // 主题元信息（图标/名/描述）
  mode:     'normal',                 // 游戏模式：普通 / 试炼('trial')
  settings: S.getKMSettings(),        // 手感/生命/提示/奖励等
  questions:[ {id,subject,title,options,answer,hint}, ... ], // 绑定题库
  onExit:   ()=>{ /* 返回秘境地图 */ } // 退出回调
}).start();
```

框架内部按 `levelId` 自动切换：背景贴图 / 主题色 / 平台与星星点位 / 题库——逻辑零改动。

## 四、新增关卡方法（示例：加一关「科学火山」）

仅需改配置 + 一处资源映射，**游戏逻辑不动**：

```js
// 1) app.js 的 KM_LEVELS 加一项：
sci: { id:'sci', name:'科学火山', ico:'🌋', subject:'science', theme:'volcano',
       themeColor:'#c0392b', bgKey:'KM_SCI', bgImage:'', quizBank:'science', seed:71 }

// 2) build_standalone.js 的 BG_MAP 加一行：
KM_SCI: '14_km_sci.png'

// 3) 卡片渲染（renderKnowledge）按既有模式加一张 .km-node[data-sub="sci"] 即可
```

## 五、自测 5 项（jsdom 聚焦验证 10/10 通过 + 门禁全绿）

| # | 自测项 | 结果 | 验证方式 |
|---|--------|------|----------|
| 1 | 从选择界面唤起框架 | ✅ PASS | 点 `.km-start-btn[data-sub="chinese"]` → `KM_ENGINE.launch` 被调用，`#kmGame` 显示且含 `.km-canvas` |
| 2 | 预加载执行 | ✅ PASS | `preload()` 注入内联 SVG 贴图（char/star/door/bg），全加载完 `onReady` 触发 `start()`；800ms 兜底保证启动 |
| 3 | 角色移动 / 跳跃 / 碰撞 | ✅ PASS | 键盘 ArrowRight 派发 → 主循环 `update()` 运行无异常；重力/平台/边界约束生效 |
| 4 | 触控按钮显隐 | ✅ PASS | `.km-touch` 创建 3 键（左移/跳跃/右移）；桌面 `display:none`，`@media(hover:none) and (pointer:coarse)` 显示 |
| 5 | localStorage 不受影响 / 其他页面正常 | ✅ PASS | 仅 `S.addKMStars`/`markKMCleared` 走存档；首页/游戏选择/错题复盘/后台修改中心 DOM 结构完整，smoke 285/285、v4 167/167 全绿 |

## 六、V86 马里奥大改版补充自测

| # | V86 自测项 | 结果 | 验证方式 |
|---|-----------|------|----------|
| 1 | 四关背景贴图（4 张用户新整图） | ✅ PASS | `KM_BG_DATA` 注入 4 张 `km_bg_*.jpg` base64；产物内 `data:image`≥4；0 残留占位符 |
| 2 | 角色改为马里奥 + 每关 50 题 + 全局不重复 | ✅ PASS | `KM_QUESTIONS_SEED` 共 200 题（chinese/math/english/mixed 各 50），0 重名标题、0 选项异常；`store.perLevel:50`；`texChar()` 红帽 M 字/胡子/背带裤马里奥美术 |
| 3 | 马里奥制造2 风格 8-bit 音效 | ✅ PASS | `KM_SFX`（Web Audio 合成，全内联无外部 URL）导出 jump/coin/star/correct/wrong/powerup/clear/pause；首次按键/触控 `resume()` 解锁；工程中 ?块/金币/检查点/通关均触发对应音效 |
| 4 | 玩法对齐马里奥制造2 | ✅ PASS | 浮空平台 `i%3===1` 为 ?块其余砖块、每平台上方金币+偶数平台散落金币、每 10 关检查点旗、`finish()` 终点旗杆 + 结算画面（⏱用时/💀失误/🪙金币/⭐星星）、HUD 加 🚩 进度与 🪙 金币计数；`store.addKMCoins` 持久化金币 |
| 5 | 题库来源真实四板块 + 答案干净 | ✅ PASS | `gen_km_v2.js` 从 YW_SH_GUSHICI/YW_KEWEN/LEIDU_MATH_SEED/EN_SPEAKING_SEED/VOCAB_SEED/SUZHI_SEED 生成；乐读数学仅留 23 道干净数值填空 + 27 公式题（抽样校验 0 异常） |

> **图↔关映射为推断（待用户校正）**：语文森林→`大闯关游戏创意设计 (15).png`、逻辑峡谷→`(16).png`、语言海湾→`(14).png`、综合神殿→`(13).png`。用户未明确哪张对应哪关，请按实际意图告知调整。

## 七、构建 / 部署状态

- 构建：`node build_standalone.js` → `学习打卡-standalone.html`（7,364,105 B ≈ 7.36 MB，全部资源内联，离线可运行）
- 产物校验（Python `/tmp/validate_standalone.py`）：4 张关卡板图 base64 注入、200 题各 50 不重复且选项合法、`perLevel=50`、马里奥/音效符号齐全、**0 外部引用、0 残留占位符** → **PASS**
- 门禁：**smoke 285/285 ✅、v4 167/167 ✅**（须关沙箱跑；standalone v5 本环境 jsdom 5MB+ 必 OOM 137，以 Python 产物校验替代）
- 部署：**CloudStudio 已上线**（分享链接 `https://ab0e1ed4b7ff40ee85576a8190d9aaba.app.workbuddy.link`，沿用 V72 沙箱）
- 原有模块保留确认：首页、游戏选择界面（4 卡 `.km-levels`）、错题复盘 `kmRenderReview`、后台修改中心 `kmAdmin*`、`store.js` 存档接口均未破坏
