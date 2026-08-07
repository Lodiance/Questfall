# Questfall — 開發現況板(AGENTS.md)

> 這份是「工地現況板」:專案**現在做到哪、怎麼接手**。設計規則的真相在 [`Doc/questfall-spec.md`](Doc/questfall-spec.md)(spec v1.2)。兩者互補:改功能查 spec,接手/找檔案/看待辦查這裡。
> 最後更新對應 commit:`341acb2`(母任務摺疊/結算浮窗修正)。

---

## 0. 專案速覽
- **是什麼**:遊戲化任務管理 RPG。唯一輸入=完成現實任務;離線單一 HTML;繁中;深色主題;無付費、無懲罰。
- **技術**:無框架、無 npm 依賴。純 `data → systems → ui` 分層,全域命名空間 `QF`,每模組 IIFE。
- **建置**:`cd Code && node build.js` → 產出 `Code/dist/questfall.html`(單檔離線,可直接開),並同步站台根目錄的 `index.html`、`questfall-offline.html`、`sw.js`。改 `src/` 後要重跑 build。
- **測試**:`cd Code && node test/run.js`(32 套件 593 斷言;Node + 內建 DOM shim,無外部依賴;各 case 獨立 process 隔離;載入順序直接解析 `build.js` 的 `BUILD_ORDER`,不另抄清單)。
- **部署**:根目錄 `index.html` 為 Vercel 入口。`node build.js` 已會一併更新根目錄三個檔,**勿只提交 `Code/dist/` 而漏掉根目錄** —— `sw.js` 版本號變了但 `index.html` 沒更新,會讓玩家不斷收到「有新版本」卻永遠載到舊頁面。
- **進度**:P1–P4 全數完成(v1 內容可通關)+ 多個 v1.2 加值(六階難度、區間獎勵、防具、人物圖…)。

---

## 1. 檔案地圖(已建立/實作的檔案)
> P1→P4 期間幾乎所有 `src/` 檔都從骨架寫成實作。以下為現況與職責。

### 資料層 `Code/src/data/`(純常量)
- `config.js` — 所有數值:`difficulties`(六階 + rank 助手,含 `estMin` 預估耗時下限)、`reward`(區間/等級縮放/bonus)、forge、gacha、tower、pet、classChange、weaponHands、apCapPerBattle…
- `changelog.js` — **版本更新內容**(手動維護,鍵值為 `CONFIG.version`);更新浮窗(`updateModal`)顯示來源,見 §4 開發慣例。
- `continents.js` — 六大陸;`skills.js` — 通用+教官技能;`classes.js` — 8 基礎職 + `UPGRADE_CLASSES`×8 + `HIDDEN_CLASSES`(佔位)。
- `gacha_pools.js` — c1–c6 池 + `tower` 池 + `STARTER_WEAPONS`(見習武器)。**寵物 v1.4.0 起每池 3 隻(稀有/史詩/傳說),`被動` 一律為陣列(傳說有主+副兩條)**。
- `bosses.js` — 大陸 Boss(HP/獎勵/圖紙/材料/armorSet)。`instructors.js` — 教官試煉。
- `recipes.js` — `RECIPES`(製作配方)+ `MATERIALS`(基礎材料 + **自動生成的突破石**:7 類別 × 3 階級,見 §9.5.1)。`armor.js` — 防具(頭/胸/腳 ×6 陸)。
- `lore.js` — **圖鑑物品說明文案**:手寫專屬(傳說/禁忌)+ 套版素材(稀有度語氣/子類型稱謂/寵物語氣/塔風味);大陸風味在 `continents.js` 的 `flavor`。

### 核心 `Code/src/core/`
- `utils.js` — uuid/時區日期/daysBetween/rand/weightedPick/esc。
- `events.js` — pub/sub。`state.js` — 存檔 schema、localStorage 主檔+備援、`migrate`(缺欄位 + 舊四階難度遷移)、多角色槽底層。

