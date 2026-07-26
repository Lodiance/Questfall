/**
 * systems/combat — Boss 戰引擎(§6)+ 效果引擎(§7.1)
 * 回合出招制、無敵方攻擊。點技能格即出招(§6.4)。
 */
QF.systems.combat = (() => {
  const C = () => QF.data.CONFIG;
  const char = () => QF.core.state.char();
  let battle = null;

  /** 技能索引:通用 + 教官 + 職業(§7) */
  let skillIndex = null;
  function buildSkills() {
    skillIndex = {};
    const S = QF.data.SKILLS || {};
    (S.common || []).forEach((s) => skillIndex[s.id] = s);
    (S.instructor || []).forEach((s) => skillIndex[s.id] = s);
    (QF.data.CLASSES || []).forEach((cl) => (cl.skills || []).forEach((s) => skillIndex[s.id] = s));
    (QF.data.UPGRADE_CLASSES || []).forEach((cl) => (cl.newSkills || []).forEach((s) => skillIndex[s.id] = s));
    (QF.data.HIDDEN_CLASSES || []).forEach((cl) => (cl.skills || []).forEach((s) => skillIndex[s.id] = s)); // §8.5 隱藏職
  }
  function skillById(id) { if (!skillIndex) buildSkills(); return skillIndex[id] || null; }

  /** 目前出戰技能(loadout;空則用已習得通用技能)*/
  function loadout() {
    const c = char();
    const ids = (c.skillLoadout && c.skillLoadout.length) ? c.skillLoadout : (c.skillsOwned.common || []);
    return ids.map(skillById).filter(Boolean);
  }
  function inLoadout(id) { return loadout().some((s) => s.id === id); }

  function resolveBoss(ref) {
    if (ref.kind === 'continent') return (QF.data.BOSSES || []).find((b) => b.id === ref.id);
    return null;
  }

  /** 塔層 Boss 資訊(§2.4、§6.7、§9.4) */
  function towerBossInfo(floor) {
    const T = C().tower;
    let mult = 1, tier = 'normal', tickets = C().gacha.ticketRewards.towerNormal, label = '層主', icon = '🗿';
    if (floor >= T.floors) { mult = T.finalMultiplier; tier = 'final'; tickets = C().gacha.ticketRewards.towerFinal; label = '最終王'; icon = '👑'; }
    else if (floor % T.eliteEvery === 0) { mult = T.eliteMultiplier; tier = 'big'; tickets = C().gacha.ticketRewards.towerElite; label = '大 Boss'; icon = '💀'; }
    else if (floor % T.midEvery === 0) { mult = T.midMultiplier; tier = 'mid'; tickets = 2; label = '中 Boss'; icon = '☠'; }
    const hp = Math.round(T.bossHp(floor) * mult);
    const cont = (QF.data.CONTINENTS || [])[(floor - 1) % 6];
    return { floor, tier, mult, hp, tickets, label, icon, theme: cont ? cont.名稱 : '', 名稱: `第 ${floor} 層 · ${label}`, 圖示: icon };
  }
  function towerLossKey(tier) { return tier === 'mid' ? 'towerMid' : (tier === 'normal' ? 'towerNormal' : 'towerElite'); }

  /** 開戰(§6.4) */
  function start(bossRef) {
    const c = char();
    let boss, cap;
    if (bossRef.kind === 'tower') {
      if (!c.tower.unlocked) return { ok: false, msg: '攻略塔尚未解鎖' };
      const info = towerBossInfo(bossRef.floor);
      boss = { 名稱: info.名稱, 圖示: info.圖示, hp: info.hp, 大陸: null, tower: info };
      cap = C().apCapPerBattle.tower(bossRef.floor);
    } else {
      boss = resolveBoss(bossRef);
      if (!boss) return { ok: false, msg: '找不到 Boss' };
      const cs = c.continents[boss.大陸];
      if (cs && cs.bossDefeated) return { ok: false, msg: '此 Boss 已擊破' };
      cap = (C().apCapPerBattle.continentBoss) || 80;
    }
    battle = {
      bossRef, boss, bossHp: boss.hp, maxHp: boss.hp,
      apCap: Math.min(c.ap, cap), apSpent: 0,
      strikeCount: 0, comboStack: 0, pendingSelfStun: 0, pendingDouble: false,
      effects: [], usedOnce: [], log: [], result: null, lastSkillId: null,
    };
    QF.core.events.emit('battle:start', { boss });
    return { ok: true };
  }

  function passive() { return (QF.systems.classes && QF.systems.classes.activePassive) ? QF.systems.classes.activePassive() : null; }

  /** 教官技能 AP 折扣(秘術師流派被動)§8.1 */
  function apCostOf(sk) {
    let ap = sk.AP消耗;
    const pv = passive();
    if (pv && pv.type === 'instructor_ap_discount' && /教官/.test(sk.來源 || '')) ap = Math.max(pv.min || 1, ap - pv.value);
    const cls = QF.systems.classes.classById(char().class); // §8.5 月蝕特色:全技能 −AP
    if (cls && cls.特色 && cls.特色.allSkillApDiscount) ap = Math.max(cls.特色.min || 1, ap - cls.特色.allSkillApDiscount);
    return ap;
  }

  /** 本招增益乘積(§6.3、§7.1;含條件型效果與流派被動) */
  function castMult(sk) {
    const fx = sk.效果 || { type: 'none' }; const b = battle; let m = 1;
    b.effects.forEach((e) => { if (e.type === 'debuff_amp') m *= (1 + e.value); });
    if (b.pendingSelfStun) m *= Math.max(0, 1 - b.pendingSelfStun);
    if (b.pendingDouble) m *= 2;
    const pv = passive();
    const amp = (pv && pv.type === 'combo_stack_amp') ? (1 + pv.value) : 1; // 影舞者
    if (fx.type === 'combo_stack') m *= (1 + (b.comboStack + fx.value) * amp);
    else if (fx.type === 'combo_consume') m *= (1 + b.comboStack * amp);
    if (fx.type === 'first_strike_mult' && b.strikeCount === 0) m *= fx.value;
    if (fx.type === 'follow_up' && b.lastSkillId === fx.after) m *= (1 + fx.value);
    if (fx.type === 'ap_spent_scaling') m *= (1 + Math.floor(b.apSpent / fx.per) * fx.value);
    if (fx.type === 'low_ap_mult' && (b.apCap - b.apSpent) < fx.threshold) m *= fx.value;
    if (fx.type === 'buff_synergy' && b.effects.length > 0) m *= (1 + fx.value);
    if (fx.type === 'vs_tower_bonus' && b.bossRef.kind === 'tower') m *= (1 + fx.value); // §7 對塔層主加成
    if (fx.type === 'vs_elite_bonus' && b.boss.tower && (b.boss.tower.tier === 'big' || b.boss.tower.tier === 'final')) m *= (1 + fx.value); // 對強化層主/最終王
    if (pv && pv.type === 'boss_dmg') m *= (1 + pv.value); // 龍騎
    m *= (1 + QF.systems.pets.passiveBonus('boss')); // §10 寵物 Boss 傷害
    m *= (1 + QF.systems.progression.armorSetBonus('boss_dmg')); // 防具套裝 Boss 傷害
    return m;
  }

  /** 預估傷害(UI 顯示,不改變狀態)§6.4 */
  function estimate(skillId) {
    if (!battle) return 0;
    const sk = skillById(skillId); if (!sk) return 0;
    const atk = QF.systems.progression.totalATK();
    let d = Math.floor(atk * sk.倍率 * castMult(sk)) * (sk.hits || 1);
    if (QF.systems.forge.isMainClassWeapon()) d = Math.floor(d * (1 + C().mainClassWeaponBossBonus));
    return d;
  }

  function minUsableCost() {
    const used = battle.usedOnce;
    const costs = loadout().filter((s) => !((s.效果 || {}).type === 'once_per_battle' && used.includes(s.id))).map(apCostOf);
    return costs.length ? Math.min(...costs) : Infinity;
  }

  /** 出招(§6.3、§7.1) */
  function useSkill(skillId) {
    if (!battle || battle.result) return { ok: false };
    const sk = skillById(skillId);
    if (!sk || !inLoadout(skillId)) return { ok: false, msg: '技能不在配置' };
    const fx = sk.效果 || { type: 'none' };
    const apCost = apCostOf(sk);
    if (fx.type === 'once_per_battle' && battle.usedOnce.includes(skillId)) return { ok: false, msg: '本場已用過' };
    if (battle.apSpent + apCost > battle.apCap) return { ok: false, msg: 'AP 不足' };

    const atk = QF.systems.progression.totalATK();
    let dmg = Math.floor(atk * sk.倍率 * castMult(sk)) * (sk.hits || 1);
    if (QF.systems.forge.isMainClassWeapon()) dmg = Math.floor(dmg * (1 + C().mainClassWeaponBossBonus));

    battle.apSpent += apCost;
    if (fx.type === 'ap_refund' && Math.random() < (fx.chance || 0)) battle.apSpent -= apCost;
    battle.bossHp -= dmg; battle.strikeCount++;
    if (fx.type === 'once_per_battle') battle.usedOnce.push(skillId);

    // combo 狀態
    if (fx.type === 'combo_stack') battle.comboStack += fx.value;
    else battle.comboStack = 0; // combo_consume 亦歸零(已消耗)
    // pending 清除(本招已套用),再由本招設定給下一招
    battle.pendingSelfStun = 0; battle.pendingDouble = false;
    if (fx.type === 'self_stun') battle.pendingSelfStun = fx.value;
    if (fx.type === 'double_next') battle.pendingDouble = true;
    // 既有 duration 效果遞減 + 套用本招 debuff_amp
    battle.effects.forEach((e) => e.remaining--);
    battle.effects = battle.effects.filter((e) => e.remaining > 0);
    if (fx.type === 'debuff_amp') battle.effects.push({ type: 'debuff_amp', value: fx.value, remaining: fx.duration });
    battle.lastSkillId = skillId;

    battle.log.unshift({ name: sk.名稱, dmg, bossHp: Math.max(0, battle.bossHp) });
    if (battle.log.length > 8) battle.log.pop();

    let result = null;
    if (battle.bossHp <= 0) { battle.bossHp = 0; battle.result = result = 'win'; }
    else if (battle.apCap - battle.apSpent < minUsableCost()) { battle.result = result = 'lose'; }

    QF.core.events.emit('battle:update', { dmg, bossHp: battle.bossHp, result });
    return { ok: true, dmg, bossHp: battle.bossHp, result };
  }

  /** 塔層勝利結算(§6.6、§2.4):推進層數、給塔券/資源 */
  function settleTowerVictory() {
    const c = char(); const info = battle.boss.tower;
    c.ap = Math.max(0, c.ap - battle.apSpent);
    const rew = { gold: Math.round(info.hp * 0.04), stones: 5 + info.floor, rareStones: (info.tier === 'big' || info.tier === 'final') ? 2 : (info.tier === 'mid' ? 1 : 0), tickets: info.tickets };
    c.gold += rew.gold; c.stones += rew.stones; c.rareStones += rew.rareStones;
    c.tickets.tower = (c.tickets.tower || 0) + info.tickets;
    let final = false;
    if (info.floor >= C().tower.floors) { c.tower.clearedFloors = C().tower.floors; c.tower.finalCleared = true; final = true; }
    else { c.tower.floor = info.floor + 1; c.tower.floorExplore = 0; c.tower.clearedFloors = Math.max(c.tower.clearedFloors || 0, info.floor); }
    c.stats.bossesKilled++;
    if (c.class) { c.classBossKilled = true; if (QF.systems.classes.checkSkillUnlocks) QF.systems.classes.checkSkillUnlocks(); }
    const res = { result: 'win', rewards: rew, boss: battle.boss, tower: info, final };
    battle = null;
    QF.core.state.persist(); QF.core.events.emit('tower:advanced', { floor: info.floor, final }); QF.core.events.emit('battle:end', res);
    return res;
  }

  /** 勝利結算(§6.6) */
  function settleVictory() {
    if (!battle) return null;
    if (battle.bossRef.kind === 'tower') return settleTowerVictory();
    const c = char(); const boss = battle.boss; const cid = boss.大陸;
    c.ap = Math.max(0, c.ap - battle.apSpent);
    const rew = boss.獎勵 || {};
    c.gold += rew.gold || 0; c.stones += rew.stones || 0; c.rareStones += rew.rareStones || 0;
    c.tickets[cid] = (c.tickets[cid] || 0) + (rew.tickets || C().gacha.ticketRewards.continentBoss);
    if (rew.blueprint) { const bps = c.inventory.blueprints || (c.inventory.blueprints = []); if (!bps.includes(rew.blueprint)) bps.push(rew.blueprint); } // §9.8
    if (rew.materials) { const mats = c.inventory.materials || (c.inventory.materials = {}); for (const m in rew.materials) mats[m] = (mats[m] || 0) + rew.materials[m]; }
    if (rew.armorSet && rew.armorSet.length && Math.random() < C().armorPieceDropRate) { // 高機率掉「單件」防具(優先尚缺部位)
      const bag = c.inventory.armorBag || (c.inventory.armorBag = []);
      const cx = QF.core.state.save.codex; if (!Array.isArray(cx.armor)) cx.armor = [];
      const owned = new Set(bag.map((a) => a.ref));
      const missing = rew.armorSet.filter((r) => !owned.has(r));
      const pool = missing.length ? missing : rew.armorSet;
      const ref = pool[(Math.random() * pool.length) | 0];
      if (!bag.some((a) => a.ref === ref)) bag.push({ iid: QF.core.utils.uuid(), ref, level: 0, breakthrough: 0 });
      if (!cx.armor.includes(ref)) cx.armor.push(ref);
      rew.armorDropped = ref;
    }
    QF.systems.progression.onBossDefeated(battle.bossRef);
    const res = { result: 'win', rewards: rew, boss };
    battle = null;
    QF.core.state.persist(); QF.core.events.emit('battle:end', res);
    return res;
  }

  /** 失敗結算(§6.5):損耗 = floor(消耗AP × 損耗率),其餘退回;Boss 滿血重生 */
  function settleDefeat() {
    if (!battle) return null;
    const c = char();
    const rate = (battle.bossRef.kind === 'tower' ? C().apLossRate[towerLossKey(battle.boss.tower.tier)] : C().apLossRate.continentBoss) || 0.1;
    const loss = Math.floor(battle.apSpent * rate);
    c.ap = Math.max(0, c.ap - loss);
    const res = { result: 'lose', loss, boss: battle.boss };
    battle = null;
    QF.core.state.persist(); QF.core.events.emit('battle:end', res);
    return res;
  }

  function retreat() { return settleDefeat(); }

  const effectHandlers = {
    none: () => 1,
    debuff_amp: () => 1, combo_stack: () => 1, self_stun: () => 1, double_next: () => 1, ap_refund: () => 1,
  };

  return { start, useSkill, estimate, retreat, settleVictory, settleDefeat, loadout, skillById, towerBossInfo, effectHandlers,
           get battle() { return battle; } };
})();
