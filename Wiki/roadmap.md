---
type: project-status
domain: project-questfall
created: 2026-08-01
updated: 2026-08-01
sources:
  - "../../../Dev/Questfall/questfall-spec.md"
  - "../../../Dev/Questfall/AGENTS.md"
tags: [Questfall, 開發階段, 現況, 技術債, 已知問題]
---

# Questfall — 開發階段、現況與已知問題

> 本頁整合 `questfall-spec.md` §15–§18（開發階段規劃、非目標、測試重點、已知問題）與 `AGENTS.md`（工地現況板：最後更新對應 commit `51e1122`，裝備詳情側邊抽屜）的現況記錄。二週目規劃另見 [[10-projects/Questfall/ngplus-roadmap]]。

## 開發階段規劃（spec §15）

| 階段 | 範圍 | 驗收 |
|------|------|------|
| P1 核心 | 任務 CRUD、四難度獎勵、EXP/等級/稱號、**AP（無上限累積）**、金幣、**探險值/強化石累積（僅存數值）**、Streak（時區判定）、匯入雙格式、存檔（含匯出入） | 能當純任務工具日常使用 |
| P2 首陸 | 晨曦草海全內容（探索/教官/挑戰/Boss）、戰鬥引擎（技能/Combo/**每場 AP 上限**/失敗結算）、抽卡引擎+首陸池、武器強化、**武器製作/拆解（圖紙+材料，c1 配方）**、**起始武器發放（A 案）**、職業系統（8 職+轉職+**逐技能保留規則**） | 能從 Lv.1 玩到擊破首陸 Boss |
| P3 全陸 | 其餘 5 大陸內容與池、寵物、教官技能全套、**上位職業 8 條（晉升條件 + 繼承技能線）**、AI 發布表單、戰績碼 | 6 大陸可全破 |
| P4 塔 | 100 層生成、每層層主 + 每 5 層中 Boss / 每 10 層大 Boss / 最終王、**塔專屬抽卡系統**、隱藏職業（佔位：入手+轉職邏輯，技能線留空）、二週目開關預留、圖鑑完整 | 全內容可通關 |

- 各階段產出皆為**同一個 HTML 檔的迭代**，每階段結束可試玩。

### 現況（AGENTS.md）

**P1–P4 全數完成**（v1 內容可通關）+ 多個 v1.2 加值（六階難度、區間獎勵、防具、人物圖…）。所有原訂 P4 佔位項目（隱藏職業技能線）已於 v1.2 提前完整實作，詳見下方「功能現況對照」。

---

## 非目標（spec §16，v1 明確不做 — 但已部分過時）

spec 原文列出：
- 伺服器/帳號系統/真連線排行榜（僅戰績碼過渡方案）。
- 真錢儲值（永遠不做）。
- Claude API 呼叫（改用提示詞模板）。
- 二週目實際內容、寵物造型/服飾（僅預留資料結構）。

> **⚠ 此節已過時，結論已與使用者確認定案**：AGENTS.md 記錄與 [[10-projects/Questfall/beginner-guide]] §8「帳號、好友與離線」皆顯示**雲端同步（`systems/cloud.js`、`cloudsync.js`）與好友系統（`friends.js`，好友碼互加、排行榜）已上線並持續維護**（v1.1.0 曾修正 `cloudsync.js`/`friends.js` 的離線錯誤訊息處理），非僅「戰績碼過渡方案」。即：
> - 「伺服器/帳號系統」條目 **已過時**：雲端同步與好友系統已實際上線，spec §16 落後於實作，不應再視為 v1 非目標。
> - 「真錢儲值」「Claude API 呼叫」兩條目仍與現況一致，維持不做。
> - 「二週目實際內容」仍未實作，維持非目標（見 [[10-projects/Questfall/ngplus-roadmap]]）；但**寵物造型/服飾以外的隱藏職業技能線已提前完成**，不再是「僅預留資料結構」（見下方「功能現況對照」）。

