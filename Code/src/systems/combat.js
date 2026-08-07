/**
 * systems/combat — Boss 戰引擎(§6)+ 效果引擎(§7.1)
 * 回合出招制、無敵方攻擊。點技能格即出招(§6.4)。
 */
QF.systems.combat = (() => {
  const C = () => QF.data.CONFIG;
  const char = () => QF.core.state.char();
  let battle = null;
  /** 上一場結算結果(§6.6.1):結算畫面是頁面狀態,玩家切走再回來仍要看得到 */
  let lastResult = null;

  /** 技能索引:通用 + 教官 + 職業(§7) */
  let skillIndex = null;
  function buildSkills() {
    skillIndex = {};
    const S = QF.data.SKILLS || {};
    (S.common || []).forEach((s) => skillIndex[s.id] = s);
    (S.instructor || []).forEach((s) => skillIndex[s.id] = s);
    (QF.data.CLASSES || []).forEach((cl) => (cl.skills || []).forEach((s) => skillIndex[s.id] = s));
    (QF.data.UPGRADE_CLASSES || []).forEach((cl) => (cl.newSkills || []).forEach((s) => skillIndex[s.id] = s));
    (QF.data.HIDDEN_CLASSES || []).forEach((cl) => (cl.skills || []).forEach((s) => skillIndex[s.id] = s)); // §8.5 隱藏職
  }
  function skillById(id) { if (!skillIndex) buildSkills(); return skillIndex[id] || null; }

  /** 目前出戰技能(loadout;空則用已習得通用技能)*/
  function loadout() {
    const c = char();
    const ids = (c.skillLoadout && c.skillLoadout.length) ? c.skillLoadout : (c.skillsOwned.common || []);
    return ids.map(skillById).filter(Boolean);
  }
  function inLoadout(id) { return loadout().some((s) => s.id === id); }

  function resolveBoss(ref) {
    if (ref.kind === 'continent') return (QF.data.BOSSES || []).find((b) => b.id === ref.id);
    return null;
  }

  /** 塔層 Boss 資訊(§2.4、§6.7、§9.4) */
  function towerBossInfo(floor) {
    const T = C().tower;
    let mult = 1, tier = 'normal', tickets = C().gacha.ticketRewards.towerNormal, label = '層主', icon = '🗿';
    if (floor >= T.floors) { mult = T.finalMultiplier; tier = 'final'; tickets = C().gacha.ticketRewards.towerFinal; label = '最終王'; icon = '👑'; }
    else if (floor % T.eliteEvery === 0) { mult = T.eliteMultiplier; tier = 'big'; tickets = C().gacha.ticketRewards.towerElite; label = '大 Boss'; icon = '💀'; }
    else if (floor % T.midEvery === 0) { mult = T.midMultiplier; tier = 'mid'; tickets = 2; label = '中 Boss'; icon = '☠'; }
    const def = C().towerBossDef[tier] || 0;                       // §6.8 依階級分層
    const hp = Math.round(T.bossHp(floor) * mult * C().combat.hpAdjust(def)); // HP 同步下修,維持單場可擊殺
    const cont = (QF.data.CONTINENTS || [])[(floor - 1) % 6];
    return { floor, tier, mult, hp, def, tickets, label, icon, theme: cont ? cont.名稱 : '', 名稱: `第 ${floor} 層 · ${label}`, 圖示: icon };
  }
  function towerLossKey(tier) { return tier === 'mid' ? 'towerMid' : (tier === 'normal' ? 'towerNormal' : 'towerElite'); }

  /** 開戰(§6.4) */
  function start(bossRef) {
    const c = char();
    let boss, cap, repeat = false;
    if (bossRef.kind === 'tower') {
      if (!c.tower.unlocked) return { ok: false, msg: '攻略塔尚未解鎖' };
      const info = towerBossInfo(bossRef.floor);
      boss = { 名稱: info.名稱, 圖示: info.圖示, hp: info.hp, def: info.def, 大陸: null, tower: info };
      cap = C().apCapPerBattle.tower(bossRef.floor);
    } else {
      boss = resolveBoss(bossRef);
      if (!boss) return { ok: false, msg: '找不到 Boss' };
      const cs = c.continents[boss.大陸];
      // §6.6.2 已擊破 → 只有「進度前緣」的大陸可重複挑戰
      if (cs && cs.bossDefeated) {
        const why = QF.systems.progression.repeatBlockedReason(boss.大陸);
        if (why) return { ok: false, msg: why };
        repeat = true;
      }
      cap = (C().apCapPerBattle.continentBoss) || 80;
    }
    lastResult = null; // 新戰鬥開始 → 丟掉上一場的結算畫面
    battle = {
      bossRef, boss, repeat, bossHp: boss.hp, maxHp: boss.hp,
      baseDef: boss.def || 0, defDown: 0,   // §6.8 目標防禦力與目前減防量
      apCap: Math.min(c.ap, cap), apSpent: 0,
      strikeCount: 0, comboStack: 0, pendingSelfStun: 0, pendingDouble: false,
      effects: [], usedOnce: [], cooldowns: {}, dots: [], sameSkillStreak: 0,
      critMark: 0, comboAmpNext: 0, debuffUsed: false,
      log: [], result: null, lastSkillId: null,
    };
    QF.core.events.emit('battle:start', { boss });
    return { ok: true };
  }

  function passive() { return (QF.systems.classes && QF.systems.classes.activePassive) ? QF.systems.classes.activePassive() : null; }

  /** 教官技能 AP 折扣(秘術師流派被動)§8.1 */
  function apCostOf(sk) {
    let ap = sk.AP消耗;
    const pv = passive();
    if (pv && pv.type === 'instructor_ap_discount' && /教官/.test(sk.來源 || '')) ap = Math.max(pv.min || 1, ap - pv.value);
    const cls = QF.systems.classes.classById(char().class); // §8.5 月蝕特色:全技能 −AP
    if (cls && cls.特色 && cls.特色.allSkillApDiscount) ap = Math.max(cls.特色.min || 1, ap - cls.特色.allSkillApDiscount);
    return ap;
  }

  /** 本招增益乘積(§6.3、§7.1;含條件型效果與流派被動) */
  function castMult(sk) {
    const fx = sk.效果 || { type: 'none' }; const b = battle; let m = 1;
    b.effects.forEach((e) => { if (e.type === 'debuff_amp') m *= (1 + e.value); });
    if (b.pendingSelfStun) m *= Math.max(0, 1 - b.pendingSelfStun);
    if (b.pendingDouble) m *= 2;
    const pv = passive();
    const amp = (pv && pv.type === 'combo_stack_amp') ? (1 + pv.value) : 1; // 影舞者
    if (fx.type === 'combo_stack') m *= (1 + (b.comboStack + fx.value) * amp);
    else if (fx.type === 'combo_consume') m *= (1 + b.comboStack * amp);
    if (fx.type === 'first_strike_mult' && b.strikeCount === 0) m *= fx.value;
    if (fx.type === 'follow_up' && b.lastSkillId === fx.after) m *= (1 + fx.value);
    if (fx.type === 'ap_spent_scaling') m *= (1 + Math.floor(b.apSpent / fx.per) * fx.value);
    if (fx.type === 'low_ap_mult' && (b.apCap - b.apSpent) < fx.threshold) m *= fx.value;
    if (fx.type === 'buff_synergy' && b.effects.length > 0) m *= (1 + fx.value);
    if (b.critMark) m *= b.critMark;                                    // §7.1 conditional_crit:標記後下一招強制暴擊
    if (fx.type === 'heat') m *= (1 + (b.lastSkillId === sk.id ? (b.sameSkillStreak + 1) : 0) * fx.value); // 同招連續遞增
    if (fx.type === 'post_debuff_mult' && b.debuffUsed) m *= fx.value;   // §19 霧隱襲:先削弱過目標才伏擊
    if (fx.type === 'execute' && b.bossHp / b.maxHp < fx.threshold) m *= fx.value; // §19 影縫:殘血處決
    if (fx.type === 'ap_spent_threshold' && b.apSpent >= fx.threshold) m *= fx.value; // §19 天地崩壞:累積怒氣後爆發
    if (b.comboAmpNext && fx.type === 'combo_stack') m *= (1 + fx.value * b.comboAmpNext); // §19 心眼:下次連斬雙倍堆疊
    if (fx.type === 'vs_tower_bonus' && b.bossRef.kind === 'tower') m *= (1 + fx.value); // §7 對塔層主加成
    if (fx.type === 'vs_elite_bonus' && b.boss.tower && (b.boss.tower.tier === 'big' || b.boss.tower.tier === 'final')) m *= (1 + fx.value); // 對強化層主/最終王
    if (pv && pv.type === 'boss_dmg') m *= (1 + pv.value); // 龍騎
    m *= (1 + QF.systems.pets.passiveBonus('boss')); // §10 寵物 Boss 傷害
    m *= (1 + QF.systems.progression.armorSetBonus('boss_dmg')); // 防具套裝 Boss 傷害
    m *= (1 + QF.systems.forge.affixBonus('boss_dmg'));            // §9.6.2 武器詞條 Boss 傷害
    return m;
  }

  /** §6.3 單招傷害:全程浮點,最後只四捨五入一次。
   *  舊式 `floor(ATK×倍率×增益)×段數` 再對本職加成 floor 一次,會:
   *   (1) 吃掉邊際投入(ATK 20→21 在 0.8 倍率下傷害都是 16,強化一級看不到效果);
   *   (2) 先取整再乘段數,多段技能的損失被段數放大;
   *   (3) 多取整一次,誤差再疊一層。
   *  floor 平均每招短少 0.5,round 的期望值無偏差;不用 ceil 是因為多段技會被系統性放大。
   *  預估與實際共用本函式,確保顯示與結果一致。 */
  function damageOf(sk) {
    const atk = QF.systems.progression.totalATK();
    let raw = atk * sk.倍率 * castMult(sk) * (sk.hits || 1);
    if (QF.systems.forge.isMainClassWeapon()) raw *= (1 + C().mainClassWeaponBossBonus);
    raw *= defFactor(sk);                    // §6.8 目標防禦力減傷(穿透技能不受影響)
    if (raw <= 0) return 0;                  // 0 倍率的純增益技能維持 0 傷害
    return Math.max(1, Math.round(raw));
  }

  /** §6.8 目前有效防禦力(基礎 DEF − 減防;穿透另計) */
  function effectiveDef() { return battle ? Math.max(0, (battle.baseDef || 0) - (battle.defDown || 0)) : 0; }
  /** 本招的減傷係數:pierce 技能視為無視防禦;武器詞條的穿透為百分比削減 */
  function defFactor(sk) {
    if (!battle) return 1;
    const fx = sk.效果 || {};
    if (fx.type === 'pierce') return 1;
    const pierce = Math.min(0.9, QF.systems.forge.affixBonus('pierce') + QF.systems.pets.passiveBonus('pierce')); // §10.1 v1.4.0 寵物穿透
    const def = effectiveDef() * (1 - pierce);
    return 1 - C().combat.mitigation(def);
  }

  /** 預估傷害(UI 顯示,不改變狀態)§6.4 */
  function estimate(skillId) {
    if (!battle) return 0;
    const sk = skillById(skillId); if (!sk) return 0;
    return damageOf(sk);
  }

  // ---------- §7.1.1 冷卻(CD) ----------
  /** once_per_battle 視為「冷卻無限大」,不再是獨立分支 */
  function cdOf(sk) { const fx = sk.效果 || {}; return fx.type === 'once_per_battle' ? Infinity : (sk.cd || 0); }
  function cdLeft(skillId) { return (battle && battle.cooldowns[skillId]) || 0; }
  function onCooldown(skillId) { return cdLeft(skillId) > 0; }
  /** 技能目前可否施放(不看 AP);used-once 用過即永久不可 */
  function skillReady(sk) {
    if (!battle) return false;
    if ((sk.效果 || {}).type === 'once_per_battle' && battle.usedOnce.includes(sk.id)) return false;
    return !onCooldown(sk.id);
  }
  /** 推進所有冷卻 1 招 */
  function tickCooldowns() {
    const cd = battle.cooldowns;
    Object.keys(cd).forEach((k) => { if (cd[k] !== Infinity) { cd[k] -= 1; if (cd[k] <= 0) delete cd[k]; } });
  }
  /** 目前 AP 買得起、且不在冷卻中的最低消耗;沒有任何可用技能時為 Infinity */
  function minUsableCost() {
    const costs = loadout().filter(skillReady).map(apCostOf);
    return costs.length ? Math.min(...costs) : Infinity;
  }
  /** 有技能在冷卻、但沒有任何技能現在可用 → 允許「等待冷卻」推進一招,避免玩家把 6 格全填 CD 技能而卡死。
   *  不消耗 AP 也不造成傷害:本作的資源是 AP 而不是回合數,等待本身就是損失(什麼都沒打到)。 */
  function canRest() {
    if (!battle || battle.result) return false;
    return !loadout().some(skillReady) && Object.keys(battle.cooldowns).some((k) => battle.cooldowns[k] !== Infinity);
  }
  function rest() {
    if (!canRest()) return { ok: false, msg: '目前還有技能可用' };
    tickCooldowns();
    tickDots();
    battle.log.unshift({ name: '等待冷卻', dmg: 0, bossHp: Math.max(0, battle.bossHp) });
    if (battle.log.length > 8) battle.log.pop();
    QF.core.events.emit('battle:update', { dmg: 0, bossHp: battle.bossHp, result: null });
    return { ok: true };
  }

  /** §7.1 dot:每回合追加「基礎攻擊力 × value」的持續傷害(獨立計算,不吃技能倍率) */
  function tickDots() {
    if (!battle.dots.length) return 0;
    const atk = QF.systems.progression.totalATK();
    let total = 0;
    battle.dots.forEach((d) => { total += Math.round(atk * d.value); d.remaining--; });
    battle.dots = battle.dots.filter((d) => d.remaining > 0);
    if (total > 0) battle.bossHp -= total;
    return total;
  }

  /** 出招(§6.3、§7.1) */
  function useSkill(skillId) {
    if (!battle || battle.result) return { ok: false };
    const sk = skillById(skillId);
    if (!sk || !inLoadout(skillId)) return { ok: false, msg: '技能不在配置' };
    const fx = sk.效果 || { type: 'none' };
    const apCost = apCostOf(sk);
    if (fx.type === 'once_per_battle' && battle.usedOnce.includes(skillId)) return { ok: false, msg: '本場已用過' };
    if (onCooldown(skillId)) return { ok: false, msg: `冷卻中(還有 ${cdLeft(skillId)} 招)` };
    if (battle.apSpent + apCost > battle.apCap) return { ok: false, msg: 'AP 不足' };

    const dmg = damageOf(sk);

    battle.apSpent += apCost;
    if (fx.type === 'ap_refund' && Math.random() < (fx.chance || 0)) battle.apSpent -= apCost;
    battle.bossHp -= dmg; battle.strikeCount++;
    if (fx.type === 'once_per_battle') battle.usedOnce.push(skillId);

    // §19 剛斷:壓迫氣勢不停歇 —— AP 充裕時退回固定 AP(取代原本的硬直)
    if (fx.type === 'ap_refund_flat' && (battle.apCap - battle.apSpent) >= fx.threshold) battle.apSpent = Math.max(0, battle.apSpent - fx.value);
    // §7.1 heat:同一招連續使用遞增(換招歸零);與 CD 相反的「越打越熱」
    battle.sameSkillStreak = (battle.lastSkillId === skillId) ? (battle.sameSkillStreak + 1) : 0;
    // §19 心眼:施放後下一次連斬的堆疊加倍(用掉即消失)
    if (fx.type === 'combo_stack' && battle.comboAmpNext) battle.comboAmpNext = 0;
    if (fx.type === 'combo_amp_next') battle.comboAmpNext = fx.value;
    // 是否已對目標用過削弱手段(§19 霧隱襲的觸發條件)
    if (fx.type === 'def_down' || fx.type === 'dot' || fx.type === 'conditional_crit') battle.debuffUsed = true;
    // combo 狀態
    if (fx.type === 'combo_stack') battle.comboStack += fx.value * (1 + (battle.comboAmpNext || 0));
    else battle.comboStack = 0; // combo_consume 亦歸零(已消耗)
    // pending 清除(本招已套用),再由本招設定給下一招
    battle.pendingSelfStun = 0; battle.pendingDouble = false;
    if (fx.type === 'self_stun') battle.pendingSelfStun = fx.value;
    if (fx.type === 'double_next') battle.pendingDouble = true;
    // 條件暴擊:本招消耗掉標記,或由本招施加
    if (battle.critMark) battle.critMark = 0;
    if (fx.type === 'conditional_crit') battle.critMark = fx.value;
    // 既有 duration 效果遞減 + 套用本招 debuff_amp / def_down
    battle.effects.forEach((e) => e.remaining--);
    battle.effects = battle.effects.filter((e) => e.remaining > 0);
    if (fx.type === 'debuff_amp') battle.effects.push({ type: 'debuff_amp', value: fx.value, remaining: fx.duration });
    if (fx.type === 'def_down') battle.effects.push({ type: 'def_down', value: fx.value, remaining: fx.duration });
    battle.defDown = battle.effects.reduce((s, e) => s + (e.type === 'def_down' ? e.value : 0), 0);
    if (fx.type === 'dot') battle.dots.push({ value: fx.value, remaining: fx.duration });
    // 冷卻推進(先推進既有,再把本招放進冷卻)
    tickCooldowns();
    const cd = cdOf(sk);
    if (cd > 0) battle.cooldowns[skillId] = cd;
    const dotDmg = tickDots();
    battle.lastSkillId = skillId;

    // §20 戰鬥事件型成就
    const A = QF.systems.achievements;
    if (A) {
      A.onBattleEvent('single_hit_pct', dmg / Math.max(1, battle.maxHp));
      if (battle.baseDef && effectiveDef() === 0) A.onBattleEvent('def_zero', 1);
    }
    battle.log.unshift({ name: sk.名稱, dmg, dot: dotDmg, bossHp: Math.max(0, battle.bossHp) });
    if (battle.log.length > 8) battle.log.pop();

    let result = null;
    if (battle.bossHp <= 0) { battle.bossHp = 0; battle.result = result = 'win'; }
    // 失敗判定:AP 買不起任何「現在可用」的技能,且也不能靠等待冷卻翻身
    else if (battle.apCap - battle.apSpent < minUsableCost() && !canRest()) { battle.result = result = 'lose'; }

    QF.core.events.emit('battle:update', { dmg, dot: dotDmg, bossHp: battle.bossHp, result });
    return { ok: true, dmg, dot: dotDmg, bossHp: battle.bossHp, result };
  }

  /** 塔層獎勵(§6.6、§9.4)。獨立成函式:挑戰前的情報預覽與實際結算共用同一份公式,
   *  否則預覽與實得會在調數值時悄悄對不上。 */
  function towerRewards(info) {
    return { gold: Math.round(info.hp * 0.04), stones: 5 + info.floor,
      rareStones: (info.tier === 'big' || info.tier === 'final') ? 2 : (info.tier === 'mid' ? 1 : 0),
      tickets: info.tickets };
  }

  /** 塔層勝利結算(§6.6、§2.4):推進層數、給塔券/資源 */
  function settleTowerVictory() {
    const c = char(); const info = battle.boss.tower;
    c.ap = Math.max(0, c.ap - battle.apSpent);
    const rew = towerRewards(info);
    c.gold += rew.gold; c.stones += rew.stones; c.rareStones += rew.rareStones;
    c.tickets.tower = (c.tickets.tower || 0) + info.tickets;
    let final = false;
    if (info.floor >= C().tower.floors) { c.tower.clearedFloors = C().tower.floors; c.tower.finalCleared = true; final = true; }
    else { c.tower.floor = info.floor + 1; c.tower.floorExplore = 0; c.tower.clearedFloors = Math.max(c.tower.clearedFloors || 0, info.floor); }
    c.stats.bossesKilled++;
    if (c.class) { c.classBossKilled = true; if (QF.systems.classes.checkSkillUnlocks) QF.systems.classes.checkSkillUnlocks(); }
    const res = { result: 'win', rewards: rew, boss: battle.boss, tower: info, final, bossRef: battle.bossRef };
    battle = null; lastResult = res; // 先落地結算結果,後續 persist/emit 若拋錯也不影響結算畫面
    QF.core.state.persist(); QF.core.events.emit('tower:advanced', { floor: info.floor, final }); QF.core.events.emit('battle:end', res);
    return res;
  }

  /**
   * §6.6.2 重複挑戰的獎勵表(挑戰前預覽與實際結算共用)。
   * 只給消耗品:圖紙/防具/抽卡券是進度物件,可重複取得會破壞抽卡與製作的稀缺性。
   * `chance` 欄位交給 UI 顯示機率,實際擲骰在 rollRepeatRewards()。
   */
  function bossRepeatRewards(boss) {
    const R = C().bossRepeat;
    const rank = QF.systems.progression.continentRank(boss.大陸);
    const k = 1 + rank * R.rankBonus;                  // 後段大陸的重複獎勵相應調高
    const base = boss.獎勵 || {};
    const out = {
      gold: Math.round((base.gold || 0) * R.ratio.gold * k),
      stones: Math.round((base.stones || 0) * R.ratio.stones * k),
      materials: {}, chance: {},
    };
    for (const m in (base.materials || {})) {
      if (R.chance[m] != null) continue;               // 機率型的走 chance,不按比例給
      const n = Math.round(base.materials[m] * R.ratio.materials * k);
      if (n > 0) out.materials[m] = n;
    }
    for (const id in R.chance) out.chance[id] = Math.min(R.chanceMax, R.chance[id] + rank * R.chanceRankBonus);
    return out;
  }

  /** 依 bossRepeatRewards 的機率欄位擲骰,回傳「實際掉到」的獎勵(結算用) */
  function rollRepeatRewards(boss) {
    const rew = bossRepeatRewards(boss);
    const got = { gold: rew.gold, stones: rew.stones, rareStones: 0, materials: Object.assign({}, rew.materials) };
    for (const id in rew.chance) {
      if (Math.random() >= rew.chance[id]) continue;
      if (id === 'rareStones') got.rareStones += 1;
      else got.materials[id] = (got.materials[id] || 0) + 1;
    }
    return got;
  }

  /** 重複挑戰勝利結算(§6.6.2):只發消耗品,不動世界進度(已征服標記/職業解鎖等都不重跑) */
  function settleRepeatVictory() {
    const c = char(); const boss = battle.boss;
    c.ap = Math.max(0, c.ap - battle.apSpent);
    const rew = rollRepeatRewards(boss);
    c.gold += rew.gold || 0; c.stones += rew.stones || 0; c.rareStones += rew.rareStones || 0;
    const mats = c.inventory.materials || (c.inventory.materials = {});
    for (const m in rew.materials) mats[m] = (mats[m] || 0) + rew.materials[m];
    // 重複擊破「不」計入 stats.bossesKilled:該欄位是進度指標,被成就「擊破 6 個 Boss」
    // (給稱號『大陸征服者』+ 抽卡券)與隱藏職 bosses_killed 條件當門檻,語意是「六個不同大陸」。
    // 若重複也計數,重打前緣關主幾次就能刷開,等於繞過整條進度。另計一個獨立計數器保留紀錄。
    c.stats.bossRepeatKills = (c.stats.bossRepeatKills || 0) + 1;
    const res = { result: 'win', repeat: true, rewards: rew, boss, bossRef: battle.bossRef };
    battle = null; lastResult = res;
    if (QF.systems.achievements) QF.systems.achievements.refresh();
    QF.core.state.persist(); QF.core.events.emit('battle:end', res);
    return res;
  }

  /** 勝利結算(§6.6) */
  function settleVictory() {
    if (!battle) return null;
    if (battle.bossRef.kind === 'tower') return settleTowerVictory();
    if (battle.repeat) return settleRepeatVictory();
    const c = char(); const boss = battle.boss; const cid = boss.大陸;
    c.ap = Math.max(0, c.ap - battle.apSpent);
    // 淺拷貝:底下 armorDropped 會寫進這個物件,直接用 boss.獎勵 會污染 data 層的常量
    const rew = Object.assign({}, boss.獎勵 || {});
    c.gold += rew.gold || 0; c.stones += rew.stones || 0; c.rareStones += rew.rareStones || 0;
    c.tickets[cid] = (c.tickets[cid] || 0) + (rew.tickets || C().gacha.ticketRewards.continentBoss);
    if (rew.blueprint) { const bps = c.inventory.blueprints || (c.inventory.blueprints = []); if (!bps.includes(rew.blueprint)) bps.push(rew.blueprint); } // §9.8
    if (rew.materials) { const mats = c.inventory.materials || (c.inventory.materials = {}); for (const m in rew.materials) mats[m] = (mats[m] || 0) + rew.materials[m]; }
    if (rew.armorSet && rew.armorSet.length && Math.random() < C().armorPieceDropRate) { // 高機率掉「單件」防具(優先尚缺部位)
      const bag = c.inventory.armorBag || (c.inventory.armorBag = []);
      const cx = QF.core.state.save.codex; if (!Array.isArray(cx.armor)) cx.armor = [];
      const owned = new Set(bag.map((a) => a.ref));
      const missing = rew.armorSet.filter((r) => !owned.has(r));
      const pool = missing.length ? missing : rew.armorSet;
      const ref = pool[(Math.random() * pool.length) | 0];
      if (!bag.some((a) => a.ref === ref)) bag.push({ iid: QF.core.utils.uuid(), ref, level: 0, breakthrough: 0 });
      if (!cx.armor.includes(ref)) cx.armor.push(ref);
      rew.armorDropped = ref;
    }
    if (QF.systems.achievements && !c.stats.bossFailedOnce) QF.systems.achievements.onBattleEvent('first_try_win', 1);
    const res = { result: 'win', rewards: rew, boss, bossRef: battle.bossRef };
    battle = null; lastResult = res; // 同上:結算結果先落地
    QF.systems.progression.onBossDefeated(res.bossRef);
    QF.core.state.persist(); QF.core.events.emit('battle:end', res);
    return res;
  }

  /** 失敗結算(§6.5):損耗 = floor(消耗AP × 損耗率),其餘退回;Boss 滿血重生 */
  function settleDefeat() {
    if (!battle) return null;
    const c = char();
    const rate = (battle.bossRef.kind === 'tower' ? C().apLossRate[towerLossKey(battle.boss.tower.tier)] : C().apLossRate.continentBoss) || 0.1;
    const loss = Math.floor(battle.apSpent * rate);
    c.ap = Math.max(0, c.ap - loss);
    c.stats.bossFailedOnce = true; // §20「零損通關」:一旦撤退/戰敗過就不再算首次成功
    const res = { result: 'lose', loss, boss: battle.boss, bossRef: battle.bossRef };
    battle = null; lastResult = res;
    QF.core.state.persist(); QF.core.events.emit('battle:end', res);
    return res;
  }

  function retreat() { return settleDefeat(); }

  const effectHandlers = {
    none: () => 1,
    debuff_amp: () => 1, combo_stack: () => 1, self_stun: () => 1, double_next: () => 1, ap_refund: () => 1,
  };

  /** 結算流程守門(§6.6.1):結算函式即使拋錯,呼叫端仍拿得到可渲染的結果 */
  function settle(result) {
    let res = null;
    try { res = (result === 'win') ? settleVictory() : settleDefeat(); }
    catch (e) { console.error('結算失敗', e); }
    if (!res) res = lastResult || { result, error: true, boss: (battle && battle.boss) || null };
    battle = null; // 無論如何都結束本場,避免頁面停在死掉的戰鬥狀態
    return res;
  }
  function clearResult() { lastResult = null; }

  return { start, useSkill, estimate, retreat, settle, settleVictory, settleDefeat, clearResult,
           rest, canRest, cdLeft, onCooldown, skillReady, cdOf, effectiveDef, apCostOf,
           loadout, skillById, towerBossInfo, towerRewards, bossRepeatRewards, effectHandlers,
           get battle() { return battle; }, get lastResult() { return lastResult; } };
})();
