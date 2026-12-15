---
description: 《疯狂动物城学习乐园》平台调整运行规则：业务边界、用户数据保护、视觉验收、门禁发布与执行效率；项目会话自动注入
alwaysApply: true
enabled: true
---
# 《疯狂动物城学习乐园》平台调整运行规则
> 适用：本平台所有迭代需求、页面调整、数据修复、构建、门禁与上线。本文件为硬性约束（确定性文件，不随会话遗忘）；与当轮用户明确指令冲突时以当轮指令为准，但**用户数据保护条款不可覆盖**。
> 项目长期决策与历史坑见 `MEMORY.md`，逐轮流水见 `YYYY-MM-DD.md`；本文件只放"必须做 / 禁止做"。

## 一、需求范围与工单
1. 仅执行本条需求描述内指定修改：不额外巡检其他板块、不自行新增需求、不做需求以外的优化；只校验本条给出的验收清单条目。
2. 工单标准结构：① 页面调整需求（逐条业务改动）② 验收核对清单（逐条校验项）。收到需求按此结构理解，缺项先确认。
3. 语义不明先问，不靠猜测交付；最终回复按工单条目逐条对账，不笼统说"已完成"。
4. 渲染异常只输出一次定位日志，禁止循环重试；同一失败最多复验一次，仍失败则如实报告并停止，不反复发版。

## 二、用户数据保护（最高优先级）
1. 禁止覆盖用户本地业务数据：打卡、错题、星星、阅读进度、自建文档、设置等；不得清空/重置/重建主存档 `zoo_checkin_v3`，只做增量、幂等、可回滚修复。
2. 用户自建内容（`source==='user'`）一律不动；导入内容（`source==='doc'`）按需求谨慎处理；网站调整与上线均不得覆盖 iPad 等本机已保存数据。
3. 高危操作（删除、批量覆盖、清缓存、重置、推送/强推、硬回滚等）必须先弹窗/文字确认；禁止未经授权的 `git push -f`、`git reset --hard`。
4. 持久化闭环：新增字段进 `PROTECT_KEYS`；优先级 `KEY_PENDING > 主档 > KEY_SNAPSHOT`；删除前 `allowShrinkOnce`；断言前 `S.r327FlushSecondary()`；裸 `localStorage.setItem` ≤1 处。
5. seed：单行 JSON + 转义 `</script>`；重写用 `json.dumps` 后 `replace('</script','<\\/script')`；注册 4 处（index.html / build 内联 / hasExternal / seedFiles）。
6. 词库修复按英文整词匹配 + 拆词还原，不按 id（老存档 id 与当前 seed 已错位）；`source==='user'` 跳过；一次性标记保证幂等。

## 三、交互与视觉验收口径
1. 正式验收：iPad 横屏 WebKit `1024×768`；Chrome headless 仅用于快速定位，不替代最终验收。
2. "对齐某键"指具体那个键本身；本项目微调键基准多为"我的书架"页签 33px，不是主题卡打卡键 44px；用 width/height/min-height/max-height 钉死，避免全局 `button{min-height:44px}` 撑大。
3. 已完成绿键必须 `!important`（含 `:disabled`）；`.ri-checkin-btn::before` 是 absolute 圆环，打卡键保持 `position:relative`，否则圆环漂移。
4. 弹窗 `box-sizing:border-box`；网格 `repeat(n,minmax(0,1fr))` + `min-width:0`，防横向溢出。
5. 三篇讲卡在 `#lecHome` 蓝框内而非 `#lecList`；srcdoc 中 `isParent()` 向上 6 层；无 sharecode 时子资源 403 需透传 `location.search`；Chrome srcdoc 64KB 限制 → 验收必须 WebKit。
6. 音效：`checkin:'r'`、`getClickSfx→ck1`；新增槽位同步 4 处；全局监听用捕获阶段；内嵌页经 `__r422Sfx`。

