/**
 * ui/components — 共用 UI 元件與動效
 */
QF.ui.components = (() => {
  /** 建元素小工具:h('div', {class:'x', onClick:fn}, [children|text]) */
  function h(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null) continue;
      if (k === 'class' || k === 'className') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else el.setAttribute(k, v);
    }
    const kids = Array.isArray(children) ? children : [children];
    for (const ch of kids) {
      if (ch == null || ch === false) continue;
      el.appendChild((typeof ch === 'string' || typeof ch === 'number') ? document.createTextNode(String(ch)) : ch);
    }
    return el;
  }

  /** Toast 提示 */
  function toast(msg, type) {
    const layer = document.getElementById('toast-layer');
    if (!layer) return;
    const el = h('div', { class: 'toast' + (type ? ' ' + type : ''), text: msg });
    layer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 2600);
  }

  /** 確認彈窗 */
  function confirmModal(msg, onOk, opts = {}) {
    const layer = document.getElementById('modal-layer');
    layer.hidden = false;
    layer.innerHTML = '';
    const close = () => { layer.hidden = true; layer.innerHTML = ''; layer.onclick = null; };
    const box = h('div', { class: 'modal' }, [
      h('p', { class: 'modal-msg', text: msg }),
      h('div', { class: 'modal-actions' }, [
        h('button', { class: 'btn ghost', text: opts.cancelText || '取消', onClick: close }),
        h('button', { class: 'btn ' + (opts.danger ? 'danger' : 'primary'), text: opts.okText || '確認',
          onClick: () => { close(); onOk && onOk(); } }),
      ]),
    ]);
    layer.appendChild(box);
    layer.onclick = (e) => { if (e.target === layer) close(); };
  }

  /** 顯示自訂內容彈窗(表單用);回傳 close 函式 */
  function modal(node) {
    const layer = document.getElementById('modal-layer');
    layer.hidden = false;
    layer.innerHTML = '';
    const close = () => { layer.hidden = true; layer.innerHTML = ''; layer.onclick = null; };
    const box = h('div', { class: 'modal modal-wide' }, [node]);
    layer.appendChild(box);
    layer.onclick = (e) => { if (e.target === layer) close(); };
    return close;
  }

  /** 慶祝動效:完成任務/升級/出貨 — 浮出文字(CSS §14) */
  function celebrate(kind, text) {
    const layer = document.getElementById('toast-layer');
    if (!layer) return;
    const el = h('div', { class: 'celebrate' + (kind ? ' ' + kind : ''), text: text || '' });
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  }

  const DIFF_CLASS = { 小: 's', 中: 'm', 大: 'l', 史詩: 'e' };

  /** 任務卡片(清單共用;逾期標紅、難度色、快速完成按鈕) */
  function taskCard(task, opts = {}) {
    const T = QF.systems.tasks;
    const doneToday = T.isRecurring(task) ? T.isDoneToday(task) : task.狀態 === '完成';
    const overdue = T.isOverdue(task);
    const metaParts = [task.類型];
    if (task.類型 === '週期' && task.intervalDays) metaParts[0] = `週期 · 每${task.intervalDays}天`;
    if ((task.標籤 || []).length) metaParts.push(task.標籤.map((t) => '#' + t).join(' '));
    const metaText = overdue ? `逾期 · ${task.截止日 || ''}`
      : (task.截止日 ? metaParts.join(' · ') + ' · 截止 ' + task.截止日 : metaParts.join(' · '));

    const kids = [
      h('span', { class: 'diff d-' + (DIFF_CLASS[task.難度] || 's'), text: task.難度 }),
      h('div', { class: 'task-body' }, [
        h('div', { class: 'task-name' + (doneToday ? ' done' : ''), text: task.名稱 }),
        h('div', { class: 'task-meta' + (overdue ? ' overdue' : '') }, metaText),
      ]),
    ];
    if (doneToday) {
      kids.push(h('span', { class: 'task-done-mark', html: '✓' }));
    } else if (opts.showComplete !== false && task.類型 !== '里程碑') {
      kids.push(h('button', {
        class: 'task-check', 'aria-label': '完成任務', html: '✓',
        onClick: (e) => { e.stopPropagation(); (opts.onComplete || defaultComplete)(task); },
      }));
    }
    const card = h('div', {
      class: 'task-card' + (doneToday ? ' is-done' : '') + (overdue ? ' is-overdue' : ''),
      dataset: { id: task.id },
    }, kids);
    if (opts.onClick) card.addEventListener('click', () => opts.onClick(task));
    return card;
  }

  function defaultComplete(task) {
    const rew = QF.systems.tasks.complete(task.id);
    if (rew) celebrate('task', '+' + rew.exp + ' EXP');
  }

  /** 進度條(EXP 條 / AP 槽 / 探索度 共用) */
  function progressBar(value, max, cls) {
    const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
    return h('div', { class: 'bar ' + (cls || '') }, [h('div', { class: 'bar-fill', style: { width: pct + '%' } })]);
  }

  /** 稀有度徽章(P2) */
  function rarityBadge(rarity) { /* TODO(P2) */ throw new Error('not implemented'); }

  return { h, toast, confirmModal, modal, celebrate, taskCard, progressBar, rarityBadge };
})();
