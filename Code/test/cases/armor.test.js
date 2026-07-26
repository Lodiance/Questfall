const { S, K, P, T, assert } = require('../harness');
const F=QF.systems.forge;
S.newSave('鎧士'); let c=S.char();
c.level=2000; c.ap=400; c.continents.c1={explore:90,bossDefeated:false,instructorTrialProgress:{},challenge:{active:false}};
K.start({kind:'continent',id:'boss_c1'});
let res=null; for(let i=0;i<40;i++){const r=K.useSkill('sk_heavy'); if(r.result==='win'){res=K.settleVictory();break;} if(!r.ok)break;}
assert(res&&res.result==='win','擊破 c1 Boss');
assert((c.inventory.armorBag||[]).length===3,'掉落整套防具(頭/胸/鞋)');
const before=P.totalATK();
const head=c.inventory.armorBag.find(a=>F.itemRef(a.ref).部位==='head');
F.equipArmor(head.iid);
assert(c.armor.head===head.iid,'頭盔裝備到 head 欄');
assert(P.totalATK()>before,'裝防具 → 總攻擊力提升');
c.inventory.armorBag.forEach(a=>F.equipArmor(a.iid));
assert(c.armor.head&&c.armor.chest&&c.armor.feet,'三件防具都裝備');
const setB=P.armorSetBonus('atk_pct');
assert(setB>0 && P.activeArmorSetId()==='c1','集齊整套 → 晨曦套裝(atk_pct)生效');
assert(P.totalATK()===Math.round((before + F.armorATKTotal())*(1+setB)),'總攻擊力 =(基礎+三件防具ATK)×(1+套裝加成)');
assert(F.armorATKTotal()>0,'防具提供 ATK');
// 套裝突破:t1 → t2(需集齊 + 材料)
const btCost=QF.data.CONFIG.armorSetBtCost(0); // c1=rank0
c.inventory.materials={};
assert(!F.breakthroughArmorSet('c1').ok,'材料不足 → 套裝突破被拒');
Object.keys(btCost).forEach(id=>c.inventory.materials[id]=btCost[id]);
const t1=P.armorSetBonus('atk_pct');
assert(F.breakthroughArmorSet('c1').ok && F.armorSetBtDone('c1'),'集齊+材料足 → 套裝突破成功');
assert(P.armorSetBonus('atk_pct')>t1,'突破後套裝效果升級(t1→t2)');
assert(!F.breakthroughArmorSet('c1').ok,'已突破不可再突破');
document._dom && document._dom(); c=S.char();
QF.ui.router.goto('inventory');
qsa(byId['page-container'],'.tab')[1].click();
assert(qsa(byId['page-container'],'.inv-card').length>=3,'背包防具分頁列出 3 件');
QF.ui.router.goto('home');
assert(qsa(byId['page-container'],'.slot-head').length>=1 && qsa(byId['page-container'],'.slot-chest').length>=1,'人物圖顯示頭盔/胸甲欄');
console.log('\n防具系統冒煙完成。');
