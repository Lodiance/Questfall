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

  /** 武器實體目前 ATK = 有效基礎 + 強化等級 × round(有效基礎×0.06) */
  function weaponATK(inst) {
    const item = itemRef(inst.ref);
    if (!item) return 0;
    const scale = item.所屬大陸 === 'tower' ? C().tower.atkScale(inst.towerFloor || 1) : coeff(item.所屬大陸);
    const base = Math.round(item.基礎ATK * scale);
    const per = Math.max(1, Math.round(base * 0.06));
    const btBase = Math.round(base * (1 + (inst.breakthrough || 0) * C().forge.breakthroughAtkCapBonus));
    return btBase + (inst.level || 0) * per;
  }

  function findW(id) { return (char().inventory.weapons || []).find((w) => w.iid === id); }
  function enhanceCap(inst) {
    const item = itemRef(inst.ref);
    return (C().forge.enhanceCap[item.稀有度]) || 10;
  }
  /** 強化 L→L+1 成本(§9.6:n=目標等級)*/
  function enhanceCost(inst) {
    const n = (inst.level || 0) + 1;
    return { stones: C().forge.stoneCost(n), gold: C().forge.goldCost(n), rareStones: n > C().forge.rareStoneFromLevel ? 1 : 0 };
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
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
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
    const n = (inst.breakthrough || 0) + 1;
    const mats = char().inventory.materials || {};
    const need = [];
    if (!maxed && stoneId) {
      const cost = C().forge.btCost(n, tier);
      need.push({ id: stoneId, need: cost.stone, have: mats[stoneId] || 0, 名稱: matMeta(stoneId).名稱, 圖示: matMeta(stoneId).圖示 });
      for (const m in cost.mats) need.push({ id: m, need: cost.mats[m], have: mats[m] || 0, 名稱: matMeta(m).名稱, 圖示: matMeta(m).圖示 });
    }
    const ok = !maxed && !!stoneId && need.every((x) => x.have >= x.need);
    return { item, cat, tier, stoneId, n, maxed, need, ok };
  }

  /** 突破:消耗對應類型突破石 + 基礎材料,ATK 上限 +10%,最多 5 次(§9.5) */
  function breakthrough(instanceId) {
    const c = char(); const inst = findW(instanceId);
    if (!inst) return { ok: false, msg: '找不到武器' };
    const info = btInfo(inst);
    if (!info) return { ok: false, msg: '找不到武器資料' };
    if (info.maxed) return { ok: false, msg: '已達突破上限' };
    if (!info.stoneId) return { ok: false, msg: '此武器類型無對應突破石' };
    const mats = c.inventory.materials || (c.inventory.materials = {});
    for (const x of info.need) if ((mats[x.id] || 0) < x.need) return { ok: false, msg: `${x.名稱}不足(需 ${x.need})` };
    for (const x of info.need) mats[x.id] -= x.need;
    inst.breakthrough = (inst.breakthrough || 0) + 1;
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
    return { ok: true };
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
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
    return { ok: true, ref: outId };
  }

  /** 裝備武器(不限職業;本職類型才吃流派被動與 Boss +10%,§8.2) */
  function equip(instanceId) {
    const c = char(); const inst = findW(instanceId);
    if (!inst) return;
    c.equippedWeapon = inst.iid;
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
  }

  /** 卸下武器(可赤手;總攻擊力只剩基礎值 + 防具) */
  function unequip() {
    const c = char();
    c.equippedWeapon = null;
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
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
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
    return { ok: true, ref: r.產出武器 };
  }
  /** 依稀有度預覽拆解/分解可得材料(UI 拆解前顯示明細用;結果本身是固定值,非抽選) */
  function dismantlePreview(rarity) { return (C().dismantle[rarity]) || {}; }
  /** §9.8 拆解武器 → 材料(裝備中/最後一把不可拆) */
  function dismantle(instanceId) {
    const c = char(); const list = c.inventory.weapons || [];
    if (c.equippedWeapon === instanceId) return { ok: false, msg: '裝備中的武器無法拆解' };
    if (list.length <= 1) return { ok: false, msg: '至少保留一把武器' };
    const i = list.findIndex((w) => w.iid === instanceId); if (i < 0) return { ok: false, msg: '找不到武器' };
    const item = itemRef(list[i].ref); const y = (C().dismantle[item.稀有度]) || {};
    const mats = c.inventory.materials || (c.inventory.materials = {}); const got = {};
    for (const m in y) { mats[m] = (mats[m] || 0) + y[m]; got[m] = y[m]; }
    list.splice(i, 1);
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
    return { ok: true, got };
  }

  // ----- 防具(頭盔/胸甲/鞋;提供 ATK,與武器共用 weaponATK)-----
  function armorBag() { return char().inventory.armorBag || (char().inventory.armorBag = []); }
  function findArmor(iid) { return armorBag().find((a) => a.iid === iid); }
  function equipArmor(iid) {
    const c = char(); const a = findArmor(iid); if (!a) return;
    const item = itemRef(a.ref); if (!item || !item.部位) return;
    if (!c.armor) c.armor = { head: null, chest: null, feet: null };
    c.armor[item.部位] = iid;
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
  }
  function unequipArmor(slot) { const c = char(); if (c.armor) c.armor[slot] = null; QF.core.state.persist(); QF.core.events.emit('forge:changed'); }
  /** 依 iid 卸下(UI 由防具卡片操作時用,不需先知道部位) */
  function unequipArmorByIid(iid) {
    const c = char(); if (!c.armor) return;
    Object.keys(c.armor).forEach((sl) => { if (c.armor[sl] === iid) c.armor[sl] = null; });
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
  }
  /** §9.8 分解防具 → 材料(裝備中不可分解;產出比照武器依稀有度) */
  function dismantleArmor(iid) {
    const c = char(); const bag = armorBag();
    const equipped = c.armor && Object.keys(c.armor).some((sl) => c.armor[sl] === iid);
    if (equipped) return { ok: false, msg: '裝備中的防具無法分解' };
    const i = bag.findIndex((a) => a.iid === iid); if (i < 0) return { ok: false, msg: '找不到防具' };
    const item = itemRef(bag[i].ref); const y = (C().dismantle[item.稀有度]) || {};
    const mats = c.inventory.materials || (c.inventory.materials = {}); const got = {};
    for (const m in y) { mats[m] = (mats[m] || 0) + y[m]; got[m] = y[m]; }
    bag.splice(i, 1);
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
    return { ok: true, got };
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
    QF.core.state.persist(); QF.core.events.emit('forge:changed');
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

  return { weaponATK, enhance, enhanceCost, enhanceCap, breakthrough, btInfo, btStoneNameForItem, convertStone, convertCost, equip, unequip, equippedInstance, isMainClassWeapon, grantStarter, itemRef, recipeById, canCraft, craft, dismantle, dismantlePreview,
           equipArmor, unequipArmor, unequipArmorByIid, dismantleArmor, equippedArmor, armorATKTotal, findArmor,
           ownedArmorParts, armorSetOwnedFull, armorSetBtDone, armorSetBtCostFor, breakthroughArmorSet };
})();
