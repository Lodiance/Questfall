/**
 * systems/gacha — 抽卡引擎(§9)
 */
QF.systems.gacha = (() => {
  /** 探險值滿 100 自動轉券(tasks.complete 內呼叫;溢出保留)§9.1 */
  function convertExplorePoints() { /* TODO(P2) */ throw new Error('not implemented'); }

  /**
   * 抽一次(指定大陸池):
   * 1. 扣該大陸券
   * 2. 決定稀有度:基礎機率(§9.2)+ 保底覆寫(§9.3,各池獨立計數,出貨重置)
   * 3. 傳說級內 30% 出寵物
   * 4. 從池中該稀有度隨機抽條目
   * 5. 重複武器 → 轉突破素材(§9.5);緋色雙星 → 解鎖劍聖(§8.4)
   * 6. 寫圖鑑 codex、emit gacha:result
   */
  function draw(continentId) { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 顯示用機率表(禁忌未達成圖鑑前隱藏)§9.2 */
  function displayRates(continentId) { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 保底進度查詢(UI 用) */
  function pityStatus(continentId) { /* TODO(P2) */ throw new Error('not implemented'); }

  /** 匯入獎池 JSON 合併(設定頁;驗證條目結構,未知類型照收)§9.5 */
  function importPools(json) { /* TODO(P3) */ throw new Error('not implemented'); }

  return { convertExplorePoints, draw, displayRates, pityStatus, importPools };
})();
