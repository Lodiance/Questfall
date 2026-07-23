/**
 * core/events — 輕量 pub/sub
 * systems 發事件、UI 訂閱刷新;避免邏輯層直接碰 DOM。
 *
 * 事件一覽(骨架約定,實作時補齊 payload):
 *  task:completed {task, rewards}     level:up {from, to}
 *  streak:changed {streak}            ap:changed {ap} / ap:full
 *  explore:milestone {大陸id, 里程碑}  boss:defeated {bossId}
 *  gacha:result {items}               save:written
 */
QF.core.events = (() => {
  const listeners = {};
  function on(event, fn) { (listeners[event] ||= []).push(fn); }
  function off(event, fn) { listeners[event] = (listeners[event] || []).filter((f) => f !== fn); }
  function emit(event, payload) { (listeners[event] || []).forEach((f) => f(payload)); }
  return { on, off, emit };
})();
