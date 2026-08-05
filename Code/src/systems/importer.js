/**
 * systems/importer — 雙格式匯入(§5)
 * 解析→預覽(不寫入)→確認建立。畸形輸入不崩潰(§17)。
 */
QF.systems.importer = (() => {
  const DIFFS = QF.data.CONFIG.diffNames();
  // §4.2 v1.3:「里程碑」類型已廢除,保留為匯入相容別名 → 解析為一次性
  const TYPES = ['一次性', '每日', '週期'];
  const TYPE_ALIAS = { 里程碑: '一次性' };

  const char = () => QF.core.state.char();

  /** 自動偵測格式:含 CSV 表頭/逗號 → CSV,行首為 [難度] → 簡易文字 */
  function detect(text) {
    const first = String(text || '').trim().split(/\r?\n/)[0] || '';
    if (/名稱\s*,/.test(first)) return 'csv';
    if (/^\s*\[/.test(first)) return 'text';
    return first.includes(',') ? 'csv' : 'text';
  }

  function splitTags(s) {
    return String(s || '').split(/[\s;、,]+/).map((x) => x.replace(/^#/, '').trim()).filter(Boolean);
  }

  function validDate(s) { return !s || /^\d{4}-\d{2}-\d{2}$/.test(s); }

  /** 建立一筆解析結果(共用驗證) */
  function makeRow(raw, f) {
    if (!f.名稱) return { ok: false, error: '缺少任務名稱', raw };
    if (!DIFFS.includes(f.難度)) return { ok: false, error: `難度「${f.難度 || ''}」無效(小/中/大/史詩)`, raw };
    if (!TYPES.includes(f.類型)) return { ok: false, error: `類型「${f.類型}」無效`, raw };
    if (!validDate(f.截止日)) return { ok: false, error: `截止日格式應為 YYYY-MM-DD`, raw };
    if (f.類型 === '週期' && !(f.intervalDays > 0)) return { ok: false, error: '週期任務需指定間隔天數(週期:N 或 every:N)', raw };
    return { ok: true, task: f, raw };
  }

  /**
   * CSV 解析(§5.1):名稱,類型,難度,截止日,標籤,母任務,備註
   * 備註 every:N = 週期間隔。
   */
  function parseCSV(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return [];
    // 若首行為表頭則略過
    if (/名稱\s*,/.test(lines[0])) lines.shift();
    return lines.map((line) => {
      const cols = line.split(',').map((x) => x.trim());
      const [名稱, 類型r, 難度, 截止日, 標籤, 母任務, 備註] = cols;
      const 類型 = 類型r || '一次性';
      let intervalDays = null;
      const m = /every:(\d+)/i.exec(備註 || '');
      if (m) intervalDays = parseInt(m[1], 10);
      const 描述 = String(備註 || '').replace(/every:\d+/i, '').trim(); // 備註扣除 every:N 視為描述
      const f = {
        名稱: (名稱 || '').trim(),
        類型, 難度: 難度 || '',
        截止日: 截止日 || null,
        標籤: splitTags(標籤),
        母任務名: (母任務 || '').trim() || null,
        描述, intervalDays,
        weekdays: [],
      };
      return makeRow(line, f);
    });
  }

  /**
   * 簡易文字解析(§5.2):[難度][類型] 名稱 @YYYY-MM-DD #標籤 >母任務
   * [難度]必填;[類型]預設一次性;[週期:N]。
   */
  function parseText(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return lines.map((line) => {
      const brackets = [...line.matchAll(/\[([^\]]+)\]/g)].map((x) => x[1].trim());
      let rest = line.replace(/\[[^\]]*\]/g, '').trim();
      let 難度 = '', 類型 = '一次性', intervalDays = null;
      for (const b of brackets) {
        if (DIFFS.includes(b)) 難度 = b;
        else if (b === '每日' || b === '一次性' || b === '里程碑') 類型 = TYPE_ALIAS[b] || b;
        else if (/^週期[:：]?\s*(\d+)$/.test(b)) { 類型 = '週期'; intervalDays = parseInt(b.match(/(\d+)/)[1], 10); }
        else if (b === '週期') 類型 = '週期';
      }
      // 描述 // …(取到行尾;需先於 >母任務/#標籤 抽取,否則會被吃進去)
      let 描述 = '';
      const cm = /\/\/\s*(.*)$/.exec(rest);
      if (cm) { 描述 = cm[1].trim(); rest = rest.slice(0, cm.index) + ' '; }
      // 母任務 >name
      let 母任務名 = null;
      const pm = /(?:^|\s)>\s*([^@#]+?)(?:\s+[@#]|$)/.exec(rest);
      if (pm) { 母任務名 = pm[1].trim(); rest = rest.replace(pm[0], ' '); }
      // 截止日 @date
      let 截止日 = null;
      const dm = /(?:^|\s)@(\d{4}-\d{2}-\d{2})/.exec(rest);
      if (dm) { 截止日 = dm[1]; rest = rest.replace(dm[0], ' '); }
      // 標籤 #tag
      const 標籤 = [...rest.matchAll(/#([^\s#@>]+)/g)].map((x) => x[1]);
      rest = rest.replace(/#[^\s#@>]+/g, ' ');
      const 名稱 = rest.replace(/\s+/g, ' ').trim();
      return makeRow(line, { 名稱, 類型, 難度, 截止日, 標籤, 母任務名, 描述, intervalDays, weekdays: [] });
    });
  }

  function findExistingByName(name) {
    return char().tasks.find((t) => t.狀態 !== '封存' && t.名稱 === name);
  }

  /** 偵測 + 解析 + 母任務關聯標註 → 預覽用。
   * 母任務可與子任務「同批一起匯入」:只要母任務名出現在本批次(任意順序)或已存在即可,
   * 建立時(commit)會自動先建母任務再建子任務(§5)。 */
  function preview(text) {
    const format = detect(text);
    const rows = format === 'csv' ? parseCSV(text) : parseText(text);
    // 母任務檢查:以固定點迭代處理連鎖失效(母任務那列失效 → 其子任務也一併失效),
    // 確保預覽與實際建立一致。
    const rank = QF.data.CONFIG.diffRank;
    let changed = true;
    while (changed) {
      changed = false;
      const okRows = rows.filter((r) => r.ok);
      const names = new Set(okRows.map((r) => r.task.名稱));
      const byName = {}; okRows.forEach((r) => { if (!(r.task.名稱 in byName)) byName[r.task.名稱] = r.task; });
      for (const r of rows) {
        if (!r.ok || !r.task.母任務名) continue;
        const p = r.task.母任務名;
        if (!names.has(p) && !findExistingByName(p)) {
          r.ok = false; r.error = `找不到母任務「${p}」(不在本批次,也非既有任務)`; changed = true; continue;
        }
        const parent = names.has(p) ? byName[p] : findExistingByName(p);
        if (parent.類型 === '每日' || parent.類型 === '週期') {
          r.ok = false; r.error = `母任務「${p}」為每日/週期,不可作為母任務`; changed = true; continue;
        }
        if (rank(r.task.難度) > rank(parent.難度)) {
          r.ok = false; r.error = `子任務級別(${r.task.難度})不可高於母任務「${p}」(${parent.難度})`; changed = true; continue;
        }
      }
    }
    // 循環偵測(§5):本批次內母任務關係成環 → 標錯
    const parentNameOf = {}; rows.forEach((r) => { if (r.ok && r.task.母任務名) parentNameOf[r.task.名稱] = r.task.母任務名; });
    for (const r of rows) {
      if (!r.ok || !r.task.母任務名) continue;
      const seen = new Set([r.task.名稱]); let cur = r.task.母任務名;
      while (cur && parentNameOf[cur]) {
        if (seen.has(cur)) { r.ok = false; r.error = '母任務關係形成循環'; break; }
        seen.add(cur); cur = parentNameOf[cur];
      }
    }
    // 重複判定(§5):比對現有未封存任務的「名稱 + 截止日 + 母任務名」
    //  - 'exact' 三者皆同 → 完全重複,不建立(commit 一律略過)
    //  - 'name'  僅同名   → 可能重複,預覽警示,由使用者決定是否略過
    for (const r of rows) if (r.ok) r.dupType = classifyDup(r.task);
    return { format, rows };
  }

  /** 依「名稱 + 截止日 + 母任務名」對照既有任務 → 'exact' / 'name' / null */
  function classifyDup(f) {
    const T = QF.systems.tasks;
    const same = char().tasks.filter((t) => t.狀態 !== '封存' && t.名稱 === f.名稱);
    if (!same.length) return null;
    const exact = same.some((t) => (t.截止日 || null) === (f.截止日 || null) && T.taskParentName(t) === (f.母任務名 || null));
    return exact ? 'exact' : 'name';
  }

  /** 預覽結果 → 確認寫入(§5)。以工作佇列拓樸建立:母任務先於子任務;每列各建一次;循環保護。
   * opts.skipExisting=true → 略過名稱已存在(未封存)的列(子任務仍會關聯到既有同名母任務)。 */
  function commit(rows, opts) {
    let okRows = rows.filter((r) => r.ok && r.dupType !== 'exact'); // 完全重複一律不建
    if (opts && opts.skipExisting) okRows = okRows.filter((r) => r.dupType !== 'name'); // 選擇性略過同名
    const batchNames = new Set(okRows.map((r) => r.task.名稱));
    const nameToId = {}; // 名稱 → 首次建立的 id(供子任務關聯)
    const created = [];
    const createOne = (f) => {
      const 母任務id = f.母任務名 ? (nameToId[f.母任務名] || (findExistingByName(f.母任務名) || {}).id || null) : null;
      const t = QF.systems.tasks.create({
        名稱: f.名稱, 描述: f.描述 || '', 類型: f.類型, 難度: f.難度,
        截止日: f.截止日 || null, 標籤: f.標籤 || [], 母任務id,
        intervalDays: f.intervalDays || null, weekdays: f.weekdays || [],
      });
      if (nameToId[f.名稱] == null) nameToId[f.名稱] = t.id;
      created.push(t);
    };
    // 母任務在本批次且尚未建立 → 先跳過,待其建立後再建;反覆掃描直到無進展
    const pending = okRows.slice();
    let progress = true;
    while (pending.length && progress) {
      progress = false;
      for (let i = 0; i < pending.length;) {
        const f = pending[i].task;
        const waiting = f.母任務名 && batchNames.has(f.母任務名) && nameToId[f.母任務名] == null;
        if (waiting) { i++; continue; }
        createOne(f); pending.splice(i, 1); progress = true;
      }
    }
    pending.forEach((r) => createOne(r.task)); // 殘留(循環相依)→ 以既有母任務或無母任務建立
    return created;
  }

  return { detect, parseCSV, parseText, preview, commit };
})();
