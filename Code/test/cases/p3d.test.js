const { S, K, P, T, assert } = require('../harness');
const X=QF.systems.classes;
S.newSave('武聖'); let c=S.char();
c.level=40; X.changeClass('cls_sword');
const upg=X.upgradeFor('cls_sword');
assert(upg && upg.id==='up_saint','劍士的上位職 = 劍聖');
// 條件未達 → 晉升失敗
assert(!X.promote('up_saint').ok,'未達條件不可晉升');
// 湊齊條件
QF.systems.progression.ensureContinent('c4'); c.continents.c4.bossDefeated=true;
c.classBigTaskCount=15; c.inventory.materials={mat_essence:10};
const before=c.skillsOwned.class.slice();
const pr=X.promote('up_saint');
assert(pr.ok && c.class==='up_saint','達成條件 → 晉升劍聖');
assert(before.includes('sk_sword_1') && c.skillsOwned.class.includes('sk_sword_1'),'繼承基礎職技能(連斬保留)');
assert(c.skillsOwned.class.includes('sk_saint_1') && c.skillsOwned.class.includes('sk_saint_2'),'獲得劍聖追加技能');
assert(c.inventory.materials.mat_essence===0,'晉升消耗精魂');
// 強化被動:劍聖 exp_all 0.10(需本職武器)
assert(X.activePassive().type==='exp_all' && X.activePassive().value===0.10,'劍聖強化被動 EXP+10%');
// 第7技能格
assert(X.maxSlots()===7,'劍聖第 7 技能格 +1');
// combat 能認得劍聖新技能
assert(K.skillById('sk_saint_2') && K.skillById('sk_saint_2').名稱==='天翔劍','戰鬥引擎索引上位職技能');
// 上位職傷害:天翔劍在連斬後 +60%
c.ap=80; c.continents.c1={explore:90,bossDefeated:false,instructorTrialProgress:{},challenge:{active:false}};
X.setLoadout(['sk_sword_1','sk_saint_2']);
K.start({kind:'continent',id:'boss_c1'});
K.useSkill('sk_sword_1');
const base=Math.floor(QF.systems.progression.totalATK()*5.5);
const d=K.useSkill('sk_saint_2').dmg;
assert(d>base,'天翔劍接續連斬 → 傷害含 +60%');
K.retreat();
// UI:晉升卡
document._dom && document._dom(); c=S.char(); c.level=40; c.gold=100000; X.changeClass("cls_lance");
QF.ui.router.goto('guild');
assert(qsa(byId['page-container'],'.card').some(el=>el.textContent.includes('上位職晉升')),'公會頁顯示上位職晉升卡');
console.log('\nP3d(上位職)冒煙完成。');
