/**
 * systems/importer — 雙格式匯入(§5)
 * 解析→預覽(不寫入)→確認建立。畸形輸入不崩潰(§17)。
 */
QF.systems.importer = (() => {
  /** 自動偵測格式:含逗號表頭 → CSV,否則簡易文字 */
  function detect(text) { /* TODO(P1) */ throw new Error('not implemented'); }

  /**
   * CSV 解析(§5.1):欄位 名稱,類型,難度,截止日,標籤,母任務,備註
   * - 母任務欄填名稱,同批中母須先於子出現
   * - 備註 every:3 = 週期間隔
   * 回傳 [{ok, task?|error?, raw}] 逐筆結果
   */
  function parseCSV(text) { /* TODO(P1) */ throw new Error('not implemented'); }

  /**
   * 簡易文字解析(§5.2):[難度][類型] 名稱 @日期 #標籤 >母任務
   * - [難度]必填;[類型]預設一次性;[週期:N]
   * - 錯誤行標紅附原因,不阻擋其他行
   */
  function parseText(text) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 預覽結果 → 確認寫入(逐筆呼叫 tasks.create,處理母子關聯) */
  function commit(previewRows) { /* TODO(P1) */ throw new Error('not implemented'); }

  return { detect, parseCSV, parseText, commit };
})();