---

## 測試重點（spec §17）

- 匯入解析：各種畸形輸入不崩潰、預覽正確標錯。
- 存檔遷移：`migrate()` 對缺欄位存檔的容錯。
- Boss 戰數值：各大陸「預期等級+合理裝備」下 60 AP 內可擊殺；低於預期則失敗但損耗正確。
- 日期邏輯：每日重置、Streak 跨日判定、**時區切換不誤斷 Streak**、週期任務「上次完成日+N」重生。
- 職業：上位職晉升繼承技能線正確、逐技能保留規則（繼承保留 / 隱藏清空）、通用/教官技能永不清空。
- 攻略塔：塔專屬池/保底獨立於大陸、低層武器弱於大陸而高層反超、每場 AP 上限使各階 Boss 可單場擊殺。
- localStorage 容量與備援寫入。

實際測試現況：`Code/test/run.js` 執行 **19 套件、273 斷言**，Node + 內建 DOM shim，各 case 獨立 process 隔離，載入順序解析 `build.js` 的 `BUILD_ORDER`。

---

## 功能現況對照（spec 規劃 vs. 實作）

以下項目原 spec 列為「佔位/未完成」，AGENTS.md 記錄已完整實作，本頁據此更新結論：

- ~~**防具**半成品~~ → ✅ **已擴充為套裝系統**：集齊 3 件同陸裝備 → 效果 atk/boss/exp/gold；整套可**突破**升級 t1→t2（`CONFIG.armorSets`）。取得：Boss **高機率掉單件**（優先缺件，`armorPieceDropRate`）+ **抽卡防具池**。防具本身不可逐件強化（照設計）。
- ~~**隱藏職業**佔位（技能線留空）~~ → ✅ **已實作**：月蝕/血劍魔/狂戰各 3 技能線（沿用 combat effect type；`combat.buildSkills` 已索引）；月蝕鐮刀齊備（見習鐮刀 `sw_scythe` + 異種製作 `wp_eclipse_scythe`，解鎖時給圖紙）；月蝕特色「全技能 −1 AP」於 `combat.apCostOf` 生效。`EXTRA_WEAPONS`（無池異種武器）由 `gacha.itemRef` 一併索引。此項亦與 [[10-projects/Questfall/ngplus-roadmap]] 原規劃項目 4（隱藏職業技能線列為二週目內容）不一致，已在該頁標註為提前完成、移出 NG+ 待辦。
- **圖鑑**：已涵蓋武器/防具/寵物/塔專屬武器 + 物品說明彈窗；禁忌僅緋色雙星（達成前不顯示）。防具發現記錄於 `codex.armor`（Boss 掉落時寫入）。

## 已知問題（spec §18，多人連線版）

- **「匯入存檔」可讓玩家竄改自己的雲端進度**：設定頁的匯入存檔（`settings.js` 的 `importSave`）接受任意合法格式的存檔 JSON，client 端沒有任何數值合理性檢查就整份覆蓋（含雲端同步）。玩家可自行編輯 JSON 把等級、裝備、圖鑑等灌到任意值，再匯入回去，對好友排行榜/戰績碼比較不公平。
  影響範圍比獎池匯入（已於實作中停用，見 `systems/gacha.js` 的 `importPools`）更大，因為存檔匯入本身是正常備份/跨裝置轉移機制，不能直接關掉。
  **尚未修復**，原因是這是純前端遊戲（無後端驗證層），要根治需要 Supabase 端加存檔合理性檢查或簽章，屬於較大工程，目前僅記錄在此待評估。

---

## 檔案地圖（AGENTS.md §1，已建立/實作的檔案）

> P1→P4 期間幾乎所有 `src/` 檔都從骨架寫成實作。目錄與職責對照見 [[10-projects/Questfall/overview]] 的「目錄結構」章節（已合併至該頁，避免重複維護）。

---