### 系統 `Code/src/systems/`(不碰 DOM)
- `tasks.js` — CRUD、完成結算、Streak(時區)、每日/週期重生、**區間獎勵鎖定/Bonus**。
- `progression.js` — EXP/等級/稱號、`totalATK`(含防具)、探索度/里程碑、挑戰、教官試煉(全 6 型)、Boss 後處理、隱藏職判定。
- `combat.js` — Boss 戰引擎 + 效果引擎 + 塔層 Boss(階級/推進)。`gacha.js` — 抽卡/保底/塔專屬機率/轉券。
- `forge.js` — 武器 ATK/強化/**突破(新制:類型突破石+基礎材料)**/裝備/製作/拆解(**v1.3.5 起一律補發通用突破石**)+ **突破石合成**(`btInfo`/`breakthrough`/`convertStone`)+ **防具裝備/ATK**+ **批次分解**(`batchEligible`/`batchDismantlePreview`/`batchDismantle`)。`pets.js` — 出戰/EXP/被動(**v1.3.5:等級係數封頂 + 星級系統**,`onDuplicate`)。
- `classes.js` — 轉職/上位職晉升/逐技能保留/技能線/配置/被動。`importer.js` — CSV+文字匯入。
- `ai_prompt.js` — §12.2 提示詞。`battlecode.js` — 戰績碼。
- `feedback.js` — 意見回饋(`submit(category, message)`,insert-only 寫入 Supabase `feedback` 表,僅 online 模式;**v1.3.5:額外帶 `client_date`/`client_tz`,每日上限跟著本機時區走**)。

### UI `Code/src/ui/`(只透過 systems + events)
- `components.js` — h()/toast/confirmModal/**drawer**/modal/celebrate/taskCard/rarityBadge/continentBanner/diffClass/rewardPopup。
- `router.js` — 導覽(ready 旗標分階開放)+ boot。
- `pages/` — home, tasks, worldmap, continent, tower, battle, gacha, inventory, guild, codex(**點物品→說明彈窗**), publish, import, settings(全部已實作)。
- `styles/main.css` — 深色主題 + 響應式(手機底部導覽 / 桌面側欄 §14.1)。

### 其他
- `Code/build.js`(合併 src→dist + 同步根目錄入口,含 `BUILD_ORDER`)、`Code/README.md`(架構+階段)、`Code/dist/questfall.html`(**建置產物,勿手改**)、`Doc/questfall-spec.md`(§18 已知問題)、`index.html` / `questfall-offline.html` / `sw.js`(Vercel 部署入口,**皆為建置產物,勿手改**)。
- `supabase/functions/feedback-notify/index.ts` — Edge Function:`feedback` 表 INSERT 的 Database Webhook 目標,收到 payload 後打 Resend API 寄信通知,不落地額外資料;需另外在 Supabase 專案手動部署 + 設定 webhook(不在 `node build.js` 流程內)。

---

## 2. 最近解決的核心邏輯與 Bug
**寵物擴充至 21 隻 + 4 種新被動(v1.4.0)**
- **每大陸 3 隻**(`data/gacha_pools.js`):稀有(3%)/史詩(5%)/傳說(主 7%+副 3.5%,由 v1.3.5 的 4–5% 調升)。既有 7 隻傳說寵物的 `被動` 欄位從單一物件改陣列並補一條副被動,文案在原句後加一句、不整段重寫。新增 14 隻稀有/史詩,`data/lore.js` 逐隻手寫專屬文案。
- **`systems/pets.passiveBonus`/新增 `passiveDetail`**:改吃陣列,同 type 加總(理論上不會撞,用 reduce 保險);`passiveDetail(p)` 回傳該寵物已套等級/星級係數的全部被動明細,供 UI(背包/圖鑑)共用,不必三處各自重算。
- **4 種新被動接線**(各自只加一行,接進既有加成鏈,不新增系統):`atk_pct`→`progression.totalATK`、`mat`→`tasks.applyRewards` 材料掉率判定、`explore`→`tasks.computeRewards` 探索度產出、`pierce`→`combat.js` 的 `defFactor`(與武器詞條的 pierce 同一位置疊加)。
- **`CONFIG.gacha.petPool` 稀有/史詩填入實值**(普通 38%/稀有 35%/史詩 15%/傳說 12%,保底 4/10/8):v1.3.5 就已把 UI(`ui/pages/gacha.js` 依 rate>0 過濾顯示機率/保底列)與 `petPoolProgress` 寫成通用邏輯,這次只改資料,UI 零改動就正確顯示 3 階機率表與收集度。
- 移除死參數 `CONFIG.gacha.petShareOfLegend`(從未被讀取,寵物出貨完全由分池機率決定)。
- 新增 `pet_passives_v14.test.js`(4 種新被動端到端驗證,含用固定 `Math.random` 證明 `mat` 機率確實疊加、拉高等級/星級放大 `pierce` 效果避免被四捨五入吃掉的作法)。

