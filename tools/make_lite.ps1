# Build a small offline copy of BioGuessr.
# Usage:
#   powershell -ExecutionPolicy Bypass -File tools\make_lite.ps1 -Dest D:\Bioguessr-lite
#
# The lite copy keeps single / daily / local duo / gacha / codex / tower.
# It removes online, party, profile, admin, rankings and cloud sync.

param(
  [string]$Dest = ""
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
if (-not $Dest) { $Dest = Join-Path (Split-Path -Parent $Root) "Bioguessr-lite" }

$htmlFiles = @(
  "index.html",
  "guess.html",
  "duo.html",
  "gacha.html",
  "codex.html",
  "tower.html"
)

# Runtime data only. species.json / manifests / build tools stay in the repo.
$dataFiles = @(
  "tree.js",
  "tree_ext.js",
  "collection.js",
  "coins.js",
  "codex.js",
  "gacha_rates.js",
  "name_sort.js",
  "protected.js",
  "cards.js",
  "util.js",
  "selector.js",
  "extinct_effect.js",
  "extinct_noise.js"
)

New-Item -ItemType Directory -Force -Path $Dest | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $Dest "data") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $Dest "assets\css") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $Dest "assets\codex") | Out-Null

foreach ($f in $htmlFiles) {
  Copy-Item (Join-Path $Root $f) (Join-Path $Dest $f) -Force
}
foreach ($f in $dataFiles) {
  Copy-Item (Join-Path $Root "data\$f") (Join-Path $Dest "data\$f") -Force
}

# Shared assets: protection styles, codex fallback images, favicon and all species photos.
Copy-Item (Join-Path $Root "assets\css\protected.css") (Join-Path $Dest "assets\css\protected.css") -Force
Copy-Item (Join-Path $Root "assets\css\extinct-encounter.css") (Join-Path $Dest "assets\css\extinct-encounter.css") -Force
Copy-Item (Join-Path $Root "assets\css\selector.css") (Join-Path $Dest "assets\css\selector.css") -Force
Copy-Item (Join-Path $Root "assets\css\cards.css") (Join-Path $Dest "assets\css\cards.css") -Force
Copy-Item (Join-Path $Root "assets\css\extinct-noise.css") (Join-Path $Dest "assets\css\extinct-noise.css") -Force
Copy-Item (Join-Path $Root "assets\codex\*") (Join-Path $Dest "assets\codex") -Force -ErrorAction SilentlyContinue
Copy-Item (Join-Path $Root "assets\icon.svg") (Join-Path $Dest "assets\icon.svg") -Force
Copy-Item (Join-Path $Root "assets\icon-192.png") (Join-Path $Dest "assets\icon-192.png") -Force
Copy-Item (Join-Path $Root "assets\favicon.ico") (Join-Path $Dest "assets\favicon.ico") -Force
Copy-Item (Join-Path $Root "assets\images") (Join-Path $Dest "assets\images") -Recurse -Force
Copy-Item (Join-Path $Root "local_grant.html") (Join-Path $Dest "local_grant.html") -Force

# Strip cloud / online / profile dependencies from the static pages.
$utf8 = New-Object System.Text.UTF8Encoding($false)
foreach ($f in $htmlFiles) {
  $p = Join-Path $Dest $f
  $s = [System.IO.File]::ReadAllText($p, $utf8)
  $s = $s -replace '<script src="data/cloud_config\.js"></script>\s*', ''
  $s = $s -replace '<script src="data/cloud\.js"></script>\s*', ''
  # Rankings need the cloud; remove their entry points in the offline build.
  $s = $s -replace '<span class="rank-link"[^>]*>.*?</span>\s*', ''
  $s = $s -replace 'href="profile\.html"', 'href="index.html"'
  $s = $s -replace 'href="profile\.html#history"', 'href="index.html"'
  if ($f -eq "index.html") {
    $s = [regex]::Replace($s, '(?s)<button class="menu-card" data-action="online">.*?</button>\s*', '')
    $s = [regex]::Replace($s, '(?s)<button class="menu-card" data-action="party">.*?</button>\s*', '')
    $s = $s -replace '(<a class="profile-btn"[^>]*?)>', '$1 style="display:none">'
  }
  if ($f -eq "duo.html") {
    $s = $s -replace '<button class="submit" id="settleReplay">查看复盘</button>\s*', ''
  }
  [System.IO.File]::WriteAllText($p, $s, $utf8)
}

$readme = @"
BioGuessr 本地精简版

打开 index.html 即可游玩：
- 单人 / 每日挑战 / 双人同屏 / 抽卡 / 图鉴 / 无限挑战
- 包含全部题库物种（含国一、国二、IUCN-灭绝、野外灭绝）
- 无限挑战的暂存档、奖励层、生命上限和 50/75/100 层机制全部保留
- 没有在线匹配、派对、个人中心、排行榜、管理员、云同步
- 所有图片和题库都在本地，不依赖网络

生态币：
- 双击 local_grant.html，点一下按钮即可注入 1 亿
- 只写 localStorage，不会上传

如果浏览器限制 file:// 读取，可在本目录启动：
  python -m http.server 8000
然后访问 http://localhost:8000
"@
[System.IO.File]::WriteAllText((Join-Path $Dest "README-lite.txt"), $readme, $utf8)

$required = @(
  "index.html",
  "tower.html",
  "data\tree.js",
  "data\selector.js",
  "data\cards.js",
  "data\util.js",
  "data\protected.js",
  "data\collection.js",
  "data\coins.js",
  "data\codex.js",
  "data\extinct_effect.js",
  "data\extinct_noise.js",
  "assets\css\selector.css",
  "assets\css\cards.css",
  "assets\css\extinct-noise.css",
  "assets\css\protected.css",
  "assets\css\extinct-encounter.css"
)
$missing = @($required | Where-Object { -not (Test-Path (Join-Path $Dest $_)) })
if ($missing.Count -gt 0) {
  throw ("lite build missing required files: " + ($missing -join ", "))
}

$size = (Get-ChildItem $Dest -Recurse -File | Measure-Object Length -Sum).Sum
Write-Host ("lite -> {0} ({1:N1} MB)" -f $Dest, ($size / 1MB))
