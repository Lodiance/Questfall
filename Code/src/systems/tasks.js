/**
 * systems/tasks — 任務系統:遊戲唯一輸入(§4)
 * 職責:CRUD、完成結算(獎勵發放)、每日重置、Streak、逾期標示。
 */
QF.systems.tasks = (() => {
  /** 建立任務(§4.3 欄位;里程碑母任務以 母任務id 關聯) */
  function create(fields) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 編輯;改難度時獎勵強制連動難度表,不可單獨調獎勵(§4.6、§12.3) */
  function update(id, fields) { /* TODO(P1) */ throw new Error('not implemented'); }

  function archive(id) { /* TODO(P1) */ throw new Error('not implemented'); }
  function remove(id) { /* TODO(P1) */ throw new Error('not implemented'); }

  /**
   * 完成任務 — 核心結算流程:
   * 1. 依 CONFIG.taskRewards[難度] 計算基礎獎勵
   * 2. 套 Streak 加成(EXP/金幣 ×(1+min(streak,30)×0.01))§4.4
   * 3. 套職業被動、寵物被動(exp_all / daily_gold / small_exp_mult / stone_rate_add…)
   * 4. 發放:EXP(progression.gainExp)、AP(上限80丟棄+接近上限提示)、金幣、
   *    探險值(僅駐紮大陸;滿100轉券)、強化石擲骰
   * 5. 里程碑:子任務全完成 → 母任務結算 ×0.5 向下取整(§4.2)
   * 6. 職業任務計數 classTaskCounter++(§7.5)、stats 更新、教官試煉進度檢查
   * 7. emit task:completed → persist
   */
  function complete(id) { /* TODO(P1) */ throw new Error('not implemented'); }

  /**
   * 每日檢查(app 啟動與跨日時呼叫):
   * - 每日任務 00:00 重置(可設每週指定日)、週期任務每 N 天重生(§4.2)
   * - Streak 判定:昨日應完成的每日任務全完成 → +1,否則歸零(只失加成)§4.4
   * - 更新 lastDailyCheck
   */
  function dailyCheck() { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 查詢:篩選 類型/標籤/狀態;逾期僅標紅無懲罰(§4.5) */
  function query(filter) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 今日應完成的每日任務清單(主頁與 Streak 判定共用) */
  function todayDailies() { /* TODO(P1) */ throw new Error('not implemented'); }

  return { create, update, archive, remove, complete, dailyCheck, query, todayDailies };
})();
