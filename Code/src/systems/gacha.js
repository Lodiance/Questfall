/**
 * systems/gacha — 抽卡引擎(§9)
 * 分池:draw(cid, category) category=weapon/armor/pet/material;券共用、各(池,品類)獨立保底。
 * armor 抽自 QF.data.ARMOR;material 池必得通用石+基礎材料;未命中該稀有度 → 通用石保底。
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
  /** §9.2.1 分池機率(v1.3.5 起 category 感知):寵物分類走獨立的 petPool 機率表 ——
   *  各大陸池的武器機率表是為「常見到稀有」的完整分佈設計的,寵物池目前只有傳說一階,
   *  套同一張表命中率會被壓到 ~2%(見 CONFIG.gacha.petPool 註解)。 */
  function ratesFor(cid, category) {
    if (category === 'pet') return C().gacha.petPool.rates;
    if (cid === 'tower') return towerRates();
    const b = C().gacha.baseRates;
    const r = { 普通: b.普通, 稀有: b.稀有, 史詩: b.史詩, 傳說: b.傳說, 禁忌: b.禁忌 };
    if (!poolOf(cid).some((i) => i.稀有度 === '禁忌')) { r.傳說 += r.禁忌; r.禁忌 = 0; }
    return r;
  }
  /** 顯示用機率表(不含禁忌;§9.2)。0% 的稀有度(如 v1.3.5 寵物池的稀有/史詩)由呼叫端過濾掉。 */
  function displayRates(cid, category) {
    const r = ratesFor(cid, category);
    return [['普通', r.普通], ['稀有', r.稀有], ['史詩', r.史詩], ['傳說', r.傳說]];
  }

  function ensurePity(cid) {
    const c = char();
    if (!c.pity[cid]) c.pity[cid] = { rare: 0, epic: 0, legend: 0 };
    return c.pity[cid];
  }
  function pityThresholds(cid, category) {
    if (category === 'pet') return C().gacha.petPool.pity;
    if (cid === 'tower') { // §9.7 門檻隨層遞減(每 20 層各 −1;有下限)
      const red = Math.floor((char().tower.floor || 1) / 20);
      return { rare: Math.max(6, 10 - red), epic: Math.max(20, 40 - red), legend: Math.max(50, 90 - red) };
    }
    return C().gacha.pity[cid] || { rare: 10, epic: 50, legend: 120 };
  }
  function pityStatus(cid, category) {
    const pkey = (!category || category === 'weapon') ? cid : cid + ':' + category;
    const p = ensurePity(pkey); const t = pityThresholds(cid, category);
    return { rare: { cur: p.rare, max: t.rare }, epic: { cur: p.epic, max: t.epic }, legend: { cur: p.legend, max: t.legend } };
  }

  function rollRarity(cid, category) {
    const r = ratesFor(cid, category); const x = Math.random(); let acc = 0;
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
    const key = item.類型 === '寵物' ? 'pets' : (item.類型 === '防具' ? 'armor' : 'weapons');
    if (!Array.isArray(s.codex[key])) s.codex[key] = [];
    if (!s.codex[key].includes(item.id)) s.codex[key].push(item.id);
  }

  /** §9 分池:各池可抽的品類。裝備=武器、防具=護甲、寵物、素材 */
  function bannerCategories(cid) {
    const pool = poolOf(cid);
    const out = [{ key: 'weapon', label: '裝備' }];
    if ((QF.data.ARMOR || []).some((a) => a.所屬大陸 === cid)) out.push({ key: 'armor', label: '防具' });
    if (pool.some((i) => i.類型 === '寵物')) out.push({ key: 'pet', label: '寵物' });
    out.push({ key: 'material', label: '素材' });
    return out;
  }
  /** 某品類 + 稀有度的候選條目 */
  function candidatesFor(cid, category, rarity) {
    if (category === 'armor') return (QF.data.ARMOR || []).filter((a) => a.所屬大陸 === cid && a.稀有度 === rarity);
    const pool = poolOf(cid); const wantPet = category === 'pet';
    return pool.filter((i) => i.稀有度 === rarity && (wantPet ? i.類型 === '寵物' : i.類型 === '武器'));
  }
  /** 未命中 / 素材池 → 給對應階級通用突破石(素材池另給基礎材料)*/
  function grantStoneResult(rarity, withBasic) {
    const c = char();
    const tier = C().forge.btTierByRarity[rarity] || 'coarse';
    const cnt = C().forge.btDupeStone[rarity] || 1;
    const sid = 'bt_uni_' + tier;
    const m = c.inventory.materials || (c.inventory.materials = {});
    m[sid] = (m[sid] || 0) + cnt;
    let extra = '';
    if (withBasic) { const b = cnt * 2; m.mat_iron = (m.mat_iron || 0) + b; extra = QF.i18n.fmt(' + ⛓️鐵料 ×{n}', { n: b }); }
    QF.core.state.persist();
    const meta = (QF.data.MATERIALS || {})[sid] || {};
    const item = { id: sid, 名稱: (meta.名稱 || sid) + ' ×' + cnt + extra, 圖示: meta.圖示 || '🧿', 稀有度: rarity, 類型: '材料' };
    const res = { ok: true, rarity, item, isNew: false, dup: true, kind: 'material' };
    QF.core.events.emit('gacha:result', res);
    return res;
  }

  /** 靜靜地把對應階級通用突破石加進背包(不建立獨立結果物件)——
   *  用於「已滿星的重複寵物」這種仍要有補償、但主結果就是那隻寵物本身的情況(§10)。 */
  function grantUniStoneSilent(rarity) {
    const c = char();
    const tier = C().forge.btTierByRarity[rarity] || 'coarse';
    const cnt = C().forge.btDupeStone[rarity] || 1;
    const m = c.inventory.materials || (c.inventory.materials = {});
    m['bt_uni_' + tier] = (m['bt_uni_' + tier] || 0) + cnt;
  }

  /** §9.5 v1.3.5:重複武器/防具的「自動分解」選配(預設關,見 save.settings.autoDismantleDupe)。
   *  關閉時重複一律保留在背包,由玩家自己決定何時拆;開啟且稀有度在門檻內才立即分解。
   *  直接呼叫 forge.dismantle*,單一產出來源(uni 突破石 + 基礎材料),不另外複製一套邏輯。 */
  function applyAutoDismantle(kind, iid, item) {
    const setCfg = ((QF.core.state.save || {}).settings || {}).autoDismantleDupe;
    if (!setCfg || !setCfg.enabled) return null;
    const within = ORDER.indexOf(item.稀有度) <= ORDER.indexOf(setCfg.maxRarity || '稀有');
    if (!within) return null;
    const r = kind === 'armor' ? QF.systems.forge.dismantleArmor(iid) : QF.systems.forge.dismantle(iid);
    return (r && r.ok) ? r : null;
  }

  /** 抽一次(§9.2–9.5)。category:weapon(預設)/armor/pet/material。券共用、各(池,品類)獨立保底 */
  function draw(cid, category) {
    category = category || 'weapon';
    const c = char();
    if ((c.tickets[cid] || 0) < 1) return { ok: false, msg: '抽卡券不足' };
    c.tickets[cid] -= 1;

    const pkey = category === 'weapon' ? cid : cid + ':' + category;
    const p = ensurePity(pkey); const t = pityThresholds(cid, category);
    p.rare++; p.epic++; p.legend++;
    let rarity = rollRarity(cid, category); let ri = ORDER.indexOf(rarity);
    if (p.legend >= t.legend && ri < 3) rarity = '傳說';
    else if (p.epic >= t.epic && ri < 2) rarity = '史詩';
    else if (p.rare >= t.rare && ri < 1) rarity = '稀有';
    ri = ORDER.indexOf(rarity);
    if (ri >= 1) p.rare = 0; if (ri >= 2) p.epic = 0; if (ri >= 3) p.legend = 0;

    if (category === 'material') return grantStoneResult(rarity, true); // 素材池:必得材料

    let cands = candidatesFor(cid, category, rarity);
    for (let k = ri; k >= 0 && !cands.length; k--) cands = candidatesFor(cid, category, ORDER[k]);
    if (!cands.length) return grantStoneResult(rarity, false); // 該池此稀有度無條目 → 通用石保底

    const item = cands[(Math.random() * cands.length) | 0];
    addCodex(item);
    let isNew = false, dup = false, extra = {};
    if (item.類型 === '寵物') {
      const owned = (c.inventory.pets || []).find((pt) => pt.ref === item.id);
      if (!owned) {
        c.inventory.pets.push({ iid: QF.core.utils.uuid(), ref: item.id, level: 1, exp: 0, star: 0, dupProgress: 0 });
        isNew = true;
      } else {
        dup = true;
        const r = QF.systems.pets.onDuplicate(item.id); // §10:自動升星或(滿星)由呼叫端補通用石
        if (r.maxed) { grantUniStoneSilent(item.稀有度); extra = { petMaxed: true }; }
        else extra = { petStarred: !!r.starred, petStar: r.star };
      }
    } else if (item.類型 === '防具') {
      const bag = c.inventory.armorBag || (c.inventory.armorBag = []);
      const already = bag.some((a) => a.ref === item.id);
      const iid = QF.core.utils.uuid();
      bag.push({ iid, ref: item.id, level: 0, breakthrough: 0 });
      isNew = !already; dup = already;
      if (already) { const r = applyAutoDismantle('armor', iid, item); if (r) extra = { autoDismantled: true, autoYield: r.got }; }
    } else {
      const already = (c.inventory.weapons || []).some((w) => w.ref === item.id);
      const iid = QF.core.utils.uuid();
      const inst = { iid, ref: item.id, level: 0, breakthrough: 0 };
      if (cid === 'tower') inst.towerFloor = c.tower.floor || 1; // §9.7 ATK 依取得層數
      c.inventory.weapons.push(inst);
      isNew = !already; dup = already;
      if (already) { const r = applyAutoDismantle('weapon', iid, item); if (r) extra = { autoDismantled: true, autoYield: r.got }; }
    }

    QF.core.state.persist();
    const res = Object.assign({ ok: true, rarity, item, isNew, dup }, extra);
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

  /**
   * 匯入獎池 JSON(§9.5)—— 多人連線版已停用。
   *
   * 原本可讓玩家把自訂武器/寵物/圖紙塞進自己的抽卡池。單機時代那是自訂功能,
   * 但存檔上雲、好友排行榜共用同一份戰力數字之後,它等於「自己發裝備給自己」,
   * 對其他玩家不公平,故一併關閉 UI 入口與此函式本體(後者防 console 直接呼叫)。
   *
   * applyImportedPools() 刻意保留:舊存檔可能已匯入過條目並實際持有該裝備,
   * 若不再併回獎池定義,itemRef 會查不到而讓玩家背包裡的東西顯示異常。
   */
  function importPools() {
    return { ok: false, msg: '獎池匯入已停用' };
  }

  /** 該池寵物收集度(抽卡頁寵物分頁用):種類 owned/total、星級 stars/maxStars(§10) */
  function petPoolProgress(cid) {
    const c = char();
    const species = poolOf(cid).filter((i) => i.類型 === '寵物');
    const total = species.length;
    const owned = c.inventory.pets.filter((p) => species.some((s) => s.id === p.ref));
    const starMax = C().pet.starMax;
    return { owned: owned.length, total, stars: owned.reduce((s, p) => s + (p.star || 0), 0), maxStars: total * starMax };
  }

  return { convertExplorePoints, draw, displayRates, pityStatus, bannerCategories, importPools, applyImportedPools, itemRef, ratesFor, petPoolProgress };
})();
