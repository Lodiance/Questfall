/**
 * systems/classes — 職業系統(§8)
 */
QF.systems.classes = (() => {
  /**
   * 轉職(Lv.5 起;不可逆):
   * - 首次選職免費;重轉需轉職卷軸(金幣 50,000 × 已轉職次數)§8.2
   * - 任何轉職後:職業技能全清空重新收集(教官/通用保留)§7.4
   * - 轉入隱藏職業首次不耗卷軸(§8.4)
   * - classChangeCount++、classTaskCounter 歸零
   */
  function changeClass(classId) { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 購買轉職卷軸(公會商店;金幣僅來自任務) */
  function buyScroll() { /* TODO(P2) */ throw new Error('not implemented'); }

  /**
   * 職業技能線解鎖檢查(§7.5):
   * 技1 轉職即得;技2 該職業累計30任務;技3 該職業擊破任一 Boss。
   * tasks.complete / combat.settleVictory 後呼叫。
   */
  function checkSkillUnlocks() { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 流派被動查詢(裝備本職武器才生效,§8.2);回傳 {type, value} 或 null */
  function activePassive() { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 技能格配置(6格,劍聖+1;可混搭通用/職業/教官)§6.2 */
  function setLoadout(skillIds) { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 玩家目前可用技能總表(通用+已解鎖職業技+已習得教官技) */
  function ownedSkills() { /* TODO(P2) */ throw new Error('not implemented'); }

  return { changeClass, buyScroll, checkSkillUnlocks, activePassive, setLoadout, ownedSkills };
})();
