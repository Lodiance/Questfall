/**
 * CLASSES — 八基礎職 + 隱藏職(§8)
 * passive.type 由 systems 各處查詢套用(tasks/combat/gacha/forge)。
 * skills:技能線 3 技,解鎖條件見 §7.5(轉職得1、30任務得2、破Boss得3)。
 * 技能數值:§8.3。多段攻擊以 hits 表示;細部效果由 combat 引擎(castMult/useSkill)支援。
 */
QF.data.CLASSES = [
  { id: 'cls_sword',  名稱: '劍士',   武器類型: '單手劍',   被動: { type: 'exp_all', value: 0.05 },
    skills: [
      { id: 'sk_sword_1', 名稱: '連斬',     AP消耗: 2, 倍率: 1.3, 效果: { type: 'combo_stack', value: 0.10 } },
      { id: 'sk_sword_2', 名稱: '燕返',     AP消耗: 4, 倍率: 2.2, 效果: { type: 'debuff_amp', value: 0.3, duration: 1 } },
      { id: 'sk_sword_3', 名稱: '秘剣一閃', AP消耗: 7, 倍率: 4.5, 效果: { type: 'follow_up', after: 'sk_sword_1', value: 0.5 } },
    ] },
  { id: 'cls_great',  名稱: '破軍',   武器類型: '雙手大劍', 被動: { type: 'epic_ap_bonus', value: 0.20 },
    skills: [
      { id: 'sk_great_1', 名稱: '裂地斬',   AP消耗: 5,  倍率: 3.0, 效果: { type: 'none' } },
      { id: 'sk_great_2', 名稱: '崩山',     AP消耗: 8,  倍率: 5.0, cd: 2, 效果: { type: 'none' } }, // v1.3:硬直→CD
      { id: 'sk_great_3', 名稱: '破軍之勢', AP消耗: 10, 倍率: 6.0, 效果: { type: 'ap_spent_scaling', per: 10, value: 0.05 } },
    ] },
  { id: 'cls_dual',   名稱: '影舞者', 武器類型: '雙刀',     被動: { type: 'combo_stack_amp', value: 0.5 },
    skills: [
      { id: 'sk_dual_1', 名稱: '雙蝶',     AP消耗: 2, 倍率: 0.7, hits: 2, 效果: { type: 'combo_stack', value: 0.08 } },
      { id: 'sk_dual_2', 名稱: '影分身',   AP消耗: 3, 倍率: 1.6, 效果: { type: 'ap_refund', chance: 0.2 } },
      { id: 'sk_dual_3', 名稱: '千刃亂舞', AP消耗: 9, 倍率: 1.0, hits: 6, 效果: { type: 'combo_consume' } }, // 每段吃 combo 加成
    ] },
  { id: 'cls_lance',  名稱: '龍騎',   武器類型: '長槍',     被動: { type: 'boss_dmg', value: 0.08 },
    skills: [
      { id: 'sk_lance_1', 名稱: '突刺',   AP消耗: 2,  倍率: 1.4, 效果: { type: 'none' } },
      { id: 'sk_lance_2', 名稱: '貫穿',   AP消耗: 5,  倍率: 2.8, 效果: { type: 'debuff_amp', value: 0.15, duration: 2 } },
      { id: 'sk_lance_3', 名稱: '屠龍撃', AP消耗: 10, 倍率: 7.0, 效果: { type: 'once_per_battle' } },
    ] },
  { id: 'cls_bow',    名稱: '遊俠',   武器類型: '弓',       被動: { type: 'daily_gold', value: 0.25 },
    skills: [
      { id: 'sk_bow_1', 名稱: '速射',   AP消耗: 1, 倍率: 0.8, 效果: { type: 'heat', value: 0.25 } }, // v1.3:同招連續使用遞增
      { id: 'sk_bow_2', 名稱: '三連矢', AP消耗: 3, 倍率: 0.7, hits: 3, 效果: { type: 'none' } },
      { id: 'sk_bow_3', 名稱: '破魔箭', AP消耗: 6, 倍率: 3.5, 效果: { type: 'vs_tower_bonus', value: 0.2 } }, // 對塔層主 +20%
    ] },
  { id: 'cls_dagger', 名稱: '刺客',   武器類型: '匕首',     被動: { type: 'small_exp_mult', value: 2 },
    skills: [
      { id: 'sk_dag_1', 名稱: '急襲',     AP消耗: 1, 倍率: 1.1, 效果: { type: 'first_strike_mult', value: 1.5 } },
      { id: 'sk_dag_2', 名稱: '弱點看破', AP消耗: 2, 倍率: 0.5, 效果: { type: 'debuff_amp', value: 0.15, duration: 4 } },
      { id: 'sk_dag_3', 名稱: '絕影',     AP消耗: 5, 倍率: 3.2, 效果: { type: 'low_ap_mult', threshold: 10, value: 1.5 } },
    ] },
  { id: 'cls_hammer', 名稱: '撼地者', 武器類型: '戰錘',     被動: { type: 'stone_rate_add', value: 0.15 },
    skills: [
      { id: 'sk_ham_1', 名稱: '錘擊',   AP消耗: 3,  倍率: 1.8, 效果: { type: 'none' } },
      { id: 'sk_ham_2', 名稱: '震盪波', AP消耗: 6,  倍率: 3.2, 效果: { type: 'debuff_amp', value: 0.4, duration: 1 } },
      { id: 'sk_ham_3', 名稱: '天崩',   AP消耗: 12, 倍率: 8.0, cd: 3, 效果: { type: 'none' } }, // v1.3:硬直→CD
    ] },
  { id: 'cls_staff',  名稱: '秘術師', 武器類型: '法杖',     被動: { type: 'instructor_ap_discount', value: 1, min: 1 },
    skills: [
      { id: 'sk_stf_1', 名稱: '魔彈', AP消耗: 2, 倍率: 1.2, 效果: { type: 'none' } },
      { id: 'sk_stf_2', 名稱: '詠唱', AP消耗: 3, 倍率: 0,   效果: { type: 'debuff_amp', value: 0.35, duration: 3 } },
      { id: 'sk_stf_3', 名稱: '星爆', AP消耗: 8, 倍率: 5.5, 效果: { type: 'buff_synergy', value: 0.3 } },
    ] },
];

