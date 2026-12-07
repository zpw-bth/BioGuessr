# BioGuessr 文档索引

这是给后续开发者 / Agent 的项目记忆库。先读这里，再按需展开。

## 推荐阅读顺序

1. [ARCHITECTURE.md](ARCHITECTURE.md) — 页面、运行时、文件职责
2. [VARIABLES.md](VARIABLES.md) — 全局对象、localStorage、URL 参数、SQL 对象
3. [GAMEPLAY.md](GAMEPLAY.md) — 计分、保护权重、抽卡、爬塔
4. [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md) — 数据结构、云同步、数据库
5. [BUILD_AND_ASSETS.md](BUILD_AND_ASSETS.md) — 构建脚本、图片授权、发布
6. [DECISIONS.md](DECISIONS.md) — 已确认的设计决策与踩坑
7. [SESSION_LOG.md](SESSION_LOG.md) — 按日期归档的关键需求与改动

## 当前规模

- 物种题库：583
- 分类树节点：14,683
- 图鉴卡片：140
  - animal1 20
  - animal2 40
  - plant1 20
  - plant2 40
  - extinct 10
  - ew（IUCN 野外灭绝）10
- 题库图片：1,037 张，约 166.7 MB
- 主要技术：纯静态 HTML/CSS/JS + Supabase REST/RPC
- 部署：GitHub Pages，`main` 分支

## 重要约束

- 物种图片只能使用 **CC0 / CC BY / CC BY-SA / Public Domain**。
- 不要手改 `data/tree.js` 的物种关系；优先改构建源和脚本。
- 当前分类树根节点的 `parent` 是 `null`，不是 `"root"`；前端构建子节点索引时必须把 `null` 映射成 `"root"`。
- 修改抽卡概率后要同时更新 `data/gacha_rates.js` 的 `version` 和 `gacha.html` 的 `?v=` 查询串。
- 全局排行榜依赖 `supabase/rankings.sql`；爬塔只有登录并在结算时上报才会进榜。
