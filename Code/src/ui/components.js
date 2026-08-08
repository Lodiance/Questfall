/**
 * ui/components — 共用 UI 元件與動效
 */
QF.ui.components = (() => {
  /**
   * 建元素小工具:h('div', {class:'x', onClick:fn}, [children|text])
   *
   * i18n:顯示文字統一在此翻譯(§多語系)。因為幾乎所有 UI 文字都經過這裡,
   * 不需要逐字串包 t()。翻譯 key 就是繁體原文,缺譯時原樣輸出。
   * 玩家自己輸入的內容(任務名稱、角色名、好友暱稱…)請帶 raw: true 略過,
   * 以免被改寫成別的字形。
   */
  const TEXT_ATTRS = { placeholder: 1, title: 1, 'aria-label': 1, alt: 1 };
  function tr(v, raw) { return raw ? v : (QF.i18n ? QF.i18n.t(v) : v); }

  function h(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    const raw = !!(attrs && attrs.raw);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || k === 'raw') continue;
      if (k === 'class' || k === 'className') el.className = v;
      else if (k === 'html') el.innerHTML = tr(v, raw);
      else if (k === 'text') el.textContent = tr(v, raw);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else el.setAttribute(k, TEXT_ATTRS[k] ? tr(v, raw) : v);
    }
    const kids = Array.isArray(children) ? children : [children];
    for (const ch of kids) {
      if (ch == null || ch === false) continue;
      el.appendChild((typeof ch === 'string' || typeof ch === 'number')
        ? document.createTextNode(tr(String(ch), raw)) : ch);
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

  /* ---------- 鎖定頁面縮放 ----------
   * meta 的 user-scalable=no 在 iOS Safari 會被忽略(無障礙政策),
   * 故另以 JS 攔截:雙指縮放(gesture*)、多指 touchmove、雙擊放大(dblclick)。
   * 雙擊另由 CSS touch-action: manipulation 擋掉一層。 */
  (function lockZoom() {
    const stop = (e) => e.preventDefault();
    ['gesturestart', 'gesturechange', 'gestureend'].forEach((n) => document.addEventListener(n, stop, { passive: false }));
    document.addEventListener('touchmove', (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
    // 僅觸控裝置攔雙擊;桌面保留雙擊選字
    if (window.matchMedia('(pointer: coarse)').matches) document.addEventListener('dblclick', stop, { passive: false });
  })();

  /* ---------- 鎖定直向(手機) ----------
   * Screen Orientation API 的 lock() 只在「已安裝的 standalone PWA」+ 支援的瀏覽器(主要 Android
   * Chrome)才會生效,一般分頁瀏覽會拋錯,故 catch 吞掉;iOS 完全不支援此 API(WebKit 從未實作,
   * 不論是否加到主畫面皆同),實際擋橫向靠 main.css 的 .orientation-lock 全頁遮罩(高度判斷、
   * 跨瀏覽器都有效)。這裡只是在已安裝的 Android 上盡量用原生鎖定,體驗更好(不會先閃一下橫向
   * 版面再被遮罩蓋住)。App 從背景切回前景時鎖定狀態偶爾會被系統重置,故 visibilitychange 時
   * 也重試一次(失敗一樣靜默吞掉,不影響遮罩這條保底路線)。 */
  (function lockOrientation() {
    if (!window.matchMedia('(pointer: coarse)').matches) return; // 桌面不處理
    const so = screen.orientation;
    if (!so || !so.lock) return; // iOS / 不支援此 API
    const tryLock = () => so.lock('portrait').catch(() => { /* 未安裝/不支援時預期會失敗 */ });
    tryLock();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tryLock(); });
  })();

  /** 連線中斷常駐提示條(§手機離線提示):訂閱 systems/cloud 的 net:offline/net:online。
   * 只反映「真的連不上 server」(見 cloud.isNetErr),避免和一般操作錯誤的 toast 重複打擾;
   * 只需在 app 啟動時呼叫一次(見 router.js boot() online 分支)。 */
  let netBarEl = null;
  function initNetBanner() {
    QF.core.events.on('net:offline', () => {
      if (netBarEl) return;
      netBarEl = h('div', { class: 'net-bar', text: '⚠ 連線中斷,雲端同步/好友功能暫不可用' });
      document.body.appendChild(netBarEl);
    });
    QF.core.events.on('net:online', () => {
      if (netBarEl) { netBarEl.remove(); netBarEl = null; }
    });
  }

  /** 新版本更新內容浮窗(Service Worker 偵測到新版時直接彈出);
   * 玩家看完條列式更新內容,按「確認並更新」才套用(觸發 skipWaiting + reload)。
   * 沿用 modal()(即 modal-wide),手機/桌面版面已有既定的捲動與底部抽屜處理,不需另外處理裝置差異。 */
  function updateModal(version, changelog, onConfirm) {
    const lines = (changelog && changelog.length) ? changelog : ['一般改善與錯誤修正'];
    const close = modal(h('div', { class: 'update-modal' }, [
      h('h3', {}, ['有新版本可用', version ? ' · v' + version : '']),
      h('ul', { class: 'update-list' }, lines.map((line) => h('li', { text: line }))),
      h('div', { class: 'modal-actions' }, [
        h('button', { class: 'btn primary', text: '確認並更新', onClick: () => { close(); onConfirm(); } }),
      ]),
    ]));
  }

  /* ---------- 安裝到主畫面(Android/Chrome)----------
   * Chrome 會在符合安裝條件時觸發 beforeinstallprompt;先攔下來,
   * 由設定頁的「安裝」按鈕在使用者手勢中呼叫,體驗較好。
   * iOS 不支援此事件,設定頁會改為顯示手動加入的說明。 */
  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });
  window.addEventListener('appinstalled', () => { deferredInstall = null; });
  function canInstall() { return !!deferredInstall; }
  async function promptInstall() {
    if (!deferredInstall) return 'unavailable';
    deferredInstall.prompt();
    const res = await deferredInstall.userChoice;
    deferredInstall = null;
    return res && res.outcome === 'accepted' ? 'accepted' : 'dismissed';
  }
  /** 是否已在獨立視窗中執行(已安裝的 PWA / iOS 主畫面 App) */
  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  /* ---------- 疊層基礎:背景鎖捲 ----------
   * 手機上若不鎖住 body,浮窗開啟時背景仍會跟著滑動(§手機修正)。
   * iOS 對 body{overflow:hidden} 不可靠,故用 position:fixed + 還原捲動位置。 */
  let lockedY = 0;
  let scrollLocked = false;
  function lockScroll() {
    if (scrollLocked) return;
    lockedY = window.scrollY || document.documentElement.scrollTop || 0;
    const b = document.body.style;
    b.position = 'fixed'; b.top = -lockedY + 'px'; b.left = '0'; b.right = '0'; b.width = '100%';
    scrollLocked = true;
  }
  function unlockScroll() {
    if (!scrollLocked) return;
    const b = document.body.style;
    b.position = ''; b.top = ''; b.left = ''; b.right = ''; b.width = '';
    scrollLocked = false;
    window.scrollTo(0, lockedY);
  }
  /** 開啟疊層(清空內容 + 鎖背景);回傳 layer */
  function openLayer(extraClass) {
    const layer = document.getElementById('modal-layer');
    // #modal-layer 是全域唯一疊層,開新的會清掉舊的。這在正常流程不該發生;
    // 若發生就是有東西被無聲吃掉(§6.6.1 的成因之一),留下線索方便追。
    if (!layer.hidden && layer.children.length) console.warn('疊層被覆蓋:已有開啟中的浮窗又開新的');
    layer.hidden = false;
    layer.innerHTML = '';
    layer.className = extraClass || '';
    lockScroll();
    return layer;
  }
  function closeLayer(layer) {
    layer.hidden = true; layer.innerHTML = ''; layer.className = ''; layer.onclick = null;
    unlockScroll();
  }

  /** 確認彈窗(警示類:手機維持底部動作表) */
  function confirmModal(msg, onOk, opts = {}) {
    const layer = openLayer();
    const close = () => closeLayer(layer);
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

  /** 右側滑出抽屜(桌面);手機由 CSS 轉為全頁。回傳 close 函式 */
  function drawer(node, opts = {}) {
    const layer = openLayer('drawer-layer' + (opts.title ? ' fullpage-layer' : ''));
    const box = h('div', { class: 'side-drawer' }, [node]);
    const close = () => { box.classList.remove('open'); setTimeout(() => closeLayer(layer), 220); };
    if (opts.title) box.insertBefore(backHeader(opts.title, close), box.firstChild);
    layer.appendChild(box);
    requestAnimationFrame(() => box.classList.add('open'));
    layer.onclick = (e) => { if (e.target === layer) close(); };
    return close;
  }

  /** 手機全頁模式的頂部返回列(桌面由 CSS 隱藏) */
  function backHeader(title, close) {
    return h('div', { class: 'pg-head' }, [
      h('button', { class: 'pg-back', 'aria-label': '返回', text: '←', onClick: () => close() }),
      h('span', { class: 'pg-title', text: title || '' }),
    ]);
  }

  /**
   * 顯示自訂內容彈窗;回傳 close 函式。
   * opts.fullPage:手機改為「滿版一頁 + 返回列」(表單/內容類用);桌面不受影響。
   */
  function modal(node, opts = {}) {
    const layer = openLayer(opts.fullPage ? 'fullpage-layer' : '');
    const close = () => closeLayer(layer);
    const kids = opts.fullPage ? [backHeader(opts.title, close)] : [];
    (Array.isArray(node) ? node : [node]).forEach((n) => kids.push(n));
    const box = h('div', { class: 'modal modal-wide' + (opts.className ? ' ' + opts.className : '') }, kids);
    layer.appendChild(box);
    if (!opts.fullPage) layer.onclick = (e) => { if (e.target === layer) close(); };
    return close;
  }

  /** 本次登入(session)略過確認的動作類型集合 */
  const sessionSkip = {};

  /**
   * 重要操作二次確認。opts:
   *   tier: 1 = 破壞性/不可逆(一律確認,不受全域開關/略過影響)
   *         2 = 消耗資源(受 save.settings.confirmActions 全域開關 + 本次略過控制)
   *   key:  tier 2 的略過分組鍵(如 'enhance');title / message(html)/ lines[{k,v,res?}] / danger / okText
   * onOk:通過後執行。
   */
  function confirmAction(opts, onOk) {
    const save = QF.core.state.save;
    const globalOn = !save || save.settings.confirmActions !== false;
    const tier = opts.tier || 1;
    const key = opts.key;
    if (tier === 2 && (!globalOn || (key && sessionSkip[key]))) { onOk(); return; }

    let skipChecked = false;
    const kids = [h('h3', { text: opts.title })];
    if (opts.message) kids.push(h('p', { class: 'modal-msg', html: opts.message }));
    if (opts.lines && opts.lines.length) {
      kids.push(h('div', { class: 'cost-box' + (opts.linesScroll ? ' scroll' : '') }, opts.lines.map((l) => h('div', { class: 'cost-row' }, [
        h('span', { class: 'cost-k', text: l.k }),
        h('span', { class: 'cost-v' + (l.res ? ' cost-res' : ''), html: l.v }),
      ]))));
    }
    if (tier === 2) {
      const box = h('span', { class: 'chk-box' });
      kids.push(h('div', { class: 'chk-row', onClick: () => { skipChecked = !skipChecked; box.classList.toggle('on', skipChecked); } },
        [box, h('span', { text: '本次登入起,此類操作不再詢問' })]));
    }
    kids.push(h('div', { class: 'modal-actions' }, [
      h('button', { class: 'btn ghost', text: opts.cancelText || '取消', onClick: () => close() }),
      h('button', { class: 'btn ' + (opts.danger ? 'danger' : 'primary'), text: opts.okText || '確認', onClick: () => {
        if (tier === 2 && skipChecked && key) sessionSkip[key] = true;
        close(); onOk();
      } }),
    ]));
    const close = modal(h('div', { class: 'form confirm-action', dataset: { danger: opts.danger ? '1' : '' } }, kids));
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

  /* 冒險者獎牌圖示:緞帶 + 圓牌 + 星形浮雕。
   * 牌面用 currentColor,顏色即由 .diff.d-rN 的 color 提供(與難度徽章同一組色)。
   * 星形以半透明黑挖空,六種牌面色都是亮色,故一律吃得住。 */
  const MEDAL_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" focusable="false">'
    + '<path d="M7 14 L4 22 L9 19 L12 22 L9 14Z" fill="currentColor" opacity=".85"/>'
    + '<path d="M17 14 L20 22 L15 19 L12 22 L15 14Z" fill="currentColor" opacity=".85"/>'
    + '<circle cx="12" cy="9" r="7" fill="currentColor"/>'
    + '<path d="M12 5.5l1.2 2.4 2.6.4-1.9 1.9.4 2.6-2.3-1.2-2.3 1.2.4-2.6-1.9-1.9 2.6-.4z" fill="#000" opacity=".38"/>'
    + '</svg>';

  /**
   * 難度統計列:把一串任務數成「獎牌 ×N」,由高難度排到低,0 筆的不顯示。
   * 圖示取代了文字,故難度名稱改掛在 title/aria-label 上,滑過或報讀仍讀得到。
   * 回傳 null 表示沒東西可顯示,呼叫端直接當空節點略過即可。
   */
  function diffSummary(tasks) {
    const list = tasks || [];
    if (!list.length) return null;
    const DIFFS = QF.systems.tasks.DIFFS || [];
    const cnt = {};
    list.forEach((t) => { if (t && t.難度) cnt[t.難度] = (cnt[t.難度] || 0) + 1; });
    const pills = DIFFS.slice().reverse()          // DIFFS 為低→高,反轉成降冪
      .filter((d) => cnt[d])
      .map((d) => h('span', { class: diffClass(d) + ' diff-stat', title: d, 'aria-label': d }, [
        h('span', { class: 'diff-medal', html: MEDAL_SVG, raw: true }),
        h('span', { text: '×' + cnt[d], raw: true }),
      ]));
    return pills.length ? h('div', { class: 'diff-stats' }, pills) : null;
  }

  /** 任務卡片(清單共用;逾期標紅、難度色、快速完成按鈕) */
  function taskCard(task, opts = {}) {
    const T = QF.systems.tasks;
    const doneToday = T.isRecurring(task) ? T.isDoneToday(task) : task.狀態 === '完成';
    const overdue = T.isOverdue(task);
    /* meta 是拼出來的,整串查不到字典 key,故逐段翻好再組(組完標 raw 不重複翻)。
     * 標籤是玩家自己打的字,本來就不該翻。 */
    const T_ = (s) => (QF.i18n ? QF.i18n.t(s) : s);
    const F_ = (s, v) => (QF.i18n ? QF.i18n.fmt(s, v) : s);
    const metaParts = [T_(task.類型)];
    if (task.類型 === '週期' && task.intervalDays) metaParts[0] = F_('週期 · 每 {n} 天', { n: task.intervalDays });
    if ((task.標籤 || []).length) metaParts.push(task.標籤.map((t) => '#' + t).join(' '));
    const metaText = overdue ? F_('逾期 · {d}', { d: task.截止日 || '' })
      : (task.截止日 ? metaParts.join(' · ') + F_(' · 截止 {d}', { d: task.截止日 }) : metaParts.join(' · '));

    const kids = [
      h('span', { class: diffClass(task.難度), text: task.難度 }),
      h('div', { class: 'task-body' }, [
        // 玩家自己輸入的內容不套翻譯(raw)
        h('div', { class: 'task-name' + (doneToday ? ' done' : ''), text: task.名稱, raw: true }),
        h('div', { class: 'task-meta' + (overdue ? ' overdue' : ''), text: metaText, raw: true }),
        task.描述 ? h('div', { class: 'task-desc', text: task.描述, raw: true }) : null,
      ]),
    ];
    if (doneToday) {
      kids.push(h('span', { class: 'task-done-mark', html: '✓' }));
    } else if (opts.showComplete !== false && QF.systems.tasks.isParentReady(task)) {
      // §4.2.1 子任務全完成、設為手動結算的母任務 → 這裡就是「完成大目標」的入口
      kids.push(h('button', {
        class: 'task-check ready', 'aria-label': '完成大目標', html: '🏁',
        onClick: (e) => { e.stopPropagation(); (opts.onComplete || defaultComplete)(task); },
      }));
    } else if (opts.showComplete !== false && !QF.systems.tasks.hasChildren(task)) {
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
    const f = (s, v) => (QF.i18n ? QF.i18n.fmt(s, v) : s);
    if (b.type === 'gold') return f('💰 金幣 +{n}', { n: b.gold });
    if (b.type === 'stone') return f('🪨 強化石 +{n}', { n: b.stones });
    if (b.type === 'exp') return f('⭐ EXP +{n}', { n: b.exp });
    if (b.type === 'ticket') return f('🎟 抽卡券 ×1');
    if (b.type === 'rare') return f('💠 稀有強化石 ×1');
    return b.名稱;
  }

  function rewardLineParts(r) {
    const parts = [];
    if (r.exp) parts.push(`＋${r.exp} EXP`);
    if (r.gold) parts.push(`💰 ＋${r.gold}`);
    if (r.ap) parts.push(`⚔ AP ＋${r.ap}`);
    if (r.stonesGained) parts.push(`🪨 ＋${r.stonesGained}`);
    if (r.rareGained) parts.push(`💠 ＋${r.rareGained}`);
    return parts;
  }

  /** 一段獎勵區塊(任務本身,或母任務自動結算);多段時併入 rewardPopup 的捲動清單一起顯示。
   *  titleRaw:標題是否已含使用者輸入內容(任務名稱)並經 fmt() 翻譯過,略過 h() 的 i18n 查表以免重複處理。 */
  function rewardSection(title, r, bonus, titleRaw) {
    const kids = [
      h('div', { class: 'rp-title', text: title, raw: !!titleRaw }),
      h('div', { class: 'rp-lines', text: rewardLineParts(r).join('　') }),
    ];
    if (bonus) kids.push(h('div', { class: 'rp-bonus', raw: true, text: QF.i18n.fmt('🍀 幸運!額外 {b}', { b: bonusText(bonus) }) }));
    return h('div', { class: 'rp-section' }, kids);
  }

  /** 完成任務揭曉獎勵彈窗(§4.7;需玩家點 ✕ 或「確認」關閉)。
   *  rew.milestones(若有,§4.2 母任務自動結算連鎖)與子任務獎勵併在同一浮窗,以捲動清單呈現,避免多段內容放不下。 */
  function rewardPopup(rew) {
    if (!document.getElementById('modal-layer')) return;
    const layer = openLayer();
    const close = () => closeLayer(layer);
    const milestones = rew.milestones || [];
    const sections = [rewardSection('任務完成', rew, rew.bonus)];
    milestones.forEach((m) => sections.push(
      rewardSection(QF.i18n.fmt('母任務「{n}」自動結算', { n: m.task.名稱 }), m.rewards, m.bonus, true)));
    /* §4.2.1 設為手動結算的母任務:子任務剛好全數完成 → 這裡是唯一會告知玩家的地方。
     * 少了這段,玩家做完最後一個子任務只會看到子任務獎勵,不知道大目標已經可以領了。 */
    (rew.readyParents || []).forEach((p) => sections.push(h('div', { class: 'rp-section rp-ready' }, [
      h('div', { class: 'rp-title', raw: true, text: QF.i18n.fmt('🏁 大目標「{n}」已可結算', { n: p.名稱 }) }),
      h('div', { class: 'rp-lines', text: '子任務全部完成了。回任務列表按下 🏁 領取結算獎勵,或先繼續加新的子任務。' }),
    ])));
    const hasBonus = !!rew.bonus || milestones.some((m) => m.bonus);
    const kids = [
      h('button', { class: 'rp-close', 'aria-label': '關閉', text: '✕', onClick: close }),
      h('div', { class: 'rp-scroll' }, sections),
      h('div', { class: 'rp-actions' }, [h('button', { class: 'btn primary', text: '確認', onClick: close })]),
    ];
    layer.appendChild(h('div', {
      class: 'modal reward-pop' + (hasBonus ? ' has-bonus' : '') + (milestones.length ? ' has-milestones' : ''),
    }, kids));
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

  /** 共用新增/編輯任務表單(彈窗)。可從任務管理頁或主頁就地開啟,不跳頁。§14 */
  function taskForm(task) {
    const T = QF.systems.tasks, S = QF.core.state, CFG = QF.data.CONFIG;
    const isEdit = !!task; const c = S.char();
    const f = {
      名稱: task ? task.名稱 : '', 類型: task ? task.類型 : '一次性', 難度: task ? task.難度 : '黃金',
      截止日: task ? (task.截止日 || '') : '', 標籤: task ? (task.標籤 || []).join(' ') : '',
      描述: task ? (task.描述 || '') : '',
      母任務id: task ? (task.母任務id || '') : '', intervalDays: task ? (task.intervalDays || 3) : 3,
      weekdays: task ? (task.weekdays || []).slice() : [],
      // 新建時採用設定頁的「母任務自動結算」預設(§4.2.1);編輯時沿用該任務自己的設定
      autoSettle: task ? task.autoSettle !== false : (S.save.settings || {}).parentAutoSettle === true,
    };
    // 母任務可為「任何未封存、未完成任務」(不再限里程碑);已完成任務不可再被設為母任務(§4);編輯時排除自己與自己的後代以防循環
    const isDescendantOf = (candId, ancId) => {
      const seen = new Set(); let cur = c.tasks.find((x) => x.id === candId);
      while (cur && cur.母任務id && !seen.has(cur.id)) { seen.add(cur.id); if (cur.母任務id === ancId) return true; cur = c.tasks.find((x) => x.id === cur.母任務id); }
      return false;
    };
    const parents = c.tasks.filter((x) => x.狀態 !== '封存' && x.狀態 !== '完成' && x.類型 !== '每日' && x.類型 !== '週期'
      && (!task || (x.id !== task.id && !isDescendantOf(x.id, task.id))));
    const nameIn = h('input', { class: 'in', value: f.名稱, placeholder: '任務名稱' });
    const descIn = h('textarea', { class: 'in', rows: '2', placeholder: '描述(選填)' }); descIn.value = f.描述;
    const typeSel = h('select', { class: 'in' }, T.TYPES.map((v) => h('option', { value: v, text: v, selected: f.類型 === v ? 'selected' : null })));
    const diffSel = h('select', { class: 'in' }, T.DIFFS.map((v) => h('option', { value: v, text: v, selected: f.難度 === v ? 'selected' : null })));
    const dateIn = h('input', { class: 'in', type: 'date', value: f.截止日 });
    const tagIn = h('input', { class: 'in', value: f.標籤, placeholder: '標籤(空白分隔,免 #)' });
    const parentSel = h('select', { class: 'in' }, [h('option', { value: '', text: '(無母任務)' }),
      ...parents.map((p) => h('option', { value: p.id, text: p.名稱, selected: f.母任務id === p.id ? 'selected' : null }))]);
    const intervalIn = h('input', { class: 'in', type: 'number', min: '1', value: String(f.intervalDays) });
    typeSel.value = f.類型; diffSel.value = f.難度; parentSel.value = f.母任務id || '';
    const WD = ['日', '一', '二', '三', '四', '五', '六'];
    const wdBtns = WD.map((lbl, i) => h('button', {
      type: 'button', class: 'wd' + (f.weekdays.includes(i) ? ' on' : ''), text: lbl,
      onClick: (e) => { e.preventDefault(); const el = e.currentTarget; if (f.weekdays.includes(i)) { f.weekdays = f.weekdays.filter((x) => x !== i); el.classList.remove('on'); } else { f.weekdays.push(i); el.classList.add('on'); } },
    }));
    const wdRow = h('div', { class: 'field cond' }, [h('label', { text: '每週指定(空=每天)' }), h('div', { class: 'wd-row' }, wdBtns)]);
    const intervalRow = h('div', { class: 'field cond' }, [h('label', { text: '週期間隔(天)' }), intervalIn]);
    /* §4.2.1 子任務全完成後的結算方式。
     * v1.3.0 只在「編輯一個已經有子任務的任務」時才顯示這一列 —— 但母任務都是先建立、
     * 之後才掛子任務的,等於玩家在建立當下永遠看不到這個選項,實質上等於沒有。
     * 改成:除了不可能有子任務的每日/週期以外一律顯示,預設值取自設定頁。 */
    const autoBox = h('span', { class: 'chk-box' + (f.autoSettle ? ' on' : '') });
    const autoRow = h('div', { class: 'field cond' }, [
      h('div', { class: 'chk-row', onClick: () => { f.autoSettle = !f.autoSettle; autoBox.classList.toggle('on', f.autoSettle); } },
        [autoBox, h('span', { text: '子任務全部完成時自動結算' })]),
      h('div', { class: 'muted small', text: '不勾選 → 子任務全部完成後出現「🏁 完成大目標」按鈕,由你決定要結算、還是繼續加子任務' }),
    ]);
    const rewardNote = h('div', { class: 'reward-note' });
    function updateReward() {
      const d = CFG.diffOf(diffSel.value); if (!d) return;
      const lv = S.char().level; const R = CFG.reward; const m = R.levelScale(lv);
      const rng = (b) => `${Math.round(b * m * (1 - R.variance))}–${Math.round(b * m * (1 + R.variance))}`;
      rewardNote.innerHTML = QF.i18n.t(`<div class="diff-hint">${d.提示}</div>獎勵(Lv.${lv}):EXP <b>${rng(d.exp)}</b> · 金幣 <b>${rng(d.gold)}</b> · AP ${d.ap} · 探險 ${d.explore}<br>建立時擲定(隱藏),完成揭曉;有機率額外 Bonus`);
    }
    function updateCond() {
      wdRow.style.display = typeSel.value === '每日' ? '' : 'none';
      intervalRow.style.display = typeSel.value === '週期' ? '' : 'none';
      // 每日/週期不可作為母任務(§4.2.1 relationViolation),結算方式對它們沒有意義
      const recurring = typeSel.value === '每日' || typeSel.value === '週期';
      autoRow.style.display = recurring ? 'none' : '';
    }
    diffSel.addEventListener('change', updateReward);
    typeSel.addEventListener('change', updateCond);
    updateReward(); updateCond();
    const form = h('div', { class: 'form' }, [
      h('h3', { text: isEdit ? '編輯任務' : '新增任務' }),
      h('div', { class: 'field' }, [h('label', { text: '名稱' }), nameIn]),
      h('div', { class: 'field-row' }, [
        h('div', { class: 'field' }, [h('label', { text: '類型' }), typeSel]),
        h('div', { class: 'field' }, [h('label', { text: '難度' }), diffSel]),
      ]),
      intervalRow, wdRow,
      h('div', { class: 'field-row' }, [
        h('div', { class: 'field' }, [h('label', { text: '截止日(選填)' }), dateIn]),
        h('div', { class: 'field' }, [h('label', { text: '母任務' }), parentSel]),
      ]),
      h('div', { class: 'field' }, [h('label', { text: '標籤' }), tagIn]),
      h('div', { class: 'field' }, [h('label', { text: '描述' }), descIn]),
      autoRow,
      rewardNote,
      h('div', { class: 'form-actions' }, [
        h('button', { class: 'btn ghost', text: '取消', onClick: () => close() }),
        h('button', {
          class: 'btn primary', text: isEdit ? '儲存' : '建立',
          onClick: () => {
            const fields = {
              名稱: nameIn.value.trim(), 類型: typeSel.value, 難度: diffSel.value,
              截止日: dateIn.value || null,
              標籤: tagIn.value.split(/\s+/).map((x) => x.replace(/^#/, '')).filter(Boolean),
              描述: descIn.value.trim(),
              母任務id: parentSel.value || null,
              intervalDays: typeSel.value === '週期' ? Math.max(1, parseInt(intervalIn.value, 10) || 1) : null,
              weekdays: typeSel.value === '每日' ? f.weekdays.slice() : [],
              autoSettle: f.autoSettle,
            };
            if (!fields.名稱) { toast('請輸入任務名稱', 'error'); return; }
            const rv = T.relationViolation(fields, isEdit ? task.id : null); // §4 母子級別/類型規則
            if (rv) { toast(rv, 'error'); return; }
            if (isEdit) { T.update(task.id, fields); close(); return; }
            // §5 防重複:名稱+截止日+母任務三者皆同 → 不允許;僅同名 → 詢問
            if (T.exactDuplicate(fields.名稱, fields.截止日, fields.母任務id)) {
              toast('已有完全相同的任務(名稱/截止日/母任務皆相同),未建立', 'error'); return;
            }
            if (T.sameNameActive(fields.名稱)) {
              confirmModal('已有同名任務(截止日或母任務不同),仍要建立?', () => { T.create(fields); close(); }, { okText: '仍要建立' });
              return;
            }
            T.create(fields); close();
          },
        }),
      ]),
    ]);
    // 編輯時把「封存 / 刪除」放進表單頁(手機任務卡因此可省去迷你按鈕,名稱不再被擠掉)
    if (isEdit) {
      form.appendChild(h('div', { class: 'form-danger' }, [
        task.狀態 === '封存'
          ? h('button', { class: 'btn', text: '↩ 解除封存', onClick: () => { QF.systems.tasks.unarchive(task.id); toast('已解除封存,還原為待辦', 'success'); close(); } })
          : h('button', { class: 'btn', text: '📦 封存', onClick: () => { close(); confirmArchiveTask(task); } }),
        h('button', { class: 'btn danger', text: '🗑 刪除', onClick: () => { close(); confirmDeleteTask(task); } }),
      ]));
    }
    const close = modal(form, { fullPage: true, title: isEdit ? '編輯任務' : '新增任務' });
    // 手機自動聚焦會立刻彈出鍵盤、蓋住表單,故僅桌面聚焦
    if (window.matchMedia('(min-width: 900px)').matches) nameIn.focus();
  }

  /** 刪除任務(§4:有子任務則一併刪);tasks 頁與任務表單共用 */
  function confirmDeleteTask(t) {
    const T = QF.systems.tasks;
    const kids = QF.core.state.char().tasks.filter((x) => x.母任務id === t.id);
    if (kids.length) {
      const probe = T.remove(t.id); // 探測:回傳後代數(不會真的刪)
      const total = probe.descendantCount || kids.length;
      confirmModal(`「${t.名稱}」含 ${total} 個子孫任務,將一併刪除?`,
        () => { const r = T.remove(t.id, { cascade: true }); if (!r.ok) toast(r.msg, 'error'); }, { danger: true, okText: '一併刪除' });
    } else {
      confirmModal(`確定刪除「${t.名稱}」?此動作無法復原。`,
        () => { const r = T.remove(t.id); if (!r.ok) toast(r.msg, 'error'); }, { danger: true, okText: '刪除' });
    }
  }

  /** 封存任務(母子相依:有子任務則一併封存) */
  function confirmArchiveTask(t) {
    const r = QF.systems.tasks.archive(t.id); // 探測
    if (r.ok) return;
    confirmModal(`「${t.名稱}」含 ${r.descendantCount} 個子孫任務,將一併封存?`,
      () => { QF.systems.tasks.archive(t.id, { cascade: true }); }, { danger: true, okText: '一併封存' });
  }

  /** 意見回饋表單(設定頁「意見回饋」卡片觸發,僅 online 模式);分類 + 內容,送出到 systems/feedback */
  function feedbackModal() {
    const FB = QF.systems.feedback, CFG = QF.data.CONFIG;
    const cats = CFG.feedbackCategories;
    const catSel = h('select', { class: 'in' }, cats.map((x) => h('option', { value: x.id, text: x.名稱 })));
    const msgIn = h('textarea', { class: 'in', rows: '5', maxlength: '500',
      placeholder: '請描述你遇到的問題或建議（越具體越有幫助）…' });
    // §21.3 規則透明：字數、次數、進度、今日剩餘、冷卻倒數都直接寫出來，玩家知道規則就不會亂灌
    const hint = h('div', { class: 'muted small fb-hint' });
    const MIN = CFG.feedbackGate.minLength;
    function refresh() {
      const cat = catSel.value;
      const p = FB.progress(cat);
      const len = msgIn.value.trim().length;
      const parts = [QF.i18n.fmt('字數 {a} / {b}', { a: len, b: MIN })];
      // 「其他」不計入徽章，講進度反而誤導
      if (!p.noBadge) {
        parts.push(p.next
          ? QF.i18n.fmt('已計入 {n} / {t}（下一枚：{name}徽章）', { n: p.count, t: p.target, name: QF.i18n.t(p.next.名稱) })
          : QF.i18n.fmt('已計入 {n}（該分類徽章已全數集齊）', { n: p.count }));
      }
      parts.push(QF.i18n.fmt('今日還可送 {n} 則', { n: FB.remainingToday(cat) }));
      const cd = FB.cooldownLeft();
      if (cd > 0) parts.push(QF.i18n.fmt('冷卻中，{t} 後可再送', { t: FB.cooldownText(cd) }));
      hint.textContent = parts.join(' · ');
    }
    catSel.addEventListener('change', refresh);
    msgIn.addEventListener('input', refresh);
    refresh();
    /* 開啟時向伺服器要一次權威統計(§21.3):徽章進度與冷卻以伺服器為準,
     * 換裝置也不會歸零。失敗就沿用本機值,不擋任何操作 —— 讀不到統計不該讓人送不出回饋。 */
    FB.syncStats().then(() => { if (hint.isConnected) refresh(); });
    /* 冷卻倒數每秒更新。刻意用 isConnected 自我了結而不是包裝 close()：
     * 這個 modal 有多條關閉路徑（送出成功／取消／✕／fullPage 返回列／點背景），
     * 逐一包裝一定會漏掉一條，漏掉就是一個永遠不停的計時器。 */
    const cdTimer = setInterval(() => {
      if (!hint.isConnected) { clearInterval(cdTimer); return; }
      refresh();
    }, 1000);

    const submitBtn = h('button', {
      class: 'btn primary', text: '送出',
      onClick: async () => {
        const msg = msgIn.value.trim();
        const blocked = FB.gateCheck(catSel.value, msg);   // 先在本機擋下，不浪費一次網路來回
        if (blocked) { toast(blocked, 'error'); return; }
        submitBtn.disabled = true; submitBtn.textContent = QF.i18n.t('送出中…');
        try {
          const r = await FB.submit(catSel.value, msg);
          if (r && r.badges && r.badges.length) {
            const b = r.badges[r.badges.length - 1];
            celebrate('task', QF.i18n.fmt('獲得徽章：{i}{n}', { i: b.tier.圖示, n: QF.i18n.t(b.tier.名稱) }));
          }
          toast('感謝回饋！', 'success');
          close();
        } catch (e) {
          const net = QF.systems.cloud.isNetErr(e);
          toast(net ? '網路異常，請稍後再試' : (e.message || '送出失敗，請稍後再試'), 'error');
          submitBtn.disabled = false; submitBtn.textContent = QF.i18n.t('送出');
        }
      },
    });
    const form = h('div', { class: 'form' }, [
      h('h3', { text: '意見回饋' }),
      h('p', { class: 'muted small', text: '回饋不發任何遊戲資源，只給榮譽徽章；三個分類各自累積，拿到就停。' }),
      h('div', { class: 'field' }, [h('label', { text: '分類' }), catSel]),
      h('div', { class: 'field' }, [h('label', { text: '內容' }), msgIn]),
      hint,
      h('div', { class: 'form-actions' }, [
        h('button', { class: 'btn ghost', text: '取消', onClick: () => close() }),
        submitBtn,
      ]),
    ]);
    const close = modal(form, { fullPage: true, title: '意見回饋' });
  }

  /* ---------- 物品說明彈窗(§14;圖鑑與鍛造製作頁共用)----------
   * 原本只寫在圖鑑頁的 render 閉包裡,製作頁想預覽產出裝備時無法重用(§9.8.1)。 */
  const CX_COEFF = (cid) => { const ct = (QF.data.CONTINENTS || []).find((x) => x.id === cid); return ct ? ct.難度係數 : 1; };
  const CX_CONT = (cid) => { const ct = (QF.data.CONTINENTS || []).find((x) => x.id === cid); return ct ? ct.名稱 : cid; };
  const CX_PET = { exp: '經驗', gold: '金幣', stone: '強化石掉率', boss: 'Boss 傷害',
    atk_pct: '總攻擊力', mat: '材料掉率', explore: '探索度', pierce: '無視防禦' }; // §10.1 v1.4.0 新增 4 種
  const CX_PART = { head: '頭盔', chest: '胸甲', feet: '戰靴' };
  function cxRarClass(n) { return ({ 普通: 'common', 稀有: 'rare', 史詩: 'epic', 傳說: 'legend', 禁忌: 'forbidden' })[n] || 'common'; }

  function itemFlavor(it) {
    const L = QF.data.LORE || {};
    if (L.items && L.items[it.id]) return L.items[it.id]; // 手寫專屬(傳說/禁忌)
    const cont = (QF.data.CONTINENTS || []).find((x) => x.id === it.所屬大陸) || {};
    /* 每段先各自翻譯再組合。若先組合再翻,拼出來的整句永遠查不到字典 key;
     * {稱謂} 也必須等 tone 翻完才代入,否則英文句子裡會留下中文詞。 */
    const T = (s) => QF.i18n.t(s);
    const base = T(it.所屬大陸 === 'tower' ? (L.towerFlavor || '') : (cont.flavor || ''));
    if (it.類型 === '寵物') {
      // §10.1 v1.4.0:被動為陣列(可能主+副兩條),語氣只取第一條;實際 21 隻寵物皆有手寫專屬文案,
      // 這段套版只在漏寫 lore 時當後備,不需要把每條被動都塞進語氣句。
      const first = Array.isArray(it.被動) ? it.被動[0] : null;
      const tone = T((L.petTone || {})[first ? first.type : ''] || '在旅途中給予夥伴助力');
      return `「${base}` + QF.i18n.fmt('此靈獸與冒險者結伴同行,能{tone}。', { tone }) + '」';
    }
    const term = T((L.subtypeTerm || {})[it.子類型] || (it.類型 === '防具' ? '護甲' : '兵刃'));
    const tone = T((L.rarityTone || {})[it.稀有度] || '').replace('{稱謂}', term);
    return `「${base}${tone}」`;
  }
  function itemEffectText(it) {
    if (!it.效果) return '—';
    if (it.效果.unlockClass) {
      const cls = QF.systems.classes.classById(it.效果.unlockClass);
      return '解鎖' + (cls ? cls.名稱 : '隱藏職業');
    }
    return '特殊';
  }
  /** 圖鑑「獲得途徑」:所有品類共用單一出口,避免各處各寫一份而漏掉來源(防具原本就寫死只有 Boss 掉落) */
  function itemSourceText(it) {
    if (it.稀有度 === '禁忌') return '達成後現蹤';
    if (it.所屬大陸 === 'tower') return '攻略塔專屬抽卡';
    const cont = CX_CONT(it.所屬大陸);
    // 防具兩條來源都成立:大陸 Boss 掉單件(combat.armorPieceDropRate)+ 該大陸抽卡的防具池(gacha.pools)
    if (it.類型 === '防具') return QF.i18n.fmt('{c} Boss 掉落 · {c}抽卡(防具池)', { c: cont });
    const craftable = (QF.data.RECIPES || []).some((r) => r.產出武器 === it.id);
    return cont + '抽卡' + (craftable ? ' · 亦可製作' : '');
  }
  function itemStatRows(it) {
    const F = QF.systems.forge;
    if (it.類型 === '防具') {
      return [
        ['部位', CX_PART[it.部位] || it.部位],
        ['攻擊力', String(Math.round(it.基礎ATK * CX_COEFF(it.所屬大陸))), 'atk'],
        ['特殊效果', itemEffectText(it)],
        ['獲得途徑', itemSourceText(it)],
      ];
    }
    if (it.類型 === '寵物') {
      // §10.1 v1.4.0:被動陣列逐條列出(傳說寵物主+副兩條),而非只顯示第一條
      const list = Array.isArray(it.被動) ? it.被動 : [];
      /* §10 基礎值必須用小數顯示:傳說副被動基礎值 0.035,整數會顯示成「4%」——
       * 跟資料表對不上,是實打實的數值錯誤(不只是精度不足)。 */
      const passiveTxt = list.length
        ? list.map((b) => `${CX_PET[b.type] || '—'} +${QF.core.utils.pctStr(b.基礎值)}%`).join(' · ')
        : '—';
      return [
        ['被動', passiveTxt + '(隨等級/星級成長)'],
        ['獲得途徑', itemSourceText(it)],
      ];
    }
    const atk = it.所屬大陸 === 'tower' ? `${it.基礎ATK} · 依層數縮放` : String(Math.round(it.基礎ATK * CX_COEFF(it.所屬大陸)));
    return [
      ['攻擊力', atk, 'atk'],
      ['強化上限', '＋' + ((QF.data.CONFIG.forge.enhanceCap[it.稀有度]) || 10)],
      ['突破所需', F.btStoneNameForItem(it) || '—'],
      ['特殊效果', itemEffectText(it)],
      ['獲得途徑', itemSourceText(it)],
    ];
  }
  /** opts.extraRows:[[標題, 值, class?]] 追加列(製作頁的「vs 目前裝備」等);opts.title:彈窗標題 */
  function itemPopup(it, opts = {}) {
    if (!document.getElementById('modal-layer')) return () => {};
    let close = () => {};
    const rc = 'r-' + cxRarClass(it.稀有度);
    const sub = it.類型 === '寵物' ? ('寵物 · ' + CX_CONT(it.所屬大陸))
      : it.類型 === '防具' ? ((CX_PART[it.部位] || '防具') + ' · ' + CX_CONT(it.所屬大陸))
      : (it.子類型 + ' · ' + (it.所屬大陸 === 'tower' ? '攻略塔' : CX_CONT(it.所屬大陸)));
    const table = h('table', { class: 'cx-table' });
    itemStatRows(it).concat(opts.extraRows || []).forEach(([k, v, cls]) => table.appendChild(
      h('tr', {}, [h('td', { class: 'cx-k', text: k }), h('td', { class: 'cx-v' + (cls ? ' cx-' + cls : ''), text: v })])));
    const box = [
      h('button', { class: 'rp-close', 'aria-label': '關閉', text: '✕', onClick: () => close() }),
      h('div', { class: 'cx-icon', text: it.圖示 }),
      h('div', { class: 'cx-name', text: it.名稱 }),
      h('div', { class: 'cx-sub' }, [rarityBadge(it.稀有度), h('span', { class: 'muted small', text: ' ' + sub })]),
      h('div', { class: 'cx-flavor', text: itemFlavor(it) }),
      table,
      h('div', { class: 'rp-actions' }, [h('button', { class: 'btn primary', text: '關閉', onClick: () => close() })]),
    ];
    close = modal(box, { fullPage: true, title: opts.title || '圖鑑', className: 'codex-pop ' + rc });
    return close;
  }

  /* ----- 技能說明(§7.1 效果引擎的範圍說明;公會頁與戰鬥頁共用)-----
   * 原本只寫在 ui/pages/guild.js 的 render closure 裡,戰鬥中反而看不到技能到底做什麼。
   * 抽到這裡的理由:同一份文案兩處顯示,若各寫一份,調效果時一定會有一邊忘了改。 */

  /** 技能效果通用範圍說明,依 type 產生,新效果類型自動落到預設文字 */
  function effectScopeText(fx) {
    const FMT = QF.i18n.fmt, T18 = QF.i18n.t;
    if (!fx || fx.type === 'none') return T18('純傷害,無額外效果。');
    const nameOf = (id) => { const s = QF.systems.combat.skillById(id); return T18(s ? s.名稱 : id); };
    const pct = (v) => Math.round((v || 0) * 100);
    const E = {
      debuff_amp: ['不影響本招自身,只對你「接下來 {d} 招」生效,傷害 +{p}%。', { d: fx.duration, p: pct(fx.value) }],
      combo_stack: ['每次使用會疊加連段值,本招按目前疊加量加成;疊加會在你使用非連段技能時中斷歸零。'],
      combo_consume: ['會吃掉目前已疊加的連段值換算成本招加成,使用後疊加歸零(打斷連段)。'],
      self_stun: ['只影響「本招之後的下一招」,傷害 −{p}%;若連續使用本技能,每一招都會吃到硬直。', { p: pct(fx.value) }],
      double_next: ['下一招傷害 ×2,整場戰鬥限觸發一次。'],
      ap_refund: ['施放時有 {p}% 機率退回本招消耗的 AP,其餘機率正常扣除。', { p: pct(fx.chance) }],
      once_per_battle: ['整場戰鬥只能使用一次,用過後本場無法再選它。'],
      follow_up: ['只有在「上一招是{name}」時才生效,傷害 +{p}%;上一招是其他技能則無加成。', { name: nameOf(fx.after), p: pct(fx.value) }],
      first_strike_mult: ['只有本場戰鬥的第一次出招才生效,傷害 ×{v};之後使用回到原本倍率。', { v: fx.value }],
      ap_spent_scaling: ['依「本場已消耗的 AP」計算,每滿 {per} 點,傷害額外 +{p}%。', { per: fx.per, p: pct(fx.value) }],
      low_ap_mult: ['只有當「本場剩餘可用 AP < {th}」時才生效,傷害 ×{v};AP 充足時無加成。', { th: fx.threshold, v: fx.value }],
      buff_synergy: ['只有場上還有其他增益效果進行中(如破甲/詠唱的加成)才生效,額外加成疊加在原本傷害上。'],
      vs_tower_bonus: ['只對攻略塔層主生效,額外 +{p}%;大陸 Boss 無此加成。', { p: pct(fx.value) }],
      vs_elite_bonus: ['只對塔強化層主(每 10 層)/最終王生效,額外 +{p}%;一般層主無此加成。', { p: pct(fx.value) }],
    }[fx.type];
    return E ? FMT(E[0], E[1]) : T18('特殊效果,詳見技能敘述。');
  }

  /** 技能來源標籤:歸一化成「通用/教官/職業」三類(教官技能原始值含大陸 id,不適合直接當翻譯 key) */
  function skillSrcLabel(sk) {
    const src = sk.來源 || '';
    if (src.indexOf('教官') === 0) return '教官';
    if (src === '通用') return '通用';
    return '職業';
  }

  /** 點技能彈出範圍說明(沿用圖鑑物品說明彈窗的手機/桌面雙佈局)。
   *  opts.battle:傳入進行中的戰鬥狀態時,額外顯示「本場即時狀態」(冷卻/AP 是否付得起/預估傷害)。 */
  function skillInfoPopup(sk, opts = {}) {
    const FMT = QF.i18n.fmt, T18 = QF.i18n.t, K = QF.systems.combat;
    const hits = sk.hits ? FMT(' × {n}段', { n: sk.hits }) : '';
    const rows = [
      h('h3', { text: sk.名稱 }),
      h('div', { class: 'muted small', text: FMT('來源:{src} · AP{ap} · 倍率 ×{mult}{hits}',
        { src: T18(opts.sourceLabel || skillSrcLabel(sk)), ap: sk.AP消耗, mult: sk.倍率, hits }) }),
      h('p', { class: 'modal-msg', text: effectScopeText(sk.效果) }),
    ];
    const b = opts.battle;
    if (b) { // 戰鬥中:把「這一招現在能不能用、打多少」直接講清楚,不必自己推算
      const cd = K.cdLeft(sk.id);
      const apLeft = b.apCap - b.apSpent;
      const state = cd === Infinity ? T18('本場已用過,無法再使用。')
        : cd > 0 ? FMT('冷卻中,還需 {n} 招才能再使用。', { n: cd })
          : K.apCostOf(sk) > apLeft ? FMT('本場可用 AP 不足(需 {need},剩 {left})。', { need: K.apCostOf(sk), left: apLeft })
            : FMT('可使用 · 預估傷害 ≈ {d}', { d: K.estimate(sk.id).toLocaleString() });
      rows.push(h('div', { class: 'cost-box' }, [
        h('div', { class: 'cost-row' }, [h('span', { class: 'cost-k', text: T18('本場狀態') }), h('span', { class: 'cost-v', text: state })]),
        h('div', { class: 'cost-row' }, [h('span', { class: 'cost-k', text: T18('本場 AP') }),
          h('span', { class: 'cost-v', text: `${b.apSpent} / ${b.apCap}` })]),
      ]));
    }
    rows.push(h('div', { class: 'form-actions' }, [h('button', { class: 'btn ghost', text: '關閉', onClick: () => close() })]));
    const close = modal(h('div', { class: 'form' }, rows), { fullPage: true, title: '技能說明' });
    return close;
  }

  /* ----- Boss 情報(挑戰前完整揭露,§6.4)-----
   * 舊版大陸頁只顯示 HP 與建議等級,防禦力(§6.8 直接決定你的實際輸出)、獎勵內容、
   * 掉落的圖紙/防具全都要打完才知道 —— 玩家沒有足夠資訊決定「現在該不該打」。 */

  /** 角色資源欄位(非 inventory.materials 的獨立資源)的顯示名稱,§6.6.2 重複挑戰 chance 表會用到 */
  const RESOURCE_LABEL = { rareStones: '💠 稀有強化石', stones: '🪨 強化石', gold: '💰 金幣', tickets: '🎟 抽卡券' };

  /** 材料/圖紙/防具/角色資源的顯示名稱與圖示(資料層查表,查不到就退回 id) */
  function bossDropLabel(id) {
    if (RESOURCE_LABEL[id]) return RESOURCE_LABEL[id];
    const m = (QF.data.MATERIALS || {})[id];
    if (m) return (m.圖示 || '') + ' ' + m.名稱;
    const r = QF.systems.forge.recipeById(id);
    if (r) return '📜 ' + r.名稱;
    const it = QF.systems.forge.itemRef(id);
    if (it) return (it.圖示 || '') + ' ' + it.名稱;
    return id;
  }

  /**
   * Boss 情報彈窗。boss:BOSSES 條目(或塔層 towerBossInfo 結果)。
   * opts.repeat:true 表示這是「重複挑戰」,獎勵改顯示重複掉落表。
   * opts.onFight:有值時顯示「挑戰」鈕。
   */
  function bossInfoPopup(boss, opts = {}) {
    const CFG = QF.data.CONFIG, FMT = QF.i18n.fmt, T18 = QF.i18n.t;
    const P = QF.systems.progression, c = QF.core.state.char();
    let close = () => {};
    const def = boss.def || 0;
    const mit = Math.round(CFG.combat.mitigation(def) * 100);
    const apCap = opts.apCap != null ? opts.apCap : (CFG.apCapPerBattle.continentBoss || 80);
    const atk = P.totalATK();

    const kv = (k, v, cls) => h('tr', {}, [h('td', { class: 'cx-k', text: k }), h('td', { class: 'cx-v' + (cls ? ' ' + cls : ''), text: v })]);
    const stat = h('table', { class: 'cx-table' });
    [
      kv('HP', boss.hp.toLocaleString()),
      kv('防禦力', def ? FMT('{d}(全傷害 −{p}%)', { d: def, p: mit }) : '—'),
      boss.預期等級 ? kv('建議等級', 'Lv.' + boss.預期等級) : null,
      kv('本場 AP 上限', String(apCap)),
      kv('你的總攻擊力', atk.toLocaleString()),
      kv('目前戰意(AP)', String(c.ap), c.ap < apCap ? 'cx-atk' : ''),
    ].filter(Boolean).forEach((r) => stat.appendChild(r));

    const box = [
      h('button', { class: 'rp-close', 'aria-label': '關閉', text: '✕', onClick: () => close() }),
      h('div', { class: 'cx-icon', text: boss.圖示 || '☠' }),
      h('div', { class: 'cx-name', text: boss.名稱 }),
      h('div', { class: 'cx-sub' }, [h('span', { class: 'muted small', text: opts.subtitle || '大陸關主' })]),
      h('h3', { text: '戰鬥情報' }), stat,
    ];

    // 獎勵明細:首戰給全額,重複挑戰只給消耗品(§6.6)
    const rew = opts.rewards || boss.獎勵 || {};
    const rows = [];
    const add = (k, v) => { if (v) rows.push(h('div', { class: 'cost-row' }, [h('span', { class: 'cost-k', text: k }), h('span', { class: 'cost-v', text: v })])); };
    add('💰 金幣', rew.gold ? '+' + rew.gold.toLocaleString() : '');
    add('🪨 強化石', rew.stones ? '+' + rew.stones : '');
    add('💠 稀有強化石', rew.rareStones ? '+' + rew.rareStones : '');
    if (!opts.repeat) add('🎟 抽卡券', '+' + (rew.tickets || CFG.gacha.ticketRewards.continentBoss));
    for (const m in (rew.materials || {})) add(bossDropLabel(m), '+' + rew.materials[m]);
    if (!opts.repeat && rew.blueprint) add(bossDropLabel(rew.blueprint), '×1');
    if (!opts.repeat && rew.armorSet && rew.armorSet.length) {
      add('🛡 防具(隨機 1 件)', FMT('{p}% 機率', { p: Math.round(CFG.armorPieceDropRate * 100) }));
      rew.armorSet.forEach((r) => add('　' + bossDropLabel(r), '—'));
    }
    if (rew.chance) { // 重複挑戰的機率型掉落
      for (const m in rew.chance) add(bossDropLabel(m), FMT('{p}% 機率', { p: Math.round(rew.chance[m] * 100) }));
    }
    box.push(h('h3', { text: opts.repeat ? '重複挑戰獎勵' : '首次擊破獎勵' }));
    box.push(rows.length ? h('div', { class: 'cost-box' }, rows) : h('div', { class: 'muted small', text: '無' }));
    if (opts.note) box.push(h('p', { class: 'muted small', text: opts.note }));

    const acts = [];
    if (opts.onFight) acts.push(h('button', { class: 'btn danger', text: opts.fightText || '挑戰', onClick: () => { close(); opts.onFight(); } }));
    acts.push(h('button', { class: 'btn' + (opts.onFight ? ' ghost' : ' primary'), text: '關閉', onClick: () => close() }));
    box.push(h('div', { class: 'rp-actions' }, acts));

    close = modal(box, { fullPage: true, title: 'Boss 情報', className: 'codex-pop boss-pop' });
    return close;
  }

  return { h, toast, confirmModal, confirmAction, drawer, modal, celebrate, taskCard, taskForm,
    confirmDeleteTask, confirmArchiveTask, feedbackModal, updateModal, initNetBanner, canInstall, promptInstall, isStandalone,
    progressBar, rarityBadge, continentBanner, diffClass, diffSummary, itemPopup, defaultComplete,
    effectScopeText, skillSrcLabel, skillInfoPopup, bossInfoPopup, bossDropLabel };
})();