/* §8.4 上位職業(8 職;繼承基礎職技能線 + 2 追加技;晉升條件:擊破 c4 Boss + N 大型任務 + 精魂) */
QF.data.UPGRADE_CLASSES = [
  { id: 'up_saint', 名稱: '劍聖', parent: 'cls_sword', 武器類型: '單手劍', 被動: { type: 'exp_all', value: 0.10 }, 特色: { extraSkillSlot: 1 },
    晉升: { bigTasks: 15, essence: 10 },
    newSkills: [
      { id: 'sk_saint_1', 名稱: '心眼', 來源: '職業', AP消耗: 3, 倍率: 1.5, 效果: { type: 'combo_amp_next', value: 1.0 } }, // v1.3:下次連斬堆疊加倍
      { id: 'sk_saint_2', 名稱: '天翔劍', 來源: '職業', AP消耗: 9, 倍率: 5.5, 效果: { type: 'follow_up', after: 'sk_sword_1', value: 0.6 } },
    ] },
  { id: 'up_overlord', 名稱: '霸王', parent: 'cls_great', 武器類型: '雙手大劍', 被動: { type: 'epic_ap_bonus', value: 0.35 },
    晉升: { bigTasks: 15, essence: 10 },
    newSkills: [
      { id: 'sk_hao_1', 名稱: '剛斷', 來源: '職業', AP消耗: 7, 倍率: 4.0, 效果: { type: 'ap_refund_flat', threshold: 40, value: 3 } }, // v1.3:移除硬直
      { id: 'sk_hao_2', 名稱: '天霸絕', 來源: '職業', AP消耗: 12, 倍率: 7.5, 效果: { type: 'ap_spent_scaling', per: 10, value: 0.07 } },
    ] },
  { id: 'up_phantom', 名稱: '幻刃', parent: 'cls_dual', 武器類型: '雙刀', 被動: { type: 'combo_stack_amp', value: 0.80 },
    晉升: { bigTasks: 15, essence: 10 },
    newSkills: [
      { id: 'sk_phan_1', 名稱: '殘影', 來源: '職業', AP消耗: 3, 倍率: 1.4, 效果: { type: 'combo_stack', value: 0.12 } },
      { id: 'sk_phan_2', 名稱: '萬華鏡', 來源: '職業', AP消耗: 10, 倍率: 1.0, hits: 7, 效果: { type: 'combo_consume' } },
    ] },
  { id: 'up_dragoon', 名稱: '聖龍將', parent: 'cls_lance', 武器類型: '長槍', 被動: { type: 'boss_dmg', value: 0.15 },
    晉升: { bigTasks: 15, essence: 10 },
    newSkills: [
      { id: 'sk_drg_1', 名稱: '龍牙', 來源: '職業', AP消耗: 5, 倍率: 3.0, 效果: { type: 'debuff_amp', value: 0.2, duration: 2 } },
      { id: 'sk_drg_2', 名稱: '天龍咆哮', 來源: '職業', AP消耗: 12, 倍率: 8.0, 效果: { type: 'once_per_battle' } },
    ] },
  { id: 'up_sniper', 名稱: '神射手', parent: 'cls_bow', 武器類型: '弓', 被動: { type: 'daily_gold', value: 0.50 },
    晉升: { bigTasks: 15, essence: 10 },
    newSkills: [
      { id: 'sk_snp_1', 名稱: '貫日矢', 來源: '職業', AP消耗: 5, 倍率: 3.2, 效果: { type: 'vs_tower_bonus', value: 0.25 } },
      { id: 'sk_snp_2', 名稱: '流星群', 來源: '職業', AP消耗: 8, 倍率: 0.9, hits: 5, 效果: { type: 'none' } },
    ] },
  { id: 'up_reaper', 名稱: '死神', parent: 'cls_dagger', 武器類型: '匕首', 被動: { type: 'small_exp_mult', value: 2.5 },
    晉升: { bigTasks: 15, essence: 10 },
    newSkills: [
      { id: 'sk_rpr_1', 名稱: '影縫', 來源: '職業', AP消耗: 3, 倍率: 1.6, 效果: { type: 'execute', threshold: 0.3, value: 2.5 } }, // v1.3:殘血處決
      { id: 'sk_rpr_2', 名稱: '死亡宣告', 來源: '職業', AP消耗: 6, 倍率: 4.0, 效果: { type: 'low_ap_mult', threshold: 15, value: 1.6 } },
    ] },
  { id: 'up_titan', 名稱: '破山神', parent: 'cls_hammer', 武器類型: '戰錘', 被動: { type: 'stone_rate_add', value: 0.25 },
    晉升: { bigTasks: 15, essence: 10 },
    newSkills: [
      { id: 'sk_ttn_1', 名稱: '崩地', 來源: '職業', AP消耗: 6, 倍率: 3.6, 效果: { type: 'debuff_amp', value: 0.45, duration: 1 } },
      { id: 'sk_ttn_2', 名稱: '天地崩壞', 來源: '職業', AP消耗: 14, 倍率: 9.0, cd: 3, 效果: { type: 'ap_spent_threshold', threshold: 40, value: 1.22 } }, // v1.3:硬直→CD+怒氣爆發
    ] },
  { id: 'up_sage', 名稱: '大賢者', parent: 'cls_staff', 武器類型: '法杖', 被動: { type: 'instructor_ap_discount', value: 2, min: 1 },
    晉升: { bigTasks: 15, essence: 10 },
    newSkills: [
      { id: 'sk_sage_1', 名稱: '禁咒', 來源: '職業', AP消耗: 4, 倍率: 1.0, 效果: { type: 'debuff_amp', value: 0.45, duration: 3 } }, // v1.3:加少量傷害
      { id: 'sk_sage_2', 名稱: '終焉魔導', 來源: '職業', AP消耗: 10, 倍率: 6.5, 效果: { type: 'buff_synergy', value: 0.4 } },
    ] },
];

