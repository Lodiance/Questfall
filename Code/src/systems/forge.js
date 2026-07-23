/**
 * systems/forge — 武器強化/突破、背包與裝備(§9.6)
 */
QF.systems.forge = (() => {
  /** 武器實體目前 ATK = 基礎ATK + 強化等級 × round(基礎ATK×0.06) */
  function weaponATK(instance) { /* TODO(P2) */ throw new Error('not implemented'); }

  /**
   * 強化 +1:成本 強化石 n×2 + 金幣 n×30;+10 以上另需稀有強化石 1。
   * 上限依稀有度(CONFIG.forge.enhanceCap)+ 突破加成。
   */
  function enhance(instanceId) { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 突破:消耗突破素材,ATK 上限 +10%,最多 5 次(§9.5) */
  function breakthrough(instanceId) { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 裝備武器(不限職業;本職類型才吃流派被動與 Boss +10%,§8.2) */
  function equip(instanceId) { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 是否裝備本職武器(被動生效判定,classes/combat 共用) */
  function isMainClassWeapon() { /* TODO(P2) */ throw new Error('not implemented'); }

  return { weaponATK, enhance, breakthrough, equip, isMainClassWeapon };
})();
