/**
 * 圖鑑(§14):武器/寵物/稱號/徽章收集狀態(未得剪影);跨角色槽共用(codex)。
 * 禁忌武器達成後才顯示(§9.2)。
 */
QF.ui.pages.codex = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, evs = QF.core.events;
    let tab = '武器';

    function allItems(type) {
      const out = [];
      const pools = QF.data.GACHA_POOLS || {};
      Object.keys(pools).forEach((k) => (pools[k] || []).forEach((it) => { if (it.類型 === type) out.push(it); }));
      return out;
    }

    function draw() {
      container.innerHTML = '';
      const codex = S.save.codex;
      const page = C.h('div', { class: 'page codex' });
      page.appendChild(C.h('div', { class: 'toolbar' }, [C.h('div', { class: 'toolbar-title', text: '圖鑑' })]));
      page.appendChild(C.h('div', { class: 'tabs' }, ['武器', '寵物', '稱號', '徽章'].map((t) =>
        C.h('button', { class: 'tab' + (tab === t ? ' on' : ''), text: t, onClick: () => { tab = t; draw(); } }))));

      if (tab === '武器') drawCollectibles(page, allItems('武器'), codex.weapons, true);
      else if (tab === '寵物') drawCollectibles(page, allItems('寵物'), codex.pets, false);
      else if (tab === '稱號') drawTitles(page, codex);
      else drawBadges(page, codex);

      container.appendChild(page);
    }

    function drawCollectibles(page, items, owned, hideForbidden) {
      const list = items.filter((it) => !(hideForbidden && it.稀有度 === '禁忌' && !owned.includes(it.id)));
      const got = list.filter((it) => owned.includes(it.id)).length;
      page.appendChild(C.h('div', { class: 'section-head' }, [C.h('span', { text: '收集' }), C.h('span', { class: 'muted', text: got + ' / ' + list.length })]));
      const grid = C.h('div', { class: 'codex-grid' });
      const RAR = { 傳說: 0, 禁忌: 0, 史詩: 1, 稀有: 2, 普通: 3 };
      list.slice().sort((a, b) => (RAR[a.稀有度] ?? 9) - (RAR[b.稀有度] ?? 9)).forEach((it) => {
        const has = owned.includes(it.id);
        grid.appendChild(C.h('div', { class: 'codex-cell' + (has ? '' : ' silh') + ' r-' + rarClass(it.稀有度) }, [
          C.h('div', { class: 'codex-icon', text: has ? it.圖示 : '？' }),
          C.h('div', { class: 'codex-name', text: has ? it.名稱 : '？？？' }),
        ]));
      });
      page.appendChild(grid);
    }

    function drawTitles(page, codex) {
      const c = S.char();
      const guild = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '公會階級' })]);
      QF.data.CONFIG.titles.forEach(([min, name]) => {
        const reached = c.level >= min;
        guild.appendChild(C.h('div', { class: 'kv' }, [C.h('span', { class: reached ? '' : 'muted', text: (reached ? '✓ ' : '🔒 ') + name }), C.h('span', { class: 'muted small', text: 'Lv.' + min })]));
      });
      page.appendChild(guild);
      const conq = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '征服稱號' })]);
      (QF.data.CONTINENTS || []).forEach((ct) => {
        const has = codex.titles.includes('conquer:' + ct.id);
        conq.appendChild(C.h('div', { class: 'kv' }, [C.h('span', { class: has ? '' : 'muted', text: (has ? '✓ ' : '🔒 ') + ct.名稱 + '的征服者' }), C.h('span', { class: 'muted small', text: has ? '已獲得' : '擊破 Boss' })]));
      });
      page.appendChild(conq);
    }

    function drawBadges(page, codex) {
      const card = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '冒險者挑戰徽章' })]);
      (QF.data.CONTINENTS || []).forEach((ct) => {
        const has = codex.badges.includes(ct.id);
        card.appendChild(C.h('div', { class: 'kv' }, [C.h('span', { class: has ? '' : 'muted', text: (has ? '🏅 ' : '🔒 ') + ct.名稱 + ' 挑戰徽章' }), C.h('span', { class: 'muted small', text: has ? '已通過' : '通過挑戰' })]));
      });
      page.appendChild(card);
    }

    function rarClass(n) { return ({ 普通: 'common', 稀有: 'rare', 史詩: 'epic', 傳說: 'legend', 禁忌: 'forbidden' })[n] || 'common'; }

    const handler = () => draw();
    ['gacha:result', 'save:written', 'boss:defeated'].forEach((e) => evs.on(e, handler));
    this._off = () => ['gacha:result', 'save:written', 'boss:defeated'].forEach((e) => evs.off(e, handler));
    draw();
  },
};
