/**
 * Questfall Service Worker — 快取優先 + 更新提示
 * 由 build.js 產出 sw.js 時把下方 VERSION 換成內容雜湊,每次部署都會變 → 觸發更新流程。
 *
 * 策略:同源 GET 走快取優先(秒開、離線可玩),背景同時抓新版寫回快取。
 *      新版 SW 安裝完成後「等待中」,由頁面顯示「有新版本」提示,
 *      玩家點下去才 skipWaiting + reload,避免遊戲中途被強制重載。
 */
const VERSION = '89e6f5379464';
const CACHE = 'questfall-' + VERSION;
// 這兩個由 build.js 依 data/config.js(CONFIG.version)與 data/changelog.js 注入,
// 供頁面在偵測到本 SW 為「等待中」時,詢問這一版實際要顯示的更新內容(見下方 GET_UPDATE_INFO)。
const APP_VERSION = '1.4.3';
const CHANGELOG_JSON = "[\"修正寵物被動的百分比顯示:改為顯示到小數點後兩位(如 3.57%)。先前四捨五入到整數,基礎值較低的寵物會連續十幾級都顯示同一個數字,讓人以為升級沒有變強——實際上每一級都有成長,只是被進位吃掉了\",\"修正圖鑑裡寵物基礎被動顯示錯誤:傳說寵物的副被動基礎值 3.5% 被顯示成 4%,現在顯示正確數值\",\"寵物等級加成到頂時(等級係數已封頂)會在卡片上標示,不會再讓人誤以為是數字卡住\"]";
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  // 不自動 skipWaiting:等玩家按下更新提示再接管
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (e.data && e.data.type === 'GET_UPDATE_INFO' && e.source) {
    let changelog = [];
    try { changelog = JSON.parse(CHANGELOG_JSON); } catch (err) { /* 舊版無此資料時忽略 */ }
    e.source.postMessage({ type: 'UPDATE_INFO', version: APP_VERSION, changelog });
  }
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                        // 只處理 GET
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;         // 跨源(Supabase / CDN)一律直通

  e.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);                              // 離線時回快取
      return cached || network;                            // 快取優先
    })
  );
});
