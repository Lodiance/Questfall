/**
 * BOSSES — 大陸 Boss(§6.7)
 * 塔層主 HP 用 CONFIG.tower.bossHp(n) 動態計算,不在此列。
 * challengeApThreshold:§6.1 提示門檻;獎勵:§6.6 勝利結算。
 * def:§6.8 防禦力(v1.3.0);HP 已同步下修 ×0.8 以維持 §6.7「60 AP 單場可擊殺」的等效難度。
 */
QF.data.BOSSES = [
  { id: 'boss_c1', 大陸: 'c1', 名稱: '蒼角獸王',   圖示: '☠', 預期等級: 8,  def: 100,  hp: 2560,  challengeApThreshold: 60,
    獎勵: { gold: 800,   stones: 12, rareStones: 1, tickets: 3, blueprint: 'bp_dawn_blade', materials: { mat_iron: 12, mat_leather: 4, mat_essence: 1 }, armorSet: ['ar_c1_head', 'ar_c1_chest', 'ar_c1_feet'] } },
  { id: 'boss_c2', 大陸: 'c2', 名稱: '烈陽巨蠍',   圖示: '🦂', 預期等級: 18, def: 100, hp: 6240,  challengeApThreshold: 64,
    獎勵: { gold: 1600,  stones: 20, rareStones: 2, tickets: 3, blueprint: 'bp_c2_epic', materials: { mat_iron: 18, mat_leather: 6, mat_essence: 2 }, armorSet: ['ar_c2_head', 'ar_c2_chest', 'ar_c2_feet'] } },
  { id: 'boss_c3', 大陸: 'c3', 名稱: '玄冰魔像',   圖示: '🧊', 預期等級: 28, def: 100, hp: 12000, challengeApThreshold: 68,
    獎勵: { gold: 3200,  stones: 32, rareStones: 3, tickets: 3, blueprint: 'bp_c3_epic', materials: { mat_iron: 24, mat_leather: 8, mat_essence: 3 }, armorSet: ['ar_c3_head', 'ar_c3_chest', 'ar_c3_feet'] } },
  { id: 'boss_c4', 大陸: 'c4', 名稱: '幽森古樹妖', 圖示: '🌳', 預期等級: 38, def: 100, hp: 20800, challengeApThreshold: 72,
    獎勵: { gold: 6000,  stones: 48, rareStones: 4, tickets: 3, blueprint: 'bp_c4_epic', materials: { mat_iron: 32, mat_leather: 12, mat_essence: 4 }, armorSet: ['ar_c4_head', 'ar_c4_chest', 'ar_c4_feet'] } },
  { id: 'boss_c5', 大陸: 'c5', 名稱: '熔岩魔君',   圖示: '🔥', 預期等級: 48, def: 100, hp: 33600, challengeApThreshold: 75,
    獎勵: { gold: 11000, stones: 64, rareStones: 6, tickets: 3, blueprint: 'bp_c5_epic', materials: { mat_iron: 44, mat_leather: 16, mat_essence: 6 }, armorSet: ['ar_c5_head', 'ar_c5_chest', 'ar_c5_feet'] } },
  { id: 'boss_c6', 大陸: 'c6', 名稱: '星蝕天龍',   圖示: '🐉', 預期等級: 58, def: 100, hp: 52000, challengeApThreshold: 78,
    獎勵: { gold: 20000, stones: 90, rareStones: 8, tickets: 3, blueprint: 'bp_c6_epic', materials: { mat_iron: 60, mat_leather: 24, mat_essence: 9 }, armorSet: ['ar_c6_head', 'ar_c6_chest', 'ar_c6_feet'] } },
];
