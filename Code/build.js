#!/usr/bin/env node
/**
 * Questfall 建置腳本 — 將 src/ 合併為單一離線 HTML(規格原則 5)
 * 用法:node build.js
 * 產出:Code/dist/questfall.html、Code/dist/questfall-offline.html
 *       站台根目錄 sw.js、index.html(Vercel 入口)、questfall-offline.html
 * 根目錄那三個是部署實際吃的檔案,必須同一次建置一起產出,不可只更新 dist。
 * 無 npm 依賴。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SRC = path.join(__dirname, 'src');
const DIST = path.join(__dirname, 'dist');
const ROOT = path.join(__dirname, '..'); // 站台根目錄(Vercel 部署處)

/** JS 合併順序(依賴由上而下:data → core → systems → ui) */
const BUILD_ORDER = [
  // data(§13.4 靜態資料區)
  'data/i18n.js',          // 多語系核心(需早於其他模組使用 t())
  'data/i18n_zh_hans.js',  // 簡體中文
  'data/i18n_en.js',       // English
  'data/config.js',
  'data/changelog.js',     // 版本更新內容(手動維護,見檔內說明)
  'data/continents.js',
  'data/skills.js',
  'data/classes.js',
  'data/gacha_pools.js',
  'data/bosses.js',
  'data/instructors.js',
  'data/recipes.js',
  'data/armor.js',
  'data/lore.js',
  'data/achievements.js',   // §20 成就
  // core
  'core/utils.js',
  'core/events.js',
  'core/state.js',
  // systems
  'systems/tasks.js',
  'systems/progression.js',
  'systems/combat.js',
  'systems/gacha.js',
  'systems/forge.js',
  'systems/pets.js',
  'systems/achievements.js', // §20 成就(條件引擎與教官試煉共用)
  'systems/classes.js',
  'systems/importer.js',
  'systems/ai_prompt.js',
  'systems/battlecode.js',
  'systems/cloud.js',      // Supabase client + Auth
  'systems/cloudsync.js',  // 存檔雲端拉/推 + profiles
  'systems/social.js',     // 好友 + 好友排行榜
  'systems/feedback.js',   // 意見回饋(insert-only)
  // ui
  'ui/components.js',
  'ui/legal.js',           // 隱私與使用須知浮窗(auth 註冊流程需用)
  'ui/pages/auth.js',      // 登入/註冊登入牆
  'ui/pages/home.js',
  'ui/pages/tasks.js',
  'ui/pages/publish.js',
  'ui/pages/import.js',
  'ui/pages/worldmap.js',
  'ui/pages/continent.js',
  'ui/pages/tower.js',
  'ui/pages/battle.js',
  'ui/pages/gacha.js',
  'ui/pages/inventory.js',
  'ui/pages/guild.js',
  'ui/pages/codex.js',
  'ui/pages/guide.js',     // 新手指南
  'ui/pages/friends.js',   // 好友 + 好友排行榜
  'ui/pages/settings.js',
  'ui/router.js', // router 最後載入並啟動 app
];

const CSS_FILES = ['styles/main.css'];

function read(rel) {
  return fs.readFileSync(path.join(SRC, rel), 'utf8');
}

/* PWA 標籤與 Service Worker 註冊:僅線上版注入。
 * 離線下載版必須維持單檔、可 file:// 直開,不能參照外部 manifest/sw。 */
const PWA_HEAD = `<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" type="image/png" href="icon-192.png">
<script>
(function () {
  if (!('serviceWorker' in navigator)) return;
  /* 向「等待中」的新版 worker 詢問這一版的 version + changelog(它自己內嵌了這份資料,
   * 舊頁面的 QF.data 還是舊版內容,問不到新版更新內容,所以改用訊息交握取得)。*/
  function askUpdateInfo(worker, cb) {
    function onMsg(e) {
      if (e.data && e.data.type === 'UPDATE_INFO') {
        navigator.serviceWorker.removeEventListener('message', onMsg);
        cb(e.data);
      }
    }
    navigator.serviceWorker.addEventListener('message', onMsg);
    worker.postMessage({ type: 'GET_UPDATE_INFO' });
  }
  function showUpdate(worker) {
    askUpdateInfo(worker, function (info) {
      if (window.QF && QF.ui && QF.ui.components && QF.ui.components.updateModal) {
        QF.ui.components.updateModal(info.version, info.changelog || [], function () {
          worker.postMessage({ type: 'SKIP_WAITING' });
        });
      }
    });
  }
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function notify(worker) {
        worker.addEventListener('statechange', function () {
          // 已有 controller 才代表是「更新」而非首次安裝
          if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate(worker);
        });
      }
      if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
      reg.addEventListener('updatefound', function () { if (reg.installing) notify(reg.installing); });
    }).catch(function () { /* 註冊失敗不影響遊戲 */ });
  });
  var reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (reloading) return; reloading = true; location.reload();
  });
})();
</` + `script>`;

