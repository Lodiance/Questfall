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
  /* 單一訂閱者拋錯不得中斷其餘訂閱者,也不得往上炸掉發送端 ——
   * 例如 Boss 結算內 emit 若被監聽器炸斷,結算畫面就永遠不會出現(§6.6.1)。 */
  function emit(event, payload) {
    (listeners[event] || []).slice().forEach((f) => {
      try { f(payload); } catch (e) { console.error('事件處理失敗:' + event, e); }
    });
  }
  return { on, off, emit };
})();
