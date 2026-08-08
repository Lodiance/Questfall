/**
 * systems/forge — 武器強化/突破、背包與裝備(§9.6、§8.2)
 */
QF.systems.forge = (() => {
  const C = () => QF.data.CONFIG;
  const char = () => QF.core.state.char();

  /** 池條目查詢(所有大陸池索引;gacha 建索引) */
  function itemRef(ref) { return QF.systems.gacha.itemRef(ref); }

  function coeff(cid) {
    const cont = (QF.data.CONTINENTS || []).find((x) => x.id === cid);
    return cont ? cont.難度係數 : 1;
  }
  /** 套用大陸難度係數 + 突破加成後的基礎 ATK */
  function effectiveBase(item, breakthrough) {
    const base = Math.round(item.基礎ATK * coeff(item.所屬大陸));
    return Math.round(base * (1 + (breakthrough || 0) * C().forge.breakthroughAtkCapBonus));
  }

  /** §9.6.1 武器實體目前 ATK = round( base × [ (1 + 0.10×突破數) + M(強化等級) ] )
   *  ——「累積後才取整」,不再每級各自取整;M(L) 對所有稀有度相同,故 ATK 與 base 嚴格成正比。 */
  function weaponATK(inst) {
    const item = itemRef(inst.ref);
    if (!item) return 0;
    const scale = item.所屬大陸 === 'tower' ? C().tower.atkScale(inst.towerFloor || 1) : coeff(item.所屬大陸);
    const base = Math.round(item.基礎ATK * scale);
    const bt = (inst.breakthrough || 0) * C().forge.breakthroughAtkCapBonus;
    return Math.round(base * (1 + bt + C().forge.atkMultAtLevel(inst.level || 0)));
  }

  /** 池條目在「還沒入手」時的 ATK(製作預覽用,§9.8.1):等同 level 0 / 突破 0 的實例 */
  function previewATK(item) {
    if (!item) return 0;
    const scale = item.所屬大陸 === 'tower' ? C().tower.atkScale(char().tower.floor || 1) : coeff(item.所屬大陸);
    return Math.round(item.基礎ATK * scale);
  }

  function findW(id) { return (char().inventory.weapons || []).find((w) => w.iid === id); }
  /** 該稀有度的「原始」強化上限(不含突破加成) */
  function baseCap(inst) { const item = itemRef(inst.ref); return (item && C().forge.enhanceCap[item.稀有度]) || 10; }
  /** §9.6.2 每次突破 enhanceCap +2 —— 突破真的打開天花板,而不只是加數值 */
  function enhanceCap(inst) { return baseCap(inst) + (inst.breakthrough || 0) * C().forge.breakthroughCapBonus; }
  /** §9.6.1 從第幾級起需要稀有強化石(相對該稀有度原始上限,不再是寫死的絕對等級) */
  function rareStoneFrom(inst) { return Math.ceil(baseCap(inst) * C().forge.rareStoneCapRatio); }

  /** §9.8.2 投入帳本:每次強化/突破把「實際扣掉的量」記進實例。
   *  不用公式回推的理由:成本曲線之後還會調,回推會讓返還與當初投入對不上(過貴→套利、過便宜→老玩家吃虧)。 */
  function spentOf(inst) {
    if (!inst.spent) inst.spent = { stones: 0, rareStones: 0, gold: 0, mats: {} };
    if (!inst.spent.mats) inst.spent.mats = {};
    return inst.spent;
  }
  function addSpent(inst, cost) {
    const s = spentOf(inst);
    s.stones += cost.stones || 0; s.rareStones += cost.rareStones || 0; s.gold += cost.gold || 0;
    for (const m in (cost.mats || {})) s.mats[m] = (s.mats[m] || 0) + cost.mats[m];
  }

  /** 強化 L→L+1 成本(§9.6:n=目標等級)*/
  function enhanceCost(inst) {
    const n = (inst.level || 0) + 1;
    return { stones: C().forge.stoneCost(n), gold: C().forge.goldCost(n), rareStones: n > rareStoneFrom(inst) ? 1 : 0 };
  }

  function enhance(instanceId) {
    const c = char(); const inst = findW(instanceId);
    if (!inst) return { ok: false, msg: '找不到武器' };
    if ((inst.level || 0) >= enhanceCap(inst)) return { ok: false, msg: '已達強化上限' };
    const cost = enhanceCost(inst);
    if (c.stones < cost.stones) return { ok: false, msg: '強化石不足' };
    if (c.gold < cost.gold) return { ok: false, msg: '金幣不足' };
    if (cost.rareStones > 0 && c.rareStones < cost.rareStones) return { ok: false, msg: '稀有強化石不足' };
    c.stones -= cost.stones; c.gold -= cost.gold; c.rareStones -= cost.rareStones;
    inst.level = (inst.level || 0) + 1;
    addSpent(inst, cost);
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
    return { ok: true };
  }

  // ----- §9.5 突破素材(類型突破石 + 基礎材料;不再需要同款重複武器)-----
  function btCat(item) { return item ? C().forge.btCatBySubtype[item.子類型] || null : null; }
  function btTier(item) { return item ? (C().forge.btTierByRarity[item.稀有度] || 'coarse') : 'coarse'; }
  function btStoneId(item) { const cat = btCat(item); return cat ? 'bt_' + cat + '_' + btTier(item) : null; }
  function matMeta(id) { return (QF.data.MATERIALS || {})[id] || { 名稱: id, 圖示: '' }; }
  /** 依池條目取得對應「類型突破石」名稱(圖鑑用;無對應則 null) */
  function btStoneNameForItem(item) { const id = btStoneId(item); return id ? matMeta(id).名稱 : null; }

  /** 突破所需材料明細(供 UI/系統共用):回傳 { item, cat, tier, stoneId, n, maxed, need[], ok } */
  function btInfo(inst) {
    const item = itemRef(inst.ref); if (!item) return null;
    const cat = btCat(item), tier = btTier(item), stoneId = btStoneId(item);
    const maxed = (inst.breakthrough || 0) >= C().forge.breakthroughMax;
    /** §9.6.2「強化撞牆 → 突破 → 再強化」:必須先強化到當前突破階段的上限,才能進行下一次突破 */
    const levelLocked = !maxed && (inst.level || 0) < enhanceCap(inst);
    const n = (inst.breakthrough || 0) + 1;
    const mats = char().inventory.materials || {};
    const need = [];
    if (!maxed && stoneId) {
      const cost = C().forge.btCost(n, tier);
      need.push({ id: stoneId, need: cost.stone, have: mats[stoneId] || 0, 名稱: matMeta(stoneId).名稱, 圖示: matMeta(stoneId).圖示 });
      for (const m in cost.mats) need.push({ id: m, need: cost.mats[m], have: mats[m] || 0, 名稱: matMeta(m).名稱, 圖示: matMeta(m).圖示 });
    }
    const ok = !maxed && !levelLocked && !!stoneId && need.every((x) => x.have >= x.need);
    return { item, cat, tier, stoneId, n, maxed, levelLocked, need, ok };
  }

  /** 突破:消耗對應類型突破石 + 基礎材料,ATK 上限 +10%,最多 5 次(§9.5)。
   *  §9.6.2 需先強化至當前上限(enhanceCap)才能突破,形成「強化撞牆 → 突破 → 再強化」的循環。 */
  function breakthrough(instanceId) {
    const c = char(); const inst = findW(instanceId);
    if (!inst) return { ok: false, msg: '找不到武器' };
    const info = btInfo(inst);
    if (!info) return { ok: false, msg: '找不到武器資料' };
    if (info.maxed) return { ok: false, msg: '已達突破上限' };
    if (info.levelLocked) return { ok: false, msg: '需先強化至目前上限才能突破' };
    if (!info.stoneId) return { ok: false, msg: '此武器類型無對應突破石' };
    const mats = c.inventory.materials || (c.inventory.materials = {});
    for (const x of info.need) if ((mats[x.id] || 0) < x.need) return { ok: false, msg: `${x.名稱}不足(需 ${x.need})` };
    const spentMats = {};
    for (const x of info.need) { mats[x.id] -= x.need; spentMats[x.id] = (spentMats[x.id] || 0) + x.need; }
    addSpent(inst, { mats: spentMats });
    inst.breakthrough = (inst.breakthrough || 0) + 1;
    const affix = grantAffixIfDue(inst); // §9.6.2 每 2 次突破解一個詞條槽
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
    return { ok: true, affix };
  }

  // ----- §9.6.2 詞條(突破的「質變」層)-----
  function affixSlots(inst) { return Math.floor((inst.breakthrough || 0) / C().forge.affixPerBreakthrough); }
  function affixById(id) { return C().forge.affixPool.find((a) => a.id === id) || null; }
  function affixesOf(inst) { return (inst && inst.affixes ? inst.affixes : []).map(affixById).filter(Boolean); }
  function grantAffixIfDue(inst) {
    const list = inst.affixes || (inst.affixes = []);
    if (list.length >= affixSlots(inst)) return null;
    const pool = C().forge.affixPool.filter((a) => !list.includes(a.id)); // 同一把不重複同詞條
    if (!pool.length) return null;
    const pick = pool[(Math.random() * pool.length) | 0];
    list.push(pick.id);
    return pick;
  }
  /** 目前裝備武器的詞條加成(依 type 累加;與寵物/套裝被動同套用方式) */
  function affixBonus(type) {
    return affixesOf(equippedInstance()).reduce((s, a) => s + (a.type === type ? a.value : 0), 0);
  }

  /** 通用石 → 類型石 合成(§9.5)。cat=劍/刃/…(非 uni),tier=coarse/fine/myth */
  function convertCost(cat, tier) {
    const recipe = C().forge.btConvert[tier] || {};
    const mats = char().inventory.materials || {};
    return Object.keys(recipe).map((k) => {
      const id = k === 'uni' ? 'bt_uni_' + tier : k;
      return { id, need: recipe[k], have: mats[id] || 0, 名稱: matMeta(id).名稱, 圖示: matMeta(id).圖示 };
    });
  }
  function convertStone(cat, tier) {
    const c = char();
    const outId = 'bt_' + cat + '_' + tier;
    if (cat === 'uni' || !(QF.data.MATERIALS || {})[outId]) return { ok: false, msg: '無此突破石' };
    if (!C().forge.btConvert[tier]) return { ok: false, msg: '無此合成配方' };
    const mats = c.inventory.materials || (c.inventory.materials = {});
    const cost = convertCost(cat, tier);
    for (const x of cost) if ((mats[x.id] || 0) < x.need) return { ok: false, msg: `${x.名稱}不足` };
    for (const x of cost) mats[x.id] -= x.need;
    mats[outId] = (mats[outId] || 0) + 1;
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
    return { ok: true, ref: outId };
  }

  /** 裝備武器(不限職業;本職類型才吃流派被動與 Boss +10%,§8.2) */
  function equip(instanceId) {
    const c = char(); const inst = findW(instanceId);
    if (!inst) return;
    c.equippedWeapon = inst.iid;
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
  }

  /** 卸下武器(可赤手;總攻擊力只剩基礎值 + 防具) */
  function unequip() {
    const c = char();
    c.equippedWeapon = null;
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
  }

  function equippedInstance() {
    const c = char();
    return (c.inventory.weapons || []).find((w) => w.iid === c.equippedWeapon) || null;
  }

  /** 是否裝備本職武器(被動生效判定;P2c 職業上線後生效) */
  function isMainClassWeapon(inst) {
    inst = inst || equippedInstance();
    const c = char();
    if (!inst || !c.class) return false;
    const cls = QF.systems.classes.classById(c.class); // 含上位/隱藏職(§8.4)
    const item = itemRef(inst.ref);
    return !!(cls && item && (cls.武器類型 === item.子類型));
  }

  /** §9.8 武器製作 */
  function recipeById(id) { return (QF.data.RECIPES || []).find((r) => r.id === id); }
  function canCraft(r) {
    const c = char(); const mats = c.inventory.materials || {};
    if (c.gold < (r.金幣 || 0)) return false;
    for (const m in r.材料) if ((mats[m] || 0) < r.材料[m]) return false;
    return true;
  }
  function craft(bpId) {
    const c = char();
    if (!(c.inventory.blueprints || []).includes(bpId)) return { ok: false, msg: '尚未取得此圖紙' };
    const r = recipeById(bpId); if (!r) return { ok: false, msg: '無此配方' };
    if (!canCraft(r)) return { ok: false, msg: '材料或金幣不足' };
    const mats = c.inventory.materials || (c.inventory.materials = {});
    for (const m in r.材料) mats[m] -= r.材料[m];
    c.gold -= r.金幣 || 0;
    const iid = QF.core.utils.uuid();
    c.inventory.weapons.push({ iid, ref: r.產出武器, level: 0, breakthrough: 0 });
    const s = QF.core.state.save; if (!s.codex.weapons.includes(r.產出武器)) s.codex.weapons.push(r.產出武器);
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
    return { ok: true, ref: r.產出武器 };
  }
  /** 依稀有度預覽拆解「基礎」部分(不含投入返還) */
  function dismantlePreview(rarity) { return (C().dismantle[rarity]) || {}; }

  /**
   * §9.8.2 拆解返還 = 稀有度基礎表 + 投入帳本 × 回收率(全部向下取整)。
   * 舊制只查稀有度表,完全忽略 level 與 breakthrough —— +15 的傳說拆出來跟剛抽到的 +0 一模一樣。
   * 回傳 { base:{}, refund:{ mats:{}, stones, rareStones, gold }, total:{} } 供 UI 分兩段顯示。
   */
  function dismantleYield(inst) {
    const item = itemRef(inst.ref) || {};
    const R = C().dismantleRefund;
    const base = Object.assign({}, (C().dismantle[item.稀有度]) || {});
    // §9.5 v1.3.5:拆解一律補發對應階級通用突破石(不分是否持有同款)——
    // 重複武器/防具改為保留在背包,原本「重複自動轉石」的產出改成「玩家自己選時機拆解」拿到,
    // 經濟總量與舊制等價,只是主導權交回玩家(見 Spec §9.5)。
    const uniTier = C().forge.btTierByRarity[item.稀有度] || 'coarse';
    const uniCnt = C().forge.btDupeStone[item.稀有度] || 0;
    if (uniCnt > 0) base['bt_uni_' + uniTier] = (base['bt_uni_' + uniTier] || 0) + uniCnt;
    const s = inst.spent || {};
    const refund = { mats: {}, stones: 0, rareStones: 0, gold: 0 };
    refund.stones = Math.floor((s.stones || 0) * R.stones);
    refund.rareStones = Math.floor((s.rareStones || 0) * R.rareStones);
    refund.gold = Math.floor((s.gold || 0) * R.gold);
    for (const m in (s.mats || {})) {
      const rate = m.indexOf('bt_') === 0 ? R.breakStones : R.mats; // 突破石回收率較低(重投資,拆解應該痛)
      const n = Math.floor(s.mats[m] * rate);
      if (n > 0) refund.mats[m] = n;
    }
    const total = Object.assign({}, base);
    for (const m in refund.mats) total[m] = (total[m] || 0) + refund.mats[m];
    // 保底:+0 的低階武器拆解也不該完全空手
    for (const m in (R.floor || {})) {
      if (m === 'stones') continue;
      if (!total[m]) total[m] = R.floor[m];
    }
    const stones = Math.max(refund.stones, (R.floor && R.floor.stones) || 0);
    return { base, refund, total, stones, rareStones: refund.rareStones, gold: refund.gold };
  }

  /** 拆解單一實例的核心邏輯(不 persist/emit,供 dismantle() 與批次分解共用)*/
  function _dismantleCore(list, i) {
    const c = char();
    const y = dismantleYield(list[i]);
    const mats = c.inventory.materials || (c.inventory.materials = {}); const got = {};
    for (const m in y.total) { mats[m] = (mats[m] || 0) + y.total[m]; got[m] = y.total[m]; }
    c.stones += y.stones; c.rareStones += y.rareStones; c.gold += y.gold;
    list.splice(i, 1);
    return { got, stones: y.stones, rareStones: y.rareStones, gold: y.gold };
  }

  /** §9.8 拆解武器 → 材料(裝備中/最後一把不可拆) */
  function dismantle(instanceId) {
    const c = char(); const list = c.inventory.weapons || [];
    if (c.equippedWeapon === instanceId) return { ok: false, msg: '裝備中的武器無法拆解' };
    if (list.length <= 1) return { ok: false, msg: '至少保留一把武器' };
    const i = list.findIndex((w) => w.iid === instanceId); if (i < 0) return { ok: false, msg: '找不到武器' };
    const r = _dismantleCore(list, i);
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
    return Object.assign({ ok: true }, r);
  }

  /** §9.5 v1.3.5 批次分解(武器/防具重複改為保留後,背包會持續累積,需要一次清多把)。
   *  篩選條件:未裝備 + 未強化(level=0 且 breakthrough=0)+ 未收藏(★)—— 只清「素體」,
   *  已經投入資源或特別留下的一把不會被誤清。 */
  function isStarredIid(iid) { return !!(char().inventory.starred || {})[iid]; }
  function batchEligible(kind) {
    const c = char();
    if (kind === 'armor') {
      const equipped = new Set(Object.values(c.armor || {}).filter(Boolean));
      return armorBag().filter((a) => !equipped.has(a.iid) && (a.level || 0) === 0 && (a.breakthrough || 0) === 0 && !isStarredIid(a.iid));
    }
    const list = c.inventory.weapons || [];
    return list.filter((w) => w.iid !== c.equippedWeapon && (w.level || 0) === 0 && (w.breakthrough || 0) === 0 && !isStarredIid(w.iid));
  }
  /** 批次分解的產出預覽(不變動存檔),供確認框顯示總量。
   *  §14 v1.4.1:除了 totals(維持原本的總量統計),額外依 ref 分組回傳 items[],
   *  讓 UI 能逐一列出「哪個裝備 × 幾件 → 返還什麼」——批次資格已限定 level=0、breakthrough=0
   *  (見 batchEligible),同 ref 的單件產出必然相同,分組不會壓縮掉任何差異。 */
  function batchDismantlePreview(kind) {
    const items = batchEligible(kind);
    const totals = { mats: {}, stones: 0, rareStones: 0, gold: 0 };
    const groups = {};
    items.forEach((inst) => {
      const y = dismantleYield(inst);
      for (const m in y.total) totals.mats[m] = (totals.mats[m] || 0) + y.total[m];
      totals.stones += y.stones; totals.rareStones += y.rareStones; totals.gold += y.gold;
      const g = groups[inst.ref] || (groups[inst.ref] = { ref: inst.ref, count: 0, mats: {}, stones: 0, rareStones: 0, gold: 0 });
      g.count += 1;
      for (const m in y.total) g.mats[m] = (g.mats[m] || 0) + y.total[m];
      g.stones += y.stones; g.rareStones += y.rareStones; g.gold += y.gold;
    });
    return { count: items.length, totals, items: Object.keys(groups).map((k) => groups[k]) };
  }
  /** 實際執行批次分解;內部逐一呼叫 _dismantleCore/_dismantleArmorCore,最後統一 persist 一次 */
  function batchDismantle(kind) {
    const c = char();
    const items = batchEligible(kind);
    if (!items.length) return { ok: false, msg: '沒有可批次分解的物品' };
    const totals = { mats: {}, stones: 0, rareStones: 0, gold: 0 };
    const iids = items.map((x) => x.iid);
    if (kind === 'armor') {
      const bag = armorBag();
      iids.forEach((iid) => {
        const i = bag.findIndex((a) => a.iid === iid); if (i < 0) return;
        const r = _dismantleArmorCore(bag, i);
        for (const m in r.got) totals.mats[m] = (totals.mats[m] || 0) + r.got[m];
        totals.stones += r.stones; totals.rareStones += r.rareStones; totals.gold += r.gold;
      });
    } else {
      const list = c.inventory.weapons || [];
      iids.forEach((iid) => {
        const i = list.findIndex((w) => w.iid === iid); if (i < 0) return;
        const r = _dismantleCore(list, i);
        for (const m in r.got) totals.mats[m] = (totals.mats[m] || 0) + r.got[m];
        totals.stones += r.stones; totals.rareStones += r.rareStones; totals.gold += r.gold;
      });
    }
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
    return { ok: true, count: iids.length, totals };
  }

  /** 武器+防具合計件數(§9.5 v1.3.5 軟上限提示用) */
  function totalGearCount() {
    const c = char();
    return (c.inventory.weapons || []).length + (c.inventory.armorBag || []).length;
  }
  function gearSoftCapHit() { return totalGearCount() > (C().inventoryGearSoftCap || Infinity); }

  // ----- 防具(頭盔/胸甲/鞋;提供 ATK,與武器共用 weaponATK)-----
  function armorBag() { return char().inventory.armorBag || (char().inventory.armorBag = []); }
  function findArmor(iid) { return armorBag().find((a) => a.iid === iid); }
  function equipArmor(iid) {
    const c = char(); const a = findArmor(iid); if (!a) return;
    const item = itemRef(a.ref); if (!item || !item.部位) return;
    if (!c.armor) c.armor = { head: null, chest: null, feet: null };
    c.armor[item.部位] = iid;
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
  }
  function unequipArmor(slot) { const c = char(); if (c.armor) c.armor[slot] = null; QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed'); }
  /** 依 iid 卸下(UI 由防具卡片操作時用,不需先知道部位) */
  function unequipArmorByIid(iid) {
    const c = char(); if (!c.armor) return;
    Object.keys(c.armor).forEach((sl) => { if (c.armor[sl] === iid) c.armor[sl] = null; });
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
  }
  /** 分解單一防具實例的核心邏輯(不 persist/emit,供 dismantleArmor() 與批次分解共用)*/
  function _dismantleArmorCore(bag, i) {
    const c = char();
    const y = dismantleYield(bag[i]); // 防具同樣依投入返還(§9.8.2)
    const mats = c.inventory.materials || (c.inventory.materials = {}); const got = {};
    for (const m in y.total) { mats[m] = (mats[m] || 0) + y.total[m]; got[m] = y.total[m]; }
    c.stones += y.stones; c.rareStones += y.rareStones; c.gold += y.gold;
    bag.splice(i, 1);
    return { got, stones: y.stones, rareStones: y.rareStones, gold: y.gold };
  }

  /** §9.8 分解防具 → 材料(裝備中不可分解;產出比照武器依稀有度) */
  function dismantleArmor(iid) {
    const c = char(); const bag = armorBag();
    const equipped = c.armor && Object.keys(c.armor).some((sl) => c.armor[sl] === iid);
    if (equipped) return { ok: false, msg: '裝備中的防具無法分解' };
    const i = bag.findIndex((a) => a.iid === iid); if (i < 0) return { ok: false, msg: '找不到防具' };
    const r = _dismantleArmorCore(bag, i);
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
    return Object.assign({ ok: true }, r);
  }
  function equippedArmor(slot) { const c = char(); const iid = c.armor ? c.armor[slot] : null; return iid ? findArmor(iid) : null; }
  function armorATKTotal() { let s = 0; ['head', 'chest', 'feet'].forEach((sl) => { const a = equippedArmor(sl); if (a) s += weaponATK(a); }); return s; }

  // ----- 防具套裝(集齊 3 件 → 效果;整套後可突破升級)-----
  /** 已擁有某套裝的部位集合(大小 3 = 已集齊)*/
  function ownedArmorParts(cid) {
    const parts = new Set();
    armorBag().forEach((a) => { const it = itemRef(a.ref); if (it && it.所屬大陸 === cid && it.部位) parts.add(it.部位); });
    return parts;
  }
  function armorSetOwnedFull(cid) { return ownedArmorParts(cid).size >= 3; }
  function armorSetBtDone(cid) { return !!(char().armorSetBreakthrough || {})[cid]; }
  function armorSetBtCostFor(cid) {
    const rank = Math.max(0, (QF.data.CONTINENTS || []).findIndex((x) => x.id === cid));
    return C().armorSetBtCost(rank);
  }
  /** 套裝突破:須集齊整套 + 材料;成功後升級效果(t1→t2)*/
  function breakthroughArmorSet(cid) {
    const c = char();
    if (!C().armorSets[cid]) return { ok: false, msg: '無此套裝' };
    if (!armorSetOwnedFull(cid)) return { ok: false, msg: '需先集齊整套(3 件)' };
    if (armorSetBtDone(cid)) return { ok: false, msg: '此套裝已突破' };
    const cost = armorSetBtCostFor(cid);
    const mats = c.inventory.materials || (c.inventory.materials = {});
    for (const id in cost) if ((mats[id] || 0) < cost[id]) return { ok: false, msg: `${matMeta(id).名稱}不足(需 ${cost[id]})` };
    for (const id in cost) mats[id] -= cost[id];
    (c.armorSetBreakthrough || (c.armorSetBreakthrough = {}))[cid] = true;
    QF.core.state.persist(); if (QF.systems.achievements) QF.systems.achievements.refresh(); QF.core.events.emit('forge:changed');
    return { ok: true };
  }

  /** 發放起始武器(§8.2 A案;缺本職武器時補) */
  function grantStarter(ref) {
    const c = char();
    ref = ref || (C().starterWeapon || 'wp_iron_sword');
    const iid = QF.core.utils.uuid();
    c.inventory.weapons.push({ iid, ref, level: 0, breakthrough: 0 });
    if (!c.equippedWeapon) c.equippedWeapon = iid;
    const s = QF.core.state.save;                       // 發放的武器一併登錄圖鑑
    if (s && s.codex && !s.codex.weapons.includes(ref)) s.codex.weapons.push(ref);
    return iid;
  }

  return { weaponATK, previewATK, enhance, enhanceCost, enhanceCap, baseCap, rareStoneFrom, breakthrough, btInfo, btStoneNameForItem, convertStone, convertCost, equip, unequip, equippedInstance, isMainClassWeapon, grantStarter, itemRef, recipeById, canCraft, craft, dismantle, dismantlePreview, dismantleYield,
           affixSlots, affixById, affixesOf, affixBonus,
           equipArmor, unequipArmor, unequipArmorByIid, dismantleArmor, equippedArmor, armorATKTotal, findArmor,
           ownedArmorParts, armorSetOwnedFull, armorSetBtDone, armorSetBtCostFor, breakthroughArmorSet,
           batchEligible, batchDismantlePreview, batchDismantle, totalGearCount, gearSoftCapHit };
})();
