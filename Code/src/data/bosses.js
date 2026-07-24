/**
 * BOSSES — 大陸 Boss(§6.7)
 * 塔層主 HP 用 CONFIG.tower.bossHp(n) 動態計算,不在此列。
 * 名稱/圖示 TODO 實作時生成。
 */
QF.data.BOSSES = [
  { id: 'boss_c1', 大陸: 'c1', 名稱: '蒼角獸王', 圖示: '☠', 預期等級: 8,  hp: 3200, challengeApThreshold: 60,
    獎勵: { gold: 800, stones: 12, rareStones: 1, tickets: 3, blueprint: 'bp_dawn_blade', materials: { mat_iron: 12, mat_leather: 4, mat_essence: 1 } } },
  { id: 'boss_c2', 大陸: 'c2', 名稱: '', 圖示: '', 預期等級: 18, hp: 7800 },
  { id: 'boss_c3', 大陸: 'c3', 名稱: '', 圖示: '', 預期等級: 28, hp: 15000 },
  { id: 'boss_c4', 大陸: 'c4', 名稱: '', 圖示: '', 預期等級: 38, hp: 26000 },
  { id: 'boss_c5', 大陸: 'c5', 名稱: '', 圖示: '', 預期等級: 48, hp: 42000 },
  { id: 'boss_c6', 大陸: 'c6', 名稱: '', 圖示: '', 預期等級: 58, hp: 65000 },
];
