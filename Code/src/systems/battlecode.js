/**
 * systems/battlecode — 戰績碼(好友比較過渡方案,§13.3)
 * base64 短字串 + 簡易校驗和;純同樂,不做防篡改。
 */
QF.systems.battlecode = (() => {
  function checksum(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) >>> 0; }
    return h.toString(36);
  }
  function b64encode(s) {
    const bytes = new TextEncoder().encode(s);
    let bin = ''; bytes.forEach((b) => bin += String.fromCharCode(b));
    return btoa(bin);
  }
  function b64decode(b64) {
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  /** 匯出目前角色戰績碼 */
  function exportCode() {
    const c = QF.core.state.char();
    const data = {
      名稱: c.名稱,
      level: c.level,
      稱號: QF.systems.progression.currentTitle(),
      towerFloor: c.tower.floor || 0,
      bossesKilled: c.stats.bossesKilled || 0,
      tasksCompleted: c.stats.tasksCompleted || 0,
    };
    const json = JSON.stringify(data);
    return b64encode(json + '|' + checksum(json));
  }

  /** 解析好友戰績碼(校驗失敗回 null) */
  function parseCode(code) {
    try {
      const raw = b64decode(String(code).trim());
      const i = raw.lastIndexOf('|');
      if (i < 0) return null;
      const json = raw.slice(0, i); const sum = raw.slice(i + 1);
      if (checksum(json) !== sum) return null;
      const data = JSON.parse(json);
      if (typeof data.名稱 !== 'string' || typeof data.level !== 'number') return null;
      return data;
    } catch (e) { return null; }
  }

  return { exportCode, parseCode };
})();
