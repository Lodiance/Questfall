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
    friends:   { page: () => QF.ui.pages.friends,   title: '好友',       nav: '好友', icon: '🫂', ready: true, onlineOnly: true },
    settings:  { page: () => QF.ui.pages.settings,  title: '設定',       nav: '設定', icon: '⚙️', ready: true },
    import:    { page: () => QF.ui.pages.import,    title: '匯入',       ready: true },
    continent: { page: () => QF.ui.pages.continent, title: '大陸',       ready: true },
    battle:    { page: () => QF.ui.pages.battle,    title: 'Boss 戰',    ready: true },
    publish:   { page: () => QF.ui.pages.publish,   title: '發布任務',   ready: true },
    guide:     { page: () => QF.ui.pages.guide,     title: '新手指南',   ready: true },
    tower:     { page: () => QF.ui.pages.tower,     title: '攻略塔',     ready: true },
  };

  let current = null;
  let currentPageObj = null;

  const isOnline = () => QF.systems.cloud && QF.systems.cloud.isOnline();

  /** 導頁:goto('tasks', {edit:id}) */
  function goto(route, params) {
    const r = routes[route];
    if (!r || !r.ready) { QF.ui.components.toast('此功能將於後續階段開放'); return; }
    if (r.onlineOnly && !isOnline()) { QF.ui.components.toast('此功能僅在線上版可用'); return; }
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
    Object.entries(routes).filter(([, r]) => r.nav && r.ready && (!r.onlineOnly || isOnline())).forEach(([key, r]) => {
      nav.appendChild(QF.ui.components.h('button', {
        class: 'nav-item', dataset: { route: key }, onClick: () => goto(key),
      }, [
        QF.ui.components.h('span', { class: 'nav-icon', text: r.icon }),
        QF.ui.components.h('span', { class: 'nav-label', text: r.nav }),
      ]));
    });
    updateNavActive();
  }

  /** 實際進入遊戲(存檔已就緒):載存檔(無則建角)→ dailyCheck → renderNav → home */
  function startGame() {
    const S = QF.core.state;
    if (!S.save) {
      if (!S.load()) {
        // 離線版下載時注入的存檔(__QF_SEED__):本地尚無存檔時種入
        if (window.__QF_SEED__) S.replaceSave(window.__QF_SEED__);
        else S.newSave('冒險者');
      }
    }
    if (QF.i18n) QF.i18n.init(S.save && S.save.settings && S.save.settings.locale); // 語系(未設定則依瀏覽器)
    QF.systems.gacha.applyImportedPools(); // §9.5 重載已匯入的獎池
    QF.systems.tasks.dailyCheck();
    const nav = document.getElementById('main-nav');
    if (nav) nav.style.display = '';
    renderNav();
    // 首次遊玩自動帶一次新手指南(看過就記錄,之後只從設定頁進入)
    if (S.save && S.save.settings && !S.save.settings.guideSeen) {
      S.save.settings.guideSeen = new Date().toISOString();
      S.persist();
      goto('guide', { first: true });
      return;
    }
    goto('home');
  }

  /** 顯示登入牆(online 模式未登入時);登入成功後 onSuccess(session) */
  function showAuthGate(onSuccess, mode) {
    const nav = document.getElementById('main-nav');
    if (nav) nav.style.display = 'none';
    current = null; currentPageObj = null;
    const container = document.getElementById('page-container');
    container.innerHTML = '';
    QF.ui.pages.auth.render(container, { onSuccess, mode });
  }

  /** 登入後:協調本地/雲端 → 進遊戲 → 確保上傳 → 啟動持續同步 */
  async function enterOnline(session) {
    const S = QF.core.state, sync = QF.systems.cloudsync;
    S.load(); // 本地(可能 null)
    S.setCloudUid(session.user.id); // 先設好:reconcile 若採用雲端存檔會重新 migrate,那時就要認得 uid
    sync.setUser(session.user.id);
    await sync.reconcile();
    S.applyGrantsNow();             // reconcile 走「本機較新」分支時不會重新 migrate,指定帳號的補償由這裡補發
    startGame();
    await sync.ensureUploaded();
    sync.startAutoSync();
  }

  /** online 啟動:init SDK → 有 session 直接進;否則登入牆 */
  async function bootOnline() {
    const cloud = QF.systems.cloud;
    try {
      await cloud.init();
    } catch (e) {
      QF.ui.components.toast('雲端連線失敗,改用本地存檔:' + e.message, 'error');
      return startGame();
    }
    // 重設密碼信的連結:先進「設定新密碼」,不可直接放行進遊戲
    if (cloud.isRecoveryLink()) { showAuthGate((sess) => enterOnline(sess), 'recover'); return; }
    const err = cloud.linkError();
    if (err) { QF.ui.components.toast('連結無效或已過期:' + err, 'error'); cloud.clearUrlHash(); }

    const session = await cloud.getSession();
    if (session) enterOnline(session);
    else showAuthGate((sess) => enterOnline(sess));
  }

  /** app 啟動:online 模式走登入 + 雲端同步;offline 模式直接進遊戲 */
  function boot() {
    if (QF.systems.cloud && QF.systems.cloud.isOnline()) { QF.ui.components.initNetBanner(); bootOnline(); }
    else startGame();
  }

  return { routes, goto, renderNav, boot, startGame };
})();

document.addEventListener('DOMContentLoaded', () => QF.ui.router.boot());
