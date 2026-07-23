/**
 * ui/router — 單頁導覽(§14)+ app 啟動
 * 各頁面模組介面:{ render(container, params), title, navIcon?, hidden? }
 */
QF.ui.router = (() => {
  /** 頁面註冊表(§14 頁面結構) */
  const routes = {
    home:      { page: () => QF.ui.pages.home,      title: '冒險者主頁', nav: true },
    tasks:     { page: () => QF.ui.pages.tasks,     title: '任務管理',   nav: true },
    publish:   { page: () => QF.ui.pages.publish,   title: '發布任務',   nav: false },
    import:    { page: () => QF.ui.pages.import,    title: '匯入',       nav: false },
    worldmap:  { page: () => QF.ui.pages.worldmap,  title: '世界地圖',   nav: true },
    continent: { page: () => QF.ui.pages.continent, title: '大陸',       nav: false },
    tower:     { page: () => QF.ui.pages.tower,     title: '攻略塔',     nav: false },
    battle:    { page: () => QF.ui.pages.battle,    title: 'Boss 戰',    nav: false },
    gacha:     { page: () => QF.ui.pages.gacha,     title: '抽卡',       nav: true },
    inventory: { page: () => QF.ui.pages.inventory, title: '背包/鍛造',  nav: true },
    guild:     { page: () => QF.ui.pages.guild,     title: '技能/職業',  nav: true },
    codex:     { page: () => QF.ui.pages.codex,     title: '圖鑑',       nav: false },
    settings:  { page: () => QF.ui.pages.settings,  title: '設定',       nav: false },
  };

  /** 導頁:goto('continent', {id:'c1'}) */
  function goto(route, params) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 產生底部/側邊導覽列 */
  function renderNav() { /* TODO(P1) */ throw new Error('not implemented'); }

  /** app 啟動:載存檔(無則新手建角)→ dailyCheck → renderNav → goto('home') */
  function boot() {
    // TODO(P1)
    console.log('Questfall 骨架已載入 — boot() 尚未實作');
  }

  return { routes, goto, renderNav, boot };
})();

document.addEventListener('DOMContentLoaded', () => QF.ui.router.boot());
