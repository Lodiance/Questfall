---
type: project-instructions
domain: project-questfall
created: 2026-08-01
updated: 2026-08-01
sources:
  - "../../../Dev/Questfall/README.md"
  - "../../../Dev/Questfall/AGENTS.md"
tags: [Questfall, 開發協助指南, 索引]
---

# Questfall — 開發協助指南

> 操作型索引頁：快速定位「這個問題該查哪一頁」、常用指令、開發鐵則、已知雷區。詳細規則內容一律以對應頁面為準，本頁不重複展開細節，只做導覽與速查。

## 內容地圖（該查哪一頁）

| 想知道… | 去哪一頁 |
|---|---|
| 專案是什麼、技術棧、目錄結構、開發慣例 | [[10-projects/Questfall/overview]] |
| 世界結構、任務系統、Streak、戰鬥、技能、職業轉職規則 | [[10-projects/Questfall/game-design]] |
| 抽卡機率/保底、寵物、經濟資源、武器製作、AI 任務發布提示詞 | [[10-projects/Questfall/economy-and-systems]] |
| 存檔 JSON Schema、靜態資料檔（CONFIG 等）、UI 頁面清單、響應式雙佈局 | [[10-projects/Questfall/data-and-ui]] |
| 現在做到哪一階段、最近修了什麼 bug、還缺什麼、技術債 | [[10-projects/Questfall/roadmap]] |
| 二週目（NG+）規劃 | [[10-projects/Questfall/ngplus-roadmap]] |
| 給玩家看的新手教學文案 | [[10-projects/Questfall/beginner-guide]] |

## Build / Test 指令速查

```bash
cd Code && node build.js        # 改了 src/ 之後一定要跑，產出 dist/*.html + 同步根目錄部署檔
cd Code && node test/run.js     # 冒煙測試（19 套件 273 斷言），改完功能務必跑到 0 失敗
```

- 開發時直接開 `Code/dist/questfall.html` 試玩最新結果。
- 詳細目錄結構與五個產出檔的說明見 [[10-projects/Questfall/overview]]。

## 開發鐵則（不可違反）

1. **分層鐵則**：`data/` 只放常量；`systems/` 只讀寫存檔、不碰 DOM；`ui/` 只透過 systems API + `QF.events` 溝通。禁止 UI 直接改存檔、禁止 systems 操作 DOM。
2. **數值一律進 `CONFIG`**，禁止散落魔術數字；難度判斷一律用 `CONFIG.diffRank`，不要用字串比對（如 `['中','大']`）。
3. **改 `src/` → `node build.js` → 開 `dist/questfall.html` 驗證** → `node test/run.js` 0 失敗 → 才能 commit。
4. **根目錄三個部署檔（`index.html`/`questfall-offline.html`/`sw.js`）必須跟 `Code/dist/` 一起提交**——`sw.js` 版本雜湊算自 `index.html`，只更新一邊會讓 PWA 卡在「有新版本」但載到舊頁面的迴圈。
5. **版本異動同步 changelog**：bump `CONFIG.version` 當次 commit 必須同步更新 `Code/src/data/changelog.js`（給玩家看的白話文）與 `data/i18n_en.js`（英文翻譯），否則玩家更新浮窗會空白或顯示舊內容。
6. **遊戲設計三條不可違反原則**（詳見 [[10-projects/Questfall/game-design]] 的「設計原則」）：唯一輸入是現實任務、無懲罰機制（Boss 失敗僅 AP 損耗）、絕無真錢儲值。新增任何系統前先檢查是否違反這三條。
7. **`Code/dist/` 與根目錄三個部署檔都是建置產物，禁止手動編輯**，一律改 `src/` 後重跑 build。
8. commit 訊息結尾固定：`Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`。

## 已知雷區

- **`sw.js` / `index.html` 分開提交** → PWA 反覆提示更新卻載到舊頁面（見鐵則 4）。
- **harness `ORDER` 與 `build.js` 的 `BUILD_ORDER` 沒同步** → 新增資料檔後測試載入順序錯亂。新增 `data/` 檔案時兩處都要改，見 [[10-projects/Questfall/roadmap]] 的技術債章節。
- **測試 DOM shim 的限制**：不支援兩層 CSS selector、無 `<select>.value`、`boot()` 會重載存檔使先前抓的角色參照失效（測試裡需重抓 `S.char()`）。寫新測試前先讀 `Code/test/harness.js` 避免踩坑。
- **`tasks.hasChildren` 是 O(n²)**（每張任務卡渲染都掃全表）：任務量大會變慢，已知技術債，暫緩優化，見 [[10-projects/Questfall/roadmap]]。
- **spec 文件與實際實作有落差**：`questfall-spec.md` §16「非目標」仍寫「伺服器/帳號系統」，但雲端同步（`cloudsync.js`）與好友系統（`friends.js`）**已經上線**——這點已與使用者確認為 spec 過時，改功能前務必先查 [[10-projects/Questfall/roadmap]] 的「非目標」章節確認現況，不要照 spec 字面誤判為「還沒做」。
- **AI 任務發布提示詞模板**中留有一處已知錯字（韓文字元「검」應為中文「檢」），實作/複製模板文字時記得修正，見 [[10-projects/Questfall/economy-and-systems]]。
- **獎池 JSON 匯入（`systems/gacha.js` 的 `importPools`）已停用**；**存檔匯入無數值合理性檢查**是尚未修復的已知問題（可讓玩家竄改雲端進度），詳見 [[10-projects/Questfall/roadmap]] 的「已知問題」章節，改動存檔/獎池匯入相關程式碼前務必先讀該節。

## Wiki 維護規則（本頁與相關頁面的更新方式）

- `Dev/Questfall/` 底下的檔案是**唯讀原始來源**，Wiki 只讀取、不編輯、不搬移；引用一律用相對路徑（見各頁 frontmatter 的 `sources`）。
- 若 `Dev/Questfall/` 新增或更新檔案（例如 spec 升版、AGENTS.md 更新現況），下次 ingest 時：
  1. 先判斷是新增獨立頁面還是更新既有頁面（同一主題不重複建頁）。
  2. 若新內容與既有頁面矛盾，**不得靜默覆寫**——在頁面中明確標註「已與使用者確認」或「待確認」，並附上判斷依據（沿用本次 ingest 對 spec §16、`roadmap-ng-plus.md` 項目 4 的處理方式作為範例）。
  3. 更新 `Wiki/index.md` 對應條目與 `Wiki/log.md`。
- 本專案頁面全部歸在 `domain: project-questfall`，放於 `10-projects/Questfall/` 子資料夾（專案內容龐雜，依 CLAUDE.md 規則獨立開子資料夾）。

## Sources

- `Dev/Questfall/README.md`
- `Dev/Questfall/AGENTS.md`
