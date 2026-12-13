# 架构

## 总体

BioGuessr 是一个**纯静态站点**：没有运行时构建步骤，没有自建后端。

- 页面：`*.html`，CSS 与 JS 多数内联。
- 数据：`data/*.js`（`window.*` 全局对象）和 `data/*.json`。
- 图片：`assets/images/`、`assets/codex/`。
- 后端：Supabase（Auth + PostgREST + RPC），客户端 `data/cloud.js` 直接走 REST。
- 部署：GitHub Pages，推送 `main` 即发布。

## 页面职责

| 文件 | 职责 | 主要参数 |
|---|---|---|
| `index.html` | 主菜单、难度开关、排名入口、签到、个人入口 | 无 |
| `guess.html` | 单人模式 / 每日挑战 / 通用答题页 | `mode=single\|daily`，`diff=simple\|hard` |
| `duo.html` | 双人同屏，两边各自生命/选择器/结算 | `diff=simple\|hard` |
| `online.html` | 在线匹配大厅 + 服务端权威对局 | `diff`，`match=<uuid>`，`party=1` |
| `party.html` | 派对大厅：好友邀请 / 接受 / 取消 / 恢复 | `diff` |
| `tower.html` | 无限挑战爬塔 | 无 |
| `gacha.html` | 抽卡、整卡/碎片、全屏灭绝特效 | 无 |
| `codex.html` | 完整图鉴（140 张） | 无 |
| `profile.html` | 个人中心 / 图鉴墙 / 历史 / 好友 / 装备 / 编辑资料 | 无 |
| `ranking.html` | 全服榜单 | `type=daily\|elo\|tower` |
| `admin.html` | 管理后台 | 仅 dev/admin |
| `export.html` | 导出动态新增的分类树 | 无 |

## 核心数据流

```text
data/tree.js  (BIOGUESSR_DATA)
  ├─ tree: 分类节点，id -> {name, rank, parent, obs}
  └─ species: [{id, name, sci, genus, img, credit, imgs}]
        │
        ├─ 页面构建 CHILDREN 索引
        ├─ 选择器逐级下钻 / 搜索
        ├─ 猜测 id -> LCA / 分数
        └─ 答案物种 -> 图片、sci、保护等级

data/codex.js (CODEX_DATA)
  └─ categories[] -> slots[] -> {name, sci, img, credit}
        │
        ├─ 完整图鉴
        ├─ 个人中心图鉴墙
        ├─ 抽卡池 / 抽卡概率
        └─ 保护动物题（爬塔整五层、每日等）

data/collection.js  -> BioCollection（localStorage 碎片）
data/coins.js       -> BioCoins（localStorage 生态币）
data/cloud.js       -> BioCloud（Supabase 会话、云存档、RPC）
```

## 分类树约定

`tree` 的节点：

```js
{
  "41962": {
    "name": "豹属",
    "rank": "属",       // 界 / 门 / 纲 / 目 / 科 / 属
    "parent": "41961",  // 根节点为 null
    "obs": 12345       // iNaturalist observation count 近似值
  }
}
```

**根节点很关键**：

- `动物界`、`植物界` 的 `parent` 是 `null`。
- 做 `CHILDREN[parent].push(id)` 时需要使用 `parent || 'root'`。
- 否则「生物」下面没有选项，选择器会表现为“炸了”。

`lineage(id)` 不包含 `root`，返回从界到当前节点的 id 数组。
`species.genus` 是属节点 id；得分通过属的 lineage 与猜测节点 lineage 的公共前缀计算。

## 计分模型（通用）

```text
levels = 猜测节点与答案属节点的公共前缀层级数（0..6）
base   = levels >= 6 ? 1000 : round(100 + 900 * ((levels - 1) / 5) ^ 1.3)
score  = round(base * timeFactor * multiplier)
```

- 种名命中：在属级选择且种名匹配，`base` 固定 1000，再 +200。
- `timeFactor` 普通：25 秒内 1，60 秒后 0.5，中间线性。
- 简单版：5 秒内 1，30 秒后 0.5。
- 双倍生态币：`multiplier` / 服务端奖励规则，困难模式翻倍。
- 在线对局以服务端 `submit_guess` 为准，客户端分数仅展示。

## 共享卡牌样式

`assets/css/cards.css` + `data/cards.js` 是卡牌的唯一 tier 来源：

- 页面的结构类负责尺寸：`.card` / `.slot` / `.draw-slot` / `.result-card` / `.gear-card`
- `bio-card tierN` 负责边框、tier 颜色、静态发光和 tier3/tier4 标题配色
- `BioCards.tierOf(categoryKey)` 统一 category → tier 映射
- 已接入：完整图鉴、个人中心图鉴墙/装备槽/装备选择器、抽卡单抽/十连、公开主页装备
- 灭绝（tier3）的躁域边框与颗粒由 `assets/css/extinct-noise.css` + `data/extinct_noise.js` 统一提供，页面只在卡面里调用 `BioExtinctNoise.html()`；其余静态边框不再重复写

新增卡面时只加：

```html
<div class="your-card bio-card tier1">...</div>
```

不要在新页面里重新定义 tier1–4 的 border/box-shadow。

## 共享选择器

`assets/css/selector.css` + `data/selector.js` 提供 `BioSelector.create(root, opts)`。

- 统一面包屑、搜索、排序、物种输入、确定按钮。
- 负责树导航、搜索、`CHILDREN` 构建和根节点 `parent=null` 的处理。
- 爬塔、在线匹配、猜题、双人同屏都已使用；派对对局复用在线匹配页。
- 注意：迁移时不要同时保留旧的 `.selector/.crumb/.options` 内联样式，否则会互相覆盖。

## 共享工具函数

`data/util.js` 提供：

- `BioUtil.escapeHtml` / `escapeXml`
- `BioUtil.formatObs`
- `BioUtil.baseScore` / `timeFactor` / `simpleTimeFactor`
- `BioUtil.lineageIds(tree, id)`
- `BioUtil.childrenOf(tree, id, sortMode)`（带子节点缓存）
- `BioUtil.colorFor` / `initialOf`

猜题、双人、在线、个人中心、主页、排行、公开主页、派对已使用；新增页面不要复制这些函数。

## 共享头衔样式

`assets/css/titles.css` + `data/titles.js`：

- `BioTitles.html(title, role)`
- 统一观察员 / 管理员 / 开发者三种 badge
- 已接入个人中心、公开主页、排行榜、好友列表、每日排名、在线匹配名字

不要再在页面里手写 `.title-badge` 规则。

## 当前难度入口

`index.html` 使用全局难度开关：

- localStorage key：`bioguessr_difficulty_v1`
- 值：`simple` / `hard`，默认 `hard`
- 在线匹配 / 单人 / 双人卡片点击直接带 `diff` 进入。
- 派对仍走原难度弹窗。
- 困难时卡片显示「双倍生态币」。

## 发布

```bash
git push origin main
```

GitHub Pages 会构建；浏览器需要强刷，尤其是：

- `data/gacha_rates.js` 带 `?v=4`
- 修改过的 HTML 内联脚本
- 图片同文件名替换时会被缓存

## 相关文档

- 全局变量 / 存储：[VARIABLES.md](VARIABLES.md)
- 玩法数值：[GAMEPLAY.md](GAMEPLAY.md)
- 数据结构 / SQL：[DATA_AND_STORAGE.md](DATA_AND_STORAGE.md)
- 构建 / 图片：[BUILD_AND_ASSETS.md](BUILD_AND_ASSETS.md)
