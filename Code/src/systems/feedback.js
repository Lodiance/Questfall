/**
 * systems/feedback — 意見回饋(Supabase feedback 表,insert-only)+ 參與制徽章(§21)。
 * 僅 online 模式使用;RLS 只允許已登入者新增自己 owner 的資料,無 select/update/delete。
 *
 * §21 設計要點:
 *  - **不發任何遊戲資源**,只給榮譽徽章 → 刷取誘因天然極低,這才是防灌水的主力。
 *  - **參與制而非排名制**:三類各自累積「有效回報」數,達門檻給銅/銀/金。
 *    週榜制會把獎勵綁在「量」上,只要有人願意灌就必定第一,而灌出來的東西開發者還是得讀,
 *    成本全部轉嫁到人力最稀缺的地方 —— 與「沒有人力審核」的前提自相矛盾。
 *  - 閘門全部是純程式判定(每日上限 / 冷卻 / 長度 / 重複 hash / 低品質 / 帳號等級),零人力。
 *
 * v1.3.1 兩層閘門(§21.3):
 *  - **伺服器是權威**:累計筆數與冷卻改讀 rpc feedback_stats(),硬限制由 feedback 表的
 *    trg_feedback_rate_limit 強制。理由是本機計數存在 save.feedback,而存檔是「整包 jsonb +
 *    rev 樂觀鎖」—— 兩台裝置各送一筆就撞衝突,玩家二選一之後落選那台的計數直接消失
 *    (這就是玩家回報「手機跟電腦數字不一樣」的真正原因);且冷卻/每日上限在本機,換裝置就繞過。
 *  - **前端仍先擋一次**:省一次網路來回,並給出具體的錯誤訊息。讀不到伺服器統計時
 *    (離線、RPC 失敗)一律降級回本機值繼續運作 —— 統計讀不到不該讓玩家連回饋都送不出去。
 */
