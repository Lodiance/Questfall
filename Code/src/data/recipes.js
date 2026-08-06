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

/**
 * §9.5 武器突破石 —— 兩軸自動生成(類別 × 階級)。
 * 通用石(uni)由重複武器轉換,可合成為對應類別的類型石;類型石用於突破對應子類型的武器。
 * id 格式:bt_<cat>_<tier>;共通旗標 突破石:true、cat、tier 供系統/UI 分派。
 */
(() => {
  const TIERS = { coarse: '粗製', fine: '精製', myth: '神祕' };
  const CATS = {
    // 🧿 刻意避開菱形系:🔷/💠 在 Windows 與 Android 的 emoji 字型下幾乎同形,
    // 而 💠 是稀有強化石(見 ui/pages/inventory 頂端資源列),同畫面並列會分不出來。
    uni:    { 名: '通用石', 圖: '🧿' },
    sword:  { 名: '劍石',   圖: '🗡️' },
    blade:  { 名: '刃石',   圖: '🔪' },
    bow:    { 名: '弓石',   圖: '🏹' },
    staff:  { 名: '杖石',   圖: '🪄' },
    hammer: { 名: '錘石',   圖: '🔨' },
    spear:  { 名: '槍石',   圖: '🔱' },
  };
  for (const cat in CATS) for (const tier in TIERS) {
    QF.data.MATERIALS['bt_' + cat + '_' + tier] = {
      名稱: TIERS[tier] + CATS[cat].名, 圖示: CATS[cat].圖, 突破石: true, cat, tier,
    };
  }
})();

QF.data.RECIPES = [
  { id: 'bp_steel_sword', 名稱: '精鋼闊劍・圖紙', 產出武器: 'wp_steel_sword', 稀有度: '稀有',
    材料: { mat_iron: 8, mat_leather: 2 }, 金幣: 300 },
  { id: 'bp_twin_dagger', 名稱: '雙生匕首・圖紙', 產出武器: 'wp_twin_dagger', 稀有度: '稀有',
    材料: { mat_iron: 8, mat_leather: 2 }, 金幣: 300 },
  { id: 'bp_iron_spear', 名稱: '長柄鐵槍・圖紙', 產出武器: 'wp_iron_spear', 稀有度: '稀有',
    材料: { mat_iron: 8, mat_leather: 2 }, 金幣: 300 },
  { id: 'bp_dawn_blade', 名稱: '晨露之刃・圖紙', 產出武器: 'wp_dawn_blade', 稀有度: '史詩',
    材料: { mat_iron: 20, mat_leather: 6, mat_essence: 2 }, 金幣: 2000 },
  // 各大陸 Boss 掉落的史詩配方(§9.8)
  { id: 'bp_c2_epic', 名稱: '烈陽大刀・圖紙', 產出武器: 'wp_c2_e1', 稀有度: '史詩', 材料: { mat_iron: 26, mat_leather: 8, mat_essence: 3 }, 金幣: 3000 },
  { id: 'bp_c3_epic', 名稱: '極寒巨劍・圖紙', 產出武器: 'wp_c3_e1', 稀有度: '史詩', 材料: { mat_iron: 32, mat_leather: 10, mat_essence: 4 }, 金幣: 4500 },
  { id: 'bp_c4_epic', 名稱: '古樹巨劍・圖紙', 產出武器: 'wp_c4_e1', 稀有度: '史詩', 材料: { mat_iron: 40, mat_leather: 14, mat_essence: 5 }, 金幣: 6500 },
  { id: 'bp_c5_epic', 名稱: '焚天巨劍・圖紙', 產出武器: 'wp_c5_e1', 稀有度: '史詩', 材料: { mat_iron: 52, mat_leather: 18, mat_essence: 7 }, 金幣: 9500 },
  { id: 'bp_c6_epic', 名稱: '星河巨劍・圖紙', 產出武器: 'wp_c6_e1', 稀有度: '史詩', 材料: { mat_iron: 70, mat_leather: 26, mat_essence: 10 }, 金幣: 14000 },
  // §8.5 月蝕本職異種武器(鐮刀);解鎖月蝕時給圖紙
  { id: 'bp_eclipse_scythe', 名稱: '蝕月鐮・圖紙', 產出武器: 'wp_eclipse_scythe', 稀有度: '史詩', 材料: { mat_iron: 40, mat_leather: 14, mat_essence: 6 }, 金幣: 6500 },
];
