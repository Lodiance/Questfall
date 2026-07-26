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

  /** 右側滑出抽屜(查看細節用);回傳 close 函式 */
  function drawer(node) {
    const layer = document.getElementById('modal-layer');
    layer.hidden = false; layer.innerHTML = ''; layer.classList.add('drawer-layer');
    const box = h('div', { class: 'side-drawer' }, [node]);
    const close = () => { box.classList.remove('open'); layer.classList.remove('drawer-layer'); setTimeout(() => { layer.hidden = true; layer.innerHTML = ''; layer.onclick = null; }, 220); };
    layer.appendChild(box);
    requestAnimationFrame(() => box.classList.add('open'));
    layer.onclick = (e) => { if (e.target === layer) close(); };
    return close;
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

  /** 難度徽章 class(依 rank;§4.1 六階) */
  function diffClass(難度) { return 'diff d-r' + Math.max(0, QF.data.CONFIG.diffRank(難度)); }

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
      h('span', { class: diffClass(task.難度), text: task.難度 }),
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
    if (rew) rewardPopup(rew);
  }

  function bonusText(b) {
    if (b.type === 'gold') return `🪙 金幣 +${b.gold}`;
    if (b.type === 'stone') return `🪨 強化石 +${b.stones}`;
    if (b.type === 'exp') return `⭐ EXP +${b.exp}`;
    if (b.type === 'ticket') return `🎟 抽卡券 ×1`;
    if (b.type === 'rare') return `💠 稀有強化石 ×1`;
    return b.名稱;
  }

  /** 完成任務揭曉獎勵彈窗(§4.7;需玩家點 ✕ 或「確認」關閉) */
  function rewardPopup(rew) {
    const layer = document.getElementById('modal-layer');
    if (!layer) return;
    layer.hidden = false; layer.innerHTML = '';
    const parts = [];
    if (rew.exp) parts.push(`＋${rew.exp} EXP`);
    if (rew.gold) parts.push(`🪙 ＋${rew.gold}`);
    if (rew.ap) parts.push(`⚔ AP ＋${rew.ap}`);
    if (rew.stonesGained) parts.push(`🪨 ＋${rew.stonesGained}`);
    if (rew.rareGained) parts.push(`💠 ＋${rew.rareGained}`);
    const close = () => { layer.hidden = true; layer.innerHTML = ''; layer.onclick = null; };
    const kids = [
      h('button', { class: 'rp-close', 'aria-label': '關閉', text: '✕', onClick: close }),
      h('div', { class: 'rp-title', text: '任務完成' }),
      h('div', { class: 'rp-lines', text: parts.join('　') }),
    ];
    if (rew.bonus) kids.push(h('div', { class: 'rp-bonus', text: '🍀 幸運!額外 ' + bonusText(rew.bonus) }));
    kids.push(h('div', { class: 'rp-actions' }, [h('button', { class: 'btn primary', text: '確認', onClick: close })]));
    layer.appendChild(h('div', { class: 'modal reward-pop' + (rew.bonus ? ' has-bonus' : '') }, kids));
    layer.onclick = (e) => { if (e.target === layer) close(); }; // 點背景遮罩也可關
  }

  /** 進度條(EXP 條 / AP 槽 / 探索度 共用) */
  function progressBar(value, max, cls) {
    const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
    return h('div', { class: 'bar ' + (cls || '') }, [h('div', { class: 'bar-fill', style: { width: pct + '%' } })]);
  }

  /** 稀有度徽章(顏色依 --r-* 變數,§9.2) */
  function rarityBadge(rarity) {
    const m = { 普通: 'common', 稀有: 'rare', 史詩: 'epic', 傳說: 'legend', 禁忌: 'forbidden' };
    return h('span', { class: 'rarity r-' + (m[rarity] || 'common'), text: rarity });
  }

  /** 大陸底圖 SVG(離線內嵌;依主題)。P1:晨曦草海;其餘大陸 P2+ 補景,先用通用色。 */
  function sceneSVG(id) {
    const scenes = {
      c1: `<svg viewBox="0 0 800 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="qf-sky-c1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#241d33"/><stop offset="0.5" stop-color="#5b4668"/>
            <stop offset="0.8" stop-color="#c17a63"/><stop offset="1" stop-color="#e9a95f"/>
          </linearGradient>
          <linearGradient id="qf-fade-c1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.5" stop-color="#14141b" stop-opacity="0"/><stop offset="1" stop-color="#14141b" stop-opacity="0.94"/>
          </linearGradient>
        </defs>
        <rect width="800" height="220" fill="url(#qf-sky-c1)"/>
        <circle cx="612" cy="170" r="120" fill="#ffcf8a" opacity="0.16"/>
        <circle cx="612" cy="174" r="52" fill="#ffdf9c" opacity="0.85"/>
        <path d="M0 150 Q200 120 400 145 T800 138 V220 H0 Z" fill="#6d5878" opacity="0.55"/>
        <path d="M0 168 Q250 140 520 166 T800 158 V220 H0 Z" fill="#3f5a3c"/>
        <path d="M0 190 Q200 172 460 188 T800 182 V220 H0 Z" fill="#2c4726"/>
        <rect width="800" height="220" fill="url(#qf-fade-c1)"/>
      </svg>`,
    };
    return scenes[id] || `<svg viewBox="0 0 800 220" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="qf-sky-gen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20222e"/><stop offset="1" stop-color="#3a3d52"/></linearGradient>
        <linearGradient id="qf-fade-gen" x1="0" y1="0" x2="0" y2="1"><stop offset="0.5" stop-color="#14141b" stop-opacity="0"/><stop offset="1" stop-color="#14141b" stop-opacity="0.94"/></linearGradient></defs>
        <rect width="800" height="220" fill="url(#qf-sky-gen)"/>
        <path d="M0 175 Q250 150 520 172 T800 165 V220 H0 Z" fill="#2b2e3e"/>
        <rect width="800" height="220" fill="url(#qf-fade-gen)"/></svg>`;
  }

  /** 主頁大陸 hero 底圖 + 名稱標籤 */
  function continentBanner(id) {
    const cont = (QF.data.CONTINENTS || []).find((x) => x.id === id);
    const name = cont ? cont.名稱 : '未知之地';
    return h('div', { class: 'continent-banner' }, [
      h('div', { class: 'cb-scene', html: sceneSVG(id) }),
      h('div', { class: 'cb-label' }, [
        h('span', { class: 'cb-sub', text: '目前探索地' }),
        h('span', { class: 'cb-name', text: name }),
      ]),
    ]);
  }

  return { h, toast, confirmModal, drawer, modal, celebrate, taskCard, progressBar, rarityBadge, continentBanner, diffClass };
})();