**重複裝備保留 + 寵物星級 + 回饋時區(v1.3.5)**
- **重複武器/防具不再自動轉素材**(§9.5):`gacha.draw()` 的武器/防具分支改成一律 `push` 新實例(同 `ref`、新 `iid`),不再判斷「是否已擁有」就轉石。想保留不同強化程度的重複裝備(常見的正當需求)終於可行。
- **拆解一律補發通用突破石**(`forge.dismantleYield`):`base` 產出表新增依稀有度的 `bt_uni_<tier>`(數量沿用 `CONFIG.forge.btDupeStone`),不分是否為重複品。經濟總量與舊制等價,只是把「重複轉石」的產出時機從抽到當下延後到玩家自己選擇拆解的時候。
- **`autoDismantleDupe` 選配**(`save.settings.autoDismantleDupe`,預設關):開啟後重複品在抽到當下立即呼叫既有的 `forge.dismantle`/`dismantleArmor`(單一產出來源,不複製邏輯),設定頁開啟時二次確認並列出受影響稀有度。
- **批次分解**(`forge.batchDismantle`):篩選未裝備+未強化+未收藏的素體一次清空;內部拆成 `_dismantleCore`/`_dismantleArmorCore`(不 persist)供單次/批次共用,批次只在最後統一 `persist()` 一次。武器+防具合計 300 件軟上限(`CONFIG.inventoryGearSoftCap`),超過只在背包頁提示,不擋抽卡。
- **寵物星級系統**(§10,`systems/pets.onDuplicate`):重複寵物**不再詢問玩家**,未滿星(`CONFIG.pet.starMax`=5)自動累積並升星(`starDupNeed(star)=star+1`,0→5 共需 15 隻),已滿星改發通用突破石。等級係數 `(1+等級×0.02)` 新增封頂 `CONFIG.pet.levelCoeffCap`(2.0),避免疊上星級後遠超套裝/詞條同量級。
- **寵物分池獨立機率表**(`CONFIG.gacha.petPool`):寵物目前只有傳說一階,套武器池的完整稀有度分佈會讓命中率被壓到 ~2%,故獨立一張表(v1.3.5 實質:普通 88%/傳說 12%,legend pity 8;稀有/史詩恆 0,保留給 v1.4.0 擴充寵物種類時直接填值)。`ratesFor`/`pityThresholds`/`rollRarity`/`displayRates`/`pityStatus` 全改吃 `category` 參數;UI(`ui/pages/gacha.js`)依 rate>0 過濾顯示機率/保底列,順便修掉「防具/寵物分頁顯示武器池機率」的舊 bug。
- **意見回饋每日上限跟著本機時區走**(§21.3):送出時前端帶 `client_date`(本機日)+ `client_tz`;`feedback_rate_limit` trigger 的分類每日上限改比對 `client_date`(不再是滾動 24 小時或 UTC 日曆日),`feedback_stats(p_date)` 也依此參數計算 `today`,`syncStats()` 一併校正本機每日計數(補完 v1.3.1 只把「累計數」改伺服器權威、「每日計數」仍各裝置各算各的那半個 bug)。冷卻與總量上限維持絕對時間不變。每日上限同時調升:bug 5→7、其餘 3→5(伺服器 2 倍值同步調整,總量 24→32)。

**新增意見回饋(v1.1.4)**
- **設定頁「意見回饋」卡片**(僅 online 模式,跟「帳號」卡片同一個 `QF.systems.cloud.isOnline()` guard;離線版 `questfall-offline.html` 完全不出現):按鈕開 `components.feedbackModal()`,分類下拉(`CONFIG.feedbackCategories`:bug/feature/balance/other)+ 內容 textarea(必填,trim 後至少 2 字,上限 500 字)。
- **`systems/feedback.js` 的 `submit(category, message)`**:自動帶入登入信箱、角色名稱(`c.名稱`)、目前版本號(`CONFIG.version`),insert 進 Supabase `feedback` 表(`CONFIG.cloud.feedbackTable`)。資料庫端 RLS 只允許已登入使用者 insert 自己 `owner` 的資料,不開放 select/update/delete——玩家彼此看不到、也看不到自己送出的內容。
- **不落地成後台可查表 + 純用 Table Editor 看的取捨**:改用 Database Webhook(`feedback` 表 INSERT)觸發 `supabase/functions/feedback-notify` 這個 Edge Function,打 Resend API 直接寄信通知,同時保留資料庫紀錄當備援(信件寄丟/被歸類垃圾信時還查得到)。Edge Function 部署與 webhook 設定屬一次性後端串接,不在 `node build.js`/`node test/run.js` 的自動化流程內,需另外手動操作(SQL 建表、`supabase functions deploy`、Dashboard 設 webhook)。
- 分類存英文 code(`bug`/`feature`/`balance`/`other`),顯示走 i18n(`CONFIG.feedbackCategories` 的 `名稱` 欄位經 `h()` 翻譯),不受語系影響資料庫值。

