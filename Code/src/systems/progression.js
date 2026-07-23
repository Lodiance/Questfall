/**
 * systems/progression — 成長與世界進度(§2、§3)
 * 職責:EXP/等級/稱號、總攻擊力、大陸探索度與里程碑、冒險者挑戰、教官試煉、塔進度。
 */
QF.systems.progression = (() => {
  /** 加 EXP,溢出自動連續升級(§3.1);同步餵寵物 EXP ×0.65(§10);emit level:up */
  function gainExp(amount) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 目前公會稱號(§3.2)與顯示稱號(公會階級或征服稱號,settings.displayTitle) */
  function currentTitle() { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 總攻擊力 = baseATK(level) + 武器ATK(含強化/突破) + 寵物被動(§3.3) */
  function totalATK() { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 加探索度(僅駐紮大陸/塔層);跨越 30/60/90 門檻 emit explore:milestone(§2.2) */
  function addExplore(amount) { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 切換駐紮大陸(僅限已解鎖;進度保留)§2.1 */
  function setContinent(id) { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 冒險者挑戰:開始計時 / 進度檢查 / 結算(失敗無損失可重來;通過發金幣+徽章+券)§2.3 */
  function startChallenge(continentId) { /* TODO(P2) */ throw new Error('not implemented'); }
  function checkChallenge() { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 教官試煉進度判定(trial.type 分派;達成 → 習得教官技能)§7.3 */
  function checkInstructorTrial() { /* TODO(P2) */ throw new Error('not implemented'); }

  /** Boss 擊破後處理:征服標記/稱號、塔解鎖判定(6陸全破)、塔層推進(§2.4、§6.6) */
  function onBossDefeated(bossRef) { /* TODO(P2/P4) */ throw new Error('not implemented'); }

  /** 隱藏職業條件檢查(月蝕:單日10任務+塔50層)§8.4 */
  function checkHiddenClassUnlock() { /* TODO(P4) */ throw new Error('not implemented'); }

  return { gainExp, currentTitle, totalATK, addExplore, setContinent,
           startChallenge, checkChallenge, checkInstructorTrial,
           onBossDefeated, checkHiddenClassUnlock };
})();
