const { S, K, P, T, assert } = require('../harness');
// boot
document._dom && document._dom();
const pc=byId['page-container'];
assert(pc.children.length>0,'boot → 主頁已渲染');
assert(qsa(byId['main-nav'],'.nav-item').length>=4,'導覽列項目(P1+)');

// render each ready page without throwing
['home','tasks','import','settings'].forEach(r=>{ let ok=true; try{QF.ui.router.goto(r);}catch(e){ok=false;console.error(r,e.message);} assert(ok,'goto('+r+') 無錯誤'); });

// create a daily task, render home, click its check button
const t=QF.systems.tasks.create({名稱:'跑步',類型:'每日',難度:'黃金'});
QF.ui.router.goto('home');
const cards=qsa(byId['page-container'],'.task-check');
const before=QF.core.state.char().exp + QF.core.state.char().level*100000;
assert(cards.length>=1,'主頁出現快速完成按鈕');
cards[0].click();
const c=QF.core.state.char();
assert(c.stats.tasksCompleted>=1 && c.ap>0,'點擊完成按鈕 → 任務結算 (ap='+c.ap+')');

// open task form via goto with add param (exercises modal + form build)
let formOk=true; try{QF.ui.router.goto('tasks',{add:true});}catch(e){formOk=false;console.error(e.message);}
assert(formOk && byId['modal-layer'].children.length>0,'新增任務表單開啟');

// ready-gate: goto unfinished page shows toast, no throw
let gate=true; try{QF.ui.router.goto('gacha');}catch(e){gate=false;} 
assert(gate,'未開放頁面被攔截不崩潰');
console.log('\nUI 冒煙完成。');

// --- 追加:大陸底圖 + 里程碑摺疊 ---
QF.ui.router.goto('home');
assert(qsa(byId['page-container'],'.cb-scene').length>=1 && qsa(byId['page-container'],'.cb-name').length>=1,'主頁大陸底圖已渲染');
const mp=QF.systems.tasks.create({名稱:'期末專題',類型:'里程碑',難度:'鑽石'});
QF.systems.tasks.create({名稱:'子A',難度:'白銀',母任務id:mp.id});
QF.systems.tasks.create({名稱:'子B',難度:'白銀',母任務id:mp.id});
QF.ui.router.goto('tasks');
const grp=qsa(byId['page-container'],'.milestone-group');
assert(grp.length>=1,'里程碑群組已渲染');
assert(grp[0].classList.contains('collapsed'),'里程碑預設收合');
const wrap=qsa(grp[0],'.ms-children')[0];
assert(qsa(wrap,'.task-card').length===2,'群組含 2 個子任務');
qsa(byId['page-container'],'.ms-toggle')[0].click();
const grp2=qsa(byId['page-container'],'.milestone-group');
assert(grp2.length>=1 && !grp2[0].classList.contains('collapsed'),'點擊 → 展開母任務(重繪後)');