**母任務摺疊箭頭 / 結算浮窗 / 母任務選單修正**
- **巢狀摺疊箭頭方向錯亂(修 bug)**:[main.css](Code/src/styles/main.css) 的 `.milestone-group:not(.collapsed) .ms-toggle` 用的是後代選擇器,母→子→孫多層巢狀時,只要**外層**母任務展開,連**內層仍收合**的子群組箭頭也會被一併轉向(用瀏覽器建三層任務樹重現確認)。改為 `.milestone-group:not(.collapsed) > .milestone-head .ms-toggle`,限定只認自己這層的頭,各層箭頭方向互不干擾。
- **母任務結算併入子任務獎勵浮窗**:原本 `settleMilestoneIfDone`([tasks.js](Code/src/systems/tasks.js))只發 toast、不擲 Bonus,跟子任務的獎勵彈窗是兩套分開的 UI。改為母任務結算也呼叫 `rollBonus`(比照一般任務,基礎值仍依 `milestoneParentRewardRatio` 打折),並把每次結算(含多層連鎖)的結果收集進 `complete()` 回傳值的 `milestones` 陣列;`components.rewardPopup` 改成 `.rp-scroll` 捲動清單,子任務本身與各層母任務結算依序顯示於同一浮窗,移除原本獨立的 toast。
- **已完成任務不可再被設為母任務(修 bug)**:`taskForm` 母任務下拉原本只排除封存/每日/週期/自身後代,沒排除**已完成**任務,會讓已結算的母任務或已完成的獨立任務被選為新母任務,違反「母任務不可早於子任務結束」的既有規則。下拉選單與 `tasks.relationViolation` 雙重加上「已完成任務不可作為母任務」檢查。
- **設定頁版本號**:移除內部開發階段用的 `· P1` 字樣(玩家不需要知道)。

**v1.1.1(Streak 判定改為任一任務完成)**
- **Streak 不再要求「當天每日任務全做完」**:[tasks.js](Code/src/systems/tasks.js) `recomputeStreakOnComplete` 原本要求 `requiredDailies(today)` 全數 `lastCompletedDate === today` 才計入,玩家反映「明明有做任務,Streak 卻沒動」——因為只要有一項每日任務漏做,或當天根本沒排每日任務,就永遠不計。改為**當天完成任一任務(不限一次性/每日/週期/里程碑)即計入 +1**;`dailyCheck` 的斷線判定同步改為「與上次計入日相隔 > 1 天(整天沒完成任何任務)才歸零」,移除舊有的「當日無應完成每日任務則凍結」特例(新邏輯下不再需要,任何一天只要有完成任何任務就不會斷)。連帶移除已死的 `dayHasRequirement`(§4.4、spec 已同步更新)。

