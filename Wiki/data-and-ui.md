---
type: project-design
domain: project-questfall
created: 2026-08-01
updated: 2026-08-01
sources:
  - "../../../Dev/Questfall/questfall-spec.md"
tags: [Questfall, 存檔架構, UI設計, 響應式佈局]
---

# Questfall — 資料模型、存檔與 UI

> 本頁涵蓋 `questfall-spec.md`（v1.2）§13 資料模型與存檔、§14 UI / 頁面結構（含 §14.1 響應式雙佈局）。遊戲規則見 [[10-projects/Questfall/game-design]] 與 [[10-projects/Questfall/economy-and-systems]]；程式碼目錄對照見 [[10-projects/Questfall/overview]]。

## 資料模型與存檔

### localStorage 鍵

- `questfall_save_v1`：主存檔（JSON 字串）。
- 每次寫入前保留上一版於 `questfall_save_v1_backup`（單層備援）。

### 存檔 JSON Schema（頂層）

```json
{
  "version": "1.0.0",
  "playerId": "uuid-v4",
  "createdAt": "ISO8601",
  "updatedAt": "ISO8601",
  "activeCharacter": 0,
  "characters": [ { ...角色物件 } ],
  "codex": { "weapons": [], "pets": [], "titles": [], "badges": [] },
  "settings": { "displayTitle": "guild|conquer:{大陸id}", "theme": "dark" }
}
```

### 角色物件

```json
{
  "名稱": "string",
  "level": 1, "exp": 0,
  "class": null, "classChangeCount": 0,
  "upgradeClass": null, "upgradeUnlocked": [],
  "hiddenClassesUnlocked": [],
  "skillsOwned": { "common": [...], "class": [...], "instructor": [...] },
  "skillLoadout": ["skill_id × 6"],
  "classTaskCounter": 0,
  "ap": 0,
  "gold": 0, "stones": 0, "rareStones": 0,
  "explorePoints": 0, "tickets": { "大陸id": n, "tower": n },
  "pity": { "大陸id": { "rare": 0, "epic": 0, "legend": 0 }, "tower": { "rare": 0, "epic": 0, "legend": 0 } },
  "currentContinent": "大陸id",  // 可為 "tower" 表駐紮攻略塔
  "continents": { "大陸id": { "explore": 0, "instructorDone": false, "instructorTrialProgress": {}, "challenge": { "active": false, "startAt": null, "deadline": null, "done": 0, "doneMidPlus": 0 }, "bossDefeated": false } },
  "tower": { "unlocked": false, "floor": 0, "floorExplore": 0, "clearedFloors": 0, "ng+": false },
  "inventory": { "weapons": [ { "id", "level", "breakthrough" } ], "pets": [...], "misc": [...],
                 "blueprints": ["bp_id"], "materials": { "matId": n } },
  "equippedWeapon": "instance_id", "activePet": null,
  "tasks": [ ...任務物件 ],
  "streak": 0, "lastDailyCheck": "date", "lastDailyLocalDate": "YYYY-MM-DD", "lastDailyTzOffset": 0,
  "stats": { "tasksCompleted": 0, "bossesKilled": 0, "maxDayTasks": 0 }
}
```

- **多角色槽**（練分身用）：`characters[]`；圖鑑 `codex` 全帳號共用。
- 存檔匯出：下載 JSON 檔；匯入：貼上/選檔，驗證 `version` 與必要欄位，版本遷移函式 `migrate(save)` 預留（實作中已用於：舊四階難度→六階遷移、`inventory.breakMats`→通用突破石折算、新欄位如 `starred`/`armor`/`armorBag` 補齊，詳見 [[10-projects/Questfall/roadmap]]）。
- **戰績碼**（好友比較過渡方案）：匯出 base64 短字串，內容 = `{名稱, level, 稱號, towerFloor, bossesKilled, tasksCompleted}` + 簡易校驗和；提供「貼上好友戰績碼」頁面並列比較。**不做防篡改保證**（純同樂）。

> **實作現況**：spec 本節設計「戰績碼」作為連線功能過渡方案（§16 非目標曾將伺服器/帳號系統列為 v1 不做）。實作已進一步落地**雲端同步**（`systems/cloud.js`、`cloudsync.js`）與**真好友系統**（`friends.js`，好友碼互加、排行榜），非僅戰績碼。此為 spec 已過時之處，詳見 [[10-projects/Questfall/roadmap]] 的說明。

### 靜態資料區（常量，與存檔分離）

`CONFIG`（全部數值）、`CONTINENTS`、`SKILLS`、`CLASSES`、`GACHA_POOLS`、`BOSSES`、`INSTRUCTORS`、**`RECIPES`**（製作配方）、**`MATERIALS`**（材料定義）。全部為頂部 JS 常量物件；獎池與配方另支援執行期匯入合併。實作中另新增 `data/armor.js`（防具）、`data/lore.js`（圖鑑說明文案）、`data/changelog.js`（版本更新內容）、`data/i18n_en.js`（英文翻譯），對照見 [[10-projects/Questfall/overview]] 的目錄結構。

---

## UI / 頁面結構（中文介面）

單頁應用，底部/側邊導覽。深色主題為預設。

