/**
 * systems/forge — 武器強化/突破、背包與裝備(§9.6、§8.2)
 */
QF.systems.forge = (() => {
  const C = () => QF.data.CONFIG;
  const char = () => QF.core.state.char();

  /** 池條目查詢(所有大陸池索引;gacha 建索引) */
  function itemRef(ref) { return QF.systems.gacha.itemRef(ref); }

  function coeff(cid) {
    const cont = (QF.data.CONTINENTS || []).find((x) => x.id === cid);
    return cont ? cont.難度係數 : 1;
  }
  /** 套用大陸難度係數 + 突破加成後的基礎 ATK */
  function effectiveBase(item, breakthrough) {
    const base = Math.round(item.基礎ATK * coeff(item.所屬大陸));
    return Math.round(base * (1 + (breakthrough || 0) * C().forge.breakthroughAtkCapBonus));
  }

  /** 武器實體目前 ATK = 有效基礎 + 強化等級 × round(有效基礎×0.06) */
  function weaponATK(inst) {
    const item = itemRef(inst.ref);
    if (!item) return 0;
    const base = Math.round(item.基礎ATK * coeff(item.所屬大陸));
    const per = Math.max(1, Math.round(base * 0.06));
    const btBase = Math.round(base * (1 + (inst.breakthrough || 0) * C().forge.breakthroughAtkCapBonus));
    return btBase + (inst.level || 0) * per;
  }

  function findW(id) { return (char().inventory.weapons || []).find((w) => w.iid === id); }
  function enhanceCap(inst) {
    const item = itemRef(inst.ref);
    return (C().forge.enhanceCap[item.稀有度]) || 10;
  }
  /** 強化 L→L+1 成本(§9.6:n=目標等級)*/
  function enhanceCost(inst) {
    const n = (inst.level || 0) + 1;
    return { stones: C().forge.stoneCost(n), gold: C().forge.goldCost(n), rareStones: n > C().forge.rareStoneFromLevel ? 1 : 0 };
  }

  function enhance(instanceId) {
    const c = char(); const inst = findW(instanceId);
    if (!inst) return { ok: false, msg: '找不到武器' };
    if ((inst.level || 0) >= enhanceCap(inst)) return { ok: false, msg: '已達強化上限' };
    const cost = enhanceCost(inst);
    if (c.stones < cost.stones) return { ok: false, msg: '強化石不足' };
    if (c.gold < cost.gold) return { ok: false, msg: '金幣不足' };
    if (cost.rareStones > 0 && c.rareStones < cost.rareStones) return { ok: false, msg: '稀有強化石不足' };
    c.stones -= cost.stones; c.gold -= cost.gold; c.rareStones -= cost.rareStones;
    inst.level = (inst.level || 0) + 1;
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
    return { ok: true };
  }

  /** 突破:消耗 1 個該武器的突破素材(重複武器轉來),ATK 上限 +10%,最多 5 次(§9.5) */
  function breakthrough(instanceId) {
    const c = char(); const inst = findW(instanceId);
    if (!inst) return { ok: false, msg: '找不到武器' };
    if ((inst.breakthrough || 0) >= C().forge.breakthroughMax) return { ok: false, msg: '已達突破上限' };
    const mats = c.inventory.breakMats || (c.inventory.breakMats = {});
    if ((mats[inst.ref] || 0) < 1) return { ok: false, msg: '突破素材不足(需重複同款武器)' };
    mats[inst.ref] -= 1;
    inst.breakthrough = (inst.breakthrough || 0) + 1;
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
    return { ok: true };
  }

  /** 裝備武器(不限職業;本職類型才吃流派被動與 Boss +10%,§8.2) */
  function equip(instanceId) {
    const c = char(); const inst = findW(instanceId);
    if (!inst) return;
    c.equippedWeapon = inst.iid;
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
  }

  function equippedInstance() {
    const c = char();
    return (c.inventory.weapons || []).find((w) => w.iid === c.equippedWeapon) || null;
  }

  /** 是否裝備本職武器(被動生效判定;P2c 職業上線後生效) */
  function isMainClassWeapon(inst) {
    inst = inst || equippedInstance();
    const c = char();
    if (!inst || !c.class) return false;
    const cls = (QF.data.CLASSES || []).find((x) => x.id === c.class);
    const item = itemRef(inst.ref);
    return !!(cls && item && (cls.武器類型 === item.子類型));
  }

  /** 發放起始武器(§8.2 A案;缺本職武器時補) */
  function grantStarter(ref) {
    const c = char();
    ref = ref || (C().starterWeapon || 'wp_iron_sword');
    const iid = QF.core.utils.uuid();
    c.inventory.weapons.push({ iid, ref, level: 0, breakthrough: 0 });
    if (!c.equippedWeapon) c.equippedWeapon = iid;
    return iid;
  }

  return { weaponATK, enhance, enhanceCost, enhanceCap, breakthrough, equip, equippedInstance, isMainClassWeapon, grantStarter, itemRef };
})();
