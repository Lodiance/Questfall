const { S, K, P, T, assert } = require('../harness');

S.newSave('勇者'); let c=S.char();
assert(P.totalATK()===22,'總攻擊力 = baseATK(12)+起始武器(10) = 22');

// 探索度 hook
T.complete(T.create({名稱:'刷探索',類型:'一次性',難度:'黃金'}).id);
assert(Math.round(c.continents.c1.explore)===10,'完成中任務 → 探索度 +10');

// 戰鬥機制:傷害與破甲增益
c.ap=10; c.continents.c1.explore=90;
assert(K.start({kind:'continent',id:'boss_c1'}).ok,'開戰成功');
const d1=K.useSkill('sk_swift');
assert(d1.dmg===17,'疾斬傷害 17(v1.2 倍率降為0.8)');
const d2=K.useSkill('sk_break');
assert(d2.dmg===17,'破甲傷害 17(×0.8)');
const d3=K.useSkill('sk_swift');
assert(d3.dmg===21,'破甲增益後疾斬 21(×0.8×1.2)');
K.retreat();

// 失敗結算:AP 耗盡
c.ap=1;
K.start({kind:'continent',id:'boss_c1'});
const lose=K.useSkill('sk_swift');
assert(lose.result==='lose','AP 耗盡 → 判定失敗');
const dr=K.settleDefeat();
assert(dr.result==='lose','失敗結算回傳 lose');

// 勝利:高等級擊殺 + onBossDefeated
c.level=99; c.ap=80; c.gold=0;
assert(!c.continents.c1.bossDefeated,'Boss 尚未被擊破');
assert(K.start({kind:'continent',id:'boss_c1'}).ok,'再次開戰');
let res=null; for(let i=0;i<30;i++){const r=K.useSkill('sk_heavy'); if(r.result==='win'){res=K.settleVictory();break;} if(!r.ok)break;}
assert(res&&res.result==='win','高等級 60AP 內擊殺 Boss');
assert(c.continents.c1.bossDefeated===true,'Boss 標記已擊破');
assert(c.gold===800 && (c.tickets.c1||0)>=3,'勝利獎勵:金幣 800 + 券 3');
assert(!K.start({kind:'continent',id:'boss_c1'}).ok,'已擊破 Boss 不可再挑戰');

// UI
document._dom && document._dom(); c=S.char();
QF.ui.router.goto('worldmap');
assert(qsa(byId['page-container'],'.wm-card').length>=6,'世界地圖 6 大陸卡片');
QF.ui.router.goto('continent',{id:'c1'});
assert(qsa(byId['page-container'],'.milestones').length===1 && qsa(byId['page-container'],'.drops').length===1,'大陸頁:里程碑 + 掉落圖鑑');
c.continents.c1.bossDefeated=false; c.ap=30;
K.start({kind:'continent',id:'boss_c1'});
QF.ui.router.goto('battle',{bossRef:{kind:'continent',id:'boss_c1'},back:'c1'});
assert(qsa(byId['page-container'],'.skill-slot').length>=4,'Boss 戰頁:技能格渲染');
const before=K.battle.log.length;
qsa(byId['page-container'],'.skill-slot')[0].click();
assert(K.battle && K.battle.log.length>before,'點技能格 → 出招並記錄');

console.log('\nP2b 冒煙完成。');