QF.systems.feedback = (() => {
  const c = () => QF.systems.cloud.getClient();
  const T = () => QF.data.CONFIG.cloud.feedbackTable;
  const G = () => QF.data.CONFIG.feedbackGate;
  const save = () => QF.core.state.save;

  /** 伺服器統計快取 { byCat: {cat: {total, today, last_at}}, at } ;null = 尚未取得/取得失敗 */
  let stats = null;

  /** 分類 id 合法性檢查(對照 CONFIG.feedbackCategories,避免亂塞未定義分類) */
  function isValidCategory(id) {
    return QF.data.CONFIG.feedbackCategories.some((x) => x.id === id);
  }

  /** 本機提交紀錄(每日計數 / 冷卻 / 內容 hash / 累計有效數) */
  function log() {
    const s = save();
    const l = s.feedback || (s.feedback = { date: null, counts: {}, lastAt: 0, hashes: [], total: {} });
    if (!l.counts) l.counts = {};
    if (!l.total) l.total = {};
    if (!Array.isArray(l.hashes)) l.hashes = [];
    const today = QF.core.utils.todayStr();
    if (l.date !== today) { l.date = today; l.counts = {}; }
    return l;
  }
  /** 簡易字串 hash(擋同帳號重複貼同一段內容;不需要密碼學強度) */
  function hashOf(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) { h = ((h << 5) - h + str.charCodeAt(i)) | 0; }
    return String(h);
  }
  /** 單一字元重複佔比過高 → 低品質 */
  function lowQuality(msg) {
    const map = {};
    let max = 0;
    for (const ch of msg) { if (/\s/.test(ch)) continue; map[ch] = (map[ch] || 0) + 1; if (map[ch] > max) max = map[ch]; }
    const len = msg.replace(/\s/g, '').length || 1;
    return max / len > G().maxRepeatRatio;
  }

  /** 從伺服器同步自己的回饋統計,並把累計數 + 今日計數寫回本機存檔(§21.3、v1.3.5)。
   *  伺服器是累計數與「今日」的權威來源:
   *  - total:存檔衝突二選一時,落選那台被吃掉的計數會在這裡補回來,順帶補發當時該拿的徽章。
   *  - 今日計數(依 client_date,見下方 p_date 參數):v1.3.4 以前只有 total 走伺服器、
   *    每日計數仍是本機各算各的,這正是「手機跟電腦數字不一樣」在每日上限這端的殘餘 bug——
   *    這裡一併把本機 l.counts 校正為伺服器依「本機今天」算出的數字。
   *  失敗一律靜默降級,不阻斷送出流程。 */
  async function syncStats() {
    if (!QF.systems.cloud || !QF.systems.cloud.isOnline()) return null;
    try {
      const today = QF.core.utils.todayStr();
      const { data, error } = await c().rpc('feedback_stats', { p_date: today });
      if (error) throw error;
      const byCat = {};
      (data || []).forEach((r) => { byCat[r.category] = r; });
      stats = { byCat, at: Date.now(), date: today };
      const l = log(); // log() 已依本機日重置過 l.counts,此處 l.date === today 恆成立
      let changed = false;
      QF.data.CONFIG.feedbackCategories.forEach((cat) => {
        const n = byCat[cat.id] ? Number(byCat[cat.id].total) : 0;
        if ((l.total[cat.id] || 0) !== n) { l.total[cat.id] = n; changed = true; }
        const todayN = byCat[cat.id] ? Number(byCat[cat.id].today) : 0;
        if ((l.counts[cat.id] || 0) !== todayN) { l.counts[cat.id] = todayN; changed = true; }
      });
      const got = [];
      QF.data.CONFIG.feedbackCategories.forEach((cat) => { grantBadges(cat.id).forEach((b) => got.push(b)); });
      if (changed || got.length) QF.core.state.persist();
      if (got.length) QF.core.events.emit('feedback:badge', { badges: got });
      return stats;
    } catch (e) {
      console.warn('回饋統計讀取失敗,暫用本機計數', e);
      return null;
    }
  }

  /** 最後一次提交時間:本機與伺服器取較晚者,換裝置也擋得住冷卻 */
  function lastSubmitAt() {
    let t = log().lastAt || 0;
    if (stats) {
      Object.keys(stats.byCat).forEach((k) => {
        const v = Date.parse(stats.byCat[k].last_at || '');
        if (!isNaN(v) && v > t) t = v;
      });
    }
    return t;
  }

  /** 冷卻剩餘毫秒(0 = 可送出);UI 倒數與 gateCheck 共用同一計算 */
  function cooldownLeft() {
    return Math.max(0, G().cooldownMs - (Date.now() - lastSubmitAt()));
  }
  /** 冷卻剩餘的可讀文字。冷卻已縮短到 1 分鐘,只用「分」會永遠顯示「1 分鐘」→ 未滿一分鐘改用秒。 */
  function cooldownText(ms) {
    const s = Math.ceil(ms / 1000);
    return s < 60 ? QF.i18n.fmt('{n} 秒', { n: s }) : QF.i18n.fmt('{n} 分鐘', { n: Math.ceil(s / 60) });
  }

  /** 提交前檢查(§21.3);回傳 null 表通過,否則回傳阻擋原因 */
  function gateCheck(category, message) {
    const g = G(); const l = log(); const msg = (message || '').trim();
    const ch = QF.core.state.char();
    if (!isValidCategory(category)) return '未知的回饋分類';
    if ((ch.level || 1) < g.minLevel) return QF.i18n.fmt('需 Lv.{n} 以上才能送出回饋', { n: g.minLevel });
    if (msg.length < g.minLength) return QF.i18n.fmt('請至少輸入 {n} 個字,描述得越具體越有幫助', { n: g.minLength });
    if (lowQuality(msg)) return '內容看起來不是具體描述,請再說明清楚一點';
    const limit = g.dailyLimit[category] != null ? g.dailyLimit[category] : g.dailyLimit.default;
    if ((l.counts[category] || 0) >= limit) return QF.i18n.fmt('此分類今日已達上限({n} 則),明天再來', { n: limit });
    const wait = cooldownLeft();
    if (wait > 0) return QF.i18n.fmt('送出太頻繁,請 {t} 後再試', { t: cooldownText(wait) });
    if (l.hashes.includes(hashOf(msg))) return '這則內容你已經回報過了';
    return null;
  }

  /** 通過閘門後記錄,並回傳本次新獲得的徽章(§21.2) */
  function record(category, message) {
    const l = log();
    l.counts[category] = (l.counts[category] || 0) + 1;
    l.total[category] = (l.total[category] || 0) + 1;
    l.lastAt = Date.now();
    l.hashes.push(hashOf(message.trim()));
    if (l.hashes.length > 200) l.hashes = l.hashes.slice(-200); // 只留近期,避免存檔膨脹
    return grantBadges(category);
  }

  /* 不計入徽章的分類。圖鑑的回饋徽章區塊同樣跳過「其他」(ui/pages/codex),
   * 這裡若不一起排除,就會發出一枚圖鑑查不到、卻能被選為展示徽章的幽靈徽章。 */
  const NO_BADGE_CATEGORIES = ['other'];
  /** 某分類是否計入參與徽章(圖鑑與發放共用同一判定) */
  function badgeEligible(category) { return !NO_BADGE_CATEGORIES.includes(category); }

  /** 參與制徽章:累積有效回報數達門檻 → 銅/銀/金(拿到就停,超額無意義) */
  function grantBadges(category) {
    const s = save(); const l = log(); const got = [];
    if (!badgeEligible(category)) return got;
    const n = l.total[category] || 0;
    (QF.data.CONFIG.feedbackBadges || []).forEach((tier) => {
      if (n < tier.count) return;
      const id = 'fb:' + category + ':' + tier.id;
      if (s.codex.badges.includes(id)) return;
      s.codex.badges.push(id);
      if (QF.systems.achievements) QF.systems.achievements.markCodex(id);
      got.push({ id, tier, category });
    });
    return got;
  }

  /** 某分類目前的進度(UI 顯示「已計入 3 / 5」,規則透明玩家就不會亂灌);不計徽章的分類回傳 next=null */
  function progress(category) {
    const l = log(); const n = l.total[category] || 0;
    if (!badgeEligible(category)) return { count: n, next: null, target: 0, noBadge: true };
    const tiers = QF.data.CONFIG.feedbackBadges || [];
    const next = tiers.find((t) => n < t.count);
    return { count: n, next: next || null, target: next ? next.count : (tiers.length ? tiers[tiers.length - 1].count : 0) };
  }
  /** 今日該分類還能送幾則 */
  function remainingToday(category) {
    const g = G(); const l = log();
    const limit = g.dailyLimit[category] != null ? g.dailyLimit[category] : g.dailyLimit.default;
    return Math.max(0, limit - (l.counts[category] || 0));
  }

  /* trg_feedback_rate_limit 擲出的例外 → 玩家看得懂的訊息。
   * 伺服器的門檻刻意比前端寬鬆(見 schema.sql §5.2),所以正常情況下前端會先擋下來;
   * 會走到這裡的多半是「換了另一台裝置繞過本機冷卻」,訊息要講得跟前端一致。 */
  const SERVER_GATE_MSG = {
    feedback_cooldown: '送出太頻繁,請稍後再試',
    feedback_daily_limit: '今日的回饋數量已達上限,明天再來',
    feedback_duplicate: '這則內容你已經回報過了',
    feedback_too_short: '內容太短,請描述得具體一點',
    feedback_bad_category: '未知的回饋分類',
  };
  /** 把 Supabase 回傳的錯誤轉成玩家看得懂的字;認不出來就回 null 交給呼叫端處理 */
  function serverGateMessage(e) {
    const raw = (e && (e.message || e.details || e.hint)) || '';
    const key = Object.keys(SERVER_GATE_MSG).find((k) => raw.indexOf(k) >= 0);
    return key ? SERVER_GATE_MSG[key] : null;
  }

  /** 送出意見回饋。category 為 CONFIG.feedbackCategories 的 id;message 為內容文字。
   *  自動帶入登入信箱、角色名稱、目前版本號,方便追蹤與 bug 排查。
   *  v1.3.5:額外帶 client_date(本機 YYYY-MM-DD)+ client_tz(IANA 時區名),讓每日上限的
   *  「今天」跟著玩家當地時區走,不再是伺服器 UTC 日——出差或旅遊時不會因為時差誤判額度
   *  (見 Spec §21.3、schema.sql feedback_rate_limit)。這兩欄只用於顯示/分類計數,
   *  絕不作為安全閘門依據(玩家可改系統時鐘偽造),冷卻與總量上限仍以 created_at 絕對時間為準。 */
  async function submit(category, message) {
    const msg = (message || '').trim();
    const blocked = gateCheck(category, msg);
    if (blocked) throw new Error(blocked);
    const s = await QF.systems.cloud.getSession();
    const uid = s && s.user && s.user.id;
    if (!uid) throw new Error('尚未登入');
    let tz = null;
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch (e) { tz = null; }
    await QF.systems.cloud.withNet(c().from(T()).insert({
      owner: uid,
      email: s.user.email || null,
      character_name: (QF.core.state.char() || {}).名稱 || null,
      category,
      message: msg,
      app_version: QF.data.CONFIG.version,
      client_date: QF.core.utils.todayStr(),
      client_tz: tz,
    }).then(({ error }) => {
      if (!error) return;
      const friendly = serverGateMessage(error);   // trigger 擋下來的 → 換成玩家看得懂的字
      throw friendly ? new Error(friendly) : error;
    }));
    const badges = record(category, msg);
    // 本次提交同步進統計快取,UI 不必為了正確的倒數與計數再跑一次 RPC
    if (stats) {
      const cur = stats.byCat[category] || (stats.byCat[category] = { category, total: 0, today: 0, last_at: null });
      cur.total = Number(cur.total || 0) + 1;
      cur.today = Number(cur.today || 0) + 1;
      cur.last_at = new Date().toISOString();
    }
    QF.core.state.persist();
    if (badges.length) QF.core.events.emit('feedback:badge', { badges });
    return { badges, progress: progress(category) };
  }

  return { submit, isValidCategory, gateCheck, progress, remainingToday, grantBadges, badgeEligible,
    cooldownLeft, cooldownText, syncStats, lastSubmitAt };
})();
