/**
 * core/state — 存檔管理(§13)
 * localStorage 主存檔 + 單層備援;多角色槽;版本遷移。
 */
QF.core.state = (() => {
  const C = () => QF.data.CONFIG;
  const utils = () => QF.core.utils;
  const events = () => QF.core.events;
  let save = null; // 記憶體中的存檔物件(§13.2 頂層 schema)

  /** 建立新角色物件(§13.3;練分身共用圖鑑)。全欄位初始化,方便未來階段與 migrate 容錯 */
  function newCharacter(name) {
    const commonSkills = (QF.data.SKILLS && QF.data.SKILLS.common)
      ? QF.data.SKILLS.common.map((s) => s.id) : [];
    const starterRef = (QF.data.CONFIG && QF.data.CONFIG.starterWeapon) || 'wp_iron_sword';
    const starterIid = utils().uuid();
    return {
      名稱: name || '冒險者',
      level: 1, exp: 0,
      class: null, classChangeCount: 0,
      upgradeClass: null, upgradeUnlocked: [],
      hiddenClassesUnlocked: [],
      skillsOwned: { common: commonSkills, class: [], instructor: [] },
      skillLoadout: commonSkills.slice(0, 6),
      classTaskCounter: 0,
      freeClassChangeTickets: 0,
      ap: 0,
      gold: 0, stones: 0, rareStones: 0,
      explorePoints: 0, tickets: {},
      pity: {},
      currentContinent: 'c1',
      continents: {},
      tower: { unlocked: false, floor: 0, floorExplore: 0, clearedFloors: 0, 'ng+': false },
      inventory: { weapons: [{ iid: starterIid, ref: starterRef, level: 0, breakthrough: 0 }], pets: [], misc: [], blueprints: ['bp_steel_sword'], materials: {}, starred: {}, armorBag: [] },
      equippedWeapon: starterIid, activePet: null,
      armor: { head: null, chest: null, feet: null },
      armorSetBreakthrough: {}, // §防具套裝突破旗標 { 大陸id: true }
      tasks: [],
      streak: 0, lastStreakDate: null,
      lastDailyCheck: null, lastDailyLocalDate: null, lastDailyTzOffset: null,
      todayCompletedCount: 0,
      stats: { tasksCompleted: 0, bossesKilled: 0, maxDayTasks: 0 },
      achievements: {},          // §20.3 成就進度/達成時間
    };
  }

  /** 建立全新存檔(含第一個角色)§13.2 */
  function newSave(characterName) {
    const now = new Date().toISOString();
    save = {
      version: C().version,
      playerId: utils().uuid(),
      createdAt: now,
      updatedAt: now,
      activeCharacter: 0,
      characters: [newCharacter(characterName)],
      // 起始武器同時登錄圖鑑(否則鐵製長劍拿在手上卻不在圖鑑)
      codex: { weapons: [(C() && C().starterWeapon) || 'wp_iron_sword'], pets: [], titles: [], badges: [], armor: [] },
      settings: { displayTitle: 'guild', theme: 'dark', parentAutoSettle: false, autoDismantleDupe: { enabled: false, maxRarity: '稀有' } },
      importedPools: [],
      // 新角色的起始配置已是最新,既往的補償發放一律標記為已發,避免重複入手
      grants: ((C() && C().grants) || []).reduce((m, g) => { if (g && g.id) m[g.id] = 'new'; return m; }, {}),
    };
    persist();
    return save;
  }

  /** 以預設值補齊缺欄位(深層);actual 既有值優先,額外欄位保留 */
  function fillDefaults(defaults, actual) {
    if (actual == null || typeof actual !== 'object') return defaults;
    for (const k of Object.keys(defaults)) {
      if (actual[k] === undefined) actual[k] = defaults[k];
      else if (defaults[k] && typeof defaults[k] === 'object' && !Array.isArray(defaults[k])) {
        actual[k] = fillDefaults(defaults[k], actual[k]);
      }
    }
    return actual;
  }

  /** 舊四階難度 → 新六階段位(§4.1 v1.2) */
  const DIFF_MIGRATE = { 小: '白銀', 中: '黃金', 大: '鑽石', 史詩: '史詩' };
  function migrateDifficulties(ch) {
    const names = C().diffNames();
    (ch.tasks || []).forEach((t) => { if (!names.includes(t.難度)) t.難度 = DIFF_MIGRATE[t.難度] || '白銀'; });
  }

  /** 舊「里程碑」類型 → 一次性(§4.2 v1.3;母任務身分改由有無子任務判定),並補 autoSettle 預設 */
  function migrateTaskTypes(ch) {
    (ch.tasks || []).forEach((t) => {
      if (t.類型 === '里程碑') t.類型 = '一次性';
      if (t.autoSettle === undefined) t.autoSettle = true;   // 既有存檔維持自動結算,行為不變
      if (t.parentReady === undefined) t.parentReady = false;
    });
  }

  /**
   * §9.8.2 補記「投入帳本」spent(v1.3)。
   * 這就是對既有強化武器的補償:不是額外發東西,而是把玩家的歷史投入登記進帳,
   * 讓他們拆解時拿得回應得的比例。刻意用 **v1.2.0 當時的舊公式** 回推 ——
   * 用的是他們當初真正付的價,既不吃虧也不會產生套利。日後成本曲線再怎麼調都不影響已記帳的實例。
   */
  const V12_STONE = (n) => n * 2;          // v1.2 forge.stoneCost
  const V12_GOLD = (n) => n * 30;          // v1.2 forge.goldCost
  const V12_RARE_FROM = 10;                // v1.2 rareStoneFromLevel
  function backfillSpent(inst) {
    if (!inst || inst.spent) return;
    const s = { stones: 0, rareStones: 0, gold: 0, mats: {} };
    for (let n = 1; n <= (inst.level || 0); n++) {
      s.stones += V12_STONE(n); s.gold += V12_GOLD(n);
      if (n > V12_RARE_FROM) s.rareStones += 1;
    }
    const bt = inst.breakthrough || 0;
    if (bt > 0) {
      const gacha = QF.systems && QF.systems.gacha;
      const it = gacha ? gacha.itemRef(inst.ref) : null;
      const F = C().forge;
      const tier = (it && F.btTierByRarity[it.稀有度]) || 'coarse';
      const cat = (it && F.btCatBySubtype[it.子類型]) || null;
      for (let n = 1; n <= bt; n++) {
        const cost = F.btCost(n, tier);
        if (cat) { const sid = 'bt_' + cat + '_' + tier; s.mats[sid] = (s.mats[sid] || 0) + cost.stone; }
        for (const m in (cost.mats || {})) s.mats[m] = (s.mats[m] || 0) + cost.mats[m];
      }
    }
    inst.spent = s;
  }
  function migrateSpent(ch) {
    const inv = ch.inventory || (ch.inventory = {});
    (inv.weapons || []).forEach(backfillSpent);
    (inv.armorBag || []).forEach(backfillSpent);
  }

  /** 舊突破素材(重複武器)→ 新制通用突破石(§9.5 v1.2)。依武器稀有度換對應階級通用石。 */
  function migrateBreakMats(ch) {
    const inv = ch.inventory || (ch.inventory = {});
    const old = inv.breakMats; if (!old || typeof old !== 'object') return;
    const mats = inv.materials || (inv.materials = {});
    const gacha = QF.systems && QF.systems.gacha;
    const tierBy = (C().forge && C().forge.btTierByRarity) || {};
    for (const ref in old) {
      const n = old[ref] || 0; if (n <= 0) continue;
      const it = gacha ? gacha.itemRef(ref) : null;
      const tier = (it && tierBy[it.稀有度]) || 'coarse';
      const sid = 'bt_uni_' + tier;
      mats[sid] = (mats[sid] || 0) + n;
    }
    delete inv.breakMats;
  }

  /** 目前登入帳號 uid。指定帳號的補償(grants[].owners)需要它;離線版恆為 null。 */
  let cloudUid = null;
  function setCloudUid(id) { cloudUid = id || null; }

  /** 版本遷移:缺欄位補預設、version 升級、難度遷移(§13.3、§17 容錯) */
  /**
   * 一次性發放(§CONFIG.grants):每個 grant id 只發一次,記錄於 save.grants。
   * 刻意做在 App 端而非用 SQL 改雲端 —— 直接改雲端會與 rev 樂觀鎖打架
   * (線上中的玩家會跳衝突彈窗,選錯邊發放內容就沒了),且離線版玩家拿不到。
   */
  function applyGrants(save) {
    const list = (C() && C().grants) || [];
    save.grants = save.grants || {};
    list.forEach((g) => {
      if (!g || !g.id || save.grants[g.id]) return;
      // 過期的補償不再發放(避免清單無限膨脹);刻意不標記已發,讓它單純消失
      if (g.expiresAt && Date.parse(g.expiresAt) < Date.now()) return;
      /* 指定帳號的補償(owners):不是目標就跳過,且**不標記已發** ——
       * 首次 load() 時還沒登入、cloudUid 為 null,標記下去這筆就永遠發不出來了。
       * 離線版沒有 uid,拿不到指定帳號的補償(全服補償照常);見 §CONFIG.grants。 */
      if (Array.isArray(g.owners) && !(cloudUid && g.owners.indexOf(cloudUid) >= 0)) return;
      (save.characters || []).forEach((ch) => {
        const inv = ch.inventory || (ch.inventory = {});
        (g.blueprints || []).forEach((bp) => {
          inv.blueprints = inv.blueprints || [];
          if (!inv.blueprints.includes(bp)) inv.blueprints.push(bp);
        });
        /* 武器是「實例」而非旗標,故分兩種語意:
         *   weaponsIfMissing — 該角色沒有同款才補(起始武器的安全網,不會給第二把)
         *   weapons          — 一律發放(活動/補償用,允許重複) */
        const grantWeapon = (ref) => {
          inv.weapons = inv.weapons || [];
          const iid = utils().uuid();
          inv.weapons.push({ iid, ref, level: 0, breakthrough: 0 });
          if (save.codex && Array.isArray(save.codex.weapons) && !save.codex.weapons.includes(ref)) {
            save.codex.weapons.push(ref);          // 補發的武器一併登錄圖鑑
          }
          if (!ch.equippedWeapon) ch.equippedWeapon = iid; // 手上沒武器才自動裝上
        };
        (g.weaponsIfMissing || []).forEach((ref) => {
          if (!(inv.weapons || []).some((w) => w.ref === ref)) grantWeapon(ref);
        });
        (g.weapons || []).forEach(grantWeapon);
        if (g.materials) {
          inv.materials = inv.materials || {};
          for (const m in g.materials) inv.materials[m] = (inv.materials[m] || 0) + g.materials[m];
        }
        if (g.gold) ch.gold = (ch.gold || 0) + g.gold;
        if (g.stones) ch.stones = (ch.stones || 0) + g.stones; // 強化石(角色欄位,與 materials 分開存)
        // 職業被動平衡調整補償:僅發給「已經有職業」的角色
        if (g.freeClassChangeIfClassed && ch.class) {
          ch.freeClassChangeTickets = (ch.freeClassChangeTickets || 0) + g.freeClassChangeIfClassed;
        }
        /* 個人數據校正(§statsAdjust):修正舊版 bug 造成的歷史髒資料(例如舊版重複擊破 Boss
         * 未擋下、多算了 stats.bossesKilled)。只調整既有欄位,下限夾在 0,不新增欄位語意。
         * 一律搭配 owners 使用 —— 這不是活動補償,是特定玩家存檔的一次性修正。 */
        if (g.statsAdjust) {
          ch.stats = ch.stats || {};
          for (const k in g.statsAdjust) ch.stats[k] = Math.max(0, (ch.stats[k] || 0) + g.statsAdjust[k]);
        }
      });
      save.grants[g.id] = new Date().toISOString();
    });
    return save;
  }

  /**
   * 登入後以已知 uid 重跑一次發放(指定帳號的補償用)。
   * 首次 load() 發生在登入前,那時 cloudUid 還是 null,owners 指定的補償一定被跳過。
   * 不在這裡補跑的話就得等下次啟動 —— 而 cloudsync.reconcile() 走「本機較新」那條分支時
   * 根本不會重新 migrate,那筆補償可能拖上好幾天才到玩家手上。
   */
  function applyGrantsNow(uid) {
    if (uid) setCloudUid(uid);
    if (!save) return null;
    const before = Object.keys(save.grants || {}).length;
    applyGrants(save);
    if (Object.keys(save.grants || {}).length !== before) persist(); // 有真的發出東西才寫檔
    return save;
  }

  /**
   * 清除「幽靈回饋徽章」(v1.3.1)。
   * v1.3.0 的 grantBadges 沒有排除「其他」分類,但圖鑑的回饋徽章區塊一向跳過它,
   * 於是 fb:other:* 這種圖鑑查不到、卻能被選進展示徽章的徽章會留在存檔裡。
   * 發放端已修,這裡把既有存檔的殘留一併清掉(含展示設定,否則好友列表會顯示空徽章)。
   */
  function pruneGhostBadges(save) {
    const fb = QF.systems && QF.systems.feedback;
    if (!fb || !fb.badgeEligible) return save;
    const ghost = (id) => typeof id === 'string' && id.indexOf('fb:') === 0 && !fb.badgeEligible(id.split(':')[1]);
    const codex = save.codex || {};
    if (Array.isArray(codex.badges)) codex.badges = codex.badges.filter((id) => !ghost(id));
    const st = save.settings || {};
    if (Array.isArray(st.displayBadges)) st.displayBadges = st.displayBadges.filter((id) => !ghost(id));
    return save;
  }

  /** 補登圖鑑:持有中的武器/防具/寵物一定看過,舊存檔可能漏登(例如起始武器) */
  function backfillCodex(codex, chars) {
    const add = (arr, ref) => { if (ref && !arr.includes(ref)) arr.push(ref); };
    (chars || []).forEach((c) => {
      const inv = c.inventory || {};
      (inv.weapons || []).forEach((w) => add(codex.weapons, w.ref));
      (inv.armorBag || []).forEach((a) => add(codex.armor, a.ref));
      (inv.pets || []).forEach((p) => add(codex.pets, p.ref));
    });
    return codex;
  }

  function migrate(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const chars = Array.isArray(raw.characters) && raw.characters.length
      ? raw.characters.map((c) => { const ch = fillDefaults(newCharacter(c && c.名稱), c || {}); migrateDifficulties(ch); migrateTaskTypes(ch); migrateBreakMats(ch); migrateSpent(ch); return ch; })
      : [newCharacter('冒險者')];
    return applyGrants(pruneGhostBadges({
      version: C().version,
      playerId: raw.playerId || utils().uuid(),
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || new Date().toISOString(),
      activeCharacter: (typeof raw.activeCharacter === 'number' && raw.activeCharacter < chars.length)
        ? raw.activeCharacter : 0,
      characters: chars,
      codex: backfillCodex(Object.assign({ weapons: [], pets: [], titles: [], badges: [], armor: [] }, raw.codex), chars),
      // §13.2 稱號/徽章的取得時間等中繼資料(舊存檔為空 → 詳情頁顯示「未記錄」,不造假資料)
      codexMeta: (raw.codexMeta && typeof raw.codexMeta === 'object') ? raw.codexMeta : {},
      // guideSeen 預設 'migrated':既有存檔不再自動彈新手指南(仍可從設定頁開啟);
      // 全新角色的 settings 不含此鍵,因此只有新玩家會被自動帶一次。
      // parentAutoSettle:新建母任務的預設結算方式(§4.2.1)。預設 false = 子任務全完成後解鎖
      // 「完成大目標」由玩家親手按下。這只影響「之後新建的任務」;既有任務各自的 autoSettle
      // 由 migrateTaskTypes 保留原值,行為不變。
      // autoDismantleDupe(v1.3.5):重複武器/防具改為一律保留,此為「自動分解」選配開關,預設關閉
      // ——玩家想保留不同強化程度的重複裝備是常見需求,不該替他做這個決定(見 Spec §9.5)。
      settings: Object.assign({ displayTitle: 'guild', theme: 'dark', confirmActions: true, guideSeen: 'migrated', parentAutoSettle: false,
        autoDismantleDupe: { enabled: false, maxRarity: '稀有' } }, raw.settings),
      importedPools: Array.isArray(raw.importedPools) ? raw.importedPools : [],
      grants: (raw.grants && typeof raw.grants === 'object') ? raw.grants : {},
    }));
  }

  /** 載入:localStorage → migrate → 記憶體;主檔壞掉時嘗試 backup */
  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(C().saveKey)); } catch (e) { raw = null; }
    if (!raw) {
      try { raw = JSON.parse(localStorage.getItem(C().saveBackupKey)); } catch (e) { raw = null; }
    }
    save = raw ? migrate(raw) : null;
    return save;
  }

  /** 寫入:先把現行主檔複製到 backup 鍵,再寫主檔(§13.1);emit save:written */
  function persist() {
    if (!save) return;
    save.updatedAt = new Date().toISOString();
    try {
      const prev = localStorage.getItem(C().saveKey);
      if (prev != null) localStorage.setItem(C().saveBackupKey, prev);
      localStorage.setItem(C().saveKey, JSON.stringify(save));
      events().emit('save:written');
    } catch (e) {
      console.error('存檔失敗', e);
      if (QF.ui.components) QF.ui.components.toast('存檔失敗:' + e.message, 'error');
    }
  }

  /** 用外部 raw 覆蓋記憶體存檔並寫入 localStorage(雲端同步採用雲端版時用;
   *  刻意不 emit save:written,避免又被推回雲端造成迴圈) */
  function replaceSave(raw) {
    save = migrate(raw);
    try { localStorage.setItem(C().saveKey, JSON.stringify(save)); } catch (e) { /* ignore */ }
    return save;
  }

  /** 目前操作中角色物件(所有 systems 透過此取狀態) */
  function char() { return save.characters[save.activeCharacter]; }

  /** 匯出存檔 JSON 檔下載 */
  function exportSave() {
    const data = JSON.stringify(save, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `questfall_save_${utils().todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /** 匯入:驗證 version 與必要欄位 → migrate → 寫入 */
  function importSave(jsonText) {
    let raw;
    try { raw = JSON.parse(jsonText); } catch (e) { throw new Error('JSON 格式錯誤,無法解析'); }
    if (!raw || !Array.isArray(raw.characters) || !raw.playerId) {
      throw new Error('存檔缺少必要欄位(playerId / characters)');
    }
    save = migrate(raw);
    persist();
    return save;
  }

  return {
    newSave, newCharacter, load, persist, migrate, char, exportSave, importSave, replaceSave,
    setCloudUid, applyGrantsNow,
    get save() { return save; },
  };
})();