**v1.1.0(今日任務體驗 + 更新/連線提示)**
- **今日任務獎牌改顯示剩餘**:`home.js` 的 `C.diffSummary()` 原本吃全部今日任務(含已完成),獎牌數量不會隨完成減少;改吃 `remaining`(未完成)清單,完成的難度自然從列表消失。
- **今日任務預估時間**:`CONFIG.difficulties[].estMin`(各難度下限分鐘,神話取 1 天)加總未完成任務,格式化(`utils.fmtDurationParts`)顯示於完成數旁,如「3 / 8 完成 · 預估 ≥3.5時」。
- **拆解/分解材料預覽**:`forge.dismantlePreview(rarity)` 曝露 `CONFIG.dismantle` 的固定產出表,`inventory.js` 拆武器/分解防具的確認框改用 `C.confirmAction` 顯示明細(如「鐵料×2」),取代原本「換材料?」的模糊文案。
- **更新內容浮窗**:新增 `data/changelog.js`(手動維護,鍵值為 `CONFIG.version`,§4 開發慣例已補流程要求)。`sw-template.js` 內嵌 `APP_VERSION`/`CHANGELOG_JSON`(build.js 用 `vm` 讀 config.js/changelog.js 取值注入),頁面偵測到新 SW 時用訊息交握問到這一版內容,呼叫 `components.updateModal` 直接彈出(取代原本的 `.update-bar` 小提示條),確認後才 `skipWaiting`+reload。沿用既有 `modal()`(`.modal-wide`),手機/桌面版面已有既定處理,不需另外分裝置。
- **連線狀態偵測**:`systems/cloud.js` 新增 `markOffline/markOnline/isNetErr`,以 `net:offline`/`net:online` 事件驅動 `components.initNetBanner()` 的常駐頂部提示條(只在 online 模式、`router.boot()` 時掛載)。`cloudsync.js` 的 pull/push/自動同步 catch 到網路層錯誤(`isNetErr`)才標離線,Supabase 邏輯錯誤(RLS/驗證失敗等)不受影響。`friends.js` 原本失敗只顯示 raw `e.message`,改為網路錯誤時顯示可重試訊息(不與頂部提示重複),非網路錯誤才顯示原始訊息。

**新增/重構的核心邏輯(v1.2)**
- **武器突破材料改制(§9.5.1)**:移除「需同款重複武器」需求。突破改吃**類型突破石**(依子類型:劍/刃/弓/杖/錘/槍石)+**基礎材料**;石頭分 3 階級(粗製/精製/神祕,依武器稀有度)。重複武器→**通用石**,再於材料頁**合成**為想要的類型石(配方隨階級變化)。石頭全存 `inventory.materials`(沿用材料 UI);舊 `inventory.breakMats` 於 `migrate` 折算為通用石。全數值進 `CONFIG.forge.{btCatBySubtype,btTierByRarity,btCost,btConvert,btDupeStone}`。
- **六階難度 rank 系統**:青銅/白銀/黃金/鑽石/史詩/神話,集中 `CONFIG.difficulties`(有序、rank=索引);全面把 `['中','大']` 這類字串比對改成 `diffRank(x) >= K`(挑戰=黃金以上、教官/上位職=鑽石以上、刺客=青銅白銀、破軍系=史詩以上)。
- **區間獎勵 + 完成 Bonus**(§4.7):EXP/金幣 = 該階 × 等級縮放 `level^0.7` × ±18%,**建立時鎖定 `rollExp/rollGold`(隱藏)、完成彈窗揭曉**;完成有 `12%+階級×1.5%` 機率抽幸運獎勵。
- **防具系統**:`data/armor.js` + forge 裝備欄 + `totalATK` 併入;Boss 掉整套。**人物圖紙娃娃**(頭/胸/腳/雙手武器/寵物欄;空欄留白)+ **裝備詳情側邊抽屜**。
- **背包摺疊式** + **星星收藏**(`inventory.starred` 置頂排序)。