## 最近解決的核心邏輯與 Bug（AGENTS.md §2）

### v1.1.1（Streak 判定改為任一任務完成）

- **Streak 不再要求「當天每日任務全做完」**：`tasks.js` 的 `recomputeStreakOnComplete` 原本要求 `requiredDailies(today)` 全數 `lastCompletedDate === today` 才計入，玩家反映「明明有做任務，Streak 卻沒動」——因為只要有一項每日任務漏做，或當天根本沒排每日任務，就永遠不計。改為**當天完成任一任務（不限一次性/每日/週期/里程碑）即計入 +1**；`dailyCheck` 的斷線判定同步改為「與上次計入日相隔 > 1 天（整天沒完成任何任務）才歸零」，移除舊有的「當日無應完成每日任務則凍結」特例（新邏輯下不再需要，任何一天只要有完成任何任務就不會斷）。連帶移除已死的 `dayHasRequirement`（spec 已同步更新，見 [[10-projects/Questfall/game-design]] 的 Streak 章節）。

### v1.1.0（今日任務體驗 + 更新/連線提示）

- **今日任務獎牌改顯示剩餘**：`home.js` 的 `C.diffSummary()` 原本吃全部今日任務（含已完成），獎牌數量不會隨完成減少；改吃 `remaining`（未完成）清單，完成的難度自然從列表消失。
- **今日任務預估時間**：`CONFIG.difficulties[].estMin`（各難度下限分鐘，神話取 1 天）加總未完成任務，格式化（`utils.fmtDurationParts`）顯示於完成數旁，如「3 / 8 完成・預估 ≥3.5時」。
- **拆解/分解材料預覽**：`forge.dismantlePreview(rarity)` 曝露 `CONFIG.dismantle` 的固定產出表，`inventory.js` 拆武器/分解防具的確認框改用 `C.confirmAction` 顯示明細（如「鐵料×2」），取代原本「換材料?」的模糊文案。
- **更新內容浮窗**：新增 `data/changelog.js`（手動維護，鍵值為 `CONFIG.version`，開發慣例已補流程要求，見 [[10-projects/Questfall/overview]]）。`sw-template.js` 內嵌 `APP_VERSION`/`CHANGELOG_JSON`（`build.js` 用 `vm` 讀 `config.js`/`changelog.js` 取值注入），頁面偵測到新 SW 時用訊息交握問到這一版內容，呼叫 `components.updateModal` 直接彈出（取代原本的 `.update-bar` 小提示條），確認後才 `skipWaiting`+reload。沿用既有 `modal()`（`.modal-wide`），手機/桌面版面已有既定處理，不需另外分裝置。
- **連線狀態偵測**：`systems/cloud.js` 新增 `markOffline/markOnline/isNetErr`，以 `net:offline`/`net:online` 事件驅動 `components.initNetBanner()` 的常駐頂部提示條（只在 online 模式、`router.boot()` 時掛載）。`cloudsync.js` 的 pull/push/自動同步 catch 到網路層錯誤（`isNetErr`）才標離線，Supabase 邏輯錯誤（RLS/驗證失敗等）不受影響。`friends.js` 原本失敗只顯示 raw `e.message`，改為網路錯誤時顯示可重試訊息（不與頂部提示重複），非網路錯誤才顯示原始訊息。

### 新增/重構的核心邏輯（v1.2）