| 頁面 | 內容 |
|------|------|
| 冒險者主頁 | 角色卡（名稱/稱號/等級/EXP條/AP槽/金幣）、今日任務清單、Streak、快速完成按鈕 |
| 任務管理 | 全部任務（篩選：類型/標籤/狀態）、新增/編輯、里程碑樹狀顯示 |
| 發布任務（AI） | 表單 + 「產生提示詞並複製」+ 使用說明 |
| 匯入 | 貼上框（自動偵測 CSV/文字格式）、預覽確認、錯誤標示 |
| 世界地圖 | 破關進度總覽：彙總列、6 大陸卡片（狀態徽章 + 探索度）、點擊展開細節（概況/掉落圖鑑/關主/挑戰）、切換駐紮、塔入口 |
| 大陸頁 | 探索度條、教官、冒險者挑戰、Boss 入口、該大陸圖鑑進度 |
| 攻略塔 | 目前層數、本層探索度、層主入口、爬塔記錄 |
| Boss 戰 | 戰鬥畫面（見 [[10-projects/Questfall/game-design]] 的「Boss 戰流程」） |
| 抽卡 | 選池（已解鎖大陸）、券數、機率表（不含禁忌）、保底進度、抽卡動畫（簡易） |
| 背包/鍛造 | 武器列表、裝備、強化、突破、**製作（圖紙+材料合成）、拆解**；材料/圖紙一覽；寵物列表、出戰。武器列表點「裝備」鈕即換裝；點卡片其他區域展開詳情/選取 |
| 技能/職業 | 公會頁：轉職、技能線進度、6 格配置介面（拖放或點選） |
| 圖鑑 | 武器/寵物/稱號/徽章 收集狀態（未得顯示剪影）；**點擊已發現物品 → 物品說明彈窗**：風味描述（傳說/禁忌手寫專屬，其餘由「大陸風味 + 稀有度語氣」自動套版，`data/lore.js`）+ 數值表格（ATK/強化上限/突破石/效果/取得途徑，皆自動推導） |
| 設定 | 角色槽管理、存檔匯出/匯入、戰績碼、獎池匯入、顯示稱號選擇 |

- 完成任務、升級、進化、出貨（史詩以上）需有輕量慶祝動效（CSS 即可）。

> **實作增補**：`inventory` 頁已擴充為**摺疊式**背包 + **星星收藏**（`inventory.starred` 置頂排序）；`codex` 頁已涵蓋防具、塔專屬武器；設定頁新增語言切換（繁中/簡中/英文）與破壞性操作確認開關。詳見 [[10-projects/Questfall/roadmap]]。

### 響應式與雙佈局（手機 / PC 各自設計）

**手機端與 PC 端採「各自設計的佈局」，不是把同一版單純縮放。** 兩端共用同一份 `systems/` 邏輯與同一份頁面 DOM，只在 CSS 依斷點切換佈局。**玩家主要在 PC 遊玩，故兩端皆為第一優先，PC 佈局與手機同步到位。**

- **斷點**：`≥ 900px` 採桌面佈局，否則手機佈局（規則進 CSS）。
- **手機端**：單欄 + **底部導覽列**；角色卡 → 挑戰提示 → Streak → 今日任務由上而下堆疊。
- **PC / 桌面端**：
  - **左側固定導覽 rail**（直向 ~190px：圖示 + 文字，頂部品牌，底部設定）；同一份 `#main-nav` 由 CSS 在斷點切換為側欄（手機為底部列）。
  - 主內容區置中、加大最大寬度（~1040px），善用寬螢幕、提高資訊密度。
  - 各頁桌面採**多欄**：主頁為雙欄儀表板（左：角色卡 + Streak + 挑戰提示；右：今日任務）；任務頁為篩選 + 清單；背包/圖鑑為格狀。
- 深色主題為兩端預設。

> **實作備註**：README.md 記錄的初版架構約定曾寫「PC 佈局為 v1 暫緩」，但 spec §14.1（本節）與後續實作（雙欄主頁、側欄導覽已完成）已將 PC 列為與手機同等優先。以 spec §14.1 與 AGENTS.md 現況為準：PC 佈局已同步到位，僅部分次要頁面（見 [[10-projects/Questfall/roadmap]] 的「未完成任務」）桌面版仍偏手機式、資訊密度可再提升。

### 手機橫向鎖定（spec 未載，2026-07-31 實作新增）

手機端佈局是照直向設計的，橫向會破版，故需擋橫向。manifest 的 `orientation: portrait` 只在**已安裝的 standalone PWA**（主要 Android）生效，一般分頁瀏覽或 iOS 完全不受控，因此採雙保險：

- **CSS 全頁遮罩（保底，跨瀏覽器都有效）**：`main.css` 的 `.orientation-lock`，以 `@media (orientation: landscape) and (max-height: 540px) and (pointer: coarse)` 判斷手機橫向。**用「高度」而非「寬度」判斷**——手機橫向時寬度可能超過 900px 斷點（如 iPhone Pro Max 橫向寬 932px），但高度仍維持在手機範圍；用高度可正確排除平板橫向（如 iPad 810px 不誤擋）。命中時顯示遮罩（`template.html` 的 `#orientation-lock`），`#app` 設 `display:none`。
- **Screen Orientation API 原生鎖定（體驗加分，非必要）**：`ui/components.js` 的 `lockOrientation()`，僅在 `pointer:coarse` 呼叫 `screen.orientation.lock('portrait')`；只有已安裝為 standalone PWA 的 Android Chrome 會生效，iOS 因 WebKit 未實作此 API 完全不受影響（純靠上述 CSS 遮罩擋）。失敗一律靜默吞掉（`.catch(() => {})`），不影響遮罩這條保底路線。**App 從背景切回前景時鎖定狀態偶爾會被系統重置**，故加了 `visibilitychange` 監聽，回到前景時重試一次。
- **已驗證**：遮罩機制是單純 CSS `display:none/''` 切換，不會清空正在輸入中欄位的內容，也不會觸發 router 重繪（無 resize/orientationchange 觸發的重繪邏輯）。

## Sources

- `Dev/Questfall/questfall-spec.md`（v1.2，§13–§14）
