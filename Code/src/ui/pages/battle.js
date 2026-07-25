/**
 * Boss 戰(§6.4、§14):Boss HP、玩家 ATK/AP、6 技能格(顯示預估傷害)、
 * 點技能格即出招、戰鬥記錄、增益/減益、撤退、結算。
 */
QF.ui.pages.battle = {
  render(container, params) {
    const C = QF.ui.components, S = QF.core.state, K = QF.systems.combat, P = QF.systems.progression;
    const back = (params && params.back) || S.char().currentContinent || 'c1';
    const goBack = () => back === 'tower' ? QF.ui.router.goto('tower') : QF.ui.router.goto('continent', { id: back });

    if (!K.battle) {
      if (params && params.bossRef) { const r = K.start(params.bossRef); if (!r.ok) { C.toast(r.msg, 'error'); goBack(); return; } }
      else { QF.ui.router.goto('worldmap'); return; }
    }

    function draw() {
      const b = K.battle;
      if (!b) return;
      container.innerHTML = '';
      const atk = P.totalATK();
      const page = C.h('div', { class: 'page battle' });

      // Boss
      const hpPct = b.bossHp / b.maxHp * 100;
      page.appendChild(C.h('div', { class: 'boss-head' }, [
        C.h('div', { class: 'boss-title' }, [C.h('span', { text: (b.boss.圖示 || '☠') + ' ' + b.boss.名稱 }), C.h('span', { class: 'muted small', text: '大陸關主' })]),
        C.h('div', { class: 'bar-label' }, [C.h('span', { text: 'HP' }), C.h('span', { text: Math.max(0, Math.round(b.bossHp)).toLocaleString() + ' / ' + b.maxHp.toLocaleString() })]),
        C.h('div', { class: 'bar boss-hp' }, [C.h('div', { class: 'bar-fill', style: { width: Math.max(0, hpPct) + '%' } })]),
        effectsRow(b),
      ]));

      // log
      const log = C.h('div', { class: 'battle-log' });
      if (!b.log.length) log.appendChild(C.h('div', { class: 'muted small', text: '點技能格出招。無敵方攻擊,純攻略。' }));
      b.log.forEach((l) => log.appendChild(C.h('div', { html: `你使用 <b>${l.name}</b>,造成 <span class="dmg">${l.dmg.toLocaleString()}</span> 傷害。` })));
      page.appendChild(log);

      // status
      page.appendChild(C.h('div', { class: 'battle-status' }, [
        C.h('span', { class: 'muted', html: `總攻擊力 <b>${atk}</b>` }),
        C.h('span', { class: 'muted', html: `本場 AP <b class="ap-val">${b.apSpent}</b> / ${b.apCap}` }),
      ]));

      // skill slots
      const grid = C.h('div', { class: 'skill-grid' });
      K.loadout().forEach((sk) => {
        const est = K.estimate(sk.id);
        const afford = b.apSpent + sk.AP消耗 <= b.apCap;
        grid.appendChild(C.h('button', { class: 'skill-slot' + (afford ? '' : ' disabled'),
          onClick: () => cast(sk.id) }, [
          C.h('div', { class: 'sk-name', text: sk.名稱 }),
          C.h('div', { class: 'sk-meta', text: `AP${sk.AP消耗} · ×${sk.倍率}` }),
          C.h('div', { class: 'sk-est', text: '≈ ' + est.toLocaleString() }),
        ]));
      });
      page.appendChild(grid);

      page.appendChild(C.h('div', { class: 'form-actions' }, [
        C.h('button', { class: 'btn', text: '撤退', onClick: () => { const r = K.retreat(); showResult(r); } }),
      ]));

      container.appendChild(page);
    }

    function effectsRow(b) {
      const chips = [];
      b.effects.forEach((e) => { if (e.type === 'debuff_amp') chips.push(C.h('span', { class: 'fx-chip buff', text: `破甲 +${Math.round(e.value * 100)}% ·剩${e.remaining}` })); });
      if (b.comboStack > 0) chips.push(C.h('span', { class: 'fx-chip', text: `連段 +${Math.round(b.comboStack * 100)}%` }));
      if (b.pendingSelfStun) chips.push(C.h('span', { class: 'fx-chip debuff', text: `硬直 下招 −${Math.round(b.pendingSelfStun * 100)}%` }));
      if (b.pendingDouble) chips.push(C.h('span', { class: 'fx-chip buff', text: '下招 ×2' }));
      return C.h('div', { class: 'fx-row' }, chips);
    }

    function cast(skillId) {
      const r = K.useSkill(skillId);
      if (!r.ok) { C.toast(r.msg || '無法出招', 'error'); return; }
      if (r.result === 'win') { showResult(K.settleVictory()); return; }
      if (r.result === 'lose') { showResult(K.settleDefeat()); return; }
      draw();
    }

    function showResult(res) {
      if (!res) { goBack(); return; }
      const win = res.result === 'win';
      const body = [C.h('h3', { text: win ? '⚔ 勝利!' : '戰敗' })];
      if (win) {
        const r = res.rewards || {};
        body.push(C.h('p', { class: 'muted', text: `擊破 ${res.boss.名稱}!` }));
        body.push(C.h('p', { text: `獎勵:🪙 ${r.gold || 0} · 🪨 ${r.stones || 0} · 💠 ${r.rareStones || 0} · 🎟 ${r.tickets || QF.data.CONFIG.gacha.ticketRewards.continentBoss}` }));
      } else {
        body.push(C.h('p', { class: 'muted', text: `AP 損耗 ${res.loss};其餘退回戰意槽。Boss 滿血重生,可再次挑戰。` }));
      }
      body.push(C.h('div', { class: 'form-actions' }, [C.h('button', { class: 'btn primary', text: back === 'tower' ? '返回攻略塔' : '返回大陸', onClick: () => { close(); goBack(); } })]));
      const close = C.modal(C.h('div', { class: 'form' }, body));
    }

    draw();
  },
};
