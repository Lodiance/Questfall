/**
 * ui/router — 單頁導覽(§14)+ app 啟動
 * 各頁面模組介面:{ render(container, params), _off?() }
 * ready:false 的頁面於後續階段開放(P1 僅 home/tasks/import/settings)。
 */
QF.ui.router = (() => {
  const routes = {
    home:      { page: () => QF.ui.pages.home,      title: '冒險者主頁', nav: '主頁', icon: '🏠', ready: true },
    tasks:     { page: () => QF.ui.pages.tasks,     title: '任務管理',   nav: '任務', icon: '📋', ready: true },
    worldmap:  { page: () => QF.ui.pages.worldmap,  title: '世界地圖',   nav: '世界', icon: '🗺️', ready: true },
    gacha:     { page: () => QF.ui.pages.gacha,     title: '抽卡',       nav: '抽卡', icon: '🎴', ready: true },
    inventory: { page: () => QF.ui.pages.inventory, title: '背包/鍛造',  nav: '背包', icon: '🎒', ready: true },
    guild:     { page: () => QF.ui.pages.guild,     title: '技能/職業',  nav: '公會', icon: '⚔️', ready: true },
    codex:     { page: () => QF.ui.pages.codex,     title: '圖鑑',       nav: '圖鑑', icon: '📖', ready: true },
    settings:  { page: () => QF.ui.pages.settings,  title: '設定',       nav: '設定', icon: '⚙️', ready: true },
    import:    { page: () => QF.ui.pages.import,    title: '匯入',       ready: true },
    continent: { page: () => QF.ui.pages.continent, title: '大陸',       ready: true },
    battle:    { page: () => QF.ui.pages.battle,    title: 'Boss 戰',    ready: true },
    publish:   { page: () => QF.ui.pages.publish,   title: '發布任務',   ready: true },
    tower:     { page: () => QF.ui.pages.tower,     title: '攻略塔',     ready: true },
  };

  let current = null;
  let currentPageObj = null;

  /** 導頁:goto('tasks', {edit:id}) */
  function goto(route, params) {
    const r = routes[route];
    if (!r || !r.ready) { QF.ui.components.toast('此功能將於後續階段開放'); return; }
    const container = document.getElementById('page-container');
    if (currentPageObj && typeof currentPageObj._off === 'function') {
      try { currentPageObj._off(); } catch (e) { /* ignore */ }
      currentPageObj._off = null;
    }
    const page = r.page();
    current = route;
    currentPageObj = page;
    container.innerHTML = '';
    try {
      page.render(container, params || {});
    } catch (e) {
      console.error(e);
      container.appendChild(QF.ui.components.h('div', { class: 'page-pad', text: '頁面載入錯誤:' + e.message }));
    }
    updateNavActive();
    window.scrollTo(0, 0);
  }

  function updateNavActive() {
    document.querySelectorAll('#main-nav .nav-item').forEach((el) => {
      el.classList.toggle('active', el.dataset.route === current);
    });
  }

  /** 產生底部/側邊導覽列 */
  function renderNav() {
    const nav = document.getElementById('main-nav');
    nav.innerHTML = '';
    // 品牌列(桌面側欄頂部顯示;手機 CSS 隱藏)§14.1
    nav.appendChild(QF.ui.components.h('div', { class: 'nav-brand' }, [
      QF.ui.components.h('span', { class: 'nav-brand-icon', text: '🗡️' }),
      QF.ui.components.h('span', { class: 'nav-brand-name', text: 'Questfall' }),
    ]));
    Object.entries(routes).filter(([, r]) => r.nav && r.ready).forEach(([key, r]) => {
      nav.appendChild(QF.ui.components.h('button', {
        class: 'nav-item', dataset: { route: key }, onClick: () => goto(key),
      }, [
        QF.ui.components.h('span', { class: 'nav-icon', text: r.icon }),
        QF.ui.components.h('span', { class: 'nav-label', text: r.nav }),
      ]));
    });
    updateNavActive();
  }

  /** app 啟動:載存檔(無則建角)→ dailyCheck → renderNav → home */
  function boot() {
    const S = QF.core.state;
    let save = S.load();
    if (!save) save = S.newSave('冒險者');
    QF.systems.gacha.applyImportedPools(); // §9.5 重載已匯入的獎池
    QF.systems.tasks.dailyCheck();
    renderNav();
    goto('home');
  }

  return { routes, goto, renderNav, boot };
})();

document.addEventListener('DOMContentLoaded', () => QF.ui.router.boot());
