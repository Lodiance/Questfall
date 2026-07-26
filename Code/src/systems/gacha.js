/**
 * systems/gacha — 抽卡引擎(§9)
 */
QF.systems.gacha = (() => {
  const C = () => QF.data.CONFIG;
  const char = () => QF.core.state.char();
  const ORDER = ['普通', '稀有', '史詩', '傳說', '禁忌'];

  let index = null;
  function buildIndex() {
    index = {};
    const pools = QF.data.GACHA_POOLS || {};
    for (const cid in pools) (pools[cid] || []).forEach((it) => { if (it && it.id) index[it.id] = it; });
    (QF.data.STARTER_WEAPONS || []).forEach((it) => { if (it && it.id) index[it.id] = it; }); // §8.2 見習武器
    (QF.data.EXTRA_WEAPONS || []).forEach((it) => { if (it && it.id) index[it.id] = it; });   // §9.8 異種武器(鐮刀)
    (QF.data.ARMOR || []).forEach((it) => { if (it && it.id) index[it.id] = it; });             // 防具
  }
  function itemRef(ref) { if (!index) buildIndex(); return index[ref] || null; }
  function poolOf(cid) { return (QF.data.GACHA_POOLS || {})[cid] || []; }

  /** 有效機率:無禁忌條目的池,0.05% 併入傳說(§9.2) */
  /** §9.7 塔機率隨層數遞增(低層弱於大陸、高層反超) */
  function towerRates() {
    const floor = char().tower.floor || 1;
    const pLegend = Math.min(0.015 + floor * 0.0004, 0.06);
    const pEpic = Math.min(0.06 + floor * 0.0015, 0.20);
    const pRareUp = Math.min(0.30 + floor * 0.003, 0.60);
    const pRare = Math.max(0, pRareUp - pEpic - pLegend);
    return { 普通: Math.max(0, 1 - pRareUp), 稀有: pRare, 史詩: pEpic, 傳說: pLegend, 禁忌: 0 };
  }
  function ratesFor(cid) {
    if (cid === 'tower') return towerRates();
    const b = C().gacha.baseRates;
    const r = { 普通: b.普通, 稀有: b.稀有, 史詩: b.史詩, 傳說: b.傳說, 禁忌: b.禁忌 };
    if (!poolOf(cid).some((i) => i.稀有度 === '禁忌')) { r.傳說 += r.禁忌; r.禁忌 = 0; }
    return r;
  }
  /** 顯示用機率表(不含禁忌;§9.2)*/
  function displayRates(cid) {
    const r = ratesFor(cid);
    return [['普通', r.普通], ['稀有', r.稀有], ['史詩', r.史詩], ['傳說', r.傳說]];
  }

  function ensurePity(cid) {
    const c = char();
    if (!c.pity[cid]) c.pity[cid] = { rare: 0, epic: 0, legend: 0 };
    return c.pity[cid];
  }
  function pityThresholds(cid) {
    if (cid === 'tower') { // §9.7 門檻隨層遞減(每 20 層各 −1;有下限)
      const red = Math.floor((char().tower.floor || 1) / 20);
      return { rare: Math.max(6, 10 - red), epic: Math.max(20, 40 - red), legend: Math.max(50, 90 - red) };
    }
    return C().gacha.pity[cid] || { rare: 10, epic: 50, legend: 120 };
  }
  function pityStatus(cid) {
    const p = ensurePity(cid); const t = pityThresholds(cid);
    return { rare: { cur: p.rare, max: t.rare }, epic: { cur: p.epic, max: t.epic }, legend: { cur: p.legend, max: t.legend } };
  }

  function rollRarity(cid) {
    const r = ratesFor(cid); const x = Math.random(); let acc = 0;
    for (const k of ORDER) { acc += r[k] || 0; if (x < acc) return k; }
    return '普通';
  }

  /** 探險值滿 100 自動轉券(§9.1;綁駐紮地池)*/
  function convertExplorePoints() {
    const c = char(); const per = C().gacha.explorePerTicket; const cid = c.currentContinent || 'c1';
    let made = 0;
    while (c.explorePoints >= per) { c.explorePoints -= per; c.tickets[cid] = (c.tickets[cid] || 0) + 1; made++; }
    if (made) QF.core.events.emit('tickets:changed', { continent: cid, made });
    return made;
  }

  function addCodex(item) {
    const s = QF.core.state.save;
    const key = item.類型 === '寵物' ? 'pets' : 'weapons';
    if (!s.codex[key].includes(item.id)) s.codex[key].push(item.id);
  }

  /** 抽一次(§9.2–9.5) */
  function draw(cid) {
    const c = char();
    if ((c.tickets[cid] || 0) < 1) return { ok: false, msg: '抽卡券不足' };
    c.tickets[cid] -= 1;

    const p = ensurePity(cid); const t = pityThresholds(cid);
    p.rare++; p.epic++; p.legend++;
    let rarity = rollRarity(cid); let ri = ORDER.indexOf(rarity);
    if (p.legend >= t.legend && ri < 3) rarity = '傳說';
    else if (p.epic >= t.epic && ri < 2) rarity = '史詩';
    else if (p.rare >= t.rare && ri < 1) rarity = '稀有';
    ri = ORDER.indexOf(rarity);
    if (ri >= 1) p.rare = 0; if (ri >= 2) p.epic = 0; if (ri >= 3) p.legend = 0;

    const pool = poolOf(cid); let item = null;
    if (rarity === '傳說' && Math.random() < C().gacha.petShareOfLegend) {
      const pets = pool.filter((i) => i.類型 === '寵物' && i.稀有度 === '傳說');
      if (pets.length) item = pets[(Math.random() * pets.length) | 0];
    }
    if (!item) {
      let cands = pool.filter((i) => i.稀有度 === rarity && i.類型 !== '寵物');
      for (let k = ri; k >= 0 && !cands.length; k--) cands = pool.filter((i) => i.稀有度 === ORDER[k] && i.類型 !== '寵物');
      if (!cands.length) return { ok: false, msg: '獎池為空' };
      item = cands[(Math.random() * cands.length) | 0];
    }

    addCodex(item);
    let isNew = false, dup = false;
    if (item.類型 === '寵物') {
      if (!(c.inventory.pets || []).some((pt) => pt.ref === item.id)) { c.inventory.pets.push({ iid: QF.core.utils.uuid(), ref: item.id, level: 1, exp: 0 }); isNew = true; }
    } else if (!(c.inventory.weapons || []).some((w) => w.ref === item.id)) {
      const inst = { iid: QF.core.utils.uuid(), ref: item.id, level: 0, breakthrough: 0 };
      if (cid === 'tower') inst.towerFloor = c.tower.floor || 1; // §9.7 ATK 依取得層數
      c.inventory.weapons.push(inst); isNew = true;
    } else {
      // §9.5 重複武器 → 對應階級「通用突破石」(可再合成為類型石)
      const tier = C().forge.btTierByRarity[item.稀有度] || 'coarse';
      const cnt = C().forge.btDupeStone[item.稀有度] || 1;
      const sid = 'bt_uni_' + tier;
      const m = c.inventory.materials || (c.inventory.materials = {});
      m[sid] = (m[sid] || 0) + cnt; dup = true;
    }

    QF.core.state.persist();
    const res = { ok: true, rarity, item, isNew, dup };
    QF.core.events.emit('gacha:result', res);
    return res;
  }

  /** 合併一份獎池 map { 大陸id: [條目…] } 進 GACHA_POOLS(同 id 覆蓋,否則新增)*/
  function mergePoolMap(map) {
    const pools = QF.data.GACHA_POOLS || (QF.data.GACHA_POOLS = {});
    let added = 0, updated = 0;
    for (const cid in map) {
      const arr = map[cid]; if (!Array.isArray(arr)) continue;
      const dest = pools[cid] || (pools[cid] = []);
      arr.forEach((it) => {
        if (!it || !it.id) return;
        const i = dest.findIndex((x) => x.id === it.id);
        if (i >= 0) { dest[i] = it; updated++; } else { dest.push(it); added++; }
      });
    }
    index = null; // 強制重建索引(itemRef 下次呼叫時重建)
    return { added, updated };
  }

  /** 開機時把存檔內已匯入的獎池重新併回 GACHA_POOLS(§9.5)*/
  function applyImportedPools() {
    const save = QF.core.state.save;
    if (!save || !Array.isArray(save.importedPools)) return;
    save.importedPools.forEach((m) => mergePoolMap(m));
  }

  /** 匯入獎池 JSON 合併(§9.5)。接受 { 大陸id:[…] } 或 { pools:{…} };存檔保留、開機重載 */
  function importPools(json) {
    let raw;
    try { raw = typeof json === 'string' ? JSON.parse(json) : json; }
    catch (e) { return { ok: false, msg: 'JSON 格式錯誤:' + e.message }; }
    const map = raw && raw.pools ? raw.pools : raw;
    if (!map || typeof map !== 'object' || Array.isArray(map)) return { ok: false, msg: '格式需為 { 大陸id: [條目…] }' };
    let count = 0;
    for (const cid in map) if (Array.isArray(map[cid])) count += map[cid].filter((x) => x && x.id).length;
    if (!count) return { ok: false, msg: '找不到任何有效條目(每筆需含 id)' };
    const res = mergePoolMap(map);
    const save = QF.core.state.save;
    (save.importedPools || (save.importedPools = [])).push(map);
    QF.core.state.persist();
    QF.core.events.emit('gacha:poolsImported', res);
    return { ok: true, ...res };
  }

  return { convertExplorePoints, draw, displayRates, pityStatus, importPools, applyImportedPools, itemRef, ratesFor };
})();
