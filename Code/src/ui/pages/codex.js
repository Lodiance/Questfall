/**
 * 圖鑑(§14):武器/寵物/稱號/徽章收集狀態(未得剪影);跨角色槽共用(codex)。
 * 禁忌武器達成後才顯示(§9.2)。
 */
QF.ui.pages.codex = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, evs = QF.core.events;
    let tab = '武器';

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
      page.appendChild(C.h('div', { class: 'tabs' }, ['武器', '防具', '寵物', '材料', '稱號', '徽章'].map((t) =>
        C.h('button', { class: 'tab' + (tab === t ? ' on' : ''), text: t, onClick: () => { tab = t; draw(); } }))));

      if (tab === '武器') drawCollectibles(page, allItems('武器'), codex.weapons, true);
      else if (tab === '防具') drawCollectibles(page, (QF.data.ARMOR || []), codex.armor || [], false);
      else if (tab === '寵物') drawCollectibles(page, allItems('寵物'), codex.pets, false);
      else if (tab === '材料') drawMaterialsRef(page);
      else if (tab === '稱號') drawTitles(page, codex);
      else drawBadges(page, codex);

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

    // ---------- 物品說明彈窗(§14)----------
    const COEFF = (cid) => { const ct = (QF.data.CONTINENTS || []).find((x) => x.id === cid); return ct ? ct.難度係數 : 1; };
    const CONT_NAME = (cid) => { const ct = (QF.data.CONTINENTS || []).find((x) => x.id === cid); return ct ? ct.名稱 : cid; };
    const PET_DESC = { exp: '經驗', gold: '金幣', stone: '強化石掉率', boss: 'Boss 傷害' };
    const PART_NAME = { head: '頭盔', chest: '胸甲', feet: '戰靴' };

    function describeFlavor(it) {
      const L = QF.data.LORE || {};
      if (L.items && L.items[it.id]) return L.items[it.id]; // 手寫專屬(傳說/禁忌)
      const cont = (QF.data.CONTINENTS || []).find((x) => x.id === it.所屬大陸) || {};
      const base = it.所屬大陸 === 'tower' ? (L.towerFlavor || '') : (cont.flavor || '');
      if (it.類型 === '寵物') {
        const tone = (L.petTone || {})[it.被動 ? it.被動.type : ''] || '在旅途中給予夥伴助力';
        return `「${base}此靈獸與冒險者結伴同行,能${tone}。」`;
      }
      const term = (L.subtypeTerm || {})[it.子類型] || (it.類型 === '防具' ? '護甲' : '兵刃');
      const tone = ((L.rarityTone || {})[it.稀有度] || '').replace('{稱謂}', term);
      return `「${base}${tone}」`;
    }
    function effectText(it) {
      if (!it.效果) return '—';
      if (it.效果.unlockClass) {
        const cls = QF.systems.classes.classById(it.效果.unlockClass);
        return '解鎖' + (cls ? cls.名稱 : '隱藏職業');
      }
      return '特殊';
    }
    function sourceText(it) {
      if (it.稀有度 === '禁忌') return '達成後現蹤';
      if (it.所屬大陸 === 'tower') return '攻略塔專屬抽卡';
      const craftable = (QF.data.RECIPES || []).some((r) => r.產出武器 === it.id);
      return CONT_NAME(it.所屬大陸) + '抽卡' + (craftable ? ' · 亦可製作' : '');
    }
    function statRows(it) {
      const F = QF.systems.forge;
      if (it.類型 === '防具') {
        return [
          ['部位', PART_NAME[it.部位] || it.部位],
          ['攻擊力', String(Math.round(it.基礎ATK * COEFF(it.所屬大陸))), 'atk'],
          ['特殊效果', effectText(it)],
          ['獲得途徑', CONT_NAME(it.所屬大陸) + ' Boss 掉落'],
        ];
      }
      if (it.類型 === '寵物') {
        const pct = it.被動 ? Math.round(it.被動.基礎值 * 100) : 0;
        return [
          ['被動', `${PET_DESC[it.被動 ? it.被動.type : ''] || '—'} +${pct}%(隨等級成長)`],
          ['獲得途徑', sourceText(it)],
        ];
      }
      const atk = it.所屬大陸 === 'tower' ? `${it.基礎ATK} · 依層數縮放` : String(Math.round(it.基礎ATK * COEFF(it.所屬大陸)));
      return [
        ['攻擊力', atk, 'atk'],
        ['強化上限', '＋' + ((QF.data.CONFIG.forge.enhanceCap[it.稀有度]) || 10)],
        ['突破所需', F.btStoneNameForItem(it) || '—'],
        ['特殊效果', effectText(it)],
        ['獲得途徑', sourceText(it)],
      ];
    }
    function openItemPopup(it) {
      const layer = document.getElementById('modal-layer');
      if (!layer) return;
      layer.hidden = false; layer.innerHTML = '';
      const close = () => { layer.hidden = true; layer.innerHTML = ''; layer.onclick = null; };
      const rc = 'r-' + rarClass(it.稀有度);
      const sub = it.類型 === '寵物' ? ('寵物 · ' + CONT_NAME(it.所屬大陸))
        : it.類型 === '防具' ? ((PART_NAME[it.部位] || '防具') + ' · ' + CONT_NAME(it.所屬大陸))
        : (it.子類型 + ' · ' + (it.所屬大陸 === 'tower' ? '攻略塔' : CONT_NAME(it.所屬大陸)));
      const table = C.h('table', { class: 'cx-table' });
      statRows(it).forEach(([k, v, cls]) => table.appendChild(
        C.h('tr', {}, [C.h('td', { class: 'cx-k', text: k }), C.h('td', { class: 'cx-v' + (cls ? ' cx-' + cls : ''), text: v })])));
      const box = C.h('div', { class: 'modal codex-pop ' + rc }, [
        C.h('button', { class: 'rp-close', 'aria-label': '關閉', text: '✕', onClick: close }),
        C.h('div', { class: 'cx-icon', text: it.圖示 }),
        C.h('div', { class: 'cx-name', text: it.名稱 }),
        C.h('div', { class: 'cx-sub' }, [C.rarityBadge ? C.rarityBadge(it.稀有度) : C.h('span', { class: 'rarity ' + rc, text: it.稀有度 }), C.h('span', { class: 'muted small', text: ' ' + sub })]),
        C.h('div', { class: 'cx-flavor', text: describeFlavor(it) }),
        table,
        C.h('div', { class: 'rp-actions' }, [C.h('button', { class: 'btn primary', text: '關閉', onClick: close })]),
      ]);
      layer.appendChild(box);
      layer.onclick = (e) => { if (e.target === layer) close(); };
    }

    function drawTitles(page, codex) {
      const c = S.char();
      const guild = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '公會階級' })]);
      QF.data.CONFIG.titles.forEach(([min, name]) => {
        const reached = c.level >= min;
        guild.appendChild(C.h('div', { class: 'kv' }, [C.h('span', { class: reached ? '' : 'muted', text: (reached ? '✓ ' : '🔒 ') + name }), C.h('span', { class: 'muted small', text: 'Lv.' + min })]));
      });
      page.appendChild(guild);
      const conq = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '征服稱號' })]);
      (QF.data.CONTINENTS || []).forEach((ct) => {
        const has = codex.titles.includes('conquer:' + ct.id);
        conq.appendChild(C.h('div', { class: 'kv' }, [C.h('span', { class: has ? '' : 'muted', text: (has ? '✓ ' : '🔒 ') + ct.名稱 + '的征服者' }), C.h('span', { class: 'muted small', text: has ? '已獲得' : '擊破 Boss' })]));
      });
      page.appendChild(conq);
    }

    function drawBadges(page, codex) {
      const card = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '冒險者挑戰徽章' })]);
      (QF.data.CONTINENTS || []).forEach((ct) => {
        const has = codex.badges.includes(ct.id);
        card.appendChild(C.h('div', { class: 'kv' }, [C.h('span', { class: has ? '' : 'muted', text: (has ? '🏅 ' : '🔒 ') + ct.名稱 + ' 挑戰徽章' }), C.h('span', { class: 'muted small', text: has ? '已通過' : '通過挑戰' })]));
      });
      page.appendChild(card);
    }

    function rarClass(n) { return ({ 普通: 'common', 稀有: 'rare', 史詩: 'epic', 傳說: 'legend', 禁忌: 'forbidden' })[n] || 'common'; }

    const handler = () => draw();
    ['gacha:result', 'save:written', 'boss:defeated'].forEach((e) => evs.on(e, handler));
    this._off = () => ['gacha:result', 'save:written', 'boss:defeated'].forEach((e) => evs.off(e, handler));
    draw();
  },
};
