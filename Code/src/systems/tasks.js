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

  const TYPES = ['一次性', '每日', '週期', '里程碑'];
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
   *  先前完全未套用,導致過期的每日任務永遠出現、且卡住 Streak 判定。 */
  function withinDeadline(t, dateStr) { return !t.截止日 || dateStr <= t.截止日; }

  /** 某日「應完成的每日任務」(weekday 命中;空 weekdays = 每天)§4.4 */
  function requiredDailies(dateStr) {
    const wd = utils().weekdayOf(dateStr);
    return char().tasks.filter((t) =>
      t.類型 === '每日' && t.狀態 !== '封存' && withinDeadline(t, dateStr) &&
      ((t.weekdays || []).length === 0 || t.weekdays.includes(wd)));
  }
  function dayHasRequirement(dateStr) { return requiredDailies(dateStr).length > 0; }

  /** 建立任務(§4.3 欄位) */
  function create(fields) {
    const t = {
      id: utils().uuid(),
      名稱: String(fields.名稱 || '').trim(),
      描述: fields.描述 || '',
      類型: TYPES.includes(fields.類型) ? fields.類型 : '一次性',
      難度: DIFFS.includes(fields.難度) ? fields.難度 : DIFFS[1],
      截止日: fields.截止日 || null,
      標籤: Array.isArray(fields.標籤) ? fields.標籤 : [],
      母任務id: fields.母任務id || null,
      intervalDays: fields.intervalDays || null,
      weekdays: Array.isArray(fields.weekdays) ? fields.weekdays : [],
      lastCompletedDate: null,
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
    const allow = ['名稱', '描述', '類型', '難度', '截止日', '標籤', '母任務id', 'intervalDays', 'weekdays'];
    for (const k of allow) if (k in fields) t[k] = fields[k];
    if (!TYPES.includes(t.類型)) t.類型 = '一次性';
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
      if (pv.type === 'epic_ap_bonus' && rank >= 4) ap += pv.value;              // 史詩以上 = 史詩/神話
      if (pv.type === 'stone_rate_add') stoneRate = Math.min(1, stoneRate + pv.value);
    }
    const pet = QF.systems.pets; // §10 寵物被動
    exp *= (1 + pet.passiveBonus('exp'));
    gold *= (1 + pet.passiveBonus('gold'));
    stoneRate = Math.min(1, stoneRate + pet.passiveBonus('stone'));
    const P = QF.systems.progression; // 防具套裝加成
    exp *= (1 + P.armorSetBonus('exp'));
    gold *= (1 + P.armorSetBonus('gold'));
    return {
      exp: Math.floor(exp * ratio), gold: Math.floor(gold * ratio), ap: Math.floor(ap * ratio),
      explore: Math.floor(base.explore * ratio), stoneRate, stoneCount: Math.floor(stoneCount * ratio),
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
    if (utils().roll(C().craftMatDropRate)) { const mats = c.inventory.materials || (c.inventory.materials = {}); mats.mat_iron = (mats.mat_iron || 0) + 1; } // §9.8 材料掉落
    return Object.assign({}, rew, { stonesGained, rareGained });
  }

  function bumpDailyCount(c, today) {
    if (c.lastDailyLocalDate !== today) { c.todayCompletedCount = 0; c.lastDailyLocalDate = today; }
    c.todayCompletedCount++;
    if (c.todayCompletedCount > c.stats.maxDayTasks) c.stats.maxDayTasks = c.todayCompletedCount;
  }

  /**
   * 完成任務 — 核心結算(§4)。
   * 母任務(里程碑或任何有子任務者)不可手動完成 → 由子任務全部完成後自動結算(§4.2)。
   */
  function complete(id) {
    const c = char();
    const t = find(id);
    if (!t || t.狀態 === '封存' || t.類型 === '里程碑') return null;
    if (hasChildren(t)) return null; // 母任務不可手動完成;需子任務全完成後自動結算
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

    c.stats.tasksCompleted++;
    c.classTaskCounter++;           // §7.5 職業技能線
    if (C().diffRank(t.難度) >= 3 && c.class) c.classBigTaskCount = (c.classBigTaskCount || 0) + 1; // §8.4 上位職晉升(鑽石以上)
    bumpDailyCount(c, today);

    if (t.母任務id) settleMilestoneIfDone(t.母任務id);
    recomputeStreakOnComplete();
    if (QF.systems.progression.onTaskCompleted) QF.systems.progression.onTaskCompleted(t); // 探索度/挑戰/教官(§2)
    if (QF.systems.classes.checkSkillUnlocks) QF.systems.classes.checkSkillUnlocks(); // 職業技2:30 任務(§7.5)
    QF.systems.progression.checkHiddenClassUnlock(); // 隱藏職入手判定(§8.5)

    const bonus = rollBonus(t, rewards);            // §4.7 完成 Bonus
    if (isRecurring(t)) rollLockedReward(t);        // 每日/週期:重擲下次隱藏值
    state().persist();
    events().emit('task:completed', { task: t, rewards, bonus });
    return Object.assign({}, rewards, { bonus });
  }

  /** 子步驟全部完成 → 母任務結算(獎勵 ×0.5 向下取整)§4.2 */
  function settleMilestoneIfDone(parentId) {
    const c = char();
    const parent = c.tasks.find((x) => x.id === parentId);
    if (!parent || parent.狀態 === '完成' || parent.狀態 === '封存') return; // 封存的母任務不自動結算
    const children = c.tasks.filter((x) => x.母任務id === parentId && x.狀態 !== '封存');
    if (children.length === 0) return;
    const allDone = children.every((x) => x.狀態 === '完成' || (isRecurring(x) && x.lastCompletedDate));
    if (!allDone) return;
    parent.狀態 = '完成';
    parent.完成時間 = new Date().toISOString();
    const rew = applyRewards(computeRewards(parent, C().milestoneParentRewardRatio));
    c.stats.tasksCompleted++;
    events().emit('task:completed', { task: parent, rewards: rew, milestone: true });
    if (parent.母任務id) settleMilestoneIfDone(parent.母任務id); // 多層:往上層層結算
  }

  /** 完成每日任務後,若今日應完成者全數達成 → 更新 Streak(§4.4) */
  function recomputeStreakOnComplete() {
    const c = char();
    const today = utils().todayStr();
    const req = requiredDailies(today);
    if (req.length === 0) return;                 // 當日無應完成 → 凍結
    if (!req.every((t) => t.lastCompletedDate === today)) return;
    if (c.lastStreakDate === today) return;       // 今日已計
    if (!c.lastStreakDate) {
      c.streak = 1;
    } else {
      let broken = false;
      let d = utils().addDays(c.lastStreakDate, 1);
      while (utils().daysBetween(d, today) > 0) {  // d 嚴格小於 today
        if (dayHasRequirement(d)) { broken = true; break; }
        d = utils().addDays(d, 1);
      }
      c.streak = broken ? 1 : c.streak + 1;
    }
    c.lastStreakDate = today;
    events().emit('streak:changed', { streak: c.streak });
  }

  /**
   * 每日檢查(app 啟動與跨日時呼叫)§4.4:
   * - Streak 斷線判定:lastStreakDate 與今日之間若有「應完成卻整天錯過」→ 歸零;
   *   當日無應完成則凍結;切換時區當次採寬鬆(不斷)。
   * - 跨日重置今日完成計數。
   */
  function dailyCheck() {
    const c = char();
    const today = utils().todayStr();
    const off = utils().tzOffset();
    const tzChanged = c.lastDailyTzOffset != null && c.lastDailyTzOffset !== off;

    if (c.lastStreakDate && c.lastStreakDate !== today && !tzChanged) {
      let broken = false;
      let d = utils().addDays(c.lastStreakDate, 1);
      while (utils().daysBetween(d, today) > 0) {
        if (dayHasRequirement(d)) { broken = true; break; }
        d = utils().addDays(d, 1);
      }
      if (broken && c.streak !== 0) { c.streak = 0; events().emit('streak:changed', { streak: 0 }); }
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

  /** 今日應完成的每日任務清單(Streak 判定共用) */
  function todayDailies() { return requiredDailies(utils().todayStr()); }

  /** 主頁「今日任務」:每日(今日應做)+ 週期(到期)+ 有日期的一次性(到期/逾期)+ 今日完成者 */
  function todayList() {
    const today = utils().todayStr();
    const wd = utils().weekdayOf(today);
    return char().tasks.filter((t) => {
      if (t.狀態 === '封存') return false;
      if (t.類型 === '里程碑') return false;
      if (t.類型 === '每日') return withinDeadline(t, today)
        && ((t.weekdays || []).length === 0 || t.weekdays.includes(wd));
      if (t.類型 === '週期') return withinDeadline(t, today) && (isDue(t) || t.lastCompletedDate === today);
      if (t.狀態 === '完成') return t.完成時間 && t.完成時間.slice(0, 10) === today;
      return !!t.截止日 && t.截止日 <= today;
    });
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
    TYPES, DIFFS,
  };
})();
