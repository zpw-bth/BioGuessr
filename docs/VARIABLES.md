# 变量与接口表

## 全局对象

| 对象 | 来源 | 用途 |
|---|---|---|
| `window.BIOGUESSR_DATA` | `data/tree.js` | `{tree, species}`，游戏分类树和题库 |
| `window.CODEX_DATA` | `data/codex.js` | 图鉴分类与卡片 |
| `window.GACHA_RATES` | `data/gacha_rates.js` | 抽卡概率覆盖表 |
| `window.BioCollection` | `data/collection.js` | 碎片、解锁、等级、溢出 |
| `window.BioCoins` | `data/coins.js` | 生态币、签到、消费 |
| `window.BioCloud` | `data/cloud.js` | Supabase 会话、云存档、RPC、金币同步 |
| `window.BioProtected` | `data/protected.js` | `sci -> 图鉴卡`、保护等级、舞台发光、奖励绘制 |
| `window.BioExtinctEffect` | `data/extinct_effect.js` | 灭绝物种非阻塞遭遇特效（大颗粒噪域） |
| `window.BioExtinctNoise` | `data/extinct_noise.js` | `html()` 生成 tier3 卡面大颗粒故障方块 |
| `window.BioNameSort` | `data/name_sort.js` | 中文/拉丁名排序 |
| `window.BioSelector` | `data/selector.js` | 共享分类选择器组件，爬塔/在线/猜题/双人已接入 |
| `window.BioCards` | `data/cards.js` | category → tier 映射；卡牌 tier 统一为 1–4 |
| `window.BioUtil` | `data/util.js` | escape / obs / scoring / lineage / avatar helpers |
| `window.BioTitles` | `data/titles.js` | 统一头衔 badge HTML |
| `window.BioTreeExt` | `data/tree_ext.js` | 动态扩展树（export 引入） |
| `window.CLOUD_CONFIG` | `data/cloud_config.js` | Supabase URL / anon key |

## BioCollection

```js
BioCollection.NEED              // 10
BioCollection.KEY               // bioguessr_collection_v1
BioCollection.load()            // {id: fragmentCount}
BioCollection.save(map)
BioCollection.frag(id)          // 当前碎片数
BioCollection.add(id, n)        // 增加碎片，返回最新值
BioCollection.unlock(id)        // 设为 >= 10
BioCollection.owned(id)         // 是否 >= 10
BioCollection.level(id)         // 每 10 个溢出 +1
BioCollection.overflow(id)      // 溢出碎片 % 10
```

**id 约定**：collection 使用 `sci.toLowerCase()` 作为 key；图鉴槽/题库物种都能对上。

## BioCoins

```js
BioCoins.load()                 // 当前生态币
BioCoins.save(n)
BioCoins.add(n)                 // 本地增加；如已登录也会调用 add_coins RPC
BioCoins.spend(n)               // 本地扣减；如已登录调用 spend_coins
BioCoins.checkin()              // 每日签到相关
```

## BioCloud

```js
BioCloud.enabled                // 是否配置了 Supabase
BioCloud.init()
BioCloud.signUp(email, password, name)
BioCloud.signIn(email, password)
BioCloud.signOut()
BioCloud.getProfile()
BioCloud.rpc(fn, args)          // 自动带 access token
BioCloud.awardCoins(n)
BioCloud.spendCoins(n)
BioCloud.onChange(fn)
BioCloud.pushNow()
BioCloud.hasSession()
BioCloud.getUser()
```

`rpc` 需要登录会话；匿名排行榜函数虽然 grant 了 anon，但客户端目前仍要求先登录。

## BioProtected

```js
BioProtected.map                // sci -> card
BioProtected.get(sci)           // {key,name,sci,img,tier,category,...}
BioProtected.progress(sci)      // {frag,need,owned,level,overflow}
BioProtected.award(sci)         // +1 碎片
BioProtected.applyStage(el,sci) // 给图片舞台加 tier1..4 类
BioProtected.paintAward(el,res) // 结算奖励卡
```

保护等级 `tier`：

| tier | 分类 | 视觉 |
|---|---|---|
| 1 | animal1 / plant1 | 蓝色，中等发光 |
| 2 | animal2 / plant2 | 绿色，弱发光 |
| 3 | extinct | 灰白异形（参差方块）边框 + 外溢飘散大颗粒 |
| 4 | ew（IUCN 野外灭绝） | 暗红色静态发光 |

题目权重：`tier 1` 和 `tier 3` 为 2 倍，其余（含 tier 4）为 1 倍。
修改这里要同步 `guess.html` 的 `protectedWeight`。

## localStorage

| Key | 内容 | 云同步 |
|---|---|---|
| `bioguessr_user_v1` | `{name, uid, score, avatar, title, role}` | 是 |
| `bioguessr_session_v1` | Supabase session | 否（独立） |
| `bioguessr_coins_v1` | 生态币整数 | 是 |
| `bioguessr_checkin_v1` | 签到记录 | 是 |
| `bioguessr_collection_v1` | 碎片 map | 是 |
| `bioguessr_equipped_v1` | 装备卡 | 是 |
| `bioguessr_history_v1` | 最近对局（最多 5 条） | 是 |
| `bioguessr_gacha_stats_v1` | 抽卡统计 | 是 |
| `bioguessr_daily_v1` | 每日挑战状态 | 是 |
| `bioguessr_tree_ext_v1` | 动态扩展树 | 是 |
| `bioguessr_difficulty_v1` | `simple` / `hard` | 否（本机偏好） |
| `bioguessr_selector_sort` | `initial` / `obs` | 否（选择器排序偏好） |
| `bioguessr_tower_save_v1` | 爬塔暂存档（层数/生命/护盾/奖励/阶段） | 否（本机） |

## URL 参数

| 页面 | 参数 | 说明 |
|---|---|---|
| `guess.html` | `mode=single\|daily` | 模式 |
| `guess.html` / `duo.html` / `online.html` / `party.html` | `diff=simple\|hard` | 难度 |
| `online.html` | `match=<uuid>` | 直接进入指定对局 |
| `online.html` | `party=1` | 只改界面文案为“派对对战”；对局逻辑复用在线匹配 |
| `ranking.html` | `type=daily\|elo\|tower` | 榜单 |

## 图鉴 / 抽卡常量

图鉴分类：

```text
animal1   一级保护动物     20
animal2   二级保护动物     40
plant1    一级保护植物     20
plant2    二级保护植物     40
extinct   IUCN 灭绝        10
ew        IUCN 野外灭绝    10
```

抽卡：

```text
fullRate = 0.02
weights（整卡与碎片相同）
extinct 7
ew 13
tier1 30
tier2 50
```

权重越低越稀有。有效概率见 [GAMEPLAY.md](GAMEPLAY.md)。

## 数据库对象

表：

```text
profiles
match_queue
matches
match_rounds
daily_scores
friend_requests
party_rooms
tower_scores
```

RPC：

```text
add_coins
spend_coins
submit_daily_score
daily_leaderboard
score_leaderboard
submit_tower_score
tower_leaderboard
join_queue
leave_queue
init_rounds
get_match
submit_guess
ready_next
round_loaded
find_user_by_uid
send_friend_request
respond_friend_request
friend_overview
party_invite
party_state
party_accept
party_decline
party_cancel
party_incoming
party_outgoing
party_sweep
admin_list_users
appoint_admin
handle_new_user
guard_profile_identity
```

详见 [DATA_AND_STORAGE.md](DATA_AND_STORAGE.md)。
