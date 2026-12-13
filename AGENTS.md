# Agent 工作指南

这是给后续 Agent 的入口。先读 `docs/README.md`，不要一上来重构。

## 项目

- 纯静态：HTML/CSS/JS，无运行时构建。
- 后端：Supabase REST/RPC。
- 部署：`main` → GitHub Pages。
- 仓库：`https://github.com/zpw-bth/BioGuessr`
- 本地目录：`D:\bioguessr`

## 当前用户偏好

- 中文回复，简洁，先给结论。
- 修改后默认推送 `main`（用户已明确要求每轮推送）。
- 推送后提醒强刷；改了 `gacha_rates.js` 要加版本。
- 不要擅自删除内容；先说明取舍。
- 商业可用图片仅限 CC0 / CC BY / CC BY-SA / PD。
- 视觉偏好：卡片边框/发光不要过亮；低稀有度弱、高稀有度强；灭绝保持**灰白无彩**色系，边框是参差凸起的**异形轮廓**（不是规整彩带），外面飘散放大的灰白动态粒子；EW 保持暗红静态边框不变。
- 爬塔技能图标沿用简单线稿，但每级要有可见的升级变化（类似部落冲突建筑升级），边框按等级配色。

## 关键不变量

```text
物种题库 916
分类节点 14,683
图鉴 140（20/40/20/40/10/10）
图片 1,693 / ~245 MB
抽卡整卡率 2%
抽卡权重 7 : 13 : 30 : 50
```

- 图鉴每个 `sci` 必须存在于 `tree.js` 的 `species`。
- 所有实际使用图片 license 必须在白名单。
- `tree` 根节点 `parent` 是 `null`；构建 `CHILDREN` 用 `parent || 'root'`。
- `species.genus` 是属节点 id；计分靠 lineage 公共前缀。
- 保护权重：tier1/tier3 2x，tier2/tier4 1x。
- 装备稀有度：tier3 > tier4 > tier1 > tier2。
- 排行榜需要 `rankings.sql`；爬塔结算上报最高层。

## 修改前检查

1. `git status -sb` 是否有未提交改动。
2. 相关页面是否加载正确 data 脚本。
3. 改数据后是否要重建 `tree.js` / `codex.js`。
4. 改 HTML 内联 JS 后做语法检查。
5. 改图片后做 license 审计。
6. 改概率后同步 `version` / `?v=`。

## 快速验证

```powershell
# JS 语法
node -e "const fs=require('fs'); ... new Function(script)"

# 数据一致性
# 题库数量、图鉴 sci 是否存在、图片是否存在、license

# Python 构建脚本
python -m py_compile tools/download_plus.py
```

## 文档地图

- `docs/ARCHITECTURE.md` — 架构
- `docs/VARIABLES.md` — 全局对象/存储/SQL
- `docs/GAMEPLAY.md` — 数值与玩法
- `docs/DATA_AND_STORAGE.md` — 数据/数据库
- `docs/BUILD_AND_ASSETS.md` — 构建/图片/发布
- `docs/DECISIONS.md` — 已定决策与坑
- `docs/SESSION_LOG.md` — 日期归档

## 不要做

- 不要手改 `tree.js` 的分类关系来“修 UI”。
- 不要把灭绝噪域颗粒放进 `filter: grayscale()` 的容器里。
- 不要恢复拼图碎片。
- 不要同时用 `tier` 数字当稀有度排序。
- 不要在未跑 SQL 的情况下假设排行榜可用。
- 不要把云脚本带进 `Bioguessr-lite`。