function assemble(js, css, opts) {
  let html = read('template.html');
  html = html.replace('/*INJECT:CSS*/', () => css);
  html = html.replace('/*INJECT:JS*/', () => js);
  html = html.replace('<!--INJECT:PWA-->', () => ((opts && opts.pwa) ? PWA_HEAD : ''));
  return html;
}

/** 讀 data/config.js + data/changelog.js 取得目前版本號與對應的更新內容(不執行整個遊戲,只跑這兩個純資料檔) */
function loadVersionInfo() {
  const vm = require('vm');
  const sandbox = { QF: { data: {} } };
  vm.createContext(sandbox);
  vm.runInContext(read('data/config.js'), sandbox);
  vm.runInContext(read('data/changelog.js'), sandbox);
  const version = sandbox.QF.data.CONFIG.version;
  const changelog = (sandbox.QF.data.CHANGELOG || {})[version] || [];
  return { version, changelog };
}

/** 產出 sw.js:把內容雜湊寫進 VERSION(確保每次部署都不同 → 觸發更新),
 *  並把 CONFIG.version / 對應 changelog 一併內嵌,供更新浮窗使用(見 sw-template.js GET_UPDATE_INFO)。 */
function buildServiceWorker(onlineHtml, rootDir) {
  const tpl = fs.readFileSync(path.join(__dirname, 'sw-template.js'), 'utf8');
  const hash = crypto.createHash('sha256').update(onlineHtml).digest('hex').slice(0, 12);
  const token = "const VERSION = '__BUILD__';";
  if (tpl.indexOf(token) === -1) throw new Error('sw-template.js 找不到 VERSION 佔位,無法產出 sw.js');
  const { version, changelog } = loadVersionInfo();
  let sw = tpl.replace(token, "const VERSION = '" + hash + "';");
  sw = sw.replace("const APP_VERSION = '__APPVERSION__';", "const APP_VERSION = '" + version + "';");
  sw = sw.replace("const CHANGELOG_JSON = '__CHANGELOG__';", "const CHANGELOG_JSON = " + JSON.stringify(JSON.stringify(changelog)) + ";");
  fs.writeFileSync(path.join(rootDir, 'sw.js'), sw);
  return hash;
}

function build() {
  const js = BUILD_ORDER
    .map((f) => `/* ===== ${f} ===== */\n${read(f)}`)
    .join('\n');
  const css = CSS_FILES.map(read).join('\n');

  fs.mkdirSync(DIST, { recursive: true });

  // 1) 線上版(mode 依 config = online):Vercel 入口 index.html 的來源。含 PWA 標籤。
  const online = assemble(js, css, { pwa: true });
  const outOnline = path.join(DIST, 'questfall.html');
  fs.writeFileSync(outOnline, online);
  console.log(`✔ 已產出 ${outOnline}(${(online.length / 1024).toFixed(1)} KB)`);

  // 2) 離線版:同一份程式,結尾覆寫 mode='offline'(免登入、純本地)。
  //    不注入 PWA 標籤,維持單檔可 file:// 直開。
  const jsOffline = js + "\n/* ===== offline 覆寫 ===== */\nQF.data.CONFIG.cloud.mode = 'offline';\n";
  const offline = assemble(jsOffline, css, { pwa: false });
  const outOffline = path.join(DIST, 'questfall-offline.html');
  fs.writeFileSync(outOffline, offline);
  console.log(`✔ 已產出 ${outOffline}(${(offline.length / 1024).toFixed(1)} KB)`);

  // 3) Service Worker 產到站台根目錄(需與 index.html 同層才能控管整個 scope)
  const hash = buildServiceWorker(online, ROOT);
  console.log(`✔ 已產出 ${path.join(ROOT, 'sw.js')}(build ${hash})`);

  /* 4) 同步站台根目錄的部署入口。
   * sw.js 一定會被寫到根目錄,若 index.html 沒跟著更新,
   * 就會出現「SW 版本號變了 → 提示有新版 → 重載後仍是舊頁面」的迴圈,
   * 且新功能一個都不會生效。故兩者必須同一次建置一起產出。 */
  const rootTargets = [
    ['index.html', online],
    ['questfall-offline.html', offline],
  ];
  rootTargets.forEach(([name, content]) => {
    const p = path.join(ROOT, name);
    fs.writeFileSync(p, content);
    console.log(`✔ 已同步 ${p}`);
  });
}

build();
