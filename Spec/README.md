# Questfall — 任務冒險錄(程式碼架構)

依 `Doc/questfall-spec.md` v1.0 規劃。開發採多檔模組,建置後合併為**單一離線 HTML**。

## 建置

```bash
node build.js        # 產出 dist/*.html,並同步站台根目錄 index.html / questfall-offline.html / sw.js
node test/run.js     # 執行冒煙測試(32 套件;Node + 內建 DOM shim)
```

建置會一次寫出五個檔:`dist/` 兩份供本機試玩,站台根目錄三份為 Vercel 實際部署的內容。
根目錄那三份必須一起提交 —— `sw.js` 內嵌的版本雜湊是由 `index.html` 內容算出來的,
只更新其中一邊會讓 PWA 反覆提示更新卻載到舊頁面。

無任何 npm 依賴,只需 Node.js。

## 目錄結構

```
Code/
├─ build.js                # 依 BUILD_ORDER 將 src 合併注入 template.html
├─ src/
│  ├─ template.html        # HTML 外殼(頁面容器 + INJECT 佔位)
│  ├─ styles/main.css      # 深色主題、響應式(§14)
│  ├─ data/                # 靜態資料區(§13.4)— 純資料,不含邏輯
│  │  ├─ config.js         # CONFIG:所有數值(獎勵表、公式係數、保底…)
│  │  ├─ continents.js     # CONTINENTS 六大陸(§2)
│  │  ├─ skills.js         # SKILLS 通用+教官技能(§7)
│  │  ├─ classes.js        # CLASSES 八職+隱藏職(§8)
│  │  ├─ gacha_pools.js    # GACHA_POOLS 獎池(§9.5)
│  │  ├─ bosses.js         # BOSSES(§6.7)
│  │  ├─ instructors.js    # INSTRUCTORS 教官試煉(§7.3)
│  │  └─ recipes.js        # RECIPES 製作配方 + MATERIALS 材料定義(§9.8)
│  ├─ core/
│  │  ├─ utils.js          # uuid、日期、RNG、格式化
│  │  ├─ events.js         # 輕量 pub/sub(系統→UI 通知)
│  │  └─ state.js          # 存檔/讀檔/備援/migrate/多角色槽(§13)
│  ├─ systems/             # 遊戲邏輯(不碰 DOM)
│  │  ├─ tasks.js          # 任務 CRUD、獎勵發放、每日重置、Streak(§4)
│  │  ├─ progression.js    # EXP/等級/稱號、探索度、里程碑、塔(§2、§3)
│  │  ├─ combat.js         # Boss 戰引擎、效果引擎(§6、§7.1)
│  │  ├─ gacha.js          # 抽卡、保底、重複轉突破素材(§9)
│  │  ├─ forge.js          # 武器強化/突破/製作/拆解、背包裝備、起始武器發放(§9.6、§9.8、§8.2 A案)
│  │  ├─ pets.js           # 寵物 EXP/被動(§10)
│  │  ├─ classes.js        # 轉職、職業技能線、隱藏職(§8)
│  │  ├─ importer.js       # CSV+簡易文字解析、預覽(§5)
│  │  ├─ ai_prompt.js      # AI 提示詞模板產生(§12)
│  │  └─ battlecode.js     # 戰績碼匯出/解析(§13.3)
│  └─ ui/
│     ├─ router.js         # 單頁導覽
│     ├─ components.js     # 共用元件、慶祝動效
│     └─ pages/            # 14 頁(§14):home, tasks, publish, import,
│                          # worldmap, continent, tower, battle, gacha,
│                          # inventory, guild, codex, settings
└─ dist/                   # 建置產出(勿手動編輯)

站台根目錄(../)另有 index.html、questfall-offline.html、sw.js,
同為 build.js 產出、Vercel 部署入口,一樣勿手動編輯。
```

## 架構約定

