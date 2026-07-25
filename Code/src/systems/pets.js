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

  /** 被動加成(§10):加成 = 基礎值 × (1 + 寵物等級 × 0.02);type ∈ exp|gold|stone|boss */
  function passiveBonus(type) {
    const p = activePet(); if (!p) return 0;
    const it = petItem(p);
    if (!it || !it.被動 || it.被動.type !== type) return 0;
    return it.被動.基礎值 * (1 + p.level * C().pet.passiveGrowth);
  }

  return { activePet, gainExp, setActive, passiveBonus };
})();
