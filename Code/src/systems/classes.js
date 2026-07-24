/**
 * systems/classes — 職業系統(§8)
 */
QF.systems.classes = (() => {
  const C = () => QF.data.CONFIG;
  const char = () => QF.core.state.char();

  function classById(id) {
    return (QF.data.CLASSES || []).find((x) => x.id === id)
      || (QF.data.HIDDEN_CLASSES || []).find((x) => x.id === id) || null;
  }
  function skill(id) { return QF.systems.combat.skillById(id); }

  /** 再轉職價格(首次選職免費;§8.2:50000 × 已轉職次數)*/
  function scrollPrice() { return C().classChange.scrollBasePrice * (char().classChangeCount + 1); }

  /** 缺本職武器 → 發對應見習武器並裝備(§8.2 A案) */
  function grantStarterIfNeeded(cls) {
    const c = char();
    const has = (c.inventory.weapons || []).some((w) => { const it = QF.systems.forge.itemRef(w.ref); return it && it.子類型 === cls.武器類型; });
    if (!has) { const ref = C().starterWeaponByClass[cls.id]; if (ref) { const iid = QF.systems.forge.grantStarter(ref); c.equippedWeapon = iid; } }
  }

  function cleanLoadout() {
    const c = char();
    const owned = new Set([...(c.skillsOwned.common || []), ...(c.skillsOwned.instructor || []), ...(c.skillsOwned.class || [])]);
    c.skillLoadout = (c.skillLoadout || []).filter((id) => owned.has(id));
  }

  /**
   * 轉職(§8.2、§7.4):
   * - Lv.5 起;首次免費,重轉需金幣(轉職卷軸)。
   * - 逐技能保留:目標職業技能線含有才保留(基礎職互不共享 → 全清)。
   * - 技1 轉職即得;classTaskCounter 歸零;缺本職武器發見習武器。
   */
  function changeClass(classId) {
    const c = char(); const cls = classById(classId);
    if (!cls) return { ok: false, msg: '無此職業' };
    if (c.level < C().classChange.minLevel) return { ok: false, msg: `Lv.${C().classChange.minLevel} 起可轉職` };
    if (c.class === classId) return { ok: false, msg: '已是該職業' };
    const first = c.class === null;
    if (!first) {
      const price = scrollPrice();
      if (c.gold < price) return { ok: false, msg: `轉職卷軸需 ${price.toLocaleString()} 金幣` };
      c.gold -= price; c.classChangeCount++;
    }
    const targetIds = new Set((cls.skills || []).map((s) => s.id));
    c.skillsOwned.class = (c.skillsOwned.class || []).filter((id) => targetIds.has(id)); // §7.4 逐技能保留
    c.class = classId; c.classTaskCounter = 0; c.classBossKilled = false;
    const s1 = (cls.skills || [])[0];
    if (s1 && !c.skillsOwned.class.includes(s1.id)) c.skillsOwned.class.push(s1.id);
    grantStarterIfNeeded(cls);
    cleanLoadout();
    QF.core.state.persist(); QF.core.events.emit('class:changed', { classId });
    return { ok: true };
  }

  function buyScroll() { return { price: scrollPrice() }; }

  /** 技能線解鎖(§7.5):技2=30 任務;技3=以該職業擊破 Boss */
  function checkSkillUnlocks() {
    const c = char(); if (!c.class) return;
    const cls = classById(c.class); if (!cls || !cls.skills) return;
    const owned = c.skillsOwned.class;
    const s2 = cls.skills[1], s3 = cls.skills[2];
    if (s2 && !owned.includes(s2.id) && c.classTaskCounter >= C().classSkillUnlock.skill2Tasks) {
      owned.push(s2.id); QF.core.events.emit('skill:unlocked', { id: s2.id, 名稱: s2.名稱 });
    }
    if (s3 && !owned.includes(s3.id) && c.classBossKilled) {
      owned.push(s3.id); QF.core.events.emit('skill:unlocked', { id: s3.id, 名稱: s3.名稱 });
    }
  }

  /** 流派被動(裝備本職武器才生效,§8.2);回傳 {type,value,...} 或 null */
  function activePassive() {
    const c = char(); if (!c.class) return null;
    const cls = classById(c.class); if (!cls) return null;
    if (!QF.systems.forge.isMainClassWeapon()) return null;
    return cls.被動 || null;
  }

  function maxSlots() {
    let n = C().skillSlots;
    const cls = classById(char().class);
    if (cls && cls.特色 && cls.特色.extraSkillSlot) n += cls.特色.extraSkillSlot; // 劍聖 +1
    return n;
  }

  /** 設定出戰配置(6 格;僅限已擁有技能)§6.2 */
  function setLoadout(skillIds) {
    const c = char();
    const owned = new Set([...(c.skillsOwned.common || []), ...(c.skillsOwned.instructor || []), ...(c.skillsOwned.class || [])]);
    c.skillLoadout = skillIds.filter((id) => owned.has(id)).slice(0, maxSlots());
    QF.core.state.persist(); QF.core.events.emit('loadout:changed');
  }

  /** 玩家可用技能(通用 + 已解鎖職業 + 已習得教官) */
  function ownedSkills() {
    const c = char();
    return [...(c.skillsOwned.common || []), ...(c.skillsOwned.class || []), ...(c.skillsOwned.instructor || [])]
      .map(skill).filter(Boolean);
  }

  return { classById, changeClass, buyScroll, scrollPrice, checkSkillUnlocks, activePassive, setLoadout, ownedSkills, maxSlots };
})();