- 全域命名空間 `QF`,每個模組為 IIFE:`QF.tasks`、`QF.combat`、`QF.ui.pages.home`…
- **data/** 只放常量;**systems/** 只讀寫存檔狀態、不碰 DOM;**ui/** 只透過 systems API 與 `QF.events` 溝通。
- 所有可調數值集中 `CONFIG`,禁止散落魔術數字(規格原則 4)。
- **ui/ 需支援雙佈局**(§14.1):手機(單欄 + 底部導覽,主要開發目標)與 PC(側邊導覽 + 多欄,**另行設計、v1 暫緩**)為**各自設計**而非縮放;`systems/` 邏輯共用,僅 `ui/` 層依斷點切換佈局。
- 開發時可直接開 `dist/questfall.html` 試玩;改 src 後重跑 build。

## 開發階段(§15,依 spec v1.1 決策細化)

各骨架檔內以 `// TODO(P1)` 等標記對應階段。下表列出每階段的**新增/變更點**與**受影響模組**,實作時對照 spec 對應節。

### P1 核心任務工具 —— 能當純任務工具日常使用
- **範圍**:任務 CRUD、四難度獎勵、EXP/等級/稱號、金幣、Streak、匯入雙格式、存檔(匯出入 + migrate)。
- **AP 無儲存上限**:完成任務照 §4.1 累積,不 clamp(每場戰鬥上限屬 P2)。
- **探險值/強化石/稀有強化石照表累積**(僅存數值,無用途);P1 預設駐紮 c1,探險值計入 c1。
- **Streak 時區判定**(§4.4):存 `lastDailyLocalDate` / `lastDailyTzOffset`;切換時區採較寬鬆日界;當日無應完成每日任務則凍結。
- **任務 schema 新欄位**:`intervalDays`、`weekdays[]`、`lastCompletedDate`(週期以「上次完成+N」重生)。
- **匯入母任務關聯**:同批優先、再比對既有任務。
- 受影響:`data/config.js`(移除硬性 AP 上限語義、保留 `apMax` 供 P2 轉為每場上限)、`core/state.js`(schema 補上述欄位)、`core/utils.js`(日期/時區)、`systems/tasks.js`、`systems/importer.js`、`systems/progression.js(gainExp/稱號)`、`ui/pages/{home,tasks,import,settings}`、`ui/{router,components}`。未實作頁面先隱藏於導覽。

### P2 首陸+戰鬥+抽卡+職業 —— Lv.1 玩到擊破首陸 Boss
- 晨曦草海全內容;抽卡引擎 + c1 池;武器強化/突破;探險值轉券與消耗上線。
- **世界地圖總覽(§2.5)**:`ui/pages/worldmap` 進度總覽 + 大陸下鑽細節(概況/掉落圖鑑/關主),讀 `CONTINENTS`/`GACHA_POOLS`/`BOSSES` + 角色 `continents`;c1 細節此階完成,其餘大陸細節隨 P3 資料到位,塔入口 P4。
- **戰鬥:每場可投入 AP 上限**(`apCapPerBattle`,大陸 Boss=80);超出留槽不可用。§6.1 提示改「已達 {Boss} 挑戰門檻」——需 `challengeApThreshold`(進 CONFIG/BOSSES)。
- **職業:8 職 + 轉職 + 逐技能保留規則**(§8.2):目標職業技能線含有才保留;通用/教官永久保留;`classTaskCounter` 轉職歸零。
- **A 案起始武器**(§8.2):`CONFIG.starterWeaponByClass`;classes 選職/轉職時若缺本職武器類型 → forge 發普通級起始武器。
- **武器製作 / 拆解**(§9.8):圖紙(GACHA_POOLS 新類型「圖紙」+ 獎勵)+ 材料 → forge 合成;拆解武器換材料;新增 `data/recipes.js`(RECIPES/MATERIALS);inventory schema 補 `blueprints[]`、`materials{}`。
- **禁忌機率正規化**:無禁忌條目的池,0.05% 併入傳說(=2.0%)。
- 受影響:`data/{config,gacha_pools,bosses,classes,skills,recipes}`、`systems/{combat,gacha,forge,classes}`、`core/state.js(inventory.blueprints/materials)`、`ui/pages/{worldmap,continent,battle,gacha,inventory,guild}`。

### P3 全陸+寵物+AI+上位職 —— 6 大陸可全破
- 其餘 5 大陸內容與池、寵物系統、教官技能全套、AI 發布表單、戰績碼。
- **上位職業 8 條(完整實作)**:技能線 = 基礎職 3 技 ∪ 上位新技(繼承);晉升 = 系統條件(擊破 c4 Boss + N 個大型以上任務 + 專屬素材)+ 免卷軸單向。schema:`upgradeClass`、`upgradeUnlocked[]`;素材加入獎池/經濟。
- 受影響:`data/{gacha_pools(c2~c6),classes(上位職+技能線),skills,instructors}`、`systems/{pets,classes,ai_prompt,battlecode}`、`ui/pages/{publish,codex,guild,settings}`。

### P4 塔+塔抽卡+隱藏職 —— 全內容可通關
- 100 層生成:**每層層主 + 每 5 層中 Boss + 每 10 層大 Boss(強化)+ 100 層最終王**;HP 倍率 ×1.3/×1.6/×2.5、損耗率 18%/20%、券獎勵分階(§6.5/§6.7/§9.4)。
- **塔專屬抽卡(§9.7)**:獨立 `GACHA_POOLS.tower`、`pity.tower`、機率隨層遞增、`towerAtkScale(floor)` 取代大陸係數(低層弱、高層反超)、塔專屬券(`tickets.tower`);每場 AP 上限隨層放寬。
- **駐紮塔**:`currentContinent="tower"`,探險值進 `floorExplore`(滿門檻預設 60% 開層主)。
- **隱藏職業(佔位)**:入手判定 + 轉職邏輯 + 資料佔位,技能線留空;觸發條件一律 c4 後;月蝕等獨立技能線(轉入清空原職業技能,通用/教官保留)。異種武器(鐮刀等)靠 A 案起始武器 + 專屬圖紙製作(§9.8)取得。
- 二週目開關預留、圖鑑完整。
- 受影響:`data/{config(tower gacha/HP 階級),gacha_pools(tower),classes(隱藏職佔位)}`、`systems/{combat,gacha,progression(塔推進),classes}`、`ui/pages/{tower,battle,gacha,worldmap,codex,settings}`、`core/state.js(tower/pity.tower/tickets.tower)`。

> 各階段產出皆為同一 HTML 檔的迭代;改 src 後重跑 `node build.js`,勿手改 `dist/`。
