/**
 * systems/pets — 寵物系統(§10)
 * 超稀有輔助,不參與出招;同時出戰 1 隻。
 */
QF.systems.pets = (() => {
  const C = () => QF.data.CONFIG;
  const char = () => QF.core.state.char();

  function activePet() {
    const c = char();
    if (!c.activePet) return null;
    return (c.inventory.pets || []).find((p) => p.iid === c.activePet) || null;
  }
  function petItem(p) { return QF.systems.forge.itemRef(p.ref); }

  /** 餵 EXP:寵物EXP = 玩家獲得EXP × 0.65;等級曲線同玩家。
   *  §10.3 v1.4.4:比照 progression.gainExp 的作法,整段連續升級只在最後 emit 一次
   *  `{iid, from, to}`(而非每級各發一次)——大筆 EXP 一次跨多級時,UI 只需要顯示一次
   *  「升級了」,不必疊好幾個浮字。 */
  function gainExp(playerExpGained) {
    const p = activePet();
    if (!p || playerExpGained <= 0) return;
    const from = p.level;
    p.exp = (p.exp || 0) + Math.floor(playerExpGained * C().pet.expRatio);
    while (p.exp >= C().expToNext(p.level)) { p.exp -= C().expToNext(p.level); p.level++; }
    if (p.level > from) QF.core.events.emit('pet:levelup', { iid: p.iid, ref: p.ref, from, to: p.level });
  }

  /** 出戰寵物切換(null = 收回) */
  function setActive(iid) {
    const c = char();
    if (iid && !(c.inventory.pets || []).some((p) => p.iid === iid)) return { ok: false };
    c.activePet = iid || null;
    QF.core.state.persist(); QF.core.events.emit('pet:changed');
    return { ok: true };
  }

  /** 被動加成(§10):加成 = Σ(該 type 的基礎值)× 等級係數(封頂)× 星級係數。
   *  type ∈ exp|gold|stone|boss|atk_pct|mat|explore|pierce(§10.1 v1.4.0 新增後 4 種)。
   *  `被動` 一律為陣列(§10.1 v1.4.0:傳說寵物可有主+副兩條,稀有/史詩通常只有一條;
   *  同一隻若有多條同 type 的被動 —— 目前資料不會出現,但用 reduce 加總以防萬一)。
   *  等級係數 (1 + 等級×0.02) 原本無上限,疊上星級後容易超車套裝/詞條,v1.3.5 起封頂 levelCoeffCap。 */
  function passiveBonus(type) {
    const p = activePet(); if (!p) return 0;
    const it = petItem(p);
    if (!it || !Array.isArray(it.被動)) return 0;
    const sum = it.被動.reduce((s, b) => s + (b && b.type === type ? b.基礎值 : 0), 0);
    if (!sum) return 0;
    const cfg = C().pet;
    const levelMul = Math.min(1 + p.level * cfg.passiveGrowth, cfg.levelCoeffCap);
    const starMul = 1 + (p.star || 0) * cfg.starBonus;
    return sum * levelMul * starMul;
  }

  /** §10 v1.3.5:重複寵物一律自動處理,不詢問玩家 ——
   *  未滿星 → 累積重複數,達門檻(starDupNeed)自動升 1 星;已滿星 → 呼叫端改發通用突破石。
   *  回傳 { starred, star, maxed } 供 UI 顯示結果(不阻斷抽卡流程)。 */
  function onDuplicate(ref) {
    const c = char();
    const p = (c.inventory.pets || []).find((pt) => pt.ref === ref);
    if (!p) return { starred: false, maxed: false };
    const cfg = C().pet;
    if ((p.star || 0) >= cfg.starMax) return { starred: false, maxed: true };
    p.dupProgress = (p.dupProgress || 0) + 1;
    const need = cfg.starDupNeed(p.star || 0);
    if (p.dupProgress >= need) {
      p.dupProgress = 0;
      p.star = (p.star || 0) + 1;
      return { starred: true, star: p.star, maxed: false };
    }
    return { starred: false, star: p.star || 0, progress: p.dupProgress, need, maxed: false };
  }

  /** 某寵物實例(不限出戰中)全部被動明細,已套用等級/星級係數:[{type, value}]。
   *  §10.1 v1.4.0:供 UI(背包/圖鑑)顯示多被動寵物,不必在三處各自重算一次公式。*/
  function passiveDetail(p) {
    const it = petItem(p);
    if (!it || !Array.isArray(it.被動)) return [];
    const cfg = C().pet;
    const levelMul = Math.min(1 + (p.level || 1) * cfg.passiveGrowth, cfg.levelCoeffCap);
    const starMul = 1 + (p.star || 0) * cfg.starBonus;
    return it.被動.map((b) => ({ type: b.type, value: b.基礎值 * levelMul * starMul }));
  }

  return { activePet, gainExp, setActive, passiveBonus, onDuplicate, passiveDetail };
})();
