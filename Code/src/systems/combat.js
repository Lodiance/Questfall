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
    return null; // 塔 P4
  }
  function lossKey(kind) {
    return ({ continent: 'continentBoss', towerNormal: 'towerNormal', towerMid: 'towerMid', towerElite: 'towerElite', towerFinal: 'towerElite' })[kind] || 'continentBoss';
  }

  /** 開戰(§6.4) */
  function start(bossRef) {
    const c = char();
    const boss = resolveBoss(bossRef);
    if (!boss) return { ok: false, msg: '找不到 Boss' };
    if (bossRef.kind === 'continent') {
      const cs = c.continents[boss.大陸];
      if (cs && cs.bossDefeated) return { ok: false, msg: '此 Boss 已擊破' };
    }
    const cap = (C().apCapPerBattle.continentBoss) || 80;
    battle = {
      bossRef, boss, bossHp: boss.hp, maxHp: boss.hp,
      apCap: Math.min(c.ap, cap), apSpent: 0,
      strikeCount: 0, comboStack: 0, pendingSelfStun: 0, pendingDouble: false,
      effects: [], usedOnce: [], log: [], result: null,
    };
    QF.core.events.emit('battle:start', { boss });
    return { ok: true };
  }

  function activeMult() {
    let m = 1;
    battle.effects.forEach((e) => { if (e.type === 'debuff_amp') m *= (1 + e.value); });
    if (battle.pendingSelfStun) m *= Math.max(0, 1 - battle.pendingSelfStun);
    if (battle.pendingDouble) m *= 2;
    return m;
  }

  /** 預估傷害(UI 顯示,不改變狀態)§6.4 */
  function estimate(skillId) {
    if (!battle) return 0;
    const sk = skillById(skillId); if (!sk) return 0;
    const fx = sk.效果 || {};
    let m = activeMult();
    if (fx.type === 'combo_stack') m *= (1 + battle.comboStack + fx.value);
    const atk = QF.systems.progression.totalATK();
    let d = Math.floor(atk * sk.倍率 * m) * (sk.hits || 1);
    if (QF.systems.forge.isMainClassWeapon()) d = Math.floor(d * (1 + C().mainClassWeaponBossBonus));
    return d;
  }

  function minUsableCost() {
    const used = battle.usedOnce;
    const costs = loadout().filter((s) => !((s.效果 || {}).type === 'once_per_battle' && used.includes(s.id))).map((s) => s.AP消耗);
    return costs.length ? Math.min(...costs) : Infinity;
  }

  /** 出招(§6.3、§7.1) */
  function useSkill(skillId) {
    if (!battle || battle.result) return { ok: false };
    const sk = skillById(skillId);
    if (!sk || !inLoadout(skillId)) return { ok: false, msg: '技能不在配置' };
    const fx = sk.效果 || { type: 'none' };
    const apCost = sk.AP消耗;
    if (fx.type === 'once_per_battle' && battle.usedOnce.includes(skillId)) return { ok: false, msg: '本場已用過' };
    if (battle.apSpent + apCost > battle.apCap) return { ok: false, msg: 'AP 不足' };

    let m = activeMult();
    battle.pendingSelfStun = 0; battle.pendingDouble = false;
    if (fx.type === 'combo_stack') { battle.comboStack += fx.value; m *= (1 + battle.comboStack); }
    else battle.comboStack = 0;

    const atk = QF.systems.progression.totalATK();
    let dmg = Math.floor(atk * sk.倍率 * m) * (sk.hits || 1);
    if (QF.systems.forge.isMainClassWeapon()) dmg = Math.floor(dmg * (1 + C().mainClassWeaponBossBonus));

    battle.apSpent += apCost;
    if (fx.type === 'ap_refund' && Math.random() < (fx.chance || 0)) battle.apSpent -= apCost;
    battle.bossHp -= dmg; battle.strikeCount++;
    if (fx.type === 'once_per_battle') battle.usedOnce.push(skillId);

    // 既有效果 duration 遞減
    battle.effects.forEach((e) => e.remaining--);
    battle.effects = battle.effects.filter((e) => e.remaining > 0);
    // 套用本招效果
    if (fx.type === 'debuff_amp') battle.effects.push({ type: 'debuff_amp', value: fx.value, remaining: fx.duration });
    if (fx.type === 'self_stun') battle.pendingSelfStun = fx.value;
    if (fx.type === 'double_next') battle.pendingDouble = true;

    battle.log.unshift({ name: sk.名稱, dmg, bossHp: Math.max(0, battle.bossHp) });
    if (battle.log.length > 8) battle.log.pop();

    let result = null;
    if (battle.bossHp <= 0) { battle.bossHp = 0; battle.result = result = 'win'; }
    else if (battle.apCap - battle.apSpent < minUsableCost()) { battle.result = result = 'lose'; }

    QF.core.events.emit('battle:update', { dmg, bossHp: battle.bossHp, result });
    return { ok: true, dmg, bossHp: battle.bossHp, result };
  }

  /** 勝利結算(§6.6) */
  function settleVictory() {
    if (!battle) return null;
    const c = char(); const boss = battle.boss; const cid = boss.大陸;
    c.ap = Math.max(0, c.ap - battle.apSpent);
    const rew = boss.獎勵 || {};
    c.gold += rew.gold || 0; c.stones += rew.stones || 0; c.rareStones += rew.rareStones || 0;
    c.tickets[cid] = (c.tickets[cid] || 0) + (rew.tickets || C().gacha.ticketRewards.continentBoss);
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
    const rate = C().apLossRate[lossKey(battle.bossRef.kind)] || 0.1;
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

  return { start, useSkill, estimate, retreat, settleVictory, settleDefeat, loadout, skillById, effectHandlers,
           get battle() { return battle; } };
})();
