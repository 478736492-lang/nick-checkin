---
description: Nick 学习打卡站（learning-checkin）项目硬性执行约束：需求范围、用户数据保护、门禁验收、发布上线与执行效率；适用于该项目的任何 R 轮任务、构建与发布任务。
alwaysApply: true
enabled: true
---

# Nick 学习打卡站 · 项目硬性执行约束（Rules）

> 本文件是**硬性执行约束**，不是建议；每个项目会话开头自动注入。
> 与当轮用户明确指令冲突时，以用户当轮指令为准，但**数据安全条款不可被覆盖**。
> 项目长期决策、历史坑与版本记录放 `MEMORY.md`；本文件只放必须遵守的执行规则。

## 一、需求范围（每一轮都必须遵守）

1. **只执行本条需求**：严格按用户本轮明列条目修改，不自行巡检、不新增需求、不做"顺手优化"、不重构无关代码。
2. **边界锁定**：只碰本条涉及的文件与板块；未列出的交互、样式、数据、文案一律保持原样。
3. **语义不明先问**：需求存在多种解释（例如"对齐某键"指高度还是宽度）时，先用提问确认，不靠猜测交付。
4. **渲染异常只记录一次**：出现渲染/时序异常时只输出一次定位日志，不循环重试、不反复重发版本。
5. **逐条对账**：最终回复必须按用户列出的条目逐条说明完成情况与验收结果，不笼统说"已完成"。

## 二、用户数据保护（最高优先级，不可覆盖）

1. **禁止覆盖用户业务数据**：不得清空、重置、重建主存档 `zoo_checkin_v3`；只做增量、幂等、可回滚修复。
2. **用户自建内容绝对不动**：`source==='user'` 的词条/条目以及用户手工录入数据一律跳过；`source==='doc'` 的导入内容按需求谨慎处理。
3. **高危操作先确认**：删除、批量覆盖、清缓存、重置、推送、强推、硬回滚等必须弹窗/文字确认后再执行；禁止 `git push -f`、`git reset --hard` 等未授权破坏性命令。
4. **持久化必须闭环**：新增字段要进 `PROTECT_KEYS`，状态变更要落盘并可跨刷新恢复；存档优先级 `KEY_PENDING > 主档 > KEY_SNAPSHOT`；删除前先 `allowShrinkOnce`；断言前 `S.r327FlushSecondary()`；裸 `localStorage.setItem` 保持 ≤1 处。
5. **上线不影响本机数据**：网站改版/发布不得覆盖 iPad 或其他设备已保存的本地用户数据；seed 同步只补缺、不覆盖用户改动。
6. **seed 硬约束**：seed 单行 JSON + 转义 `</script>`；重写必须 `json.dumps` 后 `replace('</script','<\\/script')`；新 seed 注册 4 处（index.html / build 内联 / hasExternal / seedFiles）。
7. **词库修复按英文整词，不按 id**：老存档的 id 与当前 seed 已错位（如 `wv_503` 现在指向 photographer），按 id 同步必然补错；先判定释义开头的英文残片并还原词组，再回退 seed；`source==='user'` 一律跳过；一次性标记保证幂等。

## 三、交互与视觉验收口径

1. **正式验收环境**：iPad 横屏 WebKit `1024×768`。Chrome headless 仅用于快速定位，不能替代最终验收。
2. **按键高度基准**："对齐某键"通常指具体那个键本身——本项目多数微调按键基准是**我的书架页签 33px**，不是主题卡打卡键 44px；尺寸必须 width/height/min-height/max-height 钉死，避免全局 `button{min-height:44px}` 把小键撑大。
3. **绿态/激活态**：已完成绿键必须 `!important`（含 `:disabled`）；`.ri-checkin-btn::before` 是 absolute 圆环，打卡键必须保持 `position:relative`，否则圆环漂移。
4. **布局防溢出**：弹窗统一 `box-sizing:border-box`，网格用 `repeat(n,minmax(0,1fr))` + `min-width:0`，避免横向撑破。
5. **子页面定位**：三篇讲卡在 `#lecHome` 蓝框内而非 `#lecList`；内嵌 srcdoc 中 `isParent()` 向上 6 层；无 sharecode 时子资源 403 需透传 `location.search`；Chrome srcdoc 有 64KB 限制，验收必须 WebKit。
6. **音效**：`checkin:'r'`、`getClickSfx→ck1`；新增槽位同步 4 处；全局监听用捕获阶段；内嵌页经 `__r422Sfx`。

