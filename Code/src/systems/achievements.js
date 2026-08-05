/**
 * systems/achievements — 成就系統(§20)
 *
 * §20.1:條件判定抽成共用引擎,教官試煉(§7.3)也走同一套 —— 成就本質上就是教官試煉的泛化版,
 * 分開寫兩套會多花一倍工又保證不了行為一致。
 * §20.2:狀態型條件可回溯(直接讀 stats/codex),時序型自上線日起算,UI 明講。
 */
QF.systems.achievements = (() => {
  const C = () => QF.data.CONFIG;
  const U = () => QF.core.utils;
  const char = () => QF.core.state.char();
  const LIST = () => QF.data.ACHIEVEMENTS || [];

  function byId(id) { return LIST().find((a) => a.id === id) || null; }
  function store() { const c = char(); return c.achievements || (c.achievements = {}); }
  function stateOf(id) { const s = store(); return s[id] || (s[id] = { done: false, at: null, progress: {} }); }
  function isDone(id) { return !!(store()[id] || {}).done; }
  /** 徽章 id 一律 `ach:{成就id}`,名稱直接取成就名稱(不需要另一份徽章資料表) */
  function badgeId(a) { return 'ach:' + a.id; }

  // ---------- 時序型:由事件推進 ----------
  /**
   * 事件推進(任務完成)。與教官試煉共用的六種型別在此實作;
   * prog 物件的欄位沿用教官試煉既有形狀,才能兩邊互通。
   */
  function tickTask(cond, prog, task) {
    const c = char(); const today = U().todayStr();
    switch (cond.type) {
      case 'consecutive_days': {
        if (prog.date !== today) {
          const prevOk = prog.date && U().daysBetween(prog.date, today) === 1 && (prog.todayCount || 0) >= cond.tasksPerDay;
          if (!prevOk) prog.days = 0;
          prog.date = today; prog.todayCount = 0;
        }
        prog.todayCount = (prog.todayCount || 0) + 1;
        if (prog.todayCount === cond.tasksPerDay) prog.days = (prog.days || 0) + 1;
        return (prog.days || 0) >= cond.days;
      }
      case 'tasks_in_days': {
        if (C().diffRank(task.難度) >= C().diffRank(cond.minDifficulty)) {
          prog.dates = (prog.dates || []); prog.dates.push(today);
          prog.dates = prog.dates.filter((d) => U().daysBetween(d, today) < cond.days);
        }
        return (prog.dates || []).length >= cond.count;
      }
      case 'complete_difficulty':
        if (task.難度 === cond.difficulty) prog.count = (prog.count || 0) + 1;
        return (prog.count || 0) >= cond.count;
      case 'tag_count':
        if ((task.標籤 || []).includes(cond.tag)) prog.count = (prog.count || 0) + 1;
        return (prog.count || 0) >= cond.count;
      case 'single_day_tasks': {
        if (prog.date !== today) { prog.date = today; prog.count = 0; }
        prog.count = (prog.count || 0) + 1;
        return (prog.count || 0) >= cond.count;
      }
      case 'streak': return c.streak >= cond.value;
      case 'time_of_day': {
        const h = new Date().getHours();
        return h >= cond.from && h < cond.to;
      }
      default: return false;
    }
  }

  // ---------- 狀態型:可隨時求值(→ 可回溯) ----------
  function codexPct() {
    const s = QF.core.state.save; if (!s) return 0;
    const pools = QF.data.GACHA_POOLS || {};
    let total = 0;
    Object.keys(pools).forEach((k) => (pools[k] || []).forEach((it) => { if (it.類型 === '武器' || it.類型 === '寵物') total++; }));
    total += (QF.data.ARMOR || []).length;
    if (!total) return 0;
    const got = (s.codex.weapons || []).length + (s.codex.pets || []).length + ((s.codex.armor || []).length);
    return Math.min(1, got / total);
  }
  function statValue(stat) {
    const c = char();
    if (stat === 'level') return c.level;
    if (stat === 'streak') return c.streak || 0;
    if (stat === 'towerFloor') return Math.max(c.tower.clearedFloors || 0, (c.tower.finalCleared ? C().tower.floors : 0));
    return (c.stats || {})[stat] || 0;
  }
  /** 回傳 { cur, target };target 為 0 表示布林型條件 */
  function measure(a) {
    const cond = a.條件; const c = char(); const prog = stateOf(a.id).progress;
    switch (cond.type) {
      case 'stat_gte': return { cur: statValue(cond.stat), target: cond.value };
      case 'codex_pct': return { cur: Math.round(codexPct() * 100), target: Math.round(cond.value * 100), unit: '%' };
      case 'challenge_passed': return { cur: Object.keys(c.continents).filter((k) => c.continents[k].challenge && c.continents[k].challenge.passed).length, target: cond.count };
      case 'instructor_done': return { cur: Object.keys(c.continents).filter((k) => c.continents[k].instructorDone).length, target: cond.count };
      case 'own_rarity': return { cur: (c.inventory.weapons || []).some((w) => { const it = QF.systems.forge.itemRef(w.ref); return it && it.稀有度 === cond.rarity; }) ? 1 : 0, target: 1 };
      case 'own_pet': return { cur: (c.inventory.pets || []).length ? 1 : 0, target: 1 };
      case 'armor_set_full': return { cur: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].some((k) => QF.systems.forge.armorSetOwnedFull(k)) ? 1 : 0, target: 1 };
      case 'class_state': return { cur: (cond.kind === 'upgraded' ? !!c.upgradeClass : !!c.class) ? 1 : 0, target: 1 };
      case 'hidden_class': return { cur: (c.hiddenClassesUnlocked || []).length ? 1 : 0, target: 1 };
      case 'weapon_state': return {
        cur: (c.inventory.weapons || []).some((w) => cond.kind === 'enhance_max'
          ? (w.level || 0) >= QF.systems.forge.enhanceCap(w)
          : (w.breakthrough || 0) >= C().forge.breakthroughMax) ? 1 : 0, target: 1 };
      // 時序型:以累積進度回報
      case 'tasks_in_days': return { cur: (prog.dates || []).length, target: cond.count };
      case 'consecutive_days': return { cur: prog.days || 0, target: cond.days };
      case 'complete_difficulty':
      case 'tag_count':
      case 'single_day_tasks': return { cur: prog.count || 0, target: cond.count };
      case 'battle_event':
      case 'time_of_day': return { cur: 0, target: 1 };
      default: return { cur: 0, target: 1 };
    }
  }
  function stateDone(a) {
    const m = measure(a);
    const t = a.條件.type;
    const stateful = ['stat_gte', 'codex_pct', 'challenge_passed', 'instructor_done', 'own_rarity',
      'own_pet', 'armor_set_full', 'class_state', 'hidden_class', 'weapon_state'];
    return stateful.includes(t) && m.cur >= m.target;
  }

  // ---------- 發放 ----------
  function grant(a) {
    const c = char(); const s = QF.core.state.save;
    const st = stateOf(a.id);
    if (st.done) return null;
    st.done = true; st.at = new Date().toISOString();
    const rew = a.獎勵 || {};
    if (rew.badge) {
      const bid = badgeId(a);
      if (!s.codex.badges.includes(bid)) s.codex.badges.push(bid);
      markCodex(bid, st.at);
    }
    if (rew.title) {
      const tid = 'ach:' + a.id;
      if (!s.codex.titles.includes(tid)) s.codex.titles.push(tid);
      markCodex(tid, st.at);
    }
    if (rew.tickets) { const cid = c.currentContinent || 'c1'; c.tickets[cid] = (c.tickets[cid] || 0) + rew.tickets; }
    QF.core.events.emit('achievement:done', { achievement: a });
    return a;
  }
  /** §13.2 codexMeta:記錄取得時間,供 §14.4 詳情彈窗顯示 */
  function markCodex(id, at) {
    const s = QF.core.state.save;
    const meta = s.codexMeta || (s.codexMeta = {});
    if (!meta[id]) meta[id] = { at: at || new Date().toISOString() };
  }

  /** 前置未達成的系列成就不提前判定(UI 只顯示當前階,§20.5) */
  function blocked(a) { return !!(a.前置 && !isDone(a.前置)); }

  // ---------- 對外 hook ----------
  /** 任務完成後(tasks.applyCompletionCounters 呼叫) */
  function onTaskCompleted(task) {
    const got = [];
    LIST().forEach((a) => {
      if (isDone(a.id) || blocked(a)) return;
      const st = stateOf(a.id);
      let done = false;
      try { done = tickTask(a.條件, st.progress, task) || stateDone(a); } catch (e) { console.error('成就判定失敗:' + a.id, e); }
      if (done) { const g = grant(a); if (g) got.push(g); }
    });
    return got;
  }
  /** 任何狀態變動後的通用重掃(升級、抽卡、鍛造、Boss…);也負責老存檔的回溯補領 */
  function refresh() {
    const got = [];
    LIST().forEach((a) => {
      if (isDone(a.id) || blocked(a)) return;
      let done = false;
      try { done = stateDone(a); } catch (e) { console.error('成就判定失敗:' + a.id, e); }
      if (done) { const g = grant(a); if (g) got.push(g); }
    });
    return got;
  }
  /** 戰鬥事件(combat 呼叫):kind = single_hit_pct / first_try_win / def_zero */
  function onBattleEvent(kind, value) {
    const got = [];
    LIST().forEach((a) => {
      const cond = a.條件;
      if (cond.type !== 'battle_event' || cond.kind !== kind || isDone(a.id) || blocked(a)) return;
      if (cond.value != null && !(value >= cond.value)) return;
      const g = grant(a); if (g) got.push(g);
    });
    return got;
  }

  // ---------- 查詢(UI)----------
  /** 系列成就只顯示「當前階」:前置已達成、且自己未達成的那一階(§20.5) */
  function visibleList() {
    const shown = LIST().filter((a) => isDone(a.id) || !blocked(a));
    // 同系列若有多個可見且未完成,只留最前面那一階
    const seen = {};
    return shown.filter((a) => {
      if (!a.系列 || isDone(a.id)) return true;
      if (seen[a.系列]) return false;
      seen[a.系列] = true; return true;
    });
  }
  function progressOf(a) {
    if (isDone(a.id)) return { cur: 1, target: 1, pct: 1, done: true };
    const m = measure(a);
    const pct = m.target ? Math.min(1, m.cur / m.target) : 0;
    return { cur: m.cur, target: m.target, unit: m.unit || '', pct, done: false };
  }
  function summary() {
    const list = visibleList();
    return { done: list.filter((a) => isDone(a.id)).length, total: list.length };
  }
  function categories() {
    const out = [];
    LIST().forEach((a) => { if (!out.includes(a.類別)) out.push(a.類別); });
    return out;
  }
  /** 時序型條件無法回溯,UI 需標明起算日 */
  function isRetroactive(a) {
    return ['stat_gte', 'codex_pct', 'challenge_passed', 'instructor_done', 'own_rarity',
      'own_pet', 'armor_set_full', 'class_state', 'hidden_class', 'weapon_state'].includes(a.條件.type);
  }

  return { byId, isDone, stateOf, badgeId, grant, markCodex,
           onTaskCompleted, onBattleEvent, refresh,
           visibleList, progressOf, summary, categories, isRetroactive, codexPct };
})();
