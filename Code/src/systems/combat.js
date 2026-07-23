/**
 * systems/combat — Boss 戰引擎(§6)+ 效果引擎(§7.1)
 * 回合出招制、無敵方攻擊。戰鬥中不可換技能配置。
 */
QF.systems.combat = (() => {
  let battle = null; // 進行中戰鬥狀態:{ bossRef, bossHp, apSpent, activeEffects[], usedOncePerBattle[], strikeCount }

  /**
   * 開戰(§6.4):bossRef = {kind:'continent'|'towerNormal'|'towerElite'|'towerFinal', id|floor}
   * 已擊破的 Boss 不可再挑戰(§6.6)。
   */
  function start(bossRef) { /* TODO(P2) */ throw new Error('not implemented'); }

  /**
   * 出招:
   * 1. 檢查 AP 足夠(含秘術師教官技折扣被動)、once_per_battle 限制
   * 2. 單招傷害 = floor(總攻擊力 × 技能倍率 × 增益乘積)§6.3;多段 hits 逐段結算
   * 3. 套本職武器 Boss +10%、龍騎 boss_dmg、寵物 Boss傷害被動
   * 4. 結算技能效果 → activeEffects(duration 以「招」遞減)
   * 5. 回傳 {damage, bossHp, effects} 供 UI 顯示
   */
  function useSkill(skillId) { /* TODO(P2) */ throw new Error('not implemented'); }

  /**
   * 效果引擎 — type 分派表,可擴充新 type 不改主流程(規格原則 4):
   *   none | debuff_amp | combo_stack | self_stun | double_next | ap_refund
   *   (P2+:vs_elite_bonus, first_strike_mult, once_per_battle, follow_up,
   *    ap_spent_scaling, combo_consume, low_ap_mult, buff_synergy, vs_tower_bonus)
   */
  const effectHandlers = {
    none: () => 1,
    debuff_amp: (fx, st) => { /* TODO(P2) */ },
    combo_stack: (fx, st) => { /* TODO(P2): 影舞者被動 ×1.5(§8.1) */ },
    self_stun: (fx, st) => { /* TODO(P2) */ },
    double_next: (fx, st) => { /* TODO(P2) */ },
    ap_refund: (fx, st) => { /* TODO(P2) */ },
  };

  /** 撤退(視同失敗)§6.4 */
  function retreat() { /* TODO(P2) */ throw new Error('not implemented'); }

  /**
   * 失敗結算(§6.5):損耗 = floor(消耗AP × 損耗率),其餘退回;Boss 滿血重生。
   * 損耗率依 bossRef.kind 查 CONFIG.apLossRate。
   */
  function settleDefeat() { /* TODO(P2) */ throw new Error('not implemented'); }

  /**
   * 勝利結算(§6.6):金幣+強化石+抽卡券(CONFIG.gacha.ticketRewards)
   * → progression.onBossDefeated;該 Boss 永久不可再挑戰。
   */
  function settleVictory() { /* TODO(P2) */ throw new Error('not implemented'); }

  return { start, useSkill, retreat, effectHandlers,
           get battle() { return battle; } };
})();
