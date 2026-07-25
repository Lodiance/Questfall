/**
 * INSTRUCTORS — 各大陸教官與試煉(§7.3)
 * 試煉屬無懲罰:失敗可無限重試。
 * trial.type 由 systems/progression.checkInstructorTrial() 判定。
 */
QF.data.INSTRUCTORS = [
  { 大陸: 'c1', 名稱: '', skillId: 'sk_ins_c1',
    trial: { type: 'consecutive_days', days: 5, tasksPerDay: 3, 描述: '連續 5 天每天完成 ≥3 任務' } },
  { 大陸: 'c2', 名稱: '', skillId: 'sk_ins_c2',
    trial: { type: 'tasks_in_days', days: 7, count: 3, minDifficulty: '鑽石', 描述: '7 天內完成 3 個鑽石以上任務' } },
  { 大陸: 'c3', 名稱: '', skillId: 'sk_ins_c3',
    trial: { type: 'complete_difficulty', difficulty: '史詩', count: 1, 描述: '完成 1 個史詩任務' } },
  { 大陸: 'c4', 名稱: '', skillId: 'sk_ins_c4',
    trial: { type: 'tag_count', tag: '學習', count: 10, 描述: '累積 10 個含 #學習 標籤任務' } },
  { 大陸: 'c5', 名稱: '', skillId: 'sk_ins_c5',
    trial: { type: 'single_day_tasks', count: 6, 描述: '單日完成 6 個任務' } },
  { 大陸: 'c6', 名稱: '', skillId: 'sk_ins_c6',
    trial: { type: 'streak', value: 14, 描述: 'Streak 達 14' } },
];
