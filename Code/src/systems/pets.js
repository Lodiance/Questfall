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

  /** 餵 EXP:寵物EXP = 玩家獲得EXP × 0.65;等級曲線同玩家 */
  function gainExp(playerExpGained) {
    const p = activePet();
    if (!p || playerExpGained <= 0) return;
    p.exp = (p.exp || 0) + Math.floor(playerExpGained * C().pet.expRatio);
    while (p.exp >= C().expToNext(p.level)) { p.exp -= C().expToNext(p.level); p.level++; QF.core.events.emit('pet:levelup', { iid: p.iid, level: p.level }); }
  }

  /** 出戰寵物切換(null = 收回) */
  function setActive(iid) {
    const c = char();
    if (iid && !(c.inventory.pets || []).some((p) => p.iid === iid)) return { ok: false };
    c.activePet = iid || null;
    QF.core.state.persist(); QF.core.events.emit('pet:changed');
    return { ok: true };
  }

  /** 被動加成(§10):加成 = 基礎值 × 等級係數(封頂) × 星級係數;type ∈ exp|gold|stone|boss。
   *  等級係數 (1 + 等級×0.02) 原本無上限,疊上星級後容易超車套裝/詞條,v1.3.5 起封頂 levelCoeffCap。 */
  function passiveBonus(type) {
    const p = activePet(); if (!p) return 0;
    const it = petItem(p);
    if (!it || !it.被動 || it.被動.type !== type) return 0;
    const cfg = C().pet;
    const levelMul = Math.min(1 + p.level * cfg.passiveGrowth, cfg.levelCoeffCap);
    const starMul = 1 + (p.star || 0) * cfg.starBonus;
    return it.被動.基礎值 * levelMul * starMul;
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

  return { activePet, gainExp, setActive, passiveBonus, onDuplicate };
})();
