const { S, K, P, T, assert } = require('../harness');
const A=QF.systems.aiPrompt, B=QF.systems.battlecode;
S.newSave('學者'); let c=S.char();
// 教官試煉:c3 complete_difficulty 史詩×1
c.currentContinent='c3'; P.ensureContinent('c3');
T.complete(T.create({名稱:'論文章',難度:'史詩'}).id);
assert(c.continents.c3.instructorDone && c.skillsOwned.instructor.includes('sk_ins_c3'),'c3 教官:完成 1 史詩 → 習得冰晶棘');
// c4 tag_count #學習 ×10
c.currentContinent='c4'; P.ensureContinent('c4');
for(let i=0;i<10;i++) T.complete(T.create({名稱:'學'+i,難度:'白銀',標籤:['學習']}).id);
assert(c.continents.c4.instructorDone,'c4 教官:10 個 #學習 → 完成');
// c5 single_day_tasks 6
c.currentContinent='c5'; P.ensureContinent('c5');
for(let i=0;i<6;i++) T.complete(T.create({名稱:'d'+i,難度:'白銀'}).id);
assert(c.continents.c5.instructorDone,'c5 教官:單日 6 任務 → 完成');
// AI 提示詞
const prompt=A.generate({名稱:'寫報告',描述:'季度總結',耗時:'3小時',截止日:'2026-08-01',拆解:true,標籤:['工作']});
assert(prompt.includes('寫報告') && prompt.includes('希望拆解:是') && prompt.includes('#標籤') && !prompt.includes('검視'),'AI 提示詞插值正確且修正錯字');
// 戰績碼往返
c.level=20; c.stats.bossesKilled=2; c.stats.tasksCompleted=50;
const code=B.exportCode(); const parsed=B.parseCode(code);
assert(parsed && parsed.level===20 && parsed.bossesKilled===2 && parsed.名稱==='學者','戰績碼匯出→解析一致');
assert(B.parseCode('亂碼xxx')===null && B.parseCode(code.slice(0,-2)+'zz')===null,'竄改/亂碼戰績碼校驗失敗回 null');
// UI
document._dom && document._dom(); c=S.char();
QF.ui.router.goto('publish');
assert(qsa(byId['page-container'],'.import-ta').length>=1,'發布頁渲染');
QF.ui.router.goto('settings');
assert(qsa(byId['page-container'],'.card').length>=4,'設定頁含戰績碼區塊');
console.log('\nP3c(教官/AI/戰績碼)冒煙完成。');