- **武器突破材料改制**：移除「需同款重複武器」需求。突破改吃**類型突破石**（依子類型：劍/刃/弓/杖/錘/槍石）+**基礎材料**；石頭分 3 階級（粗製/精製/神祕，依武器稀有度）。重複武器→**通用石**，再於材料頁**合成**為想要的類型石（配方隨階級變化）。石頭全存 `inventory.materials`（沿用材料 UI）；舊 `inventory.breakMats` 於 `migrate` 折算為通用石。全數值進 `CONFIG.forge.{btCatBySubtype,btTierByRarity,btCost,btConvert,btDupeStone}`。
- **六階難度 rank 系統**：青銅/白銀/黃金/鑽石/史詩/神話，集中 `CONFIG.difficulties`（有序、rank=索引）；全面把 `['中','大']` 這類字串比對改成 `diffRank(x) >= K`（挑戰=黃金以上、教官/上位職=鑽石以上、刺客=青銅白銀、破軍系=史詩以上）。
- **區間獎勵 + 完成 Bonus**：EXP/金幣 = 該階 × 等級縮放 `level^0.7` × ±18%，**建立時鎖定 `rollExp/rollGold`（隱藏）、完成彈窗揭曉**；完成有 `12%+階級×1.5%` 機率抽幸運獎勵。
- **防具系統**：`data/armor.js` + forge 裝備欄 + `totalATK` 併入；Boss 掉整套。**人物圖紙娃娃**（頭/胸/腳/雙手武器/寵物欄；空欄留白）+ **裝備詳情側邊抽屜**。
- **背包摺疊式** + **星星收藏**（`inventory.starred` 置頂排序）。

### 任務管理修正（v1.2）

- **任務清單改遞迴巢狀樹**（`tasks.js` `renderNode`/`parentHeader`；**主頁今日任務**同機制 `home.js` `homeNode`）：**任何有子任務的母任務**（不限里程碑）皆為可摺疊群組，母→子→孫**多層巢狀**、預設收合、循環保護。篩選以 `passesDeep`/`passDeep` 讓被篩到的子任務其祖先鏈一併顯示；`狀態=封存` 檢視走平鋪；切換收合會重繪（`expanded`/`homeExpanded` Set 保留狀態）。⚠ 測試 shim 需 `insertBefore/firstChild`（已補於 `test/harness.js`）。
- **母任務完成相依（修 bug）**：原本只擋里程碑手動完成，非里程碑母任務可被提早完成 → 不合理。改為 `tasks.hasChildren` 判定，**任何有子任務的母任務都不可手動完成**（`complete` 回 null、`taskCard` 不顯示完成鈕），只由子任務全完成後 `settleMilestoneIfDone` **自動結算**（獎勵 **×0.8**，`CONFIG.milestoneParentRewardRatio`；子任務已各自發獎）；該結算**往上層層遞迴**，並在完成時以 **toast** 告知（components 監聽 `task:completed` 的 `milestone` 旗標）。
- **母子關係規則** `tasks.relationViolation`（表單 + 匯入預覽共用）：母任務級別不可低於子任務、每日/週期不可作母任務；母任務下拉排除每日/週期與自身後代；匯入預覽另擋**批次內循環**。違規在表單以 toast、在匯入以該列標錯。
- **cascade 刪除/封存**：`remove`/`archive` 皆以 `descendantIds` **遞迴含孫層**（避免孤兒）；母任務有子任務時 UI 跳「含 N 個子孫任務」確認再一併處理。`settleMilestoneIfDone` 加「封存母任務不結算」守衛。
- **母子同批匯入**：`importer.commit` 改工作佇列拓樸建立（母任務先於子任務，順序不限、每列建一次、循環保護）；`preview` 只要母任務名在本批次或既有即通過，並以固定點迭代處理連鎖失效（母列失效→子列一併失效，預覽=實際）。
- **匯入 `// 描述` 語法**：簡易文字行尾 `// …`（需先於 `>母任務`/`#標籤` 抽取）存進任務「描述」；CSV 備註扣除 `every:N` 亦視為描述。
- **防重複（三鍵：名稱+截止日+母任務）**：`tasks.exactDuplicate/sameNameActive`。`preview` 給每列 `r.dupType`：`exact`（三者皆同，**一律不建**，commit 直接排除）/`name`（僅同名，soft，預設建立、可勾「略過同名」）/null。手動新增（`taskForm`）同規則：exact → toast 擋下；僅同名 → confirm 詢問。重匯同一份清單 → exact 全數自動排除。**已知邊界**：同一次貼上內兩列完全相同不互相判重（僅比對既有任務）。
- **任務描述 UI**：「描述」欄位早已在 schema，現在新增/編輯表單有「描述」輸入、任務卡片顯示 `.task-desc`；匯入 `// …` 寫入的描述終於可見可改。
- **共用任務表單** `components.taskForm`：主頁「＋ 新增」就地開彈窗，取消/建立都停在主頁（不再跳任務管理頁）。AI 發布 / 匯入頁加「← 任務管理」返回鈕。
- **任務刪除**：`tasks.remove(id, {cascade})` — 母任務有子任務時擋下（回 `hasChildren`），需 cascade 一併刪（母子同時移除，符合「母不早於子刪除」）；完成相依本就正確（里程碑母任務不可直接完成，子步驟全完成才自動結算）。

