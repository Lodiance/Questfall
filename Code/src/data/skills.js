/**
 * SKILLS — 技能資料(§7)
 * 結構:{ id, 名稱, 來源, AP消耗, 倍率, 效果, 描述 }
 * 效果 type ∈ none | debuff_amp | combo_stack | self_stun | double_next | ap_refund
 * (效果引擎在 systems/combat.js,需可擴充新 type)
 * 職業技能定義於 data/classes.js 各職業 skills 內。
 */
QF.data.SKILLS = {
  /* §7.2 通用技能(初始擁有) */
  common: [
    { id: 'sk_swift',  名稱: '疾斬',   來源: '通用', AP消耗: 1, 倍率: 0.8, 效果: { type: 'none' }, 描述: '基本攻擊' },
    { id: 'sk_break',  名稱: '破甲',   來源: '通用', AP消耗: 2, 倍率: 0.8, 效果: { type: 'debuff_amp', value: 0.2, duration: 3 }, 描述: '傷害×0.8,其後3招傷害+20%(範圍:僅疊加在你接下來施放的招式上,不影響本招自身)' },
    { id: 'sk_heavy',  名稱: '重擊',   來源: '通用', AP消耗: 4, 倍率: 2.5, 效果: { type: 'none' }, 描述: '強力一擊' },
    { id: 'sk_charge', 名稱: '蓄力斬', 來源: '通用', AP消耗: 6, 倍率: 4.0, 效果: { type: 'self_stun', value: 0.35, duration: 1 }, 描述: '下一招傷害−35%(硬直);連續使用會讓每一招都吃到硬直,建議當作單次開場或收尾用' },
  ],

  /* §7.3 教官技能(轉職後保留,屬玩家) */
  instructor: [
    { id: 'sk_ins_c1', 名稱: '晨風步', 來源: '教官:c1', AP消耗: 2,  倍率: 1.8, 效果: { type: 'ap_refund', chance: 0.2 }, 描述: '20% 機率退回 AP' },
    { id: 'sk_ins_c2', 名稱: '燼日爆', 來源: '教官:c2', AP消耗: 5,  倍率: 3.0, 效果: { type: 'vs_elite_bonus', value: 0.25 }, 描述: '對強化層主額外+25%' },
    { id: 'sk_ins_c3', 名稱: '冰晶棘', 來源: '教官:c3', AP消耗: 3,  倍率: 1.2, 效果: { type: 'debuff_amp', value: 0.3, duration: 2 }, 描述: '其後2招傷害+30%' },
    { id: 'sk_ins_c4', 名稱: '霧隱襲', 來源: '教官:c4', AP消耗: 2,  倍率: 1.5, 效果: { type: 'first_strike_mult', value: 2 }, 描述: '若為本場第一招×2' },
    { id: 'sk_ins_c5', 名稱: '熔火怒', 來源: '教官:c5', AP消耗: 8,  倍率: 5.0, 效果: { type: 'self_stun', value: 0.4, duration: 1 }, 描述: '硬直:下一招−40%' },
    { id: 'sk_ins_c6', 名稱: '星隕擊', 來源: '教官:c6', AP消耗: 10, 倍率: 6.5, 效果: { type: 'once_per_battle' }, 描述: '每場限用一次' },
  ],
};
