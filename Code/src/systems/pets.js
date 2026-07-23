/**
 * systems/pets — 寵物系統(§10)
 * 超稀有輔助,不參與出招;同時出戰 1 隻。
 */
QF.systems.pets = (() => {
  /** 餵 EXP:寵物EXP = 玩家獲得EXP × 0.65;等級曲線同玩家公式 */
  function gainExp(playerExpGained) { /* TODO(P3) */ throw new Error('not implemented'); }

  /** 出戰寵物切換 */
  function setActive(petInstanceId) { /* TODO(P3) */ throw new Error('not implemented'); }

  /**
   * 被動加成查詢(tasks/gacha/combat 呼叫):
   * type ∈ exp | gold | stone_rate | boss_dmg
   * 加成 = 基礎值 × (1 + 寵物等級 × 0.02)
   */
  function passiveBonus(type) { /* TODO(P3) */ throw new Error('not implemented'); }

  return { gainExp, setActive, passiveBonus };
})();
