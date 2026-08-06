/**
 * 攻略塔(§2.4、§14):目前層數 /100、本層探索度、層主/中/大 Boss 入口、
 * 通關 100 層後二週目開關(P4c)。
 */
QF.ui.pages.tower = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, P = QF.systems.progression, K = QF.systems.combat, evs = QF.core.events;

    function draw() {
      const c = S.char();
      container.innerHTML = '';
      const page = C.h('div', { class: 'page tower' });
      page.appendChild(C.h('div', { class: 'toolbar' }, [
        C.h('button', { class: 'mini', html: '‹ 地圖', onClick: () => QF.ui.router.goto('worldmap') }),
        C.h('div', { class: 'toolbar-title', text: '中央攻略塔' }),
        c.currentContinent === 'tower' ? C.h('span', { class: 'wm-status st-here', text: '駐紮中' })
          : C.h('button', { class: 'btn', text: '駐紮塔', onClick: () => { const r = P.setContinent('tower'); if (!r.ok) C.toast(r.msg, 'error'); } }),
      ]));

      if (!c.tower.unlocked) {
        page.appendChild(C.h('div', { class: 'empty' }, [C.h('p', { text: '需擊破 6 大陸 Boss 才能進入攻略塔。' })]));
        container.appendChild(page); return;
      }

      const floor = c.tower.floor || 1;
      const info = K.towerBossInfo(floor);
      const thr = QF.data.CONFIG.tower.floorThreshold;
      const canFight = c.tower.floorExplore >= thr;

      page.appendChild(C.h('div', { class: 'wm-summary' }, [
        C.h('div', { class: 'wm-stat' }, [C.h('div', { class: 'wm-stat-v', text: floor + ' / 100' }), C.h('div', { class: 'wm-stat-l', text: '目前層數' })]),
        C.h('div', { class: 'wm-stat' }, [C.h('div', { class: 'wm-stat-v', text: String(c.tower.clearedFloors || 0) }), C.h('div', { class: 'wm-stat-l', text: '已通過層' })]),
        C.h('div', { class: 'wm-stat' }, [C.h('div', { class: 'wm-stat-v', text: '🎟 ' + (c.tickets.tower || 0) }), C.h('div', { class: 'wm-stat-l', text: '塔券' })]),
      ]));

      if (c.tower.finalCleared) {
        page.appendChild(C.h('div', { class: 'card sect' }, [
          C.h('h3', { text: '🏆 攻略塔 100 層通關!' }),
          C.h('label', { class: 'check-row' }, [
            C.h('input', { type: 'checkbox', checked: c.tower['ng+'] ? 'checked' : null, onChange: (e) => { c.tower['ng+'] = e.target.checked; S.persist(); C.toast(e.target.checked ? '二週目開關已開(v1 僅預留)' : '已關閉'); } }),
            C.h('span', { text: ' 二週目(v1 僅預留,無新內容)' }),
          ]),
        ]));
      }

      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('div', { class: 'bar-label' }, [C.h('span', { text: '本層探索度' }), C.h('span', { text: Math.floor(c.tower.floorExplore) + '% / ' + thr + '%' })]),
        C.progressBar(c.tower.floorExplore, 100, 'exp'),
        C.h('div', { class: 'muted small', style: { marginTop: '6px' }, text: c.currentContinent === 'tower' ? '完成任務累積本層探索度' : '需駐紮塔才能累積本層探索度' }),
      ]));

      page.appendChild(C.h('div', { class: 'card sect boss-card' }, [
        C.h('h3', { text: `第 ${floor} 層 · ${info.label}` }),
        C.h('div', { class: 'boss-row' }, [
          C.h('div', { class: 'boss-emoji', text: info.圖示 }),
          C.h('div', { class: 'boss-info' }, [
            C.h('div', { class: 'boss-name', raw: true,
              text: QF.i18n.fmt('{theme} 主題 · {label}', { theme: QF.i18n.t(info.theme), label: QF.i18n.t(info.label) }) }),
            C.h('div', { class: 'muted small', text: `HP ${info.hp.toLocaleString()}`
              + (info.def ? QF.i18n.fmt(' · 防禦 {d}(−{p}%)', { d: info.def, p: Math.round(QF.data.CONFIG.combat.mitigation(info.def) * 100) }) : '') }),
          ]),
          C.h('button', { class: 'btn boss-info-btn', text: '情報', onClick: () => openBossInfo(info, canFight) }),
          c.tower.finalCleared ? C.h('span', { class: 'wm-status st-conq', text: '已通關' })
            : (canFight ? C.h('button', { class: 'btn danger', text: '挑戰', onClick: () => tryFight(floor) })
              : C.h('span', { class: 'muted small', raw: true, text: QF.i18n.fmt('探索度 {n}%', { n: thr }) })),
        ]),
      ]));

      container.appendChild(page);
    }

    /** 塔層主情報(§6.4):HP/防禦/AP 上限 + 該層獎勵,挑戰前就看得到 */
    function openBossInfo(info, canFight) {
      C.bossInfoPopup(info, {
        subtitle: QF.i18n.fmt('攻略塔 第 {n} 層 · {label}', { n: info.floor, label: QF.i18n.t(info.label) }),
        apCap: QF.data.CONFIG.apCapPerBattle.tower(info.floor),
        rewards: K.towerRewards(info),
        onFight: canFight ? () => tryFight(info.floor) : null,
        note: canFight ? null : QF.i18n.fmt('本層探索度達 {n}% 後開放挑戰。', { n: QF.data.CONFIG.tower.floorThreshold }),
      });
    }

    function tryFight(floor) {
      const c = S.char();
      if (c.ap < 1) { C.toast('AP 不足,先完成任務累積戰意', 'error'); return; }
      const r = K.start({ kind: 'tower', floor });
      if (!r.ok) { C.toast(r.msg, 'error'); return; }
      QF.ui.router.goto('battle', { bossRef: { kind: 'tower', floor }, back: 'tower' });
    }

    const handler = () => draw();
    const names = ['save:written', 'task:completed', 'tower:advanced', 'continent:changed', 'tower:unlocked'];
    names.forEach((e) => evs.on(e, handler));
    this._off = () => names.forEach((e) => evs.off(e, handler));
    draw();
  },
};
