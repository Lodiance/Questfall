/**
 * CONFIG — 全部可調數值集中於此(規格原則 4、§13.4)
 * 禁止在邏輯層寫魔術數字。
 */
QF.data.CONFIG = {
  version: '1.4.3',
  saveKey: 'questfall_save_v1',
  saveBackupKey: 'questfall_save_v1_backup',
  saveOwnerKey: 'questfall_save_owner_v1', // 記錄目前本機快取存檔所屬的帳號 uid(跨帳號防污染 + 遷移判斷)
  shareUrl: 'https://questfall-pi.vercel.app/', // 設定頁「分享遊戲」卡片複製用的正式站台網址

  /* 雲端同步 / 帳號（Supabase）。
   * anonKey 為「公開可見」設計:前端必然外露,安全由 Row Level Security 保護,
   * 可直接放進前端,不需環境變數或 secret。
   * 到 Supabase → Settings → API 取得 Project URL 與 anon public key 後填入。 */
  cloud: {
    url: 'https://sqfsqdlixblbdkwqpail.supabase.co',
    anonKey: 'sb_publishable_NwapSUTWih0mBQSrsXmzKA_rgosifIq', // publishable key(公開設計,安全靠 RLS)
    /* 'online' = 強制登入 + 雲端同步(Vercel 入口 index.html);
     * 'offline' = 純本地、免登入(下載版 questfall-offline.html)。
     * build.js 會依產出目標覆寫此值;此處為預設。 */
    mode: 'online',
    saveTable: 'saves',        // 私人完整存檔
    profileTable: 'profiles',  // 公開身分卡 + 好友排行榜來源(RLS 只回自己+好友)
    feedbackTable: 'feedback', // 意見回饋(insert-only,RLS 擋 select/update/delete)
    syncDebounceMs: 1500,      // persist 後延遲多久才推雲端(合併連續存檔)
  },

  /* 意見回饋分類(存 code,顯示走 i18n;見 systems/feedback.js、ui/components.feedbackModal) */
  feedbackCategories: [
    { id: 'bug', 名稱: 'Bug 回報' },
    { id: 'feature', 名稱: '功能建議' },
    { id: 'balance', 名稱: '平衡調整' },
    { id: 'other', 名稱: '其他' },
  ],
  /* §21.3 回饋提交閘門(全部純程式判定,零人力審核)。
   * v1.3.5:bug 3→7、其餘 3→5(試玩後反映 3 則太少就卡住);伺服器硬上限(schema.sql
   * feedback_rate_limit)同步調整為此處 2 倍(14/10/10/10,總量 24→32),維持「伺服器比前端寬鬆」。 */
  feedbackGate: {
    dailyLimit: { bug: 7, feature: 5, balance: 5, default: 5 },
    cooldownMs: 1 * 60 * 1000,   // 單則冷卻 1 分鐘(閘門是 UX 而非防作弊;真正的防灌水是「不發遊戲資源」)
    minLength: 30,               // 內容至少 30 字
    maxRepeatRatio: 0.5,         // 單一字元佔比超過此值視為低品質
    minLevel: 5,                 // 帳號門檻,擋小號農場
  },
  /* §21.2 參與制徽章:三類各自累積,達門檻給銅/銀/金(拿到就停,超額無意義 → 灌水動機消失)。
   * 刻意不發任何遊戲資源:沒有資源獎勵才是防灌水的主力,閘門只是補強。 */
  feedbackBadges: [
    { id: 'bronze', 名稱: '銅', count: 5, 圖示: '🥉' },
    { id: 'silver', 名稱: '銀', count: 20, 圖示: '🥈' },
    { id: 'gold', 名稱: '金', count: 50, 圖示: '🥇' },
  ],
  /* §21.4 好友列表展示:玩家從「已擁有」的稱號/徽章中挑選(無自由文字 → 零內容審核風險) */
  displayBadgeMax: 3,

  /* 一次性發放(補償 / 活動 / 補發)。存檔載入時檢查,每個 id 只發一次。
   * 新增一筆就會發給所有既有帳號(含離線版);新角色視為已發,因為起始配置已包含。
   *
   * 發放內容:blueprints[] / materials{id:數量} / gold / stones(強化石,角色欄位,與 materials 分開) /
   *          weapons[](一律發,可重複) / weaponsIfMissing[](沒有同款才補) /
   *          statsAdjust{統計欄位:增減量}(校正 stats 底下的數字,下限夾 0;用於修正舊版 bug
   *          造成的歷史髒資料,見 core/state.applyGrants,一律搭配 owners 使用)
   * 發放對象:owners[](選填,Supabase 的 User UID 陣列)—— 省略 = 全服;有值 = 只發給這些帳號。
   *          個人補償流程:Supabase → Authentication → Users 用玩家 email 搜到 UID,貼進 owners。
   *          ⚠️ 離線版沒有帳號,拿不到 owners 指定的補償(全服補償照常拿得到)。
   * 有效期限:expiresAt(選填,YYYY-MM-DD)—— 過期後不再發放,方便定期清理舊補償。
   *
   * 為什麼補償做在 App 端而不是用 SQL 改雲端存檔:見 core/state.applyGrants 的說明
   * (會與 rev 樂觀鎖打架,且離線版玩家拿不到)。
   *
   * 注意:id 一旦上線就不可再改動或重用,它是「誰領過」的唯一依據;
   *      各筆內容視為歷史紀錄,即使日後起始配置調整也不應回頭修改。 */
  grants: [
    { id: 'bp_steel_sword_v1', 說明: '補發精鋼長劍圖紙', blueprints: ['bp_steel_sword'] },
    // 起始武器安全網:任何原因導致身上沒有鐵製長劍(舊存檔、匯入的檔、資料異常)就補一把
    { id: 'wp_iron_sword_v1', 說明: '補發起始武器 鐵製長劍', weaponsIfMissing: ['wp_iron_sword'] },
    // 職業被動平衡調整補償:已轉職角色各發 1 張免費轉職券(不計入 classChangeCount、免金幣)
    { id: 'free_class_change_v1.2', 說明: '職業平衡調整補償:免費轉職券 ×1(已轉職角色)', freeClassChangeIfClassed: 1 },
    // 個人補償(§13.5;不進 changelog):玩家「青衫」
    { id: 'comp_qingshan_20260806', 說明: '個人補償:玩家「青衫」', owners: ['eb45aae1-bb32-4a35-8a52-8cfbce3dd8f2'],
      stones: 8, materials: { mat_iron: 2, bt_uni_coarse: 2 } },
    // 個人數據校正(§13.5;不進 changelog):玩家「青衫」在 v1.3.3 重複挑戰機制上線前,
    // 重複擊破過同一隻大陸關主(當時尚無擋二次擊殺的機制),導致 stats.bossesKilled 多算 1 次
    // (現在的 combat.js 已擋下這個情況,見 combat.js:66 的 bossDefeated 判斷)。
    { id: 'fix_qingshan_bosskill_20260808', 說明: '個人數據校正:修正 v1.3.3 前重複擊破 Boss 誤算的次數',
      owners: ['eb45aae1-bb32-4a35-8a52-8cfbce3dd8f2'], statsAdjust: { bossesKilled: -1 } },
    // 個人補償(§13.5;不進 changelog):玩家「Jordan」
    { id: 'comp_jordan_20260808', 說明: '個人補償:玩家「Jordan」', owners: ['55ec3f06-731f-473d-b3a3-439fa510fd89'],
      materials: { mat_iron: 20, mat_leather: 6, mat_essence: 2 }, gold: 2000 },
  ],

  /* §4.1 任務難度(六階段位制;有序陣列,rank = 索引 0..5)。含單行提示、獎勵、探險值、大陸探索度 */
  difficulties: [
    { 名稱: '青銅', 提示: '≤15 分 · 隨手完成 · 例:回一封信、倒垃圾',        exp: 8,   ap: 1,  gold: 4,   explore: 2,  exploreGain: 3,  stoneRate: 0.12, stoneCount: 1, rareStoneRate: 0, estMin: 0 },
    { 名稱: '白銀', 提示: '15–45 分 · 例行小事 · 例:整理桌面、購物清單',    exp: 20,  ap: 2,  gold: 10,  explore: 5,  exploreGain: 6,  stoneRate: 0.30, stoneCount: 1, rareStoneRate: 0, estMin: 15 },
    { 名稱: '黃金', 提示: '45 分–2 時 · 需專注 · 例:背 50 單字、寫一節筆記', exp: 45,  ap: 4,  gold: 25,  explore: 9,  exploreGain: 10, stoneRate: 0.55, stoneCount: 1, rareStoneRate: 0, estMin: 45 },
    { 名稱: '鑽石', 提示: '2–5 時 · 高負荷 · 例:寫報告草稿、除難 bug',      exp: 90,  ap: 7,  gold: 55,  explore: 16, exploreGain: 16, stoneRate: 0.85, stoneCount: 2, rareStoneRate: 0, estMin: 120 },
    { 名稱: '史詩', 提示: '5–12 時 / 跨日 · 重大 · 例:完成論文一章',        exp: 160, ap: 12, gold: 110, explore: 30, exploreGain: 26, stoneRate: 1.00, stoneCount: 3, rareStoneRate: 0.15, estMin: 300 },
    { 名稱: '神話', 提示: '數日大型 · 里程碑級 · 例:完成整份論文、辦活動',   exp: 300, ap: 20, gold: 220, explore: 50, exploreGain: 40, stoneRate: 1.00, stoneCount: 4, rareStoneRate: 0.40, estMin: 1440 },
  ],
  diffRank: (name) => QF.data.CONFIG.difficulties.findIndex((d) => d.名稱 === name),
  diffOf: (name) => QF.data.CONFIG.difficulties.find((d) => d.名稱 === name) || QF.data.CONFIG.difficulties[0],
  diffNames: () => QF.data.CONFIG.difficulties.map((d) => d.名稱),
  milestoneParentRewardRatio: 0.8, // §4.2.1 母任務結算 = 難度獎勵 ×0.8(子任務已各自發獎,避免重複)
  /* §4.2.1 母任務獎勵封頂:上限 = 子任務 EXP 總和 × 此比例。
   * 規則只擋「子任務難度 > 母任務難度」而不擋反向,否則可用「神話母任務 + 一個青銅子任務」灌水。 */
  parentRewardCapRatio: 0.5,
  parentGoalTicket: 1,             // §4.2.1 大目標達成額外抽卡券(每個母任務限一次)
  homeGoalLimit: 3,                // §14.2 主頁「進行中的大目標」最多顯示幾張

  /* §4.7 區間獎勵 + 完成 Bonus(EXP/金幣:等級縮放 + ±區間;建立時鎖定隱藏、完成揭曉) */
  reward: {
    variance: 0.18,                                   // ±18% 區間(EXP/金幣)
    levelScale: (level) => Math.pow(Math.max(1, level), 0.7), // 陡但次正比:Lv1=1 · Lv10≈5 · Lv50≈16
    bonus: {
      baseChance: 0.12, perRankChance: 0.015,         // 機率 = 12% + 階級×1.5%
      table: [
        { id: 'gold',   名稱: '金幣暴發',     weight: 30 },
        { id: 'stone',  名稱: '額外強化石',   weight: 22 },
        { id: 'exp',    名稱: 'EXP 暴擊',      weight: 20 },
        { id: 'ticket', 名稱: '額外抽卡券',   weight: 18 },
        { id: 'rare',   名稱: '稀有強化石',   weight: 10 },
      ],
    },
  },

  /* §4.4 Streak */
  streak: { bonusPerDay: 0.01, maxDays: 30 }, // 上限 +30%,EXP 與金幣適用

  /* §3 成長 */
  expToNext: (n) => Math.round(100 * Math.pow(n, 1.5)),
  baseATK: (level) => 10 + level * 2,
  titles: [ // §3.2 [minLevel, 稱號]
    [1, '見習冒險者'], [10, '銅牌冒險者'], [20, '銀牌冒險者'], [30, '金牌冒險者'],
    [40, '白金冒險者'], [50, '秘銀冒險者'], [60, '山銅冒險者'], [70, '聖銀冒險者'],
    [80, '龍金冒險者'], [90, '傳說冒險者'],
  ],

  /* §6 戰鬥 */
  apMax: 80,             // 主頁戰意槽視覺基準;AP 儲存無上限(§6.1)
  skillSlots: 6,
  apCapPerBattle: { continentBoss: 80, tower: (floor) => Math.round(80 * (1 + floor * 0.03)) }, // §6.1 每場可投入 AP 上限(塔隨層數放寬)
  apLossRate: { continentBoss: 0.10, towerNormal: 0.15, towerMid: 0.18, towerElite: 0.20 }, // §6.5
  mainClassWeaponBossBonus: 0.10, // §8.2 本職武器 Boss 戰 +10%

  /* §6.6.2 大陸關主重複挑戰(v1.3.3)
   * 不設每日次數上限、也不遞減:AP 只從完成現實任務取得(§0 唯一輸入),
   * 它本身就是最誠實的節流閥 —— 再加日限只會變成「記得上線點一下」的簽到壓力。
   * 改以「進度前緣」限制:只有最後擊破的那個大陸可重複打,一旦更後面的關主或
   * 任一塔層主被首次通關,先前所有大陸即關閉(避免挑軟柿子刷素材)。
   * 掉落只給消耗品:圖紙/防具/抽卡券是進度物件,可重複取得會破壞抽卡與製作的稀缺性。 */
  bossRepeat: {
    ratio: { gold: 0.18, stones: 0.25, materials: 0.30 }, // 相對首殺獎勵的比例
    rankBonus: 0.06,        // 每往後一個大陸,上述比例再 +6%(後段大陸的重複獎勵相應調高)
    // 機率型掉落:精魂與稀有強化石是全遊戲唯二沒有再生管道的資源(首殺 24 顆用完就沒有),
    // 且 v1.3.2 的「強化滿上限才能突破」把稀有石需求推得更高,這裡是它們的長期faucet。
    chance: { rareStones: 0.35, mat_essence: 0.20 },
    chanceRankBonus: 0.03,  // 機率同樣隨大陸序遞增
    chanceMax: 0.60,
  },

  /* §6.8 Boss 防禦力(v1.3.0):百分比減傷 defK/(defK+DEF)。
   * 不用減法(傷害−DEF)是因為多段技能每段都會被扣一次,會直接廢掉影舞者/幻刃/遊俠整條技能線。
   * 減傷率與玩家 ATK 無關,所以同一組 DEF 值在各大陸都成立。
   * 玩家沒有防禦力:Boss 不出手(§6.4),玩家 DEF 沒有作用對象。 */
  combat: {
    defK: 400,
    /** DEF → 減傷率;穿透後的有效 DEF 代入 */
    mitigation: (def) => { const K = QF.data.CONFIG.combat.defK; const d = Math.max(0, def || 0); return d / (d + K); },
    /** 對應的 HP 補償係數:引入 DEF 等於輸出下降,HP 要同比下修才維持 §6.7「單場可擊殺」 */
    hpAdjust: (def) => 1 - QF.data.CONFIG.combat.mitigation(def),
  },
  /* 塔各階層主的 DEF(§6.8 分層:減防/穿透在精英戰才有戰術價值) */
  towerBossDef: { normal: 100, mid: 150, big: 200, final: 250 },
  /* 武器持握(人物圖裝備欄位):one=單手(右手) · dual=雙持(左右各一) · two=雙手(佔雙手) */
  weaponHands: { 單手劍: 'one', 匕首: 'one', 法杖: 'one', 雙刀: 'dual', 雙持單手劍: 'dual', 雙手大劍: 'two', 長槍: 'two', 弓: 'two', 戰錘: 'two', 鐮刀: 'two' },
  /* 人物圖裝備欄位(v1 僅武器有物品;頭盔/胸甲/鞋為未來裝備類型的空欄)*/
  equipSlots: ['head', 'chest', 'feet'],

  /* §8.2 A 案起始武器(無職業給通用鐵劍;選職/晉升缺本職武器時發對應見習武器) */
  starterWeapon: 'wp_iron_sword',
  starterWeaponByClass: {
    cls_sword: 'sw_sword', cls_great: 'sw_great', cls_dual: 'sw_dual', cls_lance: 'sw_lance',
    cls_bow: 'sw_bow', cls_dagger: 'sw_dagger', cls_hammer: 'sw_hammer', cls_staff: 'sw_staff',
    // §8.5 隱藏職:月蝕用鐮刀(見習鐮刀);血劍魔/狂戰沿用單手劍/雙手大劍見習武器
    cls_eclipse: 'sw_scythe', cls_bloodsword: 'sw_sword', cls_berserker: 'sw_great',
  },

  /* §2.2 探索度里程碑 */
  exploreMilestones: { instructor: 30, challenge: 60, boss: 90 },
  /* §2.2 大陸探索度增量已併入 difficulties[].exploreGain(依難度;大陸再除難度係數)*/
  /* §2.3 冒險者挑戰通過獎勵(券見 gacha.ticketRewards.challenge)*/
  challengeReward: { gold: 500 },

  /* §2.4 中央攻略塔 */
  tower: {
    floors: 100,
    eliteEvery: 10,          // 每 10 層大 Boss(強化層主)
    midEvery: 5,             // 每 5 層中 Boss
    floorThreshold: 60,      // 本層探索度達此值可挑戰層主(§2.4)
    bossHp: (n) => Math.round(65000 * Math.pow(1.045, n)),
    midMultiplier: 1.3,      // 中 Boss HP ×1.3
    eliteMultiplier: 1.6,    // 大 Boss HP ×1.6
    finalMultiplier: 2.5,    // 最終王 HP ×2.5
    atkScale: (floor) => 0.8 + floor * 0.06, // §9.7 塔武器 ATK 係數(低層弱、約 floor78 超越 c6 5.5)
  },

  /* §9 抽卡 */
  gacha: {
    explorePerTicket: 100,
    baseRates: { 普通: 0.60, 稀有: 0.30, 史詩: 0.08, 傳說: 0.0195, 禁忌: 0.0005 },
    // §9.3 保底(各大陸池獨立):rare = 10內必出稀有↑
    pity: {
      c1: { rare: 10, epic: 50, legend: 120 },
      c2: { rare: 10, epic: 45, legend: 110 },
      c3: { rare: 9,  epic: 40, legend: 100 },
      c4: { rare: 9,  epic: 35, legend: 90 },
      c5: { rare: 8,  epic: 30, legend: 80 },
      c6: { rare: 8,  epic: 25, legend: 70 },
      tower: { rare: 10, epic: 40, legend: 90 }, // §9.7 基準;實際隨層遞減
    },
    // §9.4 Boss/挑戰獎勵券
    ticketRewards: { challenge: 1, continentBoss: 3, towerNormal: 1, towerElite: 3, towerFinal: 10 },
    /* §9.2.1 寵物分池專屬機率/保底(v1.3.5 起獨立於武器池;§10.1 v1.4.0 每陸擴充為稀有/史詩/傳說 3 階)。
     * legend(12%/保底8)沿用 v1.3.5 已試玩調校過的數值不變;稀有/史詩為 v1.4.0 新填入。
     * 星級消耗 0→5 共 15 隻重複(CONFIG.pet.starDupNeed),搭配下列命中率,滿星單一寵物約: */
    /*   稀有 ≈35% + 保底4  → 約 48 抽;史詩 ≈15% + 保底10 → 約 120 抽;傳說 12% + 保底8 → 約 110 抽。 */
    petPool: {
      rates: { 普通: 0.38, 稀有: 0.35, 史詩: 0.15, 傳說: 0.12, 禁忌: 0 },
      pity: { rare: 4, epic: 10, legend: 8 },
    },
  },

  /* §9.6 武器強化 */
  forge: {
    /* §9.6.1 每級 ATK 係數「分段遞增」:每 5 級 +0.01,起始 0.06。
     * 舊制每級固定 round(base×0.06) 有兩個問題:(1) 成本線性上升但收益恆定 → 純邊際遞減,
     * 後期強化毫無推進感;(2) 每級各自取整,base 較大時每級固定吃掉小數(base 105 時每級少 0.34)。
     * 🚫 鐵則:係數只看強化等級,絕不隨稀有度改變 —— ATK 與 base 嚴格成正比,
     *    「同等級同突破下稀有度越高越強」才會自動成立(§9.6.1)。 */
    atkLevelStep: 5, atkLevelBase: 0.06, atkLevelStepBonus: 0.01,
    /** 強化 L 級的累計係數 M(L)(先累加、最後才取整,不逐級取整) */
    atkMultAtLevel: (level) => {
      const F = QF.data.CONFIG.forge; let m = 0;
      for (let i = 1; i <= (level || 0); i++) m += F.atkLevelBase + Math.floor((i - 1) / F.atkLevelStep) * F.atkLevelStepBonus;
      return m;
    },
    atkPerLevel: (baseAtk) => Math.round(baseAtk * 0.06), // 相容舊呼叫;新邏輯請用 atkMultAtLevel
    stoneCost: (n) => n * 2,
    goldCost: (n) => n * 30,
    /* §9.6.1 稀有強化石門檻改「相對該稀有度原始上限」:突破會把普通武器上限拉到 +20,
     * 舊制寫死的絕對等級 10 會讓普通武器從 +11 起就要吃稀有強化石,不合理。 */
    rareStoneCapRatio: 0.6,
    rareStoneFromLevel: 10, // 相容舊呼叫;新邏輯見 systems/forge.rareStoneFrom()
    enhanceCap: { 普通: 10, 稀有: 15, 史詩: 20, 傳說: 25, 禁忌: 30 },
    breakthroughMax: 5,
    breakthroughAtkCapBonus: 0.10, // 每次突破 ATK 上限 +10%
    /* §9.6.2 突破的三層意義:天花板(強化上限 +2 級)、數值(base +10%)、質變(詞條槽)。
     * 舊制只有 base +10%,連 enhanceCap 都沒動 —— 名字叫「ATK 上限 +10%」其實有誤導。 */
    breakthroughCapBonus: 2,        // 每次突破 enhanceCap +2 級
    affixPerBreakthrough: 2,        // 每 2 次突破解一個詞條槽(突破 2 / 4 各一)
    affixPool: [                    // 沿用防具套裝的效果型別,資料結構現成
      { id: 'af_atk', 名稱: '銳利', type: 'atk_pct', value: 0.04, 說明: '總攻擊力 +4%' },
      { id: 'af_boss', 名稱: '屠戮', type: 'boss_dmg', value: 0.05, 說明: 'Boss 傷害 +5%' },
      { id: 'af_pierce', 名稱: '破防', type: 'pierce', value: 0.15, 說明: '無視目標 15% 防禦力' },
      { id: 'af_exp', 名稱: '睿智', type: 'exp', value: 0.05, 說明: '任務 EXP +5%' },
      { id: 'af_gold', 名稱: '貪婪', type: 'gold', value: 0.06, 說明: '任務金幣 +6%' },
    ],

    /* §9.5 突破材料(新制:少數特殊突破石 + 基礎材料;不再需要同款重複武器)
     * 突破石分兩軸:類別(通用/劍/刃/弓/杖/錘/槍)× 階級(coarse 粗製 / fine 精製 / myth 神祕)。
     * - 武器稀有度 → 決定該武器要吃哪個「階級」的突破石。
     * - 武器子類型 → 決定要吃哪個「類別」的突破石(通用石不能直接突破,需先合成)。
     * - 通用石(bt_uni_*)由重複武器轉換而來,可透過合成變成對應類別的類型石(§9.5 btConvert)。 */
    btTierByRarity: { 普通: 'coarse', 稀有: 'coarse', 史詩: 'fine', 傳說: 'fine', 禁忌: 'myth' },
    btCatBySubtype: {
      '單手劍': 'sword', '雙手大劍': 'sword', '雙持單手劍': 'sword',
      '匕首': 'blade', '雙刀': 'blade', '鐮刀': 'blade',
      '弓': 'bow', '法杖': 'staff', '戰錘': 'hammer', '長槍': 'spear',
    },
    // 第 n 次突破(1..breakthroughMax)成本:對應類型突破石 stone 顆 + 基礎材料 mats。tier 越高、n 越大越貴。
    btCost: (n, tier) => {
      const mul = { coarse: 1, fine: 2, myth: 3 }[tier] || 1;
      const cost = { stone: n, mats: { mat_iron: n * 4 * mul } };
      if (tier !== 'coarse') cost.mats.mat_essence = Math.ceil(n / 2);
      return cost;
    },
    // 通用石 → 類型石 合成(配方隨階級變化):消耗同階通用石 uni + 基礎材料 → 產 1 顆該類型石(同階)。
    btConvert: {
      coarse: { uni: 2 },
      fine:   { uni: 3, mat_iron: 8 },
      myth:   { uni: 4, mat_iron: 16, mat_essence: 4 },
    },
    // 重複武器 → 對應階級通用石的數量(依稀有度)。
    btDupeStone: { 普通: 1, 稀有: 2, 史詩: 2, 傳說: 3, 禁忌: 5 },
  },

  /* §9.8 拆解武器產出材料(依稀有度;此為「基礎」部分,另加投入返還) */
  dismantle: {
    普通: { mat_iron: 2 }, 稀有: { mat_iron: 4, mat_leather: 1 },
    史詩: { mat_iron: 6, mat_leather: 2, mat_essence: 1 },
    傳說: { mat_iron: 10, mat_leather: 4, mat_essence: 2 },
    禁忌: { mat_iron: 20, mat_leather: 8, mat_essence: 4 },
  },
  /* §9.8.2 拆解:依「實際投入帳本 spent」返還。
   * 金幣 0% —— 金幣是轉職卷軸的唯一門檻資源,不開回收通道;
   * 其餘一律 <100%,確保「強化 → 拆解 → 再強化」是淨虧損,無循環套利。 */
  dismantleRefund: {
    stones: 0.60, rareStones: 0.50, breakStones: 0.40, mats: 0.50, gold: 0,
    floor: { stones: 1, mat_iron: 1 }, // 保底:+0 的低階武器拆解也不會空手
  },
  craftMatDropRate: 0.25, // 完成任務掉 1 鐵料的機率(§9.8 材料來源之一)
  armorPieceDropRate: 0.8, // 擊破大陸 Boss 掉「單件」防具的機率(優先掉尚缺部位;整套改由防具池補齊)
  /* §9.5 v1.3.5:重複武器/防具改為一律保留(不再自動分解),故背包會隨抽卡持續累積。
   * 300 為軟上限,只在超過時提示玩家去整理(批次分解),不擋抽卡結果——存檔是整包 jsonb 上雲,
   * 上限太低會逼玩家在戰力成長期被迫做決定,寧可晚一點才提醒。武器/防具共用同一計數。 */
  inventoryGearSoftCap: 300,

  /* §防具套裝:集齊整套(3 件同大陸)裝備 → 觸發效果;擁有整套後可突破 → 升級效果(t1→t2)。
   * 效果 type:atk_pct(總攻擊力)/boss_dmg(Boss 傷害)/exp/gold,套用方式同寵物被動。 */
  armorSets: {
    c1: { 名稱: '晨曦套裝', t1: { type: 'atk_pct', value: 0.05 }, t2: { type: 'atk_pct', value: 0.10 } },
    c2: { 名稱: '燼日套裝', t1: { type: 'boss_dmg', value: 0.06 }, t2: { type: 'boss_dmg', value: 0.12 } },
    c3: { 名稱: '霜語套裝', t1: { type: 'exp', value: 0.06 }, t2: { type: 'exp', value: 0.12 } },
    c4: { 名稱: '霧隱套裝', t1: { type: 'gold', value: 0.08 }, t2: { type: 'gold', value: 0.15 } },
    c5: { 名稱: '焚天套裝', t1: { type: 'atk_pct', value: 0.08 }, t2: { type: 'atk_pct', value: 0.15 } },
    c6: { 名稱: '星懸套裝', t1: { type: 'boss_dmg', value: 0.10 }, t2: { type: 'boss_dmg', value: 0.20 } },
  },
  armorSetBtCost: (rank) => ({ bt_uni_fine: 3 + rank, mat_essence: 2 + rank }), // rank=大陸序 0..5
  armorSetEffectLabel: { atk_pct: '總攻擊力', boss_dmg: 'Boss 傷害', exp: 'EXP', gold: '金幣' },

  /* §10 寵物。
   * levelCoeffCap:等級係數上限(v1.3.5 新增)—— 舊公式 (1+level×0.02) 無天花板,Lv.100 時
   * 玩家寵物約 Lv.80,係數已達 ×2.6;疊上星級加成會讓寵物被動遠超同量級的套裝/詞條,故封頂。
   * starMax/starBonus:重複寵物星級(v1.3.5)—— 抽到重複「一律自動升星」(滿星前)或「自動分解
   * 為通用突破石」(滿星後),不詢問玩家、僅提示結果(見 systems/pets.onDuplicate)。
   * starDupNeed(star):從 ★star 升到 ★(star+1) 所需重複數(0→1 需 1 隻,4→5 需 5 隻,滿星共需
   * 1+2+3+4+5=15 隻重複),隨星級遞增,避免早期大量重複瞬間打滿星。 */
  pet: {
    expRatio: 0.65, passiveGrowth: 0.02, levelCoeffCap: 2.0,
    starMax: 5, starBonus: 0.12,
    starDupNeed: (star) => star + 1,
  },

  /* §8.2 轉職 */
  classChange: { minLevel: 5, scrollBasePrice: 50000 }, // 價格 = base × 已轉職次數

  /* §7.5 職業技能線解鎖 */
  classSkillUnlock: { skill2Tasks: 30 }, // 技能3 = 擊破任一 Boss

  /* §8.4 隱藏職業條件 */
  hiddenClass: { eclipse: { dayTasks: 10, towerFloor: 50 } },
};
