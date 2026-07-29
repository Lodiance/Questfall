/** core/utils — 共用工具 */
QF.core.utils = (() => {
  /** uuid v4(playerId、任務 id、武器 instance id 用) */
  function uuid() {
    return (crypto && crypto.randomUUID) ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
        });
  }

  /** 本機時區日期字串 YYYY-MM-DD(§4.4、§17:時區使用本機時間) */
  function todayStr(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  /** 解析 YYYY-MM-DD 為本機午夜 Date */
  function parseDate(s) {
    const [y, m, d] = String(s).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }

  /** 兩日期字串相差天數(b - a,以本機日界計) */
  function daysBetween(a, b) {
    if (!a || !b) return NaN;
    return Math.round((parseDate(b) - parseDate(a)) / 86400000);
  }

  /** 日期字串加 n 天 → 日期字串 */
  function addDays(s, n) {
    const d = parseDate(s);
    d.setDate(d.getDate() + n);
    return todayStr(d);
  }

  /** 該日期是星期幾(0=日 … 6=六) */
  function weekdayOf(s) { return parseDate(s).getDay(); }

  /** 目前時區偏移(分鐘;§4.4 切換時區判定用) */
  function tzOffset() { return new Date().getTimezoneOffset(); }

  /** 機率擲骰:roll(0.4) → 40% true */
  function roll(p) { return Math.random() < p; }

  /** 區間隨機(浮點) */
  function rand(min, max) { return min + Math.random() * (max - min); }

  /** 加權抽選:items 每項有 weight */
  function weightedPick(items) {
    const total = items.reduce((s, it) => s + (it.weight || 0), 0);
    let r = Math.random() * total;
    for (const it of items) { r -= (it.weight || 0); if (r < 0) return it; }
    return items[items.length - 1];
  }

  /** 數字千分位格式化 */
  function fmt(n) { return Number(n || 0).toLocaleString('zh-Hant'); }

  /** 分鐘數 → {n, unit}(取最大合適單位,去掉多餘小數點,unit 為'分'/'時'/'天' 供 i18n 樣板挑選);
   * 用於今日任務預估時間等下限估算,拆成數字+單位方便組出可翻譯的樣板句。 */
  function fmtDurationParts(min) {
    if (min < 60) return { n: String(min), unit: '分' };
    if (min < 1440) return { n: (Math.round(min / 60 * 10) / 10).toString().replace(/\.0$/, ''), unit: '時' };
    return { n: (Math.round(min / 1440 * 10) / 10).toString().replace(/\.0$/, ''), unit: '天' };
  }

  /** HTML 逸出(渲染使用者輸入時防破版) */
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  return { uuid, todayStr, parseDate, daysBetween, addDays, weekdayOf, tzOffset, roll, rand, weightedPick, fmt, fmtDurationParts, esc };
})();
