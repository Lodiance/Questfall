/** core/utils — 共用工具 */
QF.core.utils = (() => {
  /** uuid v4(playerId、任務 id、武器 instance id 用) */
  function uuid() {
    return crypto.randomUUID ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
        });
  }

  /** 本機時區日期字串 YYYY-MM-DD(§17:時區使用本機時間) */
  function todayStr(d = new Date()) {
    // TODO(P1)
    throw new Error('not implemented');
  }

  /** 兩日期字串相差天數 */
  function daysBetween(a, b) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 機率擲骰:roll(0.4) → 40% true */
  function roll(p) { return Math.random() < p; }

  /** 數字千分位格式化 */
  function fmt(n) { return n.toLocaleString('zh-Hant'); }

  return { uuid, todayStr, daysBetween, roll, fmt };
})();