## 四、门禁分层（全量门禁只在发布前跑一次）
执行顺序：静态检查（秒级）→ 词库/数据层单测（秒级）→ 受影响范围子集测试 → 全量 smoke / v4 / r32 / v5。
1. 每轮新增需求必须追加断言；易变值（按钮高度、样式字面量、模板字符串）抽到独立 spec 文件，门禁与线上探针共用；废弃旧断言标注取代版本，避免跨版本假失败。
2. 当前基线：static 3438/0、smoke 1185/1185、v4 225/0、r32 410/0、v5 574/0、sw 14/0、stamps 10/10；本轮探针 + 历史回归探针全绿。
3. 资源：`test_smoke.js` / `test_v4.js` / `test_r32.js` / `test_standalone_v5.js` 带 `NODE_OPTIONS=--max-old-space-size=6144` 后台跑；重型 jsdom 套件最多 2 个并发，v5 单独串行。
4. 失败分类：产品真实 bug / 测试断言过期 / 探针时序假失败；断言过期只改断言并标注，不反复全量重跑产品代码。
5. 大文件（`app.js` / `store.js` / `styles.css` / `_fast_static_check.js`）用 Python 行扫描定位，Grep 会静默返回空，不能当作"代码不存在"。

## 五、线上探针规范
1. 移除所有固定时长 `sleep`；统一封装 `waitSel` / `poll` / `frameHas`，每次访问 frame 动态重新获取，靠轮询判断元素就绪。
2. 偶发波动先修探针，不反复重跑回归来证明产品正常。
3. 线上回归一轮跑完统一输出汇总报告，不拆分多次确认。

## 六、构建、发布与收尾
1. 改过 JS 必跑 `node --check app.js`、`node --check store.js`。
2. 发布链：`node build_standalone.js` → `node build_standalone.js --ghpages` → `APP_VERSION=R<n> node _deploy_gh_pages.js` → `rsync -a --delete github-pages/ deploy/` → `node _check_deploy_stamps.js` → 沙箱发布（沿用同一 app id）；核对产物哈希/字节/时间戳一致。
3. 上线不得覆盖 iPad 本地用户数据（见第二节）。
4. 收尾：更新 `MEMORY.md` 当前版本节 + 当日 `YYYY-MM-DD.md`，记录 build、哈希、门禁、探针、新坑；清理 `/tmp` 一次性脚本，保留正式探针。

## 七、执行效率与资源基线
1. 长任务完成通知驱动，禁止阻塞式长等待/长超时空等；脚本每 30s 输出心跳；macOS 用 `caffeinate -i` 包裹构建命令。
2. 判断卡死先看进程状态与产物落盘时间戳，不单纯依赖超时、不反复重试等待。
3. 增量哈希缓存：31 个种子文件与核心 JS 压缩结果按内容哈希缓存，只重建变更 chunk；流程末尾统一输出各阶段耗时明细。
4. 体积基线：留意 `app.js`、`store.js`、standalone 大包，避免无必要膨胀。
5. 单条常规需求完整链路目标：30～45 分钟（代码 + 数据校验 + 门禁 + 部署 + 线上探针回归）。

## 八、文件分工与注入机制
- 本文件：硬性运行规则，确定性文件，每会话首轮自动注入；未经用户明确要求不得修改，修改须同步全部副本。
- `MEMORY.md`：项目长期决策、当前版本基线、模块索引、历史坑；`YYYY-MM-DD.md`：逐轮流水。
- 客户端仅扫描 `<任务工作目录>/.codebuddy/rules/*.md`（或 `.mdc`），`alwaysApply: true` 才每轮完整加载，单文件 <40000 字符；`.workbuddy/rules/` 为兼容留档，不自动注入。
- 规则在会话首轮注入，新建/修改后须新建会话生效，当前会话不热加载。
- 当前四处副本必须逐字一致：当前工作区与版本库根下的 `.codebuddy/rules/`、`.workbuddy/rules/`。
