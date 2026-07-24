/**
 * RECIPES / MATERIALS — 武器製作(§9.8)
 * 圖紙(blueprint,id 以 bp_ 開頭)蒐集到即永久解鎖配方;製作消耗材料 + 金幣。
 * 材料存於角色 inventory.materials { matId: 數量 };來源:拆解武器、Boss、任務掉落。
 */
QF.data.MATERIALS = {
  mat_iron:    { 名稱: '鐵料', 圖示: '⛓️' },
  mat_leather: { 名稱: '皮革', 圖示: '🟫' },
  mat_essence: { 名稱: '精魂', 圖示: '🔮' },
};

QF.data.RECIPES = [
  { id: 'bp_steel_sword', 名稱: '精鋼闊劍・圖紙', 產出武器: 'wp_steel_sword', 稀有度: '稀有',
    材料: { mat_iron: 8, mat_leather: 2 }, 金幣: 300 },
  { id: 'bp_twin_dagger', 名稱: '雙生匕首・圖紙', 產出武器: 'wp_twin_dagger', 稀有度: '稀有',
    材料: { mat_iron: 8, mat_leather: 2 }, 金幣: 300 },
  { id: 'bp_iron_spear', 名稱: '長柄鐵槍・圖紙', 產出武器: 'wp_iron_spear', 稀有度: '稀有',
    材料: { mat_iron: 8, mat_leather: 2 }, 金幣: 300 },
  { id: 'bp_dawn_blade', 名稱: '晨露之刃・圖紙', 產出武器: 'wp_dawn_blade', 稀有度: '史詩',
    材料: { mat_iron: 20, mat_leather: 6, mat_essence: 2 }, 金幣: 2000 },
];
