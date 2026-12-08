# 构建、图片与发布

## 题库构建

### 推荐：download_plus.py

```bash
python tools/download_plus.py --random-genera 3 --per-genus 2
```

流程：

1. 从分类树挑属。
2. 每个属取若干物种。
3. 检查最低 observation 数。
4. 只下载授权图片。
5. 写入 `data/species.json`、`assets/images/manifest.json`。
6. 自动增量调用 `build_tree.py`。

### 分类均衡

`--random-genera` 默认按当前题库中各“纲”的规模做**温和反比加权**：

```text
weight = 1 / (1 + classSpeciesCount / 100)
```

- 昆虫纲、木兰纲等大分类新增概率降低。
- 小分类保留机会。
- 不会强行拉平，仍保留大小关系。
- 指定 `--genera` 不受影响。
- `--no-balance` 恢复纯随机。

### build_tree.py

```bash
python tools/build_tree.py            # 增量
python tools/build_tree.py --full     # 全量重建
```

- 没有中文名的物种会被构建和下载脚本直接跳过（不再提供 `--allow-latin` 开关）。
- 读取 `data/species.json`、`assets/images/manifest.json`。
- 输出 `data/tree.js`。
- 已有树节点会保留。

### fetch_pool.py

给已有物种补图：

```bash
python tools/fetch_pool.py --count 3 --size medium
```

只补 manifest 中不足的图片。

## 野外灭绝（ew）

专用脚本：

```bash
python tools/fetch_ew.py
python tools/apply_ew.py
python tools/update_ew_credits.py
```

- `fetch_ew.py`：10 个 EW 物种的分类、图片、授权。
- `apply_ew.py`：写入树/图鉴/题库。
- `update_ew_credits.py`：把高清图授权/作者写回 manifest、tree、codex。

图片质量要求：

- 目标 ≥960px。
- 伍德苏铁等使用 Wikimedia 高清原图。
- 不允许 NC / ND。

## 图片授权

允许：

```text
CC0
CC BY
CC BY-SA
Public Domain
```

不允许：

```text
CC BY-NC
CC BY-ND
CC BY-NC-SA
版权不明
```

审计：

```js
// 实际使用图片的 license 必须属于白名单
["cc0", "cc-by", "cc-by-sa", "pd"]
```

当前题库图片约 1,037 张、166.7 MB。

## 精简版

```powershell
powershell -ExecutionPolicy Bypass -File tools/make_lite.ps1 -Dest D:\Bioguessr-lite
```

行为：

- 保留单人、每日、双人、抽卡、图鉴、无限挑战。
- 移除在线、派对、个人中心、管理后台、云同步。
- 去掉排名入口。
- 去掉云脚本。
- 复制所需 data / CSS / 图片。

注意：精简版里的领奖、排行榜不可用；金币/碎片仍写 localStorage。

## 预览图脚本

```text
tools/make_preview.py
tools/make_equipment_preview.py
```

生成 `assets/preview-*.png`，用于检查视觉。

## 发布

```bash
git add ...
git commit -m "..."
git push origin main
```

- 只推 `main`。
- GitHub Pages 自动发布。
- 强刷浏览器；修改 `data/gacha_rates.js` 时递增版本并更新 `gacha.html` 的 `?v=`。

## SQL 发布

见 [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md#sql-执行顺序)。

## 当前文件规模

```text
题库物种 583
分类节点 14,683
图鉴 140
图片 1,037 / 166.7 MB
```
