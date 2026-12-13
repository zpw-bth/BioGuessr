# 数据与存储

## data/tree.js

```js
window.BIOGUESSR_DATA = {
  tree: {
    "<id>": { name, rank, parent, obs }
  },
  species: [
    {
      id, name, sci, genus,
      img, credit,
      imgs: ["assets/images/xxx.jpg", ...]
    }
  ]
};
```

- `tree` 是分类树，id 来自 iNaturalist。
- 根节点 `parent` 为 `null`。
- `species.genus` 指向属节点 id。
- `species.id` 是稳定 slug；`sci` 是学名。
- 所有题库物种都应该有中文名和可用图片。
- `data/species.json` 是精简源：`{id,name,sci,genus}`。

### 不要手工改的地方

- 分类关系、属 id、学名：优先通过 `tools/build_tree.py` / `download_plus.py` 生成。
- 图片路径与 manifest：优先通过抓取脚本。
- 只改展示性字段时，至少同步 `tree.js`、`species.json`、`manifest.json`、`codex.js`。

## data/codex.js

```js
window.CODEX_DATA = {
  categories: [
    {
      key: "animal1",
      label: "国家一级保护动物",
      slots: [
        { name, sci, img, credit }
      ]
    }
  ]
};
```

当前分类：

```text
animal1 20
animal2 40
plant1 20
plant2 40
extinct 10
ew 10
```

图鉴槽 `sci` 必须存在于题库 `species`，否则对局无法抽到。

## assets/images/manifest.json

```json
{
  "species": {
    "<species id>": {
      "name": "...",
      "sci": "...",
      "images": [
        {
          "file": "xxx__pool1.jpg",
          "license": "cc-by",
          "attribution": "...",
          "url": "...",
          "source": "iNaturalist",
          "size": "large"
        }
      ]
    }
  }
}
```

- 文件位于 `assets/images/`。
- 只用 `cc0` / `cc-by` / `cc-by-sa` / `pd`。
- `tools/build_tree.py` 会选择 manifest 中第一张可用图作为 `species.img`。
- 新增物种后必须重建树，或运行 `sync_tree_images.py`。

## 图鉴图

`assets/codex/manifest.json` 记录图鉴卡面；`data/codex.js` 的 `img` 通常指向 `assets/codex/...` 或题库高清图。

## localStorage

见 [VARIABLES.md](VARIABLES.md#localstorage)。关键点：

- 游戏进度先写 localStorage，登录后 `data/cloud.js` 会 debounce 推送到 `profiles.state`。
- 金币写入通过 `BioCoins.add/spend` 立即调用 RPC，避免关页丢失。
- 抽卡、图鉴、装备、历史都会随云存档同步。
- `bioguessr_session_v1` 单独保存，不进入 `state`。

## Supabase 表

| 表 | 用途 |
|---|---|
| `profiles` | 用户资料、UID、ELO `score`、coins、role、`state` |
| `match_queue` | 在线匹配队列 |
| `matches` | 对局主表（含 `rated`、难度、玩家、HP 等） |
| `match_rounds` | 每题题目、答案、结算 |
| `daily_scores` | 每日挑战成绩 |
| `friend_requests` | 好友请求 |
| `party_rooms` | 派对大厅/邀请 |
| `tower_scores` | 爬塔最高层 |

## Supabase RPC

### 账号/金币

```text
handle_new_user
add_coins
spend_coins
```

### 在线对局

```text
join_queue
leave_queue
init_rounds
get_match
submit_guess
ready_next
round_loaded
```

### 每日/好友

```text
submit_daily_score
daily_leaderboard
find_user_by_uid
send_friend_request
respond_friend_request
friend_overview
```

### 派对

```text
party_invite
party_state
party_accept
party_decline
party_cancel
party_incoming
party_outgoing
party_sweep
```

### 排行榜

```text
score_leaderboard()          -- profiles.score
submit_tower_score(p_floor)  -- 仅登录；只保留最高层
tower_leaderboard()          -- 前 50
public_profile(p_uid)        -- 公开头像/头衔/积分/装备
```

### 玩家主页

`user.html?uid=<uid>` 使用 `public_profile` 展示其他玩家的头像、昵称、头衔、积分和装备卡牌；不展示 UID。排行榜和好友列表的用户名/头像都链接到这里。

## SQL 执行顺序

全新环境：

```text
1. supabase/schema.sql
2. supabase/online.sql
3. supabase/friends_daily.sql
4. supabase/party.sql
5. supabase/rankings.sql
6. supabase/public_profiles.sql（头像/头衔/装备资料与头像榜单）
```

已有环境只补缺的：

- 要派对：`online.sql`（最新版）+ `party.sql`
- 要每日榜：`friends_daily.sql`
- 要全服积分/爬塔榜：`rankings.sql`

`rankings.sql` 可重复执行。

## 云同步边界

`data/cloud.js` 的 `STATE_KEYS`：

```text
bioguessr_user_v1
bioguessr_coins_v1
bioguessr_checkin_v1
bioguessr_collection_v1
bioguessr_equipped_v1
bioguessr_history_v1
bioguessr_gacha_stats_v1
bioguessr_daily_v1
bioguessr_tree_ext_v1
```

不在列表里的：

- `bioguessr_session_v1` — 独立会话
- `bioguessr_difficulty_v1` — 本机偏好，不需要上云

## 历史记录

`bioguessr_history_v1` 最多 5 条，包含模式、时间、复盘所需数据；不保存完整对局题库。

- 单人 / 每日：保存 `total` 总分。
- 双人同屏 / 在线匹配：不保存总分，保存 `maxHp` 与双方最终 `hp`；在线额外保存 `role`，显示为 `100 : 100`，在线按“你 : 对手”、双人按“左 : 右”排序。
- 每个回合仍保留双方单题得分，用于复盘分栏。