## 四、修改 → 门禁 → 构建 → 上线（固定顺序）

1. **代码检查**：改过 JS 必跑 `node --check app.js`、`node --check store.js`。
2. **定位方式**：`app.js` / `store.js` / `styles.css` / `_fast_static_check.js` 超大，Grep 会**静默返回空**，一律用 Python 行扫描定位，不把"搜不到"当成"代码不存在"。
3. **门禁分层**（每轮新增需求必须追加断言）：
   - 第一层（秒级）：`_fast_static_check.js`；受影响的数据层单测（jsdom 读真实 `store.js`）。
   - 第二层（受影响子集）：只跑与改动相关的专项套件。
   - 第三层（发布前一次）：`test_smoke.js`、`test_v4.js`、`test_r32.js`、`test_standalone_v5.js`、`test_sw.js`、`_check_deploy_stamps.js` + 本轮 `_r4NN_probe.js`。
   - 当前基线：static 3438/0、smoke 1185/1185、v4 225/0、r32 410/0、v5 574/0、sw 14/0、stamps 10/10；探针以本轮 `_r4NN_probe.js` 与历史回归探针全绿为准。
4. **资源限制**：`test_smoke.js` / `test_v4.js` / `test_r32.js` / `test_standalone_v5.js` 必须带 `NODE_OPTIONS=--max-old-space-size=6144` 并后台跑；**最多两个重型套件并发，v5 单独跑**。
5. **发布链**：`node build_standalone.js` → `node build_standalone.js --ghpages` → `APP_VERSION=R<n> node _deploy_gh_pages.js` → `rsync -a --delete github-pages/ deploy/` → `node _check_deploy_stamps.js` → 沙箱发布（沿用同一 app id）。发布后核对三处产物哈希/字节与时间戮一致。
6. **线上回归**：发布后跑本轮探针 + 历史回归探针；线上首屏慢于本地，探针一律"等元素 → 等状态"，srcdoc 每次重新取 frame。
7. **记忆收尾**：更新 `MEMORY.md` 当前版本节 + 当日 `YYYY-MM-DD.md`，记录 build、哈希、门禁、探针、新坑；清理 `/tmp` 一次性脚本，保留正式探针。

## 五、执行效率硬规则（R446 耗时复盘固化）

1. **长任务通知驱动，不阻塞空等**：后台任务用完成通知驱动；超过约定时间先查进程状态与产物落盘时间戮，判断是否机器休眠/任务冻结，不反复长超时等待。
2. **防休眠**：构建/门禁长任务用 `caffeinate -i` 包裹（macOS），或让脚本每 30 秒输出心跳。
3. **断言集中管理**：易被下一轮需求覆盖的高度、按钮显隐、模板字符串等，抽成统一 spec 由门禁与探针共用；旧断言被本轮取代时直接更新口径并标注，不靠反复重跑验证产品。
4. **探针公共 helper**：统一使用 `waitSel` / `poll` / `frameHas`（每次重新取 frame），禁止用固定 sleep 判断渲染完成。
5. **构建增量缓存**：按内容哈希缓存种子与核心 JS 的压缩结果，只重建变化 chunk；发布链末尾打印各步耗时。
6. **一次汇总**：线上回归一轮跑完统一报告，减少重复确认与重复发版。

## 六、MEMORY.md / rules / 日志的分工

- **本 rules 文件**：硬性执行约束，确定性强，每会话自动注入；未经用户明确要求不得修改，确需修改须同步全部副本。
- **MEMORY.md**：项目长期决策、当前版本基线、模块索引、历史坑；按需读取，不承载"必须/禁止"的唯一副本。
- **YYYY-MM-DD.md**：逐轮流水账（需求、改动、门禁、发布、坑）。

## 七、注入机制与路径（当前客户端已核验）

- 客户端实际扫描并注入的路径是 **`<任务工作目录>/.codebuddy/rules/*.md`（或 `.mdc`）**；frontmatter 中 `alwaysApply: true` 才会每个会话完整加载，`enabled: false` 会被跳过，单文件内容上限约 40000 字符。
- 客户端**不识别 `.workbuddy/rules/`**（已在本机客户端代码中核实）；为兼容用户指定位置，本文件同时保存在 `.workbuddy/rules/` 与 `.codebuddy/rules/`，两处内容必须逐字一致。
- 规则文件在**会话首轮**注入；新建或修改规则后需**新建会话**才生效，当前会话不会热加载。
- 版本库根目录与当前任务工作区根目录各放一套，确保从不同目录发起任务都能加载；修改时四处同步。
