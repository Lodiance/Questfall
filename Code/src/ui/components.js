/**
 * ui/components — 共用 UI 元件與動效
 */
QF.ui.components = (() => {
  /** 通用:h('div', {class:'x'}, children) 建元素小工具 */
  function h(tag, attrs = {}, children = []) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** Toast 提示(如「戰意已滿,去挑戰 Boss 吧」§6.1) */
  function toast(msg) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 確認彈窗 */
  function confirmModal(msg, onOk) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 慶祝動效:完成任務/升級/出貨(史詩以上)— CSS 動畫(§14) */
  function celebrate(kind) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 任務卡片(清單共用;逾期標紅、難度色、快速完成按鈕) */
  function taskCard(task) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 進度條(EXP 條 / AP 槽 / 探索度 / Boss HP 共用) */
  function progressBar(value, max, cls) { /* TODO(P1) */ throw new Error('not implemented'); }

  /** 稀有度徽章(顏色依 --r-* 變數) */
  function rarityBadge(rarity) { /* TODO(P2) */ throw new Error('not implemented'); }

  return { h, toast, confirmModal, celebrate, taskCard, progressBar, rarityBadge };
})();
