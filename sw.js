/**
 * Questfall Service Worker — 快取優先 + 更新提示
 * 由 build.js 產出 sw.js 時把下方 VERSION 換成內容雜湊,每次部署都會變 → 觸發更新流程。
 *
 * 策略:同源 GET 走快取優先(秒開、離線可玩),背景同時抓新版寫回快取。
 *      新版 SW 安裝完成後「等待中」,由頁面顯示「有新版本」提示,
 *      玩家點下去才 skipWaiting + reload,避免遊戲中途被強制重載。
 */
const VERSION = '2656729fa207';
const CACHE = 'questfall-' + VERSION;
// 這兩個由 build.js 依 data/config.js(CONFIG.version)與 data/changelog.js 注入,
// 供頁面在偵測到本 SW 為「等待中」時,詢問這一版實際要顯示的更新內容(見下方 GET_UPDATE_INFO)。
const APP_VERSION = '1.3.0';
const CHANGELOG_JSON = "[\"修正 Boss 通關後畫面卡在最後一招、看不到結算畫面的問題；結算改成完整的結算頁，戰敗還可直接再挑戰\",\"傷害計算改為四捨五入：以往強化武器加的攻擊力常常被取整吃掉，現在每一點投入都看得到\",\"Boss 新增「防禦力」，技能新增「冷卻」：破甲現在真的是降敌人防禦（對所有攻擊都生效），蓄力斬也改成「先蓄勢、下一招雙倍」\",\"技能全面重新調整：燼日爆改灼傷、冰晶棘改暴擊、熔火怒改空視防禦、星隕擊大幅強化；所有「打完下一招變弱」的硬直改成冷卻\",\"強化改為階梯式成長（越高級每級加得越多）；突破除了加攻擊力，還會提高強化上限，並每 2 次解鎖一個武器詞條\",\"拆解改為依投入返還：強化過的武器拆解會退回部分強化石與材料，舊有武器的歷史投入也已補登記\",\"大目標（有子任務的任務）結算現在會計入探索度、冒險者挑戰、教官試煉與職業進度；可改成「親手按下結算」，完成還額外給抽卡券\",\"主頁新增「進行中的大目標」區塊（進度條 + 下一步要做什麼），角色卡也加上職業與本職武器提示\",\"圖鑑新增「成就」分頁（近 40 項，按進度排序）；稱號與徽章也可點開看取得條件與達成時間\",\"製作頁新增產出裝備預覽（含「與目前裝備比較」），不用再盲賭\",\"意見回饋新增參與徽章（三類各分銅/銀/金），可選擇展示在好友列表；回饋不發任何遊戲資源\",\"「里程碑」任務類型已取消：任何任務只要掛上子任務就是母任務，舊資料會自動轉為一次性任務\"]";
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
