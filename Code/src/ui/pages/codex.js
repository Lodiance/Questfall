/**
 * 圖鑑(§14):武器/寵物/稱號/徽章收集狀態(未得剪影);跨角色槽共用(codex)。
 * 禁忌武器達成後才顯示(§9.2)。
 */
QF.ui.pages.codex = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, evs = QF.core.events;
    let tab = '武器';
    let achCat = '全部';

    function allItems(type) {
      const out = [];
      const pools = QF.data.GACHA_POOLS || {};
      Object.keys(pools).forEach((k) => (pools[k] || []).forEach((it) => { if (it.類型 === type) out.push(it); }));
      return out;
    }

    function draw() {
      container.innerHTML = '';
      const codex = S.save.codex;
      const page = C.h('div', { class: 'page codex' });
      page.appendChild(C.h('div', { class: 'toolbar' }, [C.h('div', { class: 'toolbar-title', text: '圖鑑' })]));
      page.appendChild(C.h('div', { class: 'tabs' }, ['武器', '防具', '寵物', '材料', '稱號', '徽章', '成就'].map((t) =>
        C.h('button', { class: 'tab' + (tab === t ? ' on' : ''), text: t, onClick: () => { tab = t; draw(); } }))));

      if (tab === '武器') drawCollectibles(page, allItems('武器'), codex.weapons, true);
      else if (tab === '防具') drawCollectibles(page, (QF.data.ARMOR || []), codex.armor || [], false);
      else if (tab === '寵物') drawCollectibles(page, allItems('寵物'), codex.pets, false);
      else if (tab === '材料') drawMaterialsRef(page);
      else if (tab === '稱號') drawTitles(page, codex);
      else if (tab === '徽章') drawBadges(page, codex);
      else drawAchievements(page);

      container.appendChild(page);
    }

    function drawCollectibles(page, items, owned, hideForbidden) {
      const list = items.filter((it) => !(hideForbidden && it.稀有度 === '禁忌' && !owned.includes(it.id)));
      const got = list.filter((it) => owned.includes(it.id)).length;
      page.appendChild(C.h('div', { class: 'section-head' }, [C.h('span', { text: '收集' }), C.h('span', { class: 'muted', text: got + ' / ' + list.length })]));
      const grid = C.h('div', { class: 'codex-grid' });
      const RAR = { 傳說: 0, 禁忌: 0, 史詩: 1, 稀有: 2, 普通: 3 };
      list.slice().sort((a, b) => (RAR[a.稀有度] ?? 9) - (RAR[b.稀有度] ?? 9)).forEach((it) => {
        const has = owned.includes(it.id);
        grid.appendChild(C.h('div', {
          class: 'codex-cell' + (has ? ' has' : ' silh') + ' r-' + rarClass(it.稀有度),
          onClick: has ? () => openItemPopup(it) : null,
        }, [
          C.h('div', { class: 'codex-icon', text: has ? it.圖示 : '？' }),
          C.h('div', { class: 'codex-name', text: has ? it.名稱 : '？？？' }),
        ]));
      });
      page.appendChild(grid);
    }

    // ---------- 材料參考(§14;非收集度,列出用途/來源/持有)----------
    const MAT_USE = {
      mat_iron: '武器/防具製作、突破消耗;拆解武器或任務掉落取得',
      mat_leather: '武器製作材料;拆解武器取得',
      mat_essence: '高階製作、上位職晉升、突破消耗;Boss 與拆解取得',
    };
    const TIER_SHORT = { coarse: '粗', fine: '精', myth: '神' };
    function drawMaterialsRef(page) {
      const c = S.char(); const META = QF.data.MATERIALS || {}; const owned = c.inventory.materials || {};
      const basics = ['mat_iron', 'mat_leather', 'mat_essence'].filter((k) => META[k]);
      const bcard = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '基礎材料' })]);
      basics.forEach((k) => {
        const m = META[k];
        bcard.appendChild(C.h('div', { class: 'kv' }, [C.h('span', { text: (m.圖示 || '') + ' ' + m.名稱 }), C.h('span', { class: 'muted small', text: '持有 ×' + (owned[k] || 0) })]));
        bcard.appendChild(C.h('div', { class: 'muted small', style: { margin: '0 0 8px', opacity: '.75' }, text: MAT_USE[k] || '' }));
      });
      page.appendChild(bcard);

      const cats = []; Object.keys(META).forEach((k) => { const m = META[k]; if (m.突破石 && !cats.includes(m.cat)) cats.push(m.cat); });
      const scard = C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '突破石' }),
        C.h('p', { class: 'muted small', text: '重複武器 → 通用石;通用石可於背包「材料」頁合成為對應類型石,用於武器與套裝突破。階級依稀有度:粗製 < 精製 < 神祕。' }),
      ]);
      cats.forEach((cat) => {
        const meta0 = META['bt_' + cat + '_coarse'] || {};
        const name = (meta0.名稱 || cat).replace(/^(粗製|精製|神祕)/, '');
        const counts = ['coarse', 'fine', 'myth'].map((t) => `${TIER_SHORT[t]}${owned['bt_' + cat + '_' + t] || 0}`).join(' ');
        scard.appendChild(C.h('div', { class: 'kv' }, [C.h('span', { text: (meta0.圖示 || '') + ' ' + name }), C.h('span', { class: 'muted small', text: counts })]));
      });
      page.appendChild(scard);
    }

    // ---------- 物品說明彈窗(§14):共用實作在 components.itemPopup ----------
    const openItemPopup = (it) => C.itemPopup(it);

    function drawTitles(page, codex) {
      const c = S.char();
      const guild = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '公會階級' })]);
      QF.data.CONFIG.titles.forEach((row) => {
        const min = row[0], name = row[1];
        guild.appendChild(detailRow({ id: 'guild:' + min, kind: 'title', has: c.level >= min, 圖示: '✓',
          名稱: name, 類別: '公會階級', 描述: '達到指定等級後自動獲得。',
          條件文字: 'Lv.' + min, 短條件: 'Lv.' + min }));
      });
      page.appendChild(guild);

      const conq = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '征服稱號' })]);
      (QF.data.CONTINENTS || []).forEach((ct) => {
        conq.appendChild(detailRow({ id: 'conquer:' + ct.id, kind: 'title', has: codex.titles.includes('conquer:' + ct.id), 圖示: '✓',
          名稱: ct.名稱 + '的征服者', 類別: '征服稱號', 描述: '擊破該大陸的關主後獲得。',
          條件文字: '擊破 ' + ct.名稱 + ' Boss', 短條件: '擊破 Boss' }));
      });
      page.appendChild(conq);

      const achT = (QF.data.ACHIEVEMENTS || []).filter((a) => (a.獎勵 || {}).title);
      if (achT.length) {
        const box = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '成就稱號' })]);
        achT.forEach((a) => box.appendChild(detailRow({ id: 'ach:' + a.id, kind: 'title', has: codex.titles.includes('ach:' + a.id), 圖示: '⭐',
          名稱: a.獎勵.title, 類別: '成就稱號', 描述: a.描述,
          條件文字: '達成成就「' + a.名稱 + '」', 短條件: a.名稱 })));
        page.appendChild(box);
      }
    }

    function drawBadges(page, codex) {
      const card = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '冒險者挑戰徽章' })]);
      (QF.data.CONTINENTS || []).forEach((ct) => {
        card.appendChild(detailRow({ id: ct.id, kind: 'badge', has: codex.badges.includes(ct.id), 圖示: '\ud83c\udfc5',
          名稱: ct.名稱 + ' 挑戰徽章', 類別: '冒險者挑戰', 描述: '在期限內完成該大陸的任務門檻。',
          條件文字: '通過 ' + ct.名稱 + ' 的冒險者挑戰', 短條件: '通過挑戰' }));
      });
      page.appendChild(card);

      const achB = (QF.data.ACHIEVEMENTS || []).filter((a) => (a.獎勵 || {}).badge);
      const box = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '成就徽章' })]);
      achB.forEach((a) => {
        const has = codex.badges.includes('ach:' + a.id);
        if (a.隱藏 && !has) return; // 隱藏成就未達成前不列於此（成就頁已有佔位）
        box.appendChild(detailRow({ id: 'ach:' + a.id, kind: 'badge', has, 圖示: '\ud83c\udfc6',
          名稱: a.名稱, 類別: '成就 · ' + a.類別, 描述: a.描述,
          條件文字: a.描述, 短條件: a.類別 }));
      });
      page.appendChild(box);

      // §21.2 回饋徽章（參與制：三類各自累積，拿到就停）
      const fbBox = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '回饋徽章' })]);
      (QF.data.CONFIG.feedbackCategories || []).forEach((cat) => {
        if (!QF.systems.feedback.badgeEligible(cat.id)) return; // 不計徽章的分類(目前為「其他」)
        (QF.data.CONFIG.feedbackBadges || []).forEach((tier) => {
          const id = 'fb:' + cat.id + ':' + tier.id;
          fbBox.appendChild(detailRow({ id, kind: 'badge', has: codex.badges.includes(id), 圖示: tier.圖示,
            名稱: cat.名稱 + ' · ' + tier.名稱, 類別: '意見回饋',
            描述: '回饋不發任何遊戲資源，只給榮譽徽章。',
            條件文字: QF.i18n.fmt('累積 {n} 則有效回饋', { n: tier.count }),
            短條件: QF.i18n.fmt('{n} 則', { n: tier.count }) }));
        });
      });
      page.appendChild(fbBox);
    }

    // ---------- §14.4 稱號/徽章詳情彈窗 ----------
    /** codexMeta 記的取得時間；舊存檔沒有 → 誠實顯示「未記錄」而不是造假資料 */
    function gotAt(id) {
      const meta = (S.save.codexMeta || {})[id];
      return meta && meta.at ? meta.at.slice(0, 10) : null;
    }
    function openBadgePopup(o) {
      let close = () => {};
      const at = gotAt(o.id);
      const rows = [
        ['類別', o.類別],
        ['取得條件', o.條件文字],
        ['達成時間', o.has ? (at || '未記錄（版本更新前取得）') : '尚未取得'],
      ];
      const table = C.h('table', { class: 'cx-table' });
      rows.forEach(([k, v]) => table.appendChild(C.h('tr', {}, [
        C.h('td', { class: 'cx-k', text: k }), C.h('td', { class: 'cx-v', text: v })])));
      const box = [
        C.h('button', { class: 'rp-close', 'aria-label': '關閉', text: '✕', onClick: () => close() }),
        C.h('div', { class: 'cx-icon', text: o.has ? o.圖示 : '\ud83d\udd12' }),
        C.h('div', { class: 'cx-name', text: o.名稱 }),
        C.h('div', { class: 'cx-flavor', text: o.描述 || '' }),
        table,
      ];
      if (o.has && o.kind === 'title') {
        box.push(C.h('div', { class: 'rp-actions' }, [C.h('button', { class: 'btn primary', text: '設為顯示稱號',
          onClick: () => { S.save.settings.displayTitle = o.id; S.persist(); C.toast('已設為顯示稱號', 'success'); close(); } })]));
      }
      box.push(C.h('div', { class: 'rp-actions' }, [C.h('button', { class: 'btn', text: '關閉', onClick: () => close() })]));
      close = C.modal(box, { fullPage: true, title: o.kind === 'title' ? '稱號' : '徽章', className: 'codex-pop' });
    }
    /** 可點開的一列（稱號/徽章共用） */
    function detailRow(o) {
      return C.h('div', { class: 'kv kv-click', onClick: () => openBadgePopup(o) }, [
        C.h('span', { class: o.has ? '' : 'muted', text: (o.has ? o.圖示 + ' ' : '\ud83d\udd12 ') + o.名稱 }),
        C.h('span', { class: 'muted small', text: o.has ? (gotAt(o.id) || '已獲得') : o.短條件 }),
      ]);
    }

    // ---------- §20.5 成就子頁 ----------
    function drawAchievements(page) {
      const A = QF.systems.achievements;
      const sum = A.summary();
      page.appendChild(C.h('div', { class: 'section-head' }, [
        C.h('span', { text: '成就' }), C.h('span', { class: 'muted', text: sum.done + ' / ' + sum.total })]));
      page.appendChild(C.progressBar(sum.done, sum.total || 1, 'exp'));
      const cats = ['全部'].concat(A.categories());
      page.appendChild(C.h('div', { class: 'chip-row' }, cats.map((k) =>
        C.h('button', { class: 'tab mini' + (achCat === k ? ' on' : ''), text: k, onClick: () => { achCat = k; draw(); } }))));

      const list = A.visibleList().filter((a) => achCat === '全部' || a.類別 === achCat);
      // 排序：未完成且進度高的排最前面 —— 玩家一打開就看到「再做 2 個就達成」
      const rows = list.map((a) => ({ a, p: A.progressOf(a) }))
        .sort((x, y) => (x.p.done - y.p.done) || (y.p.pct - x.p.pct));
      const box = C.h('div', { class: 'ach-list' });
      rows.forEach((row) => {
        const a = row.a, p = row.p;
        const hidden = a.隱藏 && !p.done;
        const pct = Math.round(p.pct * 100);
        box.appendChild(C.h('div', { class: 'ach-card' + (p.done ? ' done' : '') + (hidden ? ' secret' : ''),
          onClick: () => openAchPopup(a, p, hidden) }, [
          C.h('div', { class: 'ach-head' }, [
            C.h('span', { class: 'ach-name', text: hidden ? '？？？' : a.名稱 }),
            C.h('span', { class: 'ach-state', text: p.done ? '✓' : (p.cur + '/' + p.target + (p.unit || '')) }),
          ]),
          C.h('div', { class: 'muted small', text: hidden ? QF.i18n.fmt('隱藏成就 · {c}', { c: a.類別 }) : a.描述 }),
          p.done ? null : C.h('div', { class: 'bar ach-bar' }, [C.h('div', { class: 'bar-fill', style: { width: pct + '%' } })]),
        ]));
      });
      page.appendChild(box);
      page.appendChild(C.h('p', { class: 'muted small', style: { marginTop: '10px' },
        text: '註：累計型成就（任務數、等級、圖鑑…）會回溯既有進度；需要時間區間的成就（N 天內完成 M 個、連續 N 天）自本版起算。' }));
    }
    function openAchPopup(a, p, hidden) {
      const A = QF.systems.achievements;
      const rew = a.獎勵 || {};
      const parts = [];
      if (rew.badge) parts.push(QF.i18n.t('徽章') + '「' + a.名稱 + '」');
      if (rew.title) parts.push(QF.i18n.t('稱號') + '「' + rew.title + '」');
      if (rew.tickets) parts.push(QF.i18n.fmt('\ud83c\udf9f 抽卡券 ×{n}', { n: rew.tickets }));
      openBadgePopup({
        id: 'ach:' + a.id, kind: 'badge', has: p.done, 圖示: '\ud83c\udfc6',
        名稱: hidden ? '？？？' : a.名稱,
        描述: hidden ? QF.i18n.t('達成後揭曉') : a.描述,
        類別: a.類別 + (A.isRetroactive(a) ? QF.i18n.t('（可回溯）') : QF.i18n.t('（自本版起算）')),
        條件文字: hidden ? '？？？' : (a.描述 + (p.done ? '' : ' · ' + p.cur + '/' + p.target + (p.unit || ''))),
        短條件: '',
        獎勵文字: parts.join(' · '),
      });
    }

    function rarClass(n) { return ({ 普通: 'common', 稀有: 'rare', 史詩: 'epic', 傳說: 'legend', 禁忌: 'forbidden' })[n] || 'common'; }

    const handler = () => draw();
    ['gacha:result', 'save:written', 'boss:defeated', 'achievement:done'].forEach((e) => evs.on(e, handler));
    this._off = () => ['gacha:result', 'save:written', 'boss:defeated', 'achievement:done'].forEach((e) => evs.off(e, handler));
    draw();
  },
};
