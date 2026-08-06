/**
 * Questfall Service Worker — 快取優先 + 更新提示
 * 由 build.js 產出 sw.js 時把下方 VERSION 換成內容雜湊,每次部署都會變 → 觸發更新流程。
 *
 * 策略:同源 GET 走快取優先(秒開、離線可玩),背景同時抓新版寫回快取。
 *      新版 SW 安裝完成後「等待中」,由頁面顯示「有新版本」提示,
 *      玩家點下去才 skipWaiting + reload,避免遊戲中途被強制重載。
 */
const VERSION = 'c360ddd0e221';
const CACHE = 'questfall-' + VERSION;
// 這兩個由 build.js 依 data/config.js(CONFIG.version)與 data/changelog.js 注入,
// 供頁面在偵測到本 SW 為「等待中」時,詢問這一版實際要顯示的更新內容(見下方 GET_UPDATE_INFO)。
const APP_VERSION = '1.3.1';
const CHANGELOG_JSON = "[\"大目標改為預設「親手按下結算」:子任務全部完成後會出現 🏁 按鈕,由你決定要結算、還是繼續加子任務;做完最後一個子任務時也會明確告訴你大目標已經可以領了\",\"「大目標自動結算」可在設定頁切換,任務表單裡也一律看得到這個選項(以前只有編輯已有子任務的任務時才會出現)\",\"意見回饋:送出冷卻由 5 分鐘縮短為 1 分鐘,並加上即時字數與冷卻倒數\",\"修正手機與電腦的回饋累積數量不一致:數量改以伺服器為準,先前因為多裝置同步而遺失的進度與徽章會在下次開啟回饋表單時補回來\",\"突破石的圖示改為 🧿,不再與稀有強化石 💠 在部分裝置上長得一模一樣\",\"防具圖鑑的「獲得途徑」補上抽卡防具池(以前只寫 Boss 掉落)\",\"修正「其他」分類的回饋會發出一枚圖鑑查不到的徽章,既有存檔會自動清除\"]";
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