**任務管理修正(v1.2)**
- **任務清單改遞迴巢狀樹**([tasks.js](Code/src/ui/pages/tasks.js) `renderNode`/`parentHeader`;**主頁今日任務**同機制 [home.js](Code/src/ui/pages/home.js) `homeNode`):**任何有子任務的母任務**(不限里程碑)皆為可摺疊群組,母→子→孫**多層巢狀**、預設收合、循環保護。篩選以 `passesDeep`/`passDeep` 讓被篩到的子任務其祖先鏈一併顯示;`狀態=封存` 檢視走平鋪;切換收合會重繪(`expanded`/`homeExpanded` Set 保留狀態)。⚠ 測試 shim 需 `insertBefore/firstChild`(已補於 `test/harness.js`)。
- **母任務完成相依(修 bug)**:原本只擋里程碑手動完成,非里程碑母任務可被提早完成 → 不合理。改為 `tasks.hasChildren` 判定,**任何有子任務的母任務都不可手動完成**(`complete` 回 null、`taskCard` 不顯示完成鈕),只由子任務全完成後 `settleMilestoneIfDone` **自動結算**(獎勵 **×0.8**,`CONFIG.milestoneParentRewardRatio`;子任務已各自發獎,同樣可擲 Bonus);該結算**往上層層遞迴**,結算結果併入觸發它的子任務獎勵彈窗(`rewardPopup` 的 `.rp-scroll` 捲動清單)一起顯示,不再另外跳 toast。
- **母子關係規則** `tasks.relationViolation`(表單 + 匯入預覽共用):母任務級別不可低於子任務、每日/週期不可作母任務、**已完成任務不可作母任務**;母任務下拉排除每日/週期、已完成任務與自身後代;匯入預覽另擋**批次內循環**。違規在表單以 toast、在匯入以該列標錯。
- **cascade 刪除/封存**:`remove`/`archive` 皆以 `descendantIds` **遞迴含孫層**(避免孤兒);母任務有子任務時 UI 跳「含 N 個子孫任務」確認再一併處理。`settleMilestoneIfDone` 加「封存母任務不結算」守衛。
- **母子同批匯入**:`importer.commit` 改工作佇列拓樸建立(母任務先於子任務,順序不限、每列建一次、循環保護);`preview` 只要母任務名在本批次或既有即通過,並以固定點迭代處理連鎖失效(母列失效→子列一併失效,預覽=實際)。
- **匯入 `// 描述` 語法**:簡易文字行尾 `// …`(需先於 `>母任務`/`#標籤` 抽取)存進任務 `描述`;CSV 備註扣除 `every:N` 亦視為描述。
- **防重複(三鍵:名稱+截止日+母任務)**:`tasks.exactDuplicate/sameNameActive`。`preview` 給每列 `r.dupType`:`exact`(三者皆同,**一律不建**,commit 直接排除)/`name`(僅同名,soft,預設建立、可勾「略過同名」)/null。手動新增(`taskForm`)同規則:exact → toast 擋下;僅同名 → confirm 詢問。重匯同一份清單 → exact 全數自動排除。**已知邊界**:同一次貼上內兩列完全相同不互相判重(僅比對既有任務)。
- **任務描述 UI**:`描述` 欄位早已在 schema,現在新增/編輯表單有「描述」輸入、任務卡片顯示 `.task-desc`;匯入 `// …` 寫入的描述終於可見可改。
- **共用任務表單** `components.taskForm`:主頁「＋ 新增」就地開彈窗,取消/建立都停在主頁(不再跳任務管理頁)。AI 發布 / 匯入頁加「← 任務管理」返回鈕。
- **任務刪除**:`tasks.remove(id, {cascade})` — 母任務有子任務時擋下(回 `hasChildren`),需 cascade 一併刪(母子同時移除,符合「母不早於子刪除」);完成相依本就正確(里程碑母任務不可直接完成,子步驟全完成才自動結算)。

**修掉的實際 Bug**
- `forge.isMainClassWeapon` 只查 `CLASSES` → 上位職被動不生效 → 改用 `classes.classById`(含上位/隱藏)。
- `router.routes` 有重複 `codex` 鍵(後者 `ready:false` 覆蓋)→ 移除。
- 任務表單 `<select>` 依賴 `selected` 屬性取值不穩 → 建立後明確 `sel.value = …`。
- 存檔遷移:舊四階難度自動轉六階;`fillDefaults` 補齊新欄位(starred/armor/armorBag…)。

---

## 3. 未完成任務與技術痛點
**功能待補**
- ~~**防具**半成品~~ ✅ **已擴充**:套裝系統(集齊 3 件同陸裝備 → 效果 atk/boss/exp/gold;整套可**突破**升級 t1→t2,見 `CONFIG.armorSets`)。取得:Boss **高機率掉單件**(優先缺件,`armorPieceDropRate`)+ **抽卡防具池**。防具本身不可逐件強化(照設計)。
- ~~**隱藏職業**佔位~~ ✅ **已實作**:月蝕/血劍魔/狂戰各 3 技能線(沿用 combat effect type;combat.buildSkills 已索引);月蝕鐮刀齊備(見習鐮刀 `sw_scythe` + 異種製作 `wp_eclipse_scythe`,解鎖時給圖紙);月蝕特色「全技能 −1 AP」於 combat.apCostOf 生效。`EXTRA_WEAPONS`(無池異種武器)由 gacha.itemRef 一併索引。
- **圖鑑**:已涵蓋武器/防具/寵物/塔專屬武器 + 物品說明彈窗;禁忌僅緋色雙星(達成前不顯示)。防具發現記錄於 `codex.armor`(Boss 掉落時寫入)。
- **多角色槽**:`state` 已支援 `characters[]`,但**無切換/新增 UI**(P4 原訂)。
- **二週目**:僅 `tower['ng+']` 旗標 + 攻略塔頁預留開關,無實際內容(§16 非目標)。**開發規劃見 [`Doc/roadmap-ng-plus.md`](Doc/roadmap-ng-plus.md)**。
- **PC 佈局**:側欄 + 主頁雙欄已做;其餘頁面桌面版仍偏手機式,可再提資訊密度。
- **低風險待辦**:`tasks.hasChildren` 在每張任務卡渲染都掃全表(O(n²));任務量大時可改預先建 parent→children 索引一次。目前個人用量無感,暫緩。

