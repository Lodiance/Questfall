/**
 * 世界地圖(§2.5):破關進度總覽 — 彙總列、6 大陸卡片(狀態 + 探索度)、
 * 點卡片進入大陸頁、攻略塔入口。
 */
QF.ui.pages.worldmap = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, P = QF.systems.progression, evs = QF.core.events;

    function statusOf(c, ct) {
      const st = c.continents[ct.id];
      if (st && st.bossDefeated) return { key: 'conquered', label: '已征服', cls: 'st-conq' };
      if (c.currentContinent === ct.id) return { key: 'here', label: '駐紮中', cls: 'st-here' };
      if (P.isUnlocked(ct.id)) return { key: 'unlocked', label: '已解鎖', cls: 'st-unlocked' };
      return { key: 'locked', label: 'Lv.' + ct.解鎖等級, cls: 'st-locked' };
    }

    function draw() {
      const c = S.char();
      container.innerHTML = '';
      const page = C.h('div', { class: 'page worldmap' });
      page.appendChild(C.h('div', { class: 'toolbar' }, [C.h('div', { class: 'toolbar-title', text: '世界地圖' })]));

      const conq = (QF.data.CONTINENTS || []).filter((ct) => c.continents[ct.id] && c.continents[ct.id].bossDefeated).length;
      const codexTotal = 11 * 6; // 約略(每陸 10 武器條目 + 徽章);P3 可精算
      const owned = (S.save.codex.weapons.length + S.save.codex.pets.length);
      page.appendChild(C.h('div', { class: 'wm-summary' }, [
        stat(conq + '/6', '已征服'),
        stat(String(c.tower.floor || 0), '攻略塔'),
        stat(Math.round(owned / codexTotal * 100) + '%', '圖鑑'),
      ]));

      const list = C.h('div', { class: 'wm-list' });
      (QF.data.CONTINENTS || []).forEach((ct) => {
        const st = statusOf(c, ct);
        const cs = c.continents[ct.id] || { explore: 0 };
        const locked = st.key === 'locked';
        const card = C.h('div', { class: 'wm-card' + (locked ? ' locked' : '') + (st.key === 'here' ? ' here' : ''),
          onClick: locked ? null : () => QF.ui.router.goto('continent', { id: ct.id }) }, [
          C.h('div', { class: 'wm-icon', text: themeIcon(ct.id) }),
          C.h('div', { class: 'wm-body' }, [
            C.h('div', { class: 'wm-name', text: ct.名稱 }),
            C.h('div', { class: 'muted small', text: QF.i18n.t(ct.主題) + ' · Lv.' + ct.解鎖等級 }),
            locked ? null : bar(cs.explore),
          ]),
          C.h('span', { class: 'wm-status ' + st.cls, text: st.label }),
        ]);
        list.appendChild(card);
      });
      page.appendChild(list);

      // 攻略塔入口
      page.appendChild(C.h('div', { class: 'wm-card tower' + (c.tower.unlocked ? '' : ' locked'),
        onClick: c.tower.unlocked ? () => QF.ui.router.goto('tower') : null }, [
        C.h('div', { class: 'wm-icon', text: '🗼' }),
        C.h('div', { class: 'wm-body' }, [
          C.h('div', { class: 'wm-name', text: '中央攻略塔' }),
          C.h('div', { class: 'muted small', text: c.tower.unlocked ? '已解鎖 · 100 層' : `需擊破 6 大陸 Boss(${conq}/6)` }),
        ]),
        C.h('span', { class: 'wm-status st-locked', text: c.tower.unlocked ? '進入' : '未解鎖' }),
      ]));

      container.appendChild(page);
    }

    function stat(v, label) { return C.h('div', { class: 'wm-stat' }, [C.h('div', { class: 'wm-stat-v', text: v }), C.h('div', { class: 'wm-stat-l', text: label })]); }
    function bar(pct) { return C.h('div', { class: 'wm-bar' }, [C.h('div', { class: 'wm-bar-fill', style: { width: Math.min(100, pct) + '%' } })]); }
    function themeIcon(id) { return ({ c1: '🌱', c2: '🏜️', c3: '❄️', c4: '🌫️', c5: '🌋', c6: '☁️' })[id] || '🗺️'; }

    const handler = () => draw();
    ['save:written', 'boss:defeated', 'continent:changed', 'task:completed'].forEach((e) => evs.on(e, handler));
    this._off = () => ['save:written', 'boss:defeated', 'continent:changed', 'task:completed'].forEach((e) => evs.off(e, handler));
    draw();
  },
};
