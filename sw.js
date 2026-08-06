/**
 * Questfall Service Worker — 快取優先 + 更新提示
 * 由 build.js 產出 sw.js 時把下方 VERSION 換成內容雜湊,每次部署都會變 → 觸發更新流程。
 *
 * 策略:同源 GET 走快取優先(秒開、離線可玩),背景同時抓新版寫回快取。
 *      新版 SW 安裝完成後「等待中」,由頁面顯示「有新版本」提示,
 *      玩家點下去才 skipWaiting + reload,避免遊戲中途被強制重載。
 */
const VERSION = 'f56f67da0635';
const CACHE = 'questfall-' + VERSION;
// 這兩個由 build.js 依 data/config.js(CONFIG.version)與 data/changelog.js 注入,
// 供頁面在偵測到本 SW 為「等待中」時,詢問這一版實際要顯示的更新內容(見下方 GET_UPDATE_INFO)。
const APP_VERSION = '1.3.3';
const CHANGELOG_JSON = "[\"大陸關主打贏後可以「再戰」了:次數不限、獎勵也不會越打越少,讓你想多打幾場收集素材時有地方去\",\"重複挑戰只掉消耗品(金幣、強化石、鐵料皮革,以及低機率的稀有強化石與精魂),不會再掉圖紙、防具或抽卡券\",\"重複挑戰只開放在「你目前推進到的那個大陸」:一旦打通下一個大陸的關主、或踏進攻略塔,先前的關主就會關閉再戰,不能回頭挑軟的打\",\"越後面的大陸,重複挑戰的獎勵越好\",\"關主挑戰前新增「情報」按鈕:防禦力與實際減傷、建議等級、本場 AP 上限、你的攻擊力與戰意,還有完整的獎勵明細,全部打之前就看得到\",\"戰鬥中每個技能格新增 ⓘ 說明:看得到這招的實際效果範圍,以及本場的冷卻、AP 夠不夠、預估傷害\",\"修正部分職業(秘術師、月蝕)的技能 AP 折扣沒有反映在戰鬥技能格上,導致明明付得起的技能被顯示成不能用\"]";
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
