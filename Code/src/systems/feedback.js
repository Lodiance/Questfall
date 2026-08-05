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
 * ⚠️ 前端閘門擋的是 UX 與誤用;真正的作弊防線要在 Supabase 端補上 policy 或 trigger(§21.3)。
 */
QF.systems.feedback = (() => {
  const c = () => QF.systems.cloud.getClient();
  const T = () => QF.data.CONFIG.cloud.feedbackTable;
  const G = () => QF.data.CONFIG.feedbackGate;
  const save = () => QF.core.state.save;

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
    const wait = g.cooldownMs - (Date.now() - (l.lastAt || 0));
    if (wait > 0) return QF.i18n.fmt('送出太頻繁,請 {n} 分鐘後再試', { n: Math.ceil(wait / 60000) });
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

  /** 參與制徽章:累積有效回報數達門檻 → 銅/銀/金(拿到就停,超額無意義) */
  function grantBadges(category) {
    const s = save(); const l = log(); const got = [];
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

  /** 某分類目前的進度(UI 顯示「已計入 3 / 5」,規則透明玩家就不會亂灌) */
  function progress(category) {
    const l = log(); const n = l.total[category] || 0;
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

  /** 送出意見回饋。category 為 CONFIG.feedbackCategories 的 id;message 為內容文字。
   *  自動帶入登入信箱、角色名稱、目前版本號,方便追蹤與 bug 排查。 */
  async function submit(category, message) {
    const msg = (message || '').trim();
    const blocked = gateCheck(category, msg);
    if (blocked) throw new Error(blocked);
    const s = await QF.systems.cloud.getSession();
    const uid = s && s.user && s.user.id;
    if (!uid) throw new Error('尚未登入');
    await QF.systems.cloud.withNet(c().from(T()).insert({
      owner: uid,
      email: s.user.email || null,
      character_name: (QF.core.state.char() || {}).名稱 || null,
      category,
      message: msg,
      app_version: QF.data.CONFIG.version,
    }).then(({ error }) => { if (error) throw error; }));
    const badges = record(category, msg);
    QF.core.state.persist();
    if (badges.length) QF.core.events.emit('feedback:badge', { badges });
    return { badges, progress: progress(category) };
  }

  return { submit, isValidCategory, gateCheck, progress, remainingToday, grantBadges };
})();
