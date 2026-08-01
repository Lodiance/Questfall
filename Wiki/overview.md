---
type: project-overview
domain: project-questfall
created: 2026-08-01
updated: 2026-08-01
sources:
  - "../../../Dev/Questfall/README.md"
  - "../../../Dev/Questfall/AGENTS.md"
tags: [Questfall, 專案總覽, 架構]
---

# Questfall — 專案總覽

> Questfall(任務冒險錄)是一款**遊戲化任務管理 RPG**：玩家完成現實任務作為唯一輸入，驅動角色升級、抽卡、戰鬥、轉職等遊戲內成長。目標平台為**單一離線 HTML**（內嵌 CSS/JS），介面語言繁體中文，深色主題為預設。詳細遊戲規則見 [[10-projects/Questfall/game-design]]、[[10-projects/Questfall/economy-and-systems]]；資料結構與 UI 見 [[10-projects/Questfall/data-and-ui]]；開發進度見 [[10-projects/Questfall/roadmap]]。

## 專案速覽

- **是什麼**：遊戲化任務管理 RPG。唯一輸入 = 完成現實任務；離線單一 HTML；繁體中文；深色主題；**無付費、無懲罰**。
- **技術**：無框架、無 npm 依賴。純 `data → systems → ui` 三層分層架構，全域命名空間 `QF`，每個模組為 IIFE（立即執行函式）。
- **進度**：P1–P4 全數完成（v1 內容可通關）+ 多個 v1.2 加值內容（六階難度、區間獎勵、防具、人物圖…）。詳見 [[10-projects/Questfall/roadmap]]。

## 建置與測試

```bash
cd Code && node build.js        # 產出 dist/*.html，並同步站台根目錄 index.html / questfall-offline.html / sw.js
cd Code && node test/run.js     # 執行冒煙測試（19 套件、273 斷言；Node + 內建 DOM shim）
```

- 建置一次寫出**五個檔案**：`Code/dist/` 兩份供本機試玩（`dist/questfall.html` 可直接開），站台根目錄三份（`index.html`、`questfall-offline.html`、`sw.js`）為 Vercel 實際部署內容。
- **根目錄那三份必須一起提交** —— `sw.js` 內嵌的版本雜湊是由 `index.html` 內容算出來的，只更新其中一邊會讓 PWA 反覆提示更新卻載到舊頁面。
- 無任何 npm 依賴，只需 Node.js。
- 測試各 case 獨立 process 隔離；載入順序直接解析 `build.js` 的 `BUILD_ORDER`，不另抄清單。測試使用 Node + **自製 DOM shim**（`Code/test/harness.js`），非真實瀏覽器；已知 shim 限制：不支援兩層 CSS selector、無 `<select>.value`、`boot()` 會重載存檔使先前抓的 `c` 參照失效（測試需重抓 `S.char()`）。⚠ harness 的 `ORDER` 需與 `build.js` 的 `BUILD_ORDER` 同步。仍建議在真實瀏覽器完整走一遍。
- 部署：根目錄 `index.html` 為 Vercel 入口。`node build.js` 已會一併更新根目錄三個檔，**勿只提交 `Code/dist/` 而漏掉根目錄**。

## 目錄結構

```
Code/
├─ build.js                # 依 BUILD_ORDER 將 src 合併注入 template.html
├─ src/
│  ├─ template.html        # HTML 外殼（頁面容器 + INJECT 佔位）
│  ├─ styles/main.css      # 深色主題、響應式（雙佈局，見 data-and-ui）
│  ├─ data/                # 靜態資料區 — 純常量，不含邏輯
│  │  ├─ config.js         # CONFIG：所有數值（獎勵表、公式係數、保底、難度 rank 助手…）
│  │  ├─ changelog.js      # 版本更新內容（手動維護，鍵值為 CONFIG.version），供更新浮窗顯示
│  │  ├─ continents.js     # CONTINENTS 六大陸
│  │  ├─ skills.js         # SKILLS 通用 + 教官技能
│  │  ├─ classes.js        # CLASSES 8 基礎職 + UPGRADE_CLASSES ×8 + HIDDEN_CLASSES
│  │  ├─ gacha_pools.js    # GACHA_POOLS 獎池（c1–c6 + tower）+ STARTER_WEAPONS（見習武器）
│  │  ├─ bosses.js         # BOSSES（HP/獎勵/圖紙/材料/armorSet）
│  │  ├─ instructors.js    # INSTRUCTORS 教官試煉
│  │  ├─ recipes.js        # RECIPES 製作配方 + MATERIALS（基礎材料 + 自動生成的突破石：7 類別 × 3 階級）
│  │  ├─ armor.js          # 防具（頭/胸/腳 × 6 大陸）
│  │  └─ lore.js           # 圖鑑物品說明文案：手寫專屬（傳說/禁忌）+ 套版素材（稀有度語氣/子類型稱謂/寵物語氣/塔風味）；大陸風味在 continents.js 的 flavor
│  ├─ core/
│  │  ├─ utils.js          # uuid、日期/時區、daysBetween、RNG、weightedPick、esc、格式化
│  │  ├─ events.js         # 輕量 pub/sub（系統 → UI 通知）
│  │  └─ state.js          # 存檔/讀檔/備援/migrate/多角色槽底層（見 data-and-ui §存檔）
│  ├─ systems/             # 遊戲邏輯（不碰 DOM）
│  │  ├─ tasks.js          # 任務 CRUD、完成結算、Streak（時區）、每日/週期重生、區間獎勵鎖定/Bonus
│  │  ├─ progression.js    # EXP/等級/稱號、totalATK（含防具）、探索度/里程碑、挑戰、教官試煉、Boss 後處理、隱藏職判定
│  │  ├─ combat.js         # Boss 戰引擎、效果引擎、塔層 Boss（階級/推進）
│  │  ├─ gacha.js          # 抽卡、保底、塔專屬機率、重複轉突破素材
│  │  ├─ forge.js          # 武器 ATK/強化/突破（新制）/裝備/製作/拆解 + 突破石合成 + 防具裝備/ATK
│  │  ├─ pets.js           # 寵物出戰/EXP/被動
│  │  ├─ classes.js        # 轉職、上位職晉升、逐技能保留、技能線、配置、被動
│  │  ├─ importer.js       # CSV + 簡易文字解析、預覽
│  │  ├─ ai_prompt.js      # AI 任務發布提示詞模板產生
│  │  ├─ battlecode.js     # 戰績碼匯出/解析
│  │  └─ cloud.js / cloudsync.js / friends.js  # 雲端同步、好友系統（見 [[10-projects/Questfall/roadmap]] 的 spec 過時說明）
│  └─ ui/
│     ├─ router.js         # 單頁導覽（ready 旗標分階開放）+ boot
│     ├─ components.js     # h()/toast/confirmModal/drawer/modal/celebrate/taskCard/rarityBadge/continentBanner/diffClass/rewardPopup/updateModal/initNetBanner
│     └─ pages/            # home, tasks, publish, import, worldmap, continent, tower, battle, gacha, inventory, guild, codex, settings（全部已實作）
└─ dist/                   # 建置產出（勿手動編輯）
```