/* §8.5 隱藏職業(一律 c4 後才可能解鎖;轉入清空原職業技能,技1 轉入即得、技2=30任務、技3=以該職擊破Boss) */
// 技能沿用 combat 既有 effect type;月蝕特色 allSkillApDiscount 使全技能 −1 AP(下限 min)。
QF.data.HIDDEN_CLASSES = [
  { id: 'cls_eclipse',    名稱: '月蝕',   武器類型: '鐮刀',     來源: '獨立',
    條件: { type: 'day_and_tower', dayTasks: 10, towerFloor: 50, 描述: '單日完成 10 任務且塔達 50 層' },
    特色: { allSkillApDiscount: 1, min: 1 },
    skills: [
      { id: 'sk_ecl_1', 名稱: '蝕月斬',   AP消耗: 2, 倍率: 1.5, 效果: { type: 'combo_stack', value: 0.10 } },
      { id: 'sk_ecl_2', 名稱: '死神鐮',   AP消耗: 4, 倍率: 2.5, 效果: { type: 'debuff_amp', value: 0.3, duration: 2 } },
      { id: 'sk_ecl_3', 名稱: '月蝕終焉', AP消耗: 9, 倍率: 5.5, 效果: { type: 'ap_spent_scaling', per: 10, value: 0.06 } },
    ] },
  { id: 'cls_bloodsword', 名稱: '血劍魔', 武器類型: '單手劍',   來源: '劍士',
    條件: { type: 'has_item', itemId: 'wp_crimson_twin', 描述: '收集禁忌武器「緋色雙星」' },
    被動: { type: 'boss_dmg', value: 0.10 },
    skills: [
      { id: 'sk_blood_1', 名稱: '血刃',   AP消耗: 2, 倍率: 1.4, 效果: { type: 'combo_stack', value: 0.10 } },
      { id: 'sk_blood_2', 名稱: '嗜血',   AP消耗: 3, 倍率: 1.8, 效果: { type: 'ap_refund', chance: 0.25 } },
      { id: 'sk_blood_3', 名稱: '血祭斬', AP消耗: 8, 倍率: 5.0, 效果: { type: 'self_stun', value: 0.3, duration: 1 } },
    ] },
  { id: 'cls_berserker',  名稱: '狂戰',   武器類型: '雙手大劍', 來源: '破軍',
    條件: { type: 'bosses_killed', count: 6, 描述: '累計擊破 6 個 Boss' },
    被動: { type: 'epic_ap_bonus', value: 0.25 },
    skills: [
      { id: 'sk_ber_1', 名稱: '狂斬',       AP消耗: 3,  倍率: 2.0, 效果: { type: 'none' } },
      { id: 'sk_ber_2', 名稱: '血怒',       AP消耗: 5,  倍率: 3.0, 效果: { type: 'debuff_amp', value: 0.35, duration: 1 } },
      { id: 'sk_ber_3', 名稱: '狂戰士之魂', AP消耗: 10, 倍率: 6.5, 效果: { type: 'low_ap_mult', threshold: 12, value: 1.6 } },
    ] },
];
