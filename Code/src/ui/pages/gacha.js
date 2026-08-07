/**
 * 抽卡(§9、§14):駐紮池、券數、機率表(不含禁忌)、保底進度、單抽/十連、出貨慶祝。
 * P2:僅晨曦草海(c1)解鎖;多池選擇於 P3。
 */
QF.ui.pages.gacha = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, G = QF.systems.gacha, evs = QF.core.events;
    const ORDER = ['普通', '稀有', '史詩', '傳說', '禁忌'];
    const rarClass = (n) => ({ 普通: 'common', 稀有: 'rare', 史詩: 'epic', 傳說: 'legend', 禁忌: 'forbidden' }[n] || 'common');
    let results = [];
    const cid = S.char().currentContinent || 'c1';
    const isTower = cid === 'tower';
    let category = 'weapon';
    // v1.3.5:重複武器/防具改為一律保留(除非設定頁開了自動分解);寵物則自動升星/滿星轉石
    const BANNER_HINT = {
      weapon: '抽該大陸武器;重複也會保留(可能是不同強化程度),想清空可到背包批次分解。',
      armor: '抽該大陸防具部件;集齊整套可觸發套裝效果。重複同樣保留,可批次分解。',
      pet: '抽該大陸寵物;重複自動升星(滿星後改發通用突破石),不用選擇。',
      material: '必得通用突破石 + 基礎材料,穩定累積突破資源。',
    };

    function draw() {
      const c = S.char();
      container.innerHTML = '';
      const cont = (QF.data.CONTINENTS || []).find((x) => x.id === cid);
      const tickets = c.tickets[cid] || 0;
      const page = C.h('div', { class: 'page gacha' });

      page.appendChild(C.h('div', { class: 'toolbar' }, [
        C.h('div', { class: 'toolbar-title', text: '抽卡' }),
        C.h('div', { class: 'muted', text: `🎟 券 ×${tickets}` }),
      ]));
      page.appendChild(C.h('div', { class: 'pool-card' }, [
        C.h('div', { class: 'pool-sub', text: isTower ? '攻略塔專屬池' : '駐紮大陸池' }),
        C.h('div', { class: 'pool-name', raw: true,
          text: isTower ? QF.i18n.fmt('攻略塔 · 第 {n} 層', { n: c.tower.floor || 1 })
            : (QF.i18n.t(cont.名稱) + ' · ' + QF.i18n.t(cont.武器池主題)) }),
      ]));

      // 分池選擇(裝備/防具/寵物/素材;券共用,各池獨立保底)
      const banners = G.bannerCategories(cid);
      if (!banners.some((b) => b.key === category)) category = 'weapon';
      page.appendChild(C.h('div', { class: 'tabs' }, banners.map((b) =>
        C.h('button', { class: 'tab' + (category === b.key ? ' on' : ''), text: b.label, onClick: () => { category = b.key; results = []; draw(); } }))));
      page.appendChild(C.h('div', { class: 'muted small', style: { margin: '2px 2px 8px' }, text: BANNER_HINT[category] || '' }));

      // §10 v1.3.5:寵物分頁另顯示收集度(種類 + 星級總和),讓玩家知道這個池子打到哪了
      if (category === 'pet') {
        const pp = G.petPoolProgress(cid);
        page.appendChild(C.h('div', { class: 'muted small', style: { margin: '-4px 2px 8px' },
          text: QF.i18n.fmt('本陸寵物 {o}/{t} · 星級 {s}/{m}', { o: pp.owned, t: pp.total, s: pp.stars, m: pp.maxStars }) }));
      }

      // 機率表:v1.3.5 起依 category 讀取對應分池(寵物池與武器池機率不同),0% 的稀有度不顯示
      // ——寵物池目前只有傳說一階,顯示「稀有 0% / 史詩 0%」只會讓人以為那兩階有東西可抽。
      const rt = C.h('div', { class: 'card sect' }, [C.h('div', { class: 'muted small', style: { marginBottom: '6px' }, text: '機率' })]);
      G.displayRates(cid, category).filter(([, p]) => p > 0).forEach(([name, p]) => rt.appendChild(C.h('div', { class: 'kv' }, [
        C.h('span', { class: 'rar-dot r-' + rarClass(name), text: '● ' + name }),
        C.h('span', { text: (p * 100).toFixed(p < 0.1 ? 2 : 0) + '%' }),
      ])));
      page.appendChild(rt);

      const ps = G.pityStatus(cid, category);
      const rates = G.ratesFor(cid, category);
      const pity = C.h('div', { class: 'card sect' }, [C.h('div', { class: 'muted small', style: { marginBottom: '8px' }, text: '保底進度(此分池獨立)' })]);
      [['稀有↑保底', ps.rare, 'rare', rates.稀有], ['史詩保底', ps.epic, 'epic', rates.史詩], ['傳說保底', ps.legend, 'legend', rates.傳說]]
        .filter(([, , , rate]) => rate > 0)
        .forEach(([lbl, o, cls]) => {
          pity.appendChild(C.h('div', { style: { marginBottom: '8px' } }, [
            C.h('div', { class: 'bar-label' }, [C.h('span', { text: lbl }), C.h('span', { text: o.cur + ' / ' + o.max })]),
            C.progressBar(o.cur, o.max, 'pity-' + cls),
          ]));
        });
      page.appendChild(pity);

      page.appendChild(C.h('div', { class: 'form-actions' }, [
        C.h('button', { class: 'btn', text: '單抽 ×1', onClick: () => doDraw(1) }),
        C.h('button', { class: 'btn primary', text: '十連 ×10', onClick: () => {
          const have = S.char().tickets[cid] || 0;
          if (have < 10) { C.toast('抽卡券不足(需 10 張)', 'error'); return; }
          const poolName = isTower ? QF.i18n.fmt('攻略塔 · 第 {n} 層', { n: S.char().tower.floor || 1 }) : QF.i18n.t(cont.名稱);
          C.confirmAction({
            tier: 1,
            title: QF.i18n.fmt('十連抽 · {pool}', { pool: poolName }),
            message: QF.i18n.fmt('消耗 <b>抽卡券 ×10</b>(目前持有 {n} 張)。', { n: have }),
            okText: '十連抽',
          }, () => doDraw(10));
        } }),
      ]));

      if (results.length) {
        page.appendChild(C.h('div', { class: 'section-head' }, [C.h('span', { text: '本次結果' })]));
        const rs = C.h('div', { class: 'gacha-results' });
        results.forEach((r) => rs.appendChild(resultChip(r)));
        page.appendChild(rs);
      }
      container.appendChild(page);
    }

    function doDraw(n) {
      const c = S.char();
      if ((c.tickets[cid] || 0) < n) { C.toast(`抽卡券不足(需 ${n} 張)`, 'error'); return; }
      results = []; let best = -1;
      for (let i = 0; i < n; i++) {
        const r = G.draw(cid, category);
        if (!r.ok) { C.toast(r.msg, 'error'); break; }
        results.push(r);
        const ri = ORDER.indexOf(r.rarity); if (ri > best) best = ri;
      }
      if (best >= 2) C.celebrate('level', best >= 3 ? '傳說出貨!' : '史詩出貨!');
      draw();
      showResultPopup(results);
    }

    // 抽卡結果浮窗:縮圖 + 名稱 + 稀有度框色(下方 bar list 仍保留)
    function showResultPopup(list) {
      if (!list.length) return;
      const counts = {};
      list.forEach((r) => { counts[r.rarity] = (counts[r.rarity] || 0) + 1; });
      const sumTxt = ['禁忌', '傳說', '史詩'].filter((k) => counts[k]).map((k) => counts[k] + ' ' + k).join(' · ');
      const grid = C.h('div', { class: 'gr-grid' }, list.map((r) => {
        const it = r.item; const top = r.rarity === '傳說' || r.rarity === '禁忌';
        const badge = r.petStarred ? QF.i18n.fmt('★{n}', { n: r.petStar })
          : r.petMaxed ? '滿星'
          : r.autoDismantled ? '已分解'
          : (r.dup && r.item.類型 !== '寵物') ? '重複'
          : null;
        return C.h('div', { class: 'gr-cell r-' + rarClass(r.rarity) }, [
          C.h('div', { class: 'gr-ic', text: it.圖示 }),
          C.h('div', { class: 'gr-nm', text: it.名稱 }),
          C.h('div', { class: 'gr-rr', text: (top ? '✦ ' : '') + r.rarity + (badge ? ' · ' + badge : '') }),
        ]);
      }));
      const box = C.h('div', { class: 'form gacha-pop' }, [
        C.h('div', { class: 'gr-head' }, [
          C.h('h3', { text: list.length > 1 ? '十連結果' : '抽卡結果' }),
          C.h('span', { class: 'gr-cnt', text: sumTxt ? '✦ ' + sumTxt : '' }),
        ]),
        grid,
        C.h('div', { class: 'modal-actions' }, [C.h('button', { class: 'btn primary', text: '確認', onClick: () => close() })]),
      ]);
      const close = C.modal(box);
    }

    /** 結果副標:§9.5/§10 v1.3.5 起重複武器/防具保留、寵物自動升星,取代舊版「重複→通用突破石」*/
    function resultSubtext(r) {
      if (r.kind === 'material') return r.rarity + ' · 突破資源';
      if (r.petMaxed) return r.rarity + ' · 已滿星,重複自動轉為通用突破石';
      if (r.petStarred) return r.rarity + QF.i18n.fmt(' · 升星 → ★{n}', { n: r.petStar });
      if (r.dup && r.item.類型 === '寵物') return r.rarity + QF.i18n.fmt(' · 重複(★{n} 進度中)', { n: r.petStar || 0 });
      if (r.autoDismantled) return r.rarity + ' · 重複,已自動分解(設定頁可關閉)';
      if (r.dup) return r.rarity + ' · 重複,已保留';
      if (r.isNew) return r.rarity + ' · NEW';
      return r.rarity;
    }
    function resultChip(r) {
      const it = r.item;
      return C.h('div', { class: 'gres r-' + rarClass(r.rarity) }, [
        C.h('span', { class: 'gres-icon', text: it.圖示 }),
        C.h('div', { class: 'gres-body' }, [
          C.h('div', { class: 'gres-name', text: it.名稱 }),
          C.h('div', { class: 'muted small', text: resultSubtext(r) }),
        ]),
      ]);
    }

    const names = ['tickets:changed'];
    const handler = () => draw();
    names.forEach((e) => evs.on(e, handler));
    this._off = () => names.forEach((e) => evs.off(e, handler));
    draw();
  },
};
