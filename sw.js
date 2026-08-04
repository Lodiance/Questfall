/**
 * Questfall Service Worker — 快取優先 + 更新提示
 * 由 build.js 產出 sw.js 時把下方 VERSION 換成內容雜湊,每次部署都會變 → 觸發更新流程。
 *
 * 策略:同源 GET 走快取優先(秒開、離線可玩),背景同時抓新版寫回快取。
 *      新版 SW 安裝完成後「等待中」,由頁面顯示「有新版本」提示,
 *      玩家點下去才 skipWaiting + reload,避免遊戲中途被強制重載。
 */
const VERSION = 'c847848f6b73';
const CACHE = 'questfall-' + VERSION;
// 這兩個由 build.js 依 data/config.js(CONFIG.version)與 data/changelog.js 注入,
// 供頁面在偵測到本 SW 為「等待中」時,詢問這一版實際要顯示的更新內容(見下方 GET_UPDATE_INFO)。
const APP_VERSION = '1.2.0';
const CHANGELOG_JSON = "[\"職業被動平衡調整:破軍/霸王/狂戰的「史詩以上任務 AP 加成」改為百分比計算;已轉職玩家補發 1 張免費轉職券,下次轉職時可選擇要用免費券還是花金幣\",\"秘術師「教官技能省 AP」被動,現在對晨曦草海的教官技能也能生效(同步強化了晨風步)\",\"通用技能調整:疾斬傷害小幅下修、蓄力斬硬直減輕,讓破甲等連段技能更值得使用\",\"技能與職業被動旁新增「說明」,點擊可查看實際生效範圍,不用再自己猜\",\"主頁與大陸頁新增「抽卡券進度」顯示,不再只看得到探索度,滿了會持續轉券,不會卡住\",\"製作頁的配方材料清單改顯示「已有／需要」的數量,一眼看出還缺多少\"]";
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
