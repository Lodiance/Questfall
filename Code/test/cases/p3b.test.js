const { S, K, P, T, assert } = require('../harness');
const PET=QF.systems.pets, F=QF.systems.forge;
S.newSave('馴獸師'); let c=S.char();
// 給一隻寵物(草原幼狼 exp+7% 基礎,§10.1 v1.4.0 由 4% 調升)
c.inventory.pets.push({iid:'pet1',ref:'pet_grass_wolf',level:0,exp:0,star:0,dupProgress:0});
assert(PET.passiveBonus('exp')===0,'未出戰 → 無被動');
PET.setActive('pet1');
assert(c.activePet==='pet1','設定出戰寵物');
assert(Math.abs(PET.passiveBonus('exp')-0.07)<1e-9,'出戰 Lv.0 → EXP +7%');
// 寵物吃 EXP(玩家 exp × 0.65)
c.exp=0; T.complete(T.create({名稱:'讀',類型:'一次性',難度:'鑽石'}).id);
const p=c.inventory.pets[0];
assert(p.exp>0,'寵物獲得 EXP(玩家EXP×0.65)');
// 寵物被動加成任務 EXP(§10.1 v1.4.0:基礎值調升後實際結算數字亦隨之調整)
assert(c.exp===96,'寵物 EXP+7%:鑽石任務結算 96');
// 升等 → 被動成長
p.level=10;
assert(Math.abs(PET.passiveBonus('exp')-0.07*(1+10*0.02))<1e-9,'Lv.10 被動 = 基礎×(1+0.2)');
// boss 傷害寵物(火蜥蜴 boss+4%)
c.inventory.pets.push({iid:'pet2',ref:'pet_c2',level:0,exp:0}); PET.setActive('pet2');
c.level=99; c.ap=80; c.continents.c1={explore:90,bossDefeated:false,instructorTrialProgress:{},challenge:{active:false}};
QF.systems.combat.start({kind:'continent',id:'boss_c1'});
const withPet=QF.systems.combat.estimate('sk_swift');
PET.setActive(null);
const noPet=QF.systems.combat.estimate('sk_swift');
assert(withPet>noPet,'寵物 Boss 傷害被動提高預估傷害');
QF.systems.combat.retreat();
// UI
document._dom && document._dom(); c=S.char();
QF.ui.router.goto('inventory');
const tabs=qsa(byId['page-container'],'.tab'); tabs[2].click();
assert(qsa(byId['page-container'],'.inv-card').length>=1 && qsa(byId['page-container'],'.mini-btn').length>=1,'寵物分頁列出 + 出戰鈕');
console.log('\nP3b(寵物)冒煙完成。');