站台根目錄（`../`，即 repo 根）另有 `index.html`、`questfall-offline.html`、`sw.js`，同為 `build.js` 產出、Vercel 部署入口，**一樣勿手動編輯**。

## 架構約定（開發鐵則）

- 全域命名空間 `QF`，每個模組為 IIFE：`QF.tasks`、`QF.combat`、`QF.ui.pages.home`…
- **分層鐵則**：`data/` 只放常量；`systems/` 只讀寫存檔狀態、不碰 DOM；`ui/` 只透過 systems API 與 `QF.events` 溝通。
- 所有可調數值集中 `CONFIG`，**禁止散落魔術數字**（規格設計原則 4）；難度判斷一律用 `CONFIG.diffRank`（見 [[10-projects/Questfall/game-design]] 的六階難度制）。
- **ui/ 需支援雙佈局**：手機（單欄 + 底部導覽）與 PC（側邊導覽 + 多欄）為**各自設計**而非縮放；`systems/` 邏輯共用，僅 `ui/` 層依斷點切換佈局。玩家主要在 PC 遊玩，PC 佈局與手機同步到位為第一優先。詳見 [[10-projects/Questfall/data-and-ui]] 的響應式雙佈局章節。
- 開發時可直接開 `dist/questfall.html` 試玩；改 `src/` 後重跑 `node build.js`，勿手改 `dist/`。

## 開發慣例

- 改 `src/` → `node build.js` → 開 `dist/questfall.html` 驗證。
- 每個功能：實作 → `node test/run.js` 冒煙 → 0 失敗 → commit（訊息含驗證結果）。
- commit 訊息結尾：`Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`。
- **版本異動務必同步更新 changelog**：只要 bump `CONFIG.version`（`Code/src/data/config.js`），就要在同一次 commit 於 `Code/src/data/changelog.js` 新增對應版號的條列內容（給玩家看的白話文，經開發者確認後才算完成），並在 `data/i18n_en.js` 補上對應英文翻譯。玩家更新時看到的浮窗（`ui/components.js` 的 `updateModal`，由 `sw.js` 內嵌的 `APP_VERSION`/`CHANGELOG_JSON` 提供內容）直接讀這份資料，漏更新就會顯示空白或舊內容。

## 相關頁面

- [[10-projects/Questfall/instructions]] — 開發協助指南（內容地圖、常見任務索引、已知雷區）
- [[10-projects/Questfall/game-design]] — 核心遊戲設計（世界結構、角色成長、任務系統、戰鬥、技能、職業）
- [[10-projects/Questfall/economy-and-systems]] — 抽卡、寵物、經濟系統、武器製作、AI 任務發布
- [[10-projects/Questfall/data-and-ui]] — 存檔 Schema、靜態資料區、UI 頁面結構、響應式雙佈局
- [[10-projects/Questfall/roadmap]] — 開發階段、現況、最近修復的 Bug、技術債、已知問題
- [[10-projects/Questfall/ngplus-roadmap]] — 二週目（NG+）開發規劃
- [[10-projects/Questfall/beginner-guide]] — 玩家導向新手手冊

## Sources

- `Dev/Questfall/README.md`（程式碼架構、建置指令、目錄結構、開發階段對照）
- `Dev/Questfall/AGENTS.md`（§0 專案速覽、§1 檔案地圖、§4 開發慣例）
