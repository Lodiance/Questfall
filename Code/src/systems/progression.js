/**
 * systems/progression — 成長與世界進度(§2、§3)
 * EXP/等級/稱號、總攻擊力、大陸探索度與里程碑、冒險者挑戰、教官試煉、Boss 後處理。
 */
QF.systems.progression = (() => {
  const C = () => QF.data.CONFIG;
  const U = () => QF.core.utils;
  const char = () => QF.core.state.char();
  const CONTS = () => QF.data.CONTINENTS || [];
  const cont = (id) => CONTS().find((x) => x.id === id);

  /** 加 EXP,溢出自動連續升級(§3.1);emit level:up */
  function gainExp(amount) {
    if (!amount || amount <= 0) return;
    const c = char(); const from = c.level;
    c.exp += amount;
    while (c.exp >= C().expToNext(c.level)) { c.exp -= C().expToNext(c.level); c.level++; }
    if (QF.systems.pets) QF.systems.pets.gainExp(amount); // §10 寵物 EXP ×0.65
    if (c.level > from) QF.core.events.emit('level:up', { from, to: c.level });
    if (c.level > from && QF.systems.achievements) QF.systems.achievements.refresh(); // §20
  }

  function titleForLevel(level) {
    const titles = C().titles; let name = titles[0][1];
    for (const [min, n] of titles) if (level >= min) name = n;
    return name;
  }
  function currentTitle() { return titleForLevel(char().level); }

  /** 總攻擊力 = baseATK(level) + 裝備武器 ATK(P3 再加寵物被動)§3.3 */
  function totalATK() {
    const c = char();
    let atk = C().baseATK(c.level);
    const w = QF.systems.forge.equippedInstance();
    if (w) atk += QF.systems.forge.weaponATK(w);
    atk += QF.systems.forge.armorATKTotal(); // 防具 ATK
    // 套裝 + 武器詞條(§9.6.2)+ 寵物被動(§10.1 v1.4.0 新增 atk_pct)的總攻擊加成
    atk = Math.round(atk * (1 + armorSetBonus('atk_pct') + QF.systems.forge.affixBonus('atk_pct') + QF.systems.pets.passiveBonus('atk_pct')));
    return atk;
  }

  /** 目前裝備中、三件同大陸的套裝 id(否則 null)*/
  function activeArmorSetId() {
    const c = char(); const a = c.armor || {}; const F = QF.systems.forge;
    const parts = ['head', 'chest', 'feet'].map((sl) => { const inst = a[sl] ? F.findArmor(a[sl]) : null; return inst ? F.itemRef(inst.ref) : null; });
    if (parts.some((p) => !p)) return null;
    const cid = parts[0].所屬大陸;
    return parts.every((p) => p.所屬大陸 === cid) ? cid : null;
  }
  /** 目前生效的套裝加成(依 type;未突破用 t1、已突破用 t2)*/
  function armorSetBonus(type) {
    const cid = activeArmorSetId(); if (!cid) return 0;
    const set = C().armorSets[cid]; if (!set) return 0;
    const eff = (char().armorSetBreakthrough || {})[cid] ? set.t2 : set.t1;
    return (eff && eff.type === type) ? eff.value : 0;
  }

  /** 初始化大陸狀態欄位 */
  function ensureContinent(id) {
    const c = char();
    if (!c.continents[id]) c.continents[id] = { explore: 0, instructorDone: false, instructorTrialProgress: {}, challenge: { active: false, startAt: null, deadline: null, done: 0, doneMidPlus: 0 }, bossDefeated: false };
    return c.continents[id];
  }

  function isUnlocked(id) {
    const ct = cont(id); if (!ct) return false;
    return char().level >= ct.解鎖等級;
  }

  /** 加探索度(僅駐紮大陸);跨越 30/60/90 emit explore:milestone(§2.2) */
  function addExplore(amount) {
    const c = char(); const id = c.currentContinent;
    if (!id || id === 'tower' || amount <= 0) return;
    const st = ensureContinent(id); const before = st.explore;
    st.explore = Math.min(100, st.explore + amount);
    const M = C().exploreMilestones;
    [['instructor', M.instructor], ['challenge', M.challenge], ['boss', M.boss]].forEach(([k, thr]) => {
      if (before < thr && st.explore >= thr) QF.core.events.emit('explore:milestone', { continent: id, milestone: k });
    });
  }

  /** 切換駐紮大陸 / 攻略塔(僅限已解鎖)§2.1、§2.4 */
  function setContinent(id) {
    if (id === 'tower') {
      if (!char().tower.unlocked) return { ok: false, msg: '攻略塔尚未解鎖' };
      if (!char().tower.floor) char().tower.floor = 1;
    } else {
      if (!isUnlocked(id)) return { ok: false, msg: '尚未解鎖' };
      ensureContinent(id);
    }
    char().currentContinent = id;
    QF.core.state.persist(); QF.core.events.emit('continent:changed', { id });
    return { ok: true };
  }

  /** 冒險者挑戰:開始計時(§2.3) */
  function startChallenge(id) {
    const st = ensureContinent(id); const ct = cont(id);
    const today = U().todayStr();
    st.challenge = { active: true, startAt: today, deadline: U().addDays(today, ct.挑戰.天數), done: 0, doneMidPlus: 0 };
    QF.core.state.persist(); QF.core.events.emit('challenge:changed', { id });
  }

  /** 檢查挑戰進度/結算(§2.3) */
  function checkChallenge(id) {
    const c = char(); const st = c.continents[id]; if (!st || !st.challenge || !st.challenge.active) return;
    const ct = cont(id); const ch = st.challenge; const today = U().todayStr();
    if (today > ch.deadline) { ch.active = false; QF.core.events.emit('challenge:changed', { id, result: 'fail' }); return; }
    if (ch.done >= ct.挑戰.任務數 && ch.doneMidPlus >= ct.挑戰.中型以上) {
      ch.active = false; ch.passed = true;
      c.gold += C().challengeReward.gold;
      c.tickets[id] = (c.tickets[id] || 0) + C().gacha.ticketRewards.challenge;
      const s = QF.core.state.save; if (!s.codex.badges.includes(id)) s.codex.badges.push(id);
      if (QF.systems.achievements) QF.systems.achievements.refresh(); // §20
      QF.core.events.emit('challenge:changed', { id, result: 'pass' });
    }
  }

  /** 教官試煉進度(§7.3);全 6 型別。計數自駐紮/開始起算,無懲罰可重試 */
  function updateInstructorTrial(id, task) {
    const ins = (QF.data.INSTRUCTORS || []).find((x) => x.大陸 === id);
    const c = char(); const st = c.continents[id];
    if (!ins || !st || st.instructorDone) return;
    const tr = ins.trial; const prog = st.instructorTrialProgress || (st.instructorTrialProgress = {});
    const today = U().todayStr();
    let done = false;
    switch (tr.type) {
      case 'consecutive_days': {
        if (prog.date !== today) {
          const prevOk = prog.date && U().daysBetween(prog.date, today) === 1 && (prog.todayCount || 0) >= tr.tasksPerDay;
          if (!prevOk) prog.days = 0;
          prog.date = today; prog.todayCount = 0;
        }
        prog.todayCount = (prog.todayCount || 0) + 1;
        if (prog.todayCount === tr.tasksPerDay) prog.days = (prog.days || 0) + 1;
        if ((prog.days || 0) >= tr.days) done = true;
        break;
      }
      case 'tasks_in_days': { // N 天內完成 count 個 minDifficulty 以上任務
        if (C().diffRank(task.難度) >= C().diffRank(tr.minDifficulty)) {
          prog.dates = (prog.dates || []); prog.dates.push(today);
          prog.dates = prog.dates.filter((d) => U().daysBetween(d, today) < tr.days);
          if (prog.dates.length >= tr.count) done = true;
        }
        break;
      }
      case 'complete_difficulty': { if (task.難度 === tr.difficulty) { prog.count = (prog.count || 0) + 1; if (prog.count >= tr.count) done = true; } break; }
      case 'tag_count': { if ((task.標籤 || []).includes(tr.tag)) { prog.count = (prog.count || 0) + 1; if (prog.count >= tr.count) done = true; } break; }
      case 'single_day_tasks': { if (prog.date !== today) { prog.date = today; prog.count = 0; } prog.count = (prog.count || 0) + 1; if (prog.count >= tr.count) done = true; break; }
      case 'streak': { if (c.streak >= tr.value) done = true; break; }
      default: break;
    }
    if (done) grantInstructor(id, ins);
  }
  function grantInstructor(id, ins) {
    const c = char(); const st = c.continents[id];
    st.instructorDone = true;
    if (!c.skillsOwned.instructor.includes(ins.skillId)) c.skillsOwned.instructor.push(ins.skillId);
    if (QF.systems.achievements) QF.systems.achievements.refresh(); // §20
    QF.core.events.emit('instructor:done', { continent: id, skillId: ins.skillId });
  }
  /** 相容舊介面 */
  function checkInstructorTrial() { /* 由 onTaskCompleted 觸發 */ }

  /** 任務完成後的世界進度 hook(tasks 完成/母任務結算皆呼叫)§2、§4.2.1
   *  ratio:母任務結算的打折比例(只作用於探索度這類「資源」;挑戰/試煉的件數一律計 1)。 */
  function onTaskCompleted(task, ratio) {
    const c = char(); const id = c.currentContinent;
    if (!id) return;
    const base = (C().diffOf(task.難度).exploreGain || 0) * (ratio == null ? 1 : ratio);
    if (id === 'tower') { // §2.4 塔層探索度
      if (c.tower.unlocked) c.tower.floorExplore = Math.min(100, (c.tower.floorExplore || 0) + base);
      return;
    }
    ensureContinent(id);
    const coeff = (cont(id) || {}).難度係數 || 1;
    addExplore(base / coeff);
    const st = c.continents[id];
    if (st.challenge && st.challenge.active) {
      st.challenge.done++;
      if (C().diffRank(task.難度) >= 2) st.challenge.doneMidPlus++; // 中型以上 = 黃金以上
      checkChallenge(id);
    }
    updateInstructorTrial(id, task);
  }

  /** Boss 擊破後處理(§2.4、§6.6) */
  function onBossDefeated(bossRef) {
    const c = char();
    if (bossRef.kind === 'continent') {
      const boss = (QF.data.BOSSES || []).find((b) => b.id === bossRef.id); if (!boss) return;
      const id = boss.大陸; ensureContinent(id);
      c.continents[id].bossDefeated = true;
      c.stats.bossesKilled++;
      const s = QF.core.state.save; if (!s.codex.titles.includes('conquer:' + id)) s.codex.titles.push('conquer:' + id);
      const all = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].every((x) => c.continents[x] && c.continents[x].bossDefeated);
      if (all && !c.tower.unlocked) { c.tower.unlocked = true; c.tower.floor = c.tower.floor || 1; QF.core.events.emit('tower:unlocked'); }
      if (c.class) { c.classBossKilled = true; if (QF.systems.classes.checkSkillUnlocks) QF.systems.classes.checkSkillUnlocks(); } // 職業技3(§7.5)
      if (QF.systems.achievements) QF.systems.achievements.refresh(); // §20
      QF.core.events.emit('boss:defeated', { continent: id });
    }
  }

  /* ----- §6.6.2 大陸關主重複挑戰(v1.3.3)-----
   * 規則:首殺後可重複挑戰,不限次數也不遞減獎勵(AP 本身即節流);
   * 但只有「進度前緣」的那一個大陸開放 —— 一旦更後面的大陸關主被首次擊破,
   * 或任一塔層主被首次通關,先前所有大陸即關閉重複挑戰。 */

  /** 大陸在 CONTINENTS 中的序位(0..5);未知大陸回 0 */
  function continentRank(cid) { return Math.max(0, CONTS().findIndex((x) => x.id === cid)); }

  /** 目前唯一可重複挑戰的大陸 id;無(或已踏入攻略塔)回 null */
  function frontierContinent() {
    const c = char();
    if ((c.tower && c.tower.clearedFloors) > 0) return null; // 進塔後大陸全數關閉
    let last = null;
    CONTS().forEach((ct) => { const st = c.continents[ct.id]; if (st && st.bossDefeated) last = ct.id; });
    return last;
  }
  function canRepeatBoss(cid) { return !!cid && frontierContinent() === cid; }

  /** 重複挑戰不可用的原因(給 UI 顯示;可挑戰時回 null) */
  function repeatBlockedReason(cid) {
    const c = char();
    const st = c.continents[cid];
    if (!st || !st.bossDefeated) return null;              // 還沒首殺,不是重複挑戰的情境
    if (canRepeatBoss(cid)) return null;
    if ((c.tower && c.tower.clearedFloors) > 0) return '已踏入攻略塔,大陸關主不再開放重複挑戰';
    return '已推進到更後面的大陸,此關主不再開放重複挑戰';
  }

  /** 隱藏職業入手判定(§8.5;一律 c4 後才觸發,技能線 v1 佔位) */
  function checkHiddenClassUnlock() {
    const c = char();
    if (!(c.continents.c4 && c.continents.c4.bossDefeated)) return; // c4 後
    (QF.data.HIDDEN_CLASSES || []).forEach((h) => {
      if (c.hiddenClassesUnlocked.includes(h.id)) return;
      const cond = h.條件 || {}; let met = false;
      if (cond.type === 'day_and_tower') met = (c.stats.maxDayTasks || 0) >= cond.dayTasks && (c.tower.clearedFloors || 0) >= cond.towerFloor;
      else if (cond.type === 'has_item') met = (c.inventory.weapons || []).some((w) => w.ref === cond.itemId);
      else if (cond.type === 'bosses_killed') met = (c.stats.bossesKilled || 0) >= cond.count;
      if (met) {
        c.hiddenClassesUnlocked.push(h.id);
        if (h.id === 'cls_eclipse') { const bps = c.inventory.blueprints || (c.inventory.blueprints = []); if (!bps.includes('bp_eclipse_scythe')) bps.push('bp_eclipse_scythe'); } // §8.5 月蝕鐮刀圖紙
        QF.core.events.emit('hidden:unlocked', { id: h.id, 名稱: h.名稱 });
      }
    });
  }

  return { gainExp, titleForLevel, currentTitle, totalATK, activeArmorSetId, armorSetBonus, ensureContinent, isUnlocked,
           addExplore, setContinent, startChallenge, checkChallenge, checkInstructorTrial,
           updateInstructorTrial, onTaskCompleted, onBossDefeated, checkHiddenClassUnlock,
           continentRank, frontierContinent, canRepeatBoss, repeatBlockedReason };
})();