### 修掉的實際 Bug

- `forge.isMainClassWeapon` 只查 `CLASSES` → 上位職被動不生效 → 改用 `classes.classById`（含上位/隱藏）。
- `router.routes` 有重複 `codex` 鍵（後者 `ready:false` 覆蓋）→ 移除。
- 任務表單 `<select>` 依賴 `selected` 屬性取值不穩 → 建立後明確 `sel.value = …`。
- 存檔遷移：舊四階難度自動轉六階；`fillDefaults` 補齊新欄位（starred/armor/armorBag…）。

---

## 未完成任務與技術痛點（AGENTS.md §3）

**功能待補**
- **多角色槽**：`state` 已支援 `characters[]`，但**無切換/新增 UI**（原訂 P4）。
- **二週目**：僅 `tower['ng+']` 旗標 + 攻略塔頁預留開關，無實際內容（spec §16 非目標之一，仍成立）。**開發規劃見 [[10-projects/Questfall/ngplus-roadmap]]**。
- **PC 佈局**：側欄 + 主頁雙欄已做；其餘頁面桌面版仍偏手機式，可再提資訊密度。
- **低風險待辦**：`tasks.hasChildren` 在每張任務卡渲染都掃全表（O(n²））；任務量大時可改預先建 parent→children 索引一次。目前個人用量無感，暫緩。

**平衡待調（都在 CONFIG，試玩後調）**
- **攻略塔低層偏硬**：`tower.bossHp(1)≈68k` 但 `apCapPerBattle.tower(1)≈82`，低層需 c6 頂裝 + 高效連段才過。可調 `tower.bossHp`/`apCapPerBattle.tower`。
- 等級縮放 `level^0.7`、區間 ±18%、Bonus 機率/獎池 → 依手感調 `CONFIG.reward`。

**技術債 / 痛點**
- **尚未真人實測**：目前僅 Node + **自製 DOM shim** 冒煙（`Code/test/`，19 套件）。shim 限制：不支援兩層 CSS selector、無 `<select>.value`、`boot()` 會重載存檔使先前抓的 `c` 參照失效（測試需重抓 `S.char()`）。仍建議在真實瀏覽器完整走一遍。
- 測試已入庫：`Code/test/harness.js`（shim+載入）+ `cases/*.test.js` + `run.js`；`node test/run.js` 一次跑全部，任一失敗 exit 1。新增測試=在 `cases/` 加 `*.test.js`（開頭 `const { S, T, assert } = require('../harness')`）。⚠ harness 的 `ORDER` 需與 `build.js` 的 `BUILD_ORDER` 同步。
- **repo 衛生**：`Code/dist/questfall.html`（建置產物）刻意入庫（Vercel 入口）；已加 `.gitattributes`（`* text=auto eol=lf`）統一行尾解決 LF→CRLF 警告；仍無 `.gitignore`（目前無需忽略項）。

## Sources

- `Dev/Questfall/questfall-spec.md`（v1.2，§15–§18）
- `Dev/Questfall/AGENTS.md`（§0–§3，對應 commit `51e1122`）
