/**
 * systems/tasks — 任務系統:遊戲唯一輸入(§4)
 * 職責:CRUD、完成結算(獎勵發放)、每日重置、Streak、逾期標示。
 */
QF.systems.tasks = (() => {
  const C = () => QF.data.CONFIG;
  const state = () => QF.core.state;
  const utils = () => QF.core.utils;
  const events = () => QF.core.events;
  const char = () => QF.core.state.char();

  /* §4.2 v1.3.0:「里程碑」類型已廢除 —— 自動結算早就擴大到「任何有子任務的任務」,
   * 該類型不再有獨佔功能,且沒有子任務時會變成永遠無法完成的殭屍任務。
   * 母任務身分改由「有沒有未封存的子任務」即時判定;舊資料與匯入格式仍接受此字面值。 */
  const TYPES = ['一次性', '每日', '週期'];
  const LEGACY_TYPE = { 里程碑: '一次性' };
  const normType = (v) => (TYPES.includes(v) ? v : (LEGACY_TYPE[v] || '一次性'));
  const DIFFS = C().diffNames();

  function find(id) { return char().tasks.find((t) => t.id === id); }
  function isRecurring(t) { return t.類型 === '每日' || t.類型 === '週期'; }
  function isDoneToday(t) { return !!t.lastCompletedDate && t.lastCompletedDate === utils().todayStr(); }

  /** 逾期:有截止日、待辦、且截止日早於今日(§4.5,僅標示無懲罰) */
  function isOverdue(t) {
    if (t.狀態 !== '待辦' || !t.截止日) return false;
    if (isRecurring(t)) return false;
    return t.截止日 < utils().todayStr();
  }

  /** 週期任務是否到期(上次完成 + N 天;首次自建立日起算)§4.2 */
  function isDue(t) {
    if (t.類型 !== '週期') return true;
    const n = t.intervalDays || 1;
    if (!t.lastCompletedDate) return true;
    return utils().daysBetween(t.lastCompletedDate, utils().todayStr()) >= n;
  }

  /** 截止日內才需出現(每日/週期的「有效期」;無截止日 = 永久)。
   *  先前完全未套用,導致過期的每日任務永遠出現在今日清單。 */
  function withinDeadline(t, dateStr) { return !t.截止日 || dateStr <= t.截止日; }

  /** 某日「應完成的每日任務」(weekday 命中;空 weekdays = 每天) */
  function requiredDailies(dateStr) {
    const wd = utils().weekdayOf(dateStr);
    return char().tasks.filter((t) =>
      t.類型 === '每日' && t.狀態 !== '封存' && withinDeadline(t, dateStr) &&
      ((t.weekdays || []).length === 0 || t.weekdays.includes(wd)));
  }

  /** 建立任務(§4.3 欄位) */
  function create(fields) {
    const t = {
      id: utils().uuid(),
      名稱: String(fields.名稱 || '').trim(),
      描述: fields.描述 || '',
      類型: normType(fields.類型),
      難度: DIFFS.includes(fields.難度) ? fields.難度 : DIFFS[1],
      截止日: fields.截止日 || null,
      標籤: Array.isArray(fields.標籤) ? fields.標籤 : [],
      母任務id: fields.母任務id || null,
      intervalDays: fields.intervalDays || null,
      weekdays: Array.isArray(fields.weekdays) ? fields.weekdays : [],
      lastCompletedDate: null,
      autoSettle: fields.autoSettle !== false, // §4.2.1 子任務全完成後:true=自動結算 / false=解鎖手動結算
      parentReady: false,
      建立時間: new Date().toISOString(),
      完成時間: null,
      狀態: '待辦',
    };
    rollLockedReward(t); // §4.7 建立時擲定 EXP/金幣(隱藏,完成揭曉)
    char().tasks.push(t);
    state().persist();
    events().emit('task:changed');
    return t;
  }

  /** 某任務的母任務名稱(無則 null)*/
  function taskParentName(t) { const p = char().tasks.find((x) => x.id === t.母任務id); return p ? p.名稱 : null; }
  /** 完全相同任務(未封存 + 名稱/截止日/母任務三者皆同)→ 既有任務或 null(§5 防重複)*/
  function exactDuplicate(名稱, 截止日, 母任務id) {
    return char().tasks.find((t) => t.狀態 !== '封存' && t.名稱 === 名稱
      && (t.截止日 || null) === (截止日 || null)
      && (t.母任務id || null) === (母任務id || null)) || null;
  }
  /** 是否有同名(未封存)任務 */
  function sameNameActive(名稱) { return char().tasks.some((t) => t.狀態 !== '封存' && t.名稱 === 名稱); }
  /** 是否為母任務(有未封存子任務)*/
  function hasChildren(t) { return char().tasks.some((x) => x.母任務id === t.id && x.狀態 !== '封存'); }

  /**
   * 母子關係規則檢查(§4)。回傳違規描述字串,或 null 表通過。
   * - 每日/週期任務不可作為母任務(否則母任務無法結算)。
   * - 母任務級別不可低於任一子任務(反之子任務級別不可高於母任務)。
   * taskId 傳入時同時檢查「此任務作為母任務」的約束(編輯情境)。
   */
  function relationViolation(fields, taskId) {
    const c = char(); const rank = C().diffRank;
    if (fields.母任務id) {
      const p = c.tasks.find((x) => x.id === fields.母任務id);
      if (p) {
        if (p.狀態 === '完成') return '已完成的任務不可作為母任務';
        if (p.類型 === '每日' || p.類型 === '週期') return '每日/週期任務不可作為母任務';
        if (rank(fields.難度) > rank(p.難度)) return `子任務級別(${fields.難度})不可高於母任務(${p.難度})`;
      }
    }
    if (taskId) {
      const kids = c.tasks.filter((x) => x.母任務id === taskId && x.狀態 !== '封存');
      if (kids.length) {
        if (fields.類型 === '每日' || fields.類型 === '週期') return '有子任務的任務不可設為每日/週期';
        let maxRank = -1, worst = null;
        kids.forEach((k) => { const r = rank(k.難度); if (r > maxRank) { maxRank = r; worst = k; } });
        if (rank(fields.難度) < maxRank) return `母任務級別(${fields.難度})不可低於子任務「${worst.名稱}」(${worst.難度})`;
      }
    }
    return null;
  }

  /** 編輯;改難度時獎勵強制連動難度表(§4.6、§12.3:無單獨獎勵欄位可調) */
  function update(id, fields) {
    const t = find(id);
    if (!t) return;
    const allow = ['名稱', '描述', '類型', '難度', '截止日', '標籤', '母任務id', 'intervalDays', 'weekdays', 'autoSettle'];
    for (const k of allow) if (k in fields) t[k] = fields[k];
    t.類型 = normType(t.類型);
    if (!DIFFS.includes(t.難度)) t.難度 = DIFFS[1];
    if ('難度' in fields) rollLockedReward(t); // 改難度 → 重擲區間獎勵(§4.6、§4.7)
    state().persist();
    events().emit('task:changed');
    return t;
  }

  /** 封存(§4)。母子相依:有子任務時需 cascade 一併封存(比照刪除)。*/
  function archive(id, opts) {
    const c = char(); const t = find(id); if (!t) return { ok: false, msg: '找不到任務' };
    const directKids = c.tasks.filter((x) => x.母任務id === id && x.狀態 !== '封存').length;
    if (directKids && !(opts && opts.cascade)) {
      return { ok: false, hasChildren: true, childCount: directKids, descendantCount: descendantIds(id).size, msg: '此母任務仍有子任務,需一併封存' };
    }
    const targets = new Set([id]);
    if (opts && opts.cascade) descendantIds(id).forEach((x) => targets.add(x));
    c.tasks.forEach((x) => { if (targets.has(x.id)) x.狀態 = '封存'; });
    state().persist(); events().emit('task:changed');
    return { ok: true };
  }
  /** 解除封存 → 還原為待辦(清完成時間,重新可做)*/
  function unarchive(id) { const t = find(id); if (t && t.狀態 === '封存') { t.狀態 = '待辦'; t.完成時間 = null; state().persist(); events().emit('task:changed'); } }
  /**
   * 刪除任務(§4)。母子相依:母任務不可早於子任務刪除。
   * - 無子任務:直接刪。
   * - 有子任務:需 opts.cascade=true 才一併刪(母+子同時移除,不違反「母先於子」)。
   */
  /** 某任務的所有後代 id(遞迴;循環安全)*/
  function descendantIds(id) {
    const c = char(); const out = new Set(); let frontier = [id];
    while (frontier.length) {
      const next = [];
      c.tasks.forEach((x) => { if (x.母任務id && frontier.includes(x.母任務id) && !out.has(x.id)) { out.add(x.id); next.push(x.id); } });
      frontier = next;
    }
    return out;
  }
  function remove(id, opts) {
    const c = char();
    const t = find(id); if (!t) return { ok: false, msg: '找不到任務' };
    const directKids = c.tasks.filter((x) => x.母任務id === id).length;
    if (directKids && !(opts && opts.cascade)) {
      const total = descendantIds(id).size;
      return { ok: false, hasChildren: true, childCount: directKids, descendantCount: total, msg: '此母任務仍有子任務,需一併刪除' };
    }
    const drop = new Set([id]);
    if (opts && opts.cascade) descendantIds(id).forEach((x) => drop.add(x)); // 遞迴含孫層,避免孤兒
    c.tasks = c.tasks.filter((x) => !drop.has(x.id));
    state().persist(); events().emit('task:changed');
    return { ok: true, removed: drop.size };
  }

  /** 建立/改難度時擲定 EXP/金幣(等級縮放 × ±區間;鎖定於任務)§4.7 */
  function rollLockedReward(t) {
    const c = char(); const d = C().diffOf(t.難度); const R = C().reward;
    const m = R.levelScale(c.level);
    t.rollExp = Math.max(1, Math.round(d.exp * m * utils().rand(1 - R.variance, 1 + R.variance)));
    t.rollGold = Math.max(0, Math.round(d.gold * m * utils().rand(1 - R.variance, 1 + R.variance)));
  }

  /** 完成 Bonus(§4.7):機率中獎 → 加權抽一項幸運獎勵並發放 */
  function rollBonus(task, rew) {
    const c = char(); const B = C().reward.bonus;
    const chance = B.baseChance + C().diffRank(task.難度) * B.perRankChance;
    if (!utils().roll(chance)) return null;
    const pick = utils().weightedPick(B.table);
    const b = { type: pick.id, 名稱: pick.名稱 };
    if (pick.id === 'gold') { b.gold = Math.round((rew.gold || 1) * 1.5) + 5; c.gold += b.gold; }
    else if (pick.id === 'stone') { b.stones = 2 + Math.floor(Math.random() * 3); c.stones += b.stones; }
    else if (pick.id === 'exp') { b.exp = Math.round((rew.exp || 1) * 0.5) + 3; QF.systems.progression.gainExp(b.exp); }
    else if (pick.id === 'ticket') { const cid = c.currentContinent || 'c1'; c.tickets[cid] = (c.tickets[cid] || 0) + 1; b.ticket = 1; }
    else if (pick.id === 'rare') { b.rareStones = 1; c.rareStones += 1; }
    return b;
  }

  /** 依難度表計算獎勵(鎖定區間 + Streak + 流派/寵物被動;ratio 供里程碑 ×0.5)§4.1、§4.4、§4.7、§8.1 */
  function computeRewards(task, ratio) {
    const c = char();
    const base = C().diffOf(task.難度);
    const rank = C().diffRank(task.難度);
    const sm = 1 + Math.min(c.streak, C().streak.maxDays) * C().streak.bonusPerDay;
    const rollExp = task.rollExp != null ? task.rollExp : Math.round(base.exp * C().reward.levelScale(c.level));
    const rollGold = task.rollGold != null ? task.rollGold : Math.round(base.gold * C().reward.levelScale(c.level));
    let exp = rollExp * sm, gold = rollGold * sm, ap = base.ap;
    let stoneRate = base.stoneRate, stoneCount = base.stoneCount, rareStoneRate = base.rareStoneRate;
    const pv = QF.systems.classes.activePassive();
    if (pv) {
      if (pv.type === 'exp_all') exp *= (1 + pv.value);
      else if (pv.type === 'small_exp_mult' && rank <= 1) exp *= pv.value;       // 小型 = 青銅/白銀
      if (pv.type === 'daily_gold' && task.類型 === '每日') gold *= (1 + pv.value);
      if (pv.type === 'epic_ap_bonus' && rank >= 4) ap *= (1 + pv.value);        // 史詩以上 = 史詩/神話,百分比加成
      if (pv.type === 'stone_rate_add') stoneRate = Math.min(1, stoneRate + pv.value);
    }
    const pet = QF.systems.pets; // §10 寵物被動
    exp *= (1 + pet.passiveBonus('exp'));
    gold *= (1 + pet.passiveBonus('gold'));
    stoneRate = Math.min(1, stoneRate + pet.passiveBonus('stone'));
    const explore = base.explore * (1 + pet.passiveBonus('explore')); // §10.1 v1.4.0 探索度加成
    const P = QF.systems.progression; // 防具套裝加成
    exp *= (1 + P.armorSetBonus('exp') + QF.systems.forge.affixBonus('exp'));   // 套裝 + 武器詞條(§9.6.2)
    gold *= (1 + P.armorSetBonus('gold') + QF.systems.forge.affixBonus('gold'));
    return {
      exp: Math.floor(exp * ratio), gold: Math.floor(gold * ratio), ap: Math.floor(ap * ratio),
      explore: Math.floor(explore * ratio), stoneRate, stoneCount: Math.floor(stoneCount * ratio),
      rareStoneRate: rareStoneRate * ratio,
    };
  }

  /** 發放獎勵到角色(AP 無上限,§6.1);回傳實際獲得(含擲骰結果)供 UI */
  function applyRewards(rew) {
    const c = char();
    QF.systems.progression.gainExp(rew.exp);
    c.ap += rew.ap;                 // §6.1 儲存無上限
    c.gold += rew.gold;
    c.explorePoints += rew.explore; // §4.1
    if (QF.systems.gacha && QF.systems.gacha.convertExplorePoints) QF.systems.gacha.convertExplorePoints(); // 滿 100 轉券(§9.1)
    let stonesGained = 0;
    if (rew.stoneCount > 0 && utils().roll(rew.stoneRate)) { c.stones += rew.stoneCount; stonesGained = rew.stoneCount; }
    let rareGained = 0;
    if (rew.rareStoneRate > 0 && utils().roll(rew.rareStoneRate)) { c.rareStones += 1; rareGained = 1; }
    // §9.8 材料掉落 + §10.1 v1.4.0 寵物材料掉率加成(mat)
    if (utils().roll(C().craftMatDropRate + QF.systems.pets.passiveBonus('mat'))) {
      const mats = c.inventory.materials || (c.inventory.materials = {}); mats.mat_iron = (mats.mat_iron || 0) + 1;
    }
    return Object.assign({}, rew, { stonesGained, rareGained });
  }

  function bumpDailyCount(c, today) {
    if (c.lastDailyLocalDate !== today) { c.todayCompletedCount = 0; c.lastDailyLocalDate = today; }
    c.todayCompletedCount++;
    if (c.todayCompletedCount > c.stats.maxDayTasks) c.stats.maxDayTasks = c.todayCompletedCount;
  }

  /**
   * 完成任務後的世界進度與計數(§4.2.1)。
   * v1.3.0 前母任務結算只加了 stats.tasksCompleted,以下全部漏算 ——
   * 職業技能線計數、上位職晉升計數、單日完成數(影響教官試煉與隱藏職)、
   * 探索度、冒險者挑戰計數、教官試煉進度、技能/隱藏職解鎖判定。
   * ratio 只作用於「資源類」(探索度);件數類一律計 1,件數打折沒有意義。
   */
  function applyCompletionCounters(t, ratio) {
    const c = char(); const today = utils().todayStr();
    c.stats.tasksCompleted++;
    c.classTaskCounter++;           // §7.5 職業技能線
    if (C().diffRank(t.難度) >= 3 && c.class) c.classBigTaskCount = (c.classBigTaskCount || 0) + 1; // §8.4 上位職晉升(鑽石以上)
    bumpDailyCount(c, today);
    if (QF.systems.progression.onTaskCompleted) QF.systems.progression.onTaskCompleted(t, ratio); // 探索度/挑戰/教官(§2)
    if (QF.systems.classes.checkSkillUnlocks) QF.systems.classes.checkSkillUnlocks(); // 職業技2:30 任務(§7.5)
    QF.systems.progression.checkHiddenClassUnlock(); // 隱藏職入手判定(§8.5)
    if (QF.systems.achievements) QF.systems.achievements.onTaskCompleted(t); // §20 成就
  }

  /**
   * 完成任務 — 核心結算(§4)。
   * 母任務不可直接完成:子任務全完成前按不動;全完成後依 autoSettle 自動結算或解鎖手動結算(§4.2.1)。
   */
  function complete(id) {
    const c = char();
    const t = find(id);
    if (!t || t.狀態 === '封存') return null;
    if (hasChildren(t)) {
      // 已解鎖的母任務:玩家手動按下 → 立刻結算(仍走同一套打折與封頂)
      if (isParentReady(t)) {
        const ready = [];
        const list = settleParent(t.id, null, ready);
        if (list.length) { state().persist(); return Object.assign({}, list[0].rewards, { bonus: list[0].bonus, milestones: list, readyParents: ready }); }
      }
      return null;
    }
    const today = utils().todayStr();
    if (isRecurring(t) && isDoneToday(t)) return null; // 今日已完成

    const rewards = applyRewards(computeRewards(t, 1));

    if (isRecurring(t)) {
      t.lastCompletedDate = today;
      t.完成時間 = new Date().toISOString();
    } else {
      t.狀態 = '完成';
      t.完成時間 = new Date().toISOString();
    }

    applyCompletionCounters(t, 1);
    const readyParents = [];
    const milestones = t.母任務id ? settleMilestoneIfDone(t.母任務id, null, readyParents) : [];
    recomputeStreakOnComplete();

    const bonus = rollBonus(t, rewards);            // §4.7 完成 Bonus
    if (isRecurring(t)) rollLockedReward(t);        // 每日/週期:重擲下次隱藏值
    state().persist();
    events().emit('task:completed', { task: t, rewards, bonus });
    return Object.assign({}, rewards, { bonus, milestones, readyParents });
  }

  /** 母任務是否「子任務全部完成」(§4.2.1) */
  function childrenAllDone(parentId) {
    const kids = char().tasks.filter((x) => x.母任務id === parentId && x.狀態 !== '封存');
    if (!kids.length) return false;
    return kids.every((x) => x.狀態 === '完成' || (isRecurring(x) && x.lastCompletedDate));
  }
  /** 母任務目前可由玩家手動結算(§4.2.1;UI 用)。
   *  除了 parentReady 旗標,這裡再即時確認一次「子任務真的全部完成」——
   *  旗標只在「有子任務被完成」時才會重算,玩家在解鎖後又補掛一個新子任務時不會經過那條路徑,
   *  少了這道檢查就會出現「還有子任務沒做完,🏁 卻還按得下去」。 */
  function isParentReady(t) {
    return !!t && t.狀態 !== '完成' && t.狀態 !== '封存' && !!t.parentReady && childrenAllDone(t.id);
  }

  /**
   * §4.2.1 母任務獎勵封頂:防「神話母任務 + 一個青銅子任務」灌水。
   * 規則只擋「子任務難度 > 母任務難度」而不擋反向,故必須以子任務的實際獎勵總和設上限。
   */
  function capParentRewards(parent, rew) {
    const kids = char().tasks.filter((x) => x.母任務id === parent.id && x.狀態 !== '封存');
    let sumExp = 0;
    kids.forEach((k) => { const r = computeRewards(k, 1); sumExp += r.exp; });
    const cap = Math.floor(sumExp * C().parentRewardCapRatio);
    if (!rew.exp || rew.exp <= cap) return rew;
    const f = cap / rew.exp;                       // 以 EXP 為基準等比縮放所有資源,維持獎勵組成比例
    ['exp', 'gold', 'ap', 'explore', 'stoneCount'].forEach((k) => { rew[k] = Math.floor((rew[k] || 0) * f); });
    rew.rareStoneRate = (rew.rareStoneRate || 0) * f;
    rew.capped = true;
    return rew;
  }

  /** 實際結算一個母任務(§4.2.1);回傳 acc,含多層連鎖。ready 為「本次新解鎖待手動結算」的收集器 */
  function settleParent(parentId, acc, ready) {
    acc = acc || []; ready = ready || [];
    const c = char();
    const parent = c.tasks.find((x) => x.id === parentId);
    if (!parent || parent.狀態 === '完成' || parent.狀態 === '封存') return acc;
    parent.狀態 = '完成';
    parent.完成時間 = new Date().toISOString();
    parent.parentReady = false;
    const rew = applyRewards(capParentRewards(parent, computeRewards(parent, C().milestoneParentRewardRatio)));
    const bonus = rollBonus(parent, rew);
    applyCompletionCounters(parent, C().milestoneParentRewardRatio);
    // 大目標達成:額外一張抽卡券(每個母任務限一次,必須真的做完所有子任務,天然防刷)
    const cid = c.currentContinent || 'c1';
    c.tickets[cid] = (c.tickets[cid] || 0) + C().parentGoalTicket;
    rew.goalTicket = C().parentGoalTicket;
    c.stats.parentGoalsCompleted = (c.stats.parentGoalsCompleted || 0) + 1;
    events().emit('task:completed', { task: parent, rewards: rew, bonus, milestone: true });
    acc.push({ task: parent, rewards: rew, bonus });
    if (parent.母任務id) settleMilestoneIfDone(parent.母任務id, acc, ready); // 多層:往上層層結算
    return acc;
  }

  /** 子步驟全部完成 → 依 autoSettle 自動結算或解鎖手動結算(§4.2.1)
   *  回傳本次(含多層連鎖)結算的 {task, rewards, bonus} 陣列,供 UI 與子任務獎勵併入同一浮窗顯示。
   *  ready:本次由「未解鎖」轉為「可手動結算」的母任務,交給 UI 明講,否則玩家做完最後一個
   *  子任務後畫面毫無變化,會以為大目標壞掉了。 */
  function settleMilestoneIfDone(parentId, acc, ready) {
    acc = acc || []; ready = ready || [];
    const c = char();
    const parent = c.tasks.find((x) => x.id === parentId);
    if (!parent || parent.狀態 === '完成' || parent.狀態 === '封存') return acc; // 封存的母任務不自動結算
    if (!childrenAllDone(parentId)) { if (parent.parentReady) parent.parentReady = false; return acc; }
    if (parent.autoSettle === false) {
      if (!parent.parentReady) {
        parent.parentReady = true;
        ready.push(parent);
        events().emit('task:parentReady', { task: parent });
      }
      return acc; // 解鎖,等玩家按下
    }
    return settleParent(parentId, acc, ready);
  }

  /** 完成任一任務後,若今日尚未計入 → 更新 Streak(§4.4:當天完成至少一項任務即計入,不限任務類型) */
  function recomputeStreakOnComplete() {
    const c = char();
    const today = utils().todayStr();
    if (c.lastStreakDate === today) return;       // 今日已計
    if (c.lastStreakDate && utils().daysBetween(c.lastStreakDate, today) === 1) {
      c.streak = c.streak + 1;                     // 昨天有計入,今天接上
    } else {
      c.streak = 1;                                // 首次計入,或中間有整天沒完成任何任務 → 重新起算
    }
    c.lastStreakDate = today;
    events().emit('streak:changed', { streak: c.streak });
  }

  /**
   * 每日檢查(app 啟動與跨日時呼叫)§4.4:
   * - Streak 斷線判定:lastStreakDate 與今日之間若整天沒完成任何任務(相隔 > 1 天)→ 歸零;
   *   切換時區當次採寬鬆(不斷)。
   * - 跨日重置今日完成計數。
   */
  function dailyCheck() {
    const c = char();
    const today = utils().todayStr();
    const off = utils().tzOffset();
    const tzChanged = c.lastDailyTzOffset != null && c.lastDailyTzOffset !== off;

    if (c.lastStreakDate && c.lastStreakDate !== today && !tzChanged) {
      if (utils().daysBetween(c.lastStreakDate, today) > 1 && c.streak !== 0) {
        c.streak = 0; events().emit('streak:changed', { streak: 0 });
      }
    }

    if (c.lastDailyLocalDate !== today) c.todayCompletedCount = 0;
    c.lastDailyLocalDate = today;
    c.lastDailyCheck = new Date().toISOString();
    c.lastDailyTzOffset = off;
    state().persist();
  }

  /** 查詢:篩選 類型/標籤/狀態(§4) */
  function query(filter = {}) {
    return char().tasks.filter((t) => {
      if (filter.狀態 && filter.狀態 !== '全部' && t.狀態 !== filter.狀態) return false;
      if (filter.類型 && filter.類型 !== '全部' && t.類型 !== filter.類型) return false;
      if (filter.標籤 && filter.標籤 !== '全部' && !(t.標籤 || []).includes(filter.標籤)) return false;
      return true;
    });
  }

  /** 今日應完成的每日任務清單 */
  function todayDailies() { return requiredDailies(utils().todayStr()); }

  /** 主頁「今日任務」:每日(今日應做)+ 週期(到期)+ 有日期的一次性(到期/逾期)+ 今日完成者
   *  + **已解鎖待結算的母任務**(§14.2:那天最該被看見的就是它)。 */
  function todayList() {
    const today = utils().todayStr();
    const wd = utils().weekdayOf(today);
    return char().tasks.filter((t) => {
      if (t.狀態 === '封存') return false;
      if (isParentReady(t)) return true;
      if (t.類型 === '每日') return withinDeadline(t, today)
        && ((t.weekdays || []).length === 0 || t.weekdays.includes(wd));
      if (t.類型 === '週期') return withinDeadline(t, today) && (isDue(t) || t.lastCompletedDate === today);
      if (t.狀態 === '完成') return t.完成時間 && t.完成時間.slice(0, 10) === today;
      return !!t.截止日 && t.截止日 <= today;
    });
  }

  // ---------- §14.2 主頁「進行中的大目標」 ----------
  const isDone = (t) => (isRecurring(t) ? !!t.lastCompletedDate : t.狀態 === '完成');
  /** 某任務底下的所有葉節點(真正要做的事);自己沒有子任務時就是自己 */
  function leavesOf(id, seen) {
    seen = seen || new Set(); if (seen.has(id)) return [];
    seen.add(id);
    const kids = char().tasks.filter((x) => x.母任務id === id && x.狀態 !== '封存');
    if (!kids.length) { const self = find(id); return self ? [self] : []; }
    return kids.reduce((acc, k) => acc.concat(leavesOf(k.id, seen)), []);
  }
  /** 下一步:最近一個未完成的葉子(有截止日的優先、其次建立順序)*/
  function nextStepOf(t) {
    const pend = leavesOf(t.id).filter((x) => !isDone(x));
    if (!pend.length) return null;
    return pend.slice().sort((a, b) => {
      const da = a.截止日 || '9999-12-31', db = b.截止日 || '9999-12-31';
      return da === db ? String(a.建立時間).localeCompare(String(b.建立時間)) : da.localeCompare(db);
    })[0];
  }
  /** 進行中的大目標(根母任務);done/total 以葉節點計,多層巢狀才不會失真 */
  function goalList() {
    const c = char();
    const byId = Object.fromEntries(c.tasks.map((t) => [t.id, t]));
    return c.tasks.filter((t) => {
      if (t.狀態 === '封存' || t.狀態 === '完成') return false;
      if (t.母任務id && byId[t.母任務id] && byId[t.母任務id].狀態 !== '封存') return false; // 只取根
      return hasChildren(t);
    }).map((t) => {
      const leaves = leavesOf(t.id);
      const done = leaves.filter(isDone).length;
      const next = nextStepOf(t);
      return {
        task: t, done, total: leaves.length,
        ready: isParentReady(t),
        overdue: leaves.some((x) => isOverdue(x)),
        next,
      };
    }).sort((a, b) => (b.ready - a.ready) || (b.done / (b.total || 1) - a.done / (a.total || 1)));
  }

  /** 所有使用中的標籤(篩選器用) */
  function allTags() {
    const s = new Set();
    char().tasks.forEach((t) => (t.標籤 || []).forEach((x) => s.add(x)));
    return [...s];
  }

  return {
    create, update, archive, unarchive, remove, complete, dailyCheck, query, todayDailies,
    exactDuplicate, sameNameActive, taskParentName, hasChildren, relationViolation,
    todayList, allTags, isOverdue, isDoneToday, isRecurring, isDue,
    childrenAllDone, isParentReady, goalList, nextStepOf,
    TYPES, DIFFS,
  };
})();