**平衡待調(都在 CONFIG,試玩後調)**
- **攻略塔低層偏硬**:`tower.bossHp(1)≈68k` 但 `apCapPerBattle.tower(1)≈82`,低層需 c6 頂裝 + 高效連段才過。可調 `tower.bossHp`/`apCapPerBattle.tower`。
- 等級縮放 `level^0.7`、區間 ±18%、Bonus 機率/獎池 → 依手感調 `CONFIG.reward`。
- **塔期材料荒(v1.3.3 已知取捨,待觀察)**:大陸關主重複挑戰(§6.6.2)採「進度前緣」鎖,踏入攻略塔後六個大陸**全數關閉**重複挑戰;但塔本身的獎勵表(`combat.settleTowerVictory`)只給金幣/強化石/稀有石/塔券,**不產材料**。代表玩家一旦進塔,精魂(`mat_essence`)與一般材料(鐵料/皮革等)在整個 100 層期間**完全沒有產出管道**。目前是刻意選擇的嚴格版本(避免進塔後還能回頭刷大陸),真人試玩若反映材料卡關,應在**塔的獎勵表**(`towerRewards()`,[combat.js](Code/src/systems/combat.js))補上材料掉落,而不是放寬前緣鎖(見 spec §6.6.2 已知取捨段)。

**技術債 / 痛點**
- **尚未真人實測**:目前僅 Node + **自製 DOM shim** 冒煙(`Code/test/`,14 套件)。shim 限制:不支援兩層 CSS selector、無 `<select>.value`、`boot()` 會重載存檔使先前抓的 `c` 參照失效(測試需重抓 `S.char()`)。仍建議在真實瀏覽器完整走一遍。
- ~~測試不在 repo~~ ✅ **已入庫**:`Code/test/harness.js`(shim+載入)+ `cases/*.test.js` + `run.js`;`node test/run.js` 一次跑全部,任一失敗 exit 1。新增測試=在 `cases/` 加 `*.test.js`(開頭 `const { S, T, assert } = require('../harness')`)。⚠ harness 的 `ORDER` 需與 `build.js` 的 `BUILD_ORDER` 同步。
- **repo 衛生**:`Code/dist/questfall.html`(建置產物)刻意入庫(Vercel 入口);~~LF→CRLF 警告~~ ✅ 已加 `.gitattributes`(`* text=auto eol=lf`)統一行尾;仍無 `.gitignore`(目前無需忽略項)。

---

## 4. 開發慣例
- 分層鐵則:`data/` 只放常量;`systems/` 只讀寫存檔、不碰 DOM;`ui/` 只透過 systems API + `QF.events`。
- 數值一律進 `CONFIG`,禁止散落魔術數字;難度判斷用 `CONFIG.diffRank`。
- 改 `src/` → `node build.js` → 開 `dist/questfall.html` 驗證。
- 每個功能:實作 → `node test/run.js` 冒煙 → 0 失敗 → commit(訊息含驗證結果)。
- commit 訊息結尾:`Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`。
- **版本異動務必同步更新 changelog**:只要 bump `CONFIG.version`(`Code/src/data/config.js`),就要在同一次 commit 於 [`Code/src/data/changelog.js`](Code/src/data/changelog.js) 新增對應版號的條列內容(給玩家看的白話文,經開發者確認後才算完成),並在 `data/i18n_en.js` 補上對應英文翻譯。玩家更新時看到的浮窗(`ui/components.js` 的 `updateModal`,由 `sw.js` 內嵌的 `APP_VERSION`/`CHANGELOG_JSON` 提供內容)直接讀這份資料,漏更新就會顯示空白或舊內容。
