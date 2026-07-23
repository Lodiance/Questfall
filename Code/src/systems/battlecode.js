/**
 * systems/battlecode — 戰績碼(好友比較過渡方案,§13.3)
 * base64 短字串 + 簡易校驗和;純同樂,不做防篡改。
 */
QF.systems.battlecode = (() => {
  /** 匯出:{名稱, level, 稱號, towerFloor, bossesKilled, tasksCompleted} + checksum → base64 */
  function exportCode() { /* TODO(P3) */ throw new Error('not implemented'); }

  /** 解析好友戰績碼(校驗失敗回 null);UI 並列比較 */
  function parseCode(code) { /* TODO(P3) */ throw new Error('not implemented'); }

  return { exportCode, parseCode };
})();
