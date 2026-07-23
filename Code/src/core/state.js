/**
 * core/state — 存檔管理(§13)
 * localStorage 主存檔 + 單層備援;多角色槽;版本遷移。
 */
QF.core.state = (() => {
  const C = () => QF.data.CONFIG;
  let save = null; // 記憶體中的存檔物件(§13.2 頂層 schema)

  /** 建立全新存檔(含第一個角色) */
  function newSave(characterName) {
    // TODO(P1): 依 §13.2 頂層 + §13.3 角色物件初始化
    throw new Error('not implemented');
  }

  /** 建立新角色物件(練分身;圖鑑 codex 共用)§8.2 */
  function newCharacter(name) { /* TODO(P1),P4 開放多槽 UI */ throw new Error('not implemented'); }

  /** 載入:localStorage → migrate → 記憶體;主檔壞掉時嘗試 backup */
  function load() { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 寫入:先把現行主檔複製到 backup 鍵,再寫主檔(§13.1);emit save:written */
  function persist() { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 版本遷移:缺欄位補預設值,version 升級(§13.3、§17 容錯) */
  function migrate(rawSave) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 目前操作中角色物件(所有 systems 透過此取狀態) */
  function char() { return save.characters[save.activeCharacter]; }

  /** 匯出存檔 JSON 檔下載 / 匯入(驗證 version 與必要欄位) */
  function exportSave() { /* TODO(P1) */ throw new Error('not implemented'); }
  function importSave(jsonText) { /* TODO(P1) */ throw new Error('not implemented'); }

  return { newSave, newCharacter, load, persist, migrate, char, exportSave, importSave,
           get save() { return save; } };
})();
