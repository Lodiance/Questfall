/**
 * ACHIEVEMENTS — 成就(§20)
 *
 * 條件引擎與教官試煉共用(§20.1),型別分兩類:
 *  - 狀態型(stat_gte / codex_pct / weapon_state / armor_set / class_state):可隨時求值 → **可回溯**,
 *    老玩家一上線就補領。
 *  - 時序型(tasks_in_days / consecutive_days / single_day_tasks / tag_count / complete_difficulty
 *    / battle_event):需要事件流累積 → **自成就系統上線日起算**,UI 會標明(§20.2)。
 *
 * 獎勵一律以稱號/徽章為主,資源最多 1–2 張抽卡券(§20.4);
 * 徽章 id 一律為 `ach:{成就id}`,名稱直接取成就名稱,不需要另一份徽章資料表。
 */
QF.data.ACHIEVEMENTS = [
  // ---------- 任務 ----------
  { id: 'ach_task_1', 名稱: '初出茅廬', 類別: '任務', 描述: '完成 10 個任務',
    條件: { type: 'stat_gte', stat: 'tasksCompleted', value: 10 }, 獎勵: { badge: true }, 系列: 1 },
  { id: 'ach_task_2', 名稱: '熟練冒險者', 類別: '任務', 描述: '完成 100 個任務',
    條件: { type: 'stat_gte', stat: 'tasksCompleted', value: 100 }, 獎勵: { badge: true, tickets: 1 }, 系列: 1, 前置: 'ach_task_1' },
  { id: 'ach_task_3', 名稱: '任務狂人', 類別: '任務', 描述: '完成 500 個任務',
    條件: { type: 'stat_gte', stat: 'tasksCompleted', value: 500 }, 獎勵: { badge: true, title: '不知疲倦', tickets: 2 }, 系列: 1, 前置: 'ach_task_2' },
  { id: 'ach_sprint', 名稱: '黃金衝刺', 類別: '任務', 描述: '7 天內完成 10 個黃金以上任務',
    條件: { type: 'tasks_in_days', days: 7, count: 10, minDifficulty: '黃金' }, 獎勵: { badge: true, title: '衝刺者', tickets: 1 } },
  { id: 'ach_day12', 名稱: '一日千里', 類別: '任務', 描述: '單日完成 12 個任務',
    條件: { type: 'stat_gte', stat: 'maxDayTasks', value: 12 }, 獎勵: { badge: true, tickets: 1 } },
  { id: 'ach_myth', 名稱: '神話級挑戰', 類別: '任務', 描述: '完成 1 個神話任務',
    條件: { type: 'complete_difficulty', difficulty: '神話', count: 1 }, 獎勵: { badge: true, title: '傳說締造者', tickets: 1 } },
  { id: 'ach_goal_1', 名稱: '大目標達成', 類別: '任務', 描述: '完成 1 個有子任務的大目標',
    條件: { type: 'stat_gte', stat: 'parentGoalsCompleted', value: 1 }, 獎勵: { badge: true }, 系列: 2 },
  { id: 'ach_goal_2', 名稱: '拆解大師', 類別: '任務', 描述: '完成 10 個大目標',
    條件: { type: 'stat_gte', stat: 'parentGoalsCompleted', value: 10 }, 獎勵: { badge: true, title: '化整為零', tickets: 1 }, 系列: 2, 前置: 'ach_goal_1' },
  { id: 'ach_streak_7', 名稱: '一週不斷', 類別: '任務', 描述: 'Streak 達 7 天',
    條件: { type: 'stat_gte', stat: 'streak', value: 7 }, 獎勵: { badge: true }, 系列: 3 },
  { id: 'ach_streak_30', 名稱: '不眠不休', 類別: '任務', 描述: 'Streak 達 30 天',
    條件: { type: 'stat_gte', stat: 'streak', value: 30 }, 獎勵: { badge: true, title: '恆心者', tickets: 2 }, 系列: 3, 前置: 'ach_streak_7' },
  { id: 'ach_study', 名稱: '手不釋卷', 類別: '任務', 描述: '完成 30 個含 #學習 標籤的任務',
    條件: { type: 'tag_count', tag: '學習', count: 30 }, 獎勵: { badge: true } },

  // ---------- 戰鬥 ----------
  { id: 'ach_boss_1', 名稱: '初次討伐', 類別: '戰鬥', 描述: '擊破第一隻 Boss',
    條件: { type: 'stat_gte', stat: 'bossesKilled', value: 1 }, 獎勵: { badge: true }, 系列: 4 },
  { id: 'ach_boss_6', 名稱: '六陸征服者', 類別: '戰鬥', 描述: '擊破 6 隻 Boss',
    條件: { type: 'stat_gte', stat: 'bossesKilled', value: 6 }, 獎勵: { badge: true, title: '大陸征服者', tickets: 2 }, 系列: 4, 前置: 'ach_boss_1' },
  { id: 'ach_onehit', 名稱: '一擊必殺', 類別: '戰鬥', 描述: '單招造成 Boss 最大 HP 30% 以上的傷害',
    條件: { type: 'battle_event', kind: 'single_hit_pct', value: 0.3 }, 獎勵: { badge: true, title: '一擊必殺', tickets: 1 } },
  { id: 'ach_flawless', 名稱: '零損通關', 類別: '戰鬥', 描述: '不撤退、一次就擊破一隻大陸 Boss',
    條件: { type: 'battle_event', kind: 'first_try_win' }, 獎勵: { badge: true, tickets: 1 } },
  { id: 'ach_pierce', 名稱: '破防專家', 類別: '戰鬥', 描述: '在一場戰鬥中把目標防禦力降到 0',
    條件: { type: 'battle_event', kind: 'def_zero' }, 獎勵: { badge: true } },
  { id: 'ach_tower_10', 名稱: '登塔者', 類別: '戰鬥', 描述: '攻略塔達到第 10 層',
    條件: { type: 'stat_gte', stat: 'towerFloor', value: 10 }, 獎勵: { badge: true }, 系列: 5 },
  { id: 'ach_tower_50', 名稱: '半塔之主', 類別: '戰鬥', 描述: '攻略塔達到第 50 層',
    條件: { type: 'stat_gte', stat: 'towerFloor', value: 50 }, 獎勵: { badge: true, title: '登臨者', tickets: 2 }, 系列: 5, 前置: 'ach_tower_10' },
  { id: 'ach_tower_100', 名稱: '登頂', 類別: '戰鬥', 描述: '通關攻略塔 100 層',
    條件: { type: 'stat_gte', stat: 'towerFloor', value: 100 }, 獎勵: { badge: true, title: '塔之頂點', tickets: 3 }, 系列: 5, 前置: 'ach_tower_50' },

  // ---------- 收集 ----------
  { id: 'ach_codex_25', 名稱: '收藏起步', 類別: '收集', 描述: '圖鑑收集度達 25%',
    條件: { type: 'codex_pct', value: 0.25 }, 獎勵: { badge: true }, 系列: 6 },
  { id: 'ach_codex_50', 名稱: '半部圖鑑', 類別: '收集', 描述: '圖鑑收集度達 50%',
    條件: { type: 'codex_pct', value: 0.5 }, 獎勵: { badge: true, tickets: 1 }, 系列: 6, 前置: 'ach_codex_25' },
  { id: 'ach_codex_100', 名稱: '全知收藏家', 類別: '收集', 描述: '圖鑑收集度達 100%',
    條件: { type: 'codex_pct', value: 1 }, 獎勵: { badge: true, title: '收藏家', tickets: 3 }, 系列: 6, 前置: 'ach_codex_50' },
  { id: 'ach_legend', 名稱: '傳說入手', 類別: '收集', 描述: '取得第一件傳說武器',
    條件: { type: 'own_rarity', rarity: '傳說' }, 獎勵: { badge: true, tickets: 1 } },
  { id: 'ach_armor_set', 名稱: '整裝待發', 類別: '收集', 描述: '集齊任一大陸的整套防具',
    條件: { type: 'armor_set_full' }, 獎勵: { badge: true } },
  { id: 'ach_pet', 名稱: '夥伴同行', 類別: '收集', 描述: '取得第一隻寵物',
    條件: { type: 'own_pet' }, 獎勵: { badge: true } },

  // ---------- 成長 ----------
  { id: 'ach_lv10', 名稱: '銅牌冒險者', 類別: '成長', 描述: '角色等級達 10',
    條件: { type: 'stat_gte', stat: 'level', value: 10 }, 獎勵: { badge: true }, 系列: 7 },
  { id: 'ach_lv30', 名稱: '金牌冒險者', 類別: '成長', 描述: '角色等級達 30',
    條件: { type: 'stat_gte', stat: 'level', value: 30 }, 獎勵: { badge: true, tickets: 1 }, 系列: 7, 前置: 'ach_lv10' },
  { id: 'ach_lv50', 名稱: '秘銀冒險者', 類別: '成長', 描述: '角色等級達 50',
    條件: { type: 'stat_gte', stat: 'level', value: 50 }, 獎勵: { badge: true, title: '身經百戰', tickets: 2 }, 系列: 7, 前置: 'ach_lv30' },
  { id: 'ach_class', 名稱: '踏上職途', 類別: '成長', 描述: '選擇一個職業',
    條件: { type: 'class_state', kind: 'classed' }, 獎勵: { badge: true } },
  { id: 'ach_upgrade', 名稱: '更上層樓', 類別: '成長', 描述: '晉升上位職業',
    條件: { type: 'class_state', kind: 'upgraded' }, 獎勵: { badge: true, title: '超越者', tickets: 2 } },
  { id: 'ach_enh_max', 名稱: '鍛造極致', 類別: '成長', 描述: '把任一武器強化到上限',
    條件: { type: 'weapon_state', kind: 'enhance_max' }, 獎勵: { badge: true, tickets: 1 } },
  { id: 'ach_bt_max', 名稱: '突破極限', 類別: '成長', 描述: '把任一武器突破 5 次',
    條件: { type: 'weapon_state', kind: 'breakthrough_max' }, 獎勵: { badge: true, title: '極限突破', tickets: 2 } },

  // ---------- 挑戰 ----------
  { id: 'ach_chal_1', 名稱: '冒險者挑戰', 類別: '挑戰', 描述: '通過 1 次冒險者挑戰',
    條件: { type: 'challenge_passed', count: 1 }, 獎勵: { badge: true }, 系列: 8 },
  { id: 'ach_chal_6', 名稱: '六陸挑戰全通', 類別: '挑戰', 描述: '通過 6 個大陸的冒險者挑戰',
    條件: { type: 'challenge_passed', count: 6 }, 獎勵: { badge: true, title: '全境挑戰者', tickets: 2 }, 系列: 8, 前置: 'ach_chal_1' },
  { id: 'ach_ins_1', 名稱: '教官的認可', 類別: '挑戰', 描述: '通過 1 次教官試煉',
    條件: { type: 'instructor_done', count: 1 }, 獎勵: { badge: true }, 系列: 9 },
  { id: 'ach_ins_6', 名稱: '六藝皆通', 類別: '挑戰', 描述: '習得全部 6 個教官技能',
    條件: { type: 'instructor_done', count: 6 }, 獎勵: { badge: true, title: '六藝皆通', tickets: 2 }, 系列: 9, 前置: 'ach_ins_1' },

  // ---------- 隱藏 ----------
  { id: 'ach_hidden_class', 名稱: '禁忌之路', 類別: '隱藏', 描述: '解鎖任一隱藏職業', 隱藏: true,
    條件: { type: 'hidden_class' }, 獎勵: { badge: true, title: '走上歧途者', tickets: 2 } },
  { id: 'ach_forbidden', 名稱: '緋色的低語', 類別: '隱藏', 描述: '取得禁忌級武器', 隱藏: true,
    條件: { type: 'own_rarity', rarity: '禁忌' }, 獎勵: { badge: true, title: '緋色持有者', tickets: 3 } },
  { id: 'ach_night', 名稱: '夜貓子', 類別: '隱藏', 描述: '在凌晨 0–4 點完成任務', 隱藏: true,
    條件: { type: 'time_of_day', from: 0, to: 4 }, 獎勵: { badge: true } },
];
