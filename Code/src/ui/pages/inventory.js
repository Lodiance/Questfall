/**
 * 背包 / 鍛造(§9.6、§8.2、§14):
 * - 武器摺疊式:點卡片展開,強化/突破/裝備/拆解在該武器摺疊頁內。
 * - 已裝備:顯示於武器 icon 正下方(不另列武器條)。
 * - 星星收藏鈕:武器/寵物/材料可標星,排序置頂。
 */
QF.ui.pages.inventory = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, F = QF.systems.forge, U = QF.core.utils, evs = QF.core.events;
    let tab = '武器';
    const expanded = new Set();
    const RAR = { 傳說: 0, 史詩: 1, 稀有: 2, 普通: 3, 禁忌: -1 };

    /** 材料 id→數量物件格式化成「圖示名稱 ×N · …」文字,拆解/分解預覽共用 */
    function matsStr(y) {
      const keys = Object.keys(y);
      if (!keys.length) return QF.i18n.t('無材料');
      return keys.map((id) => `${(QF.data.MATERIALS[id] || {}).圖示 || ''}${QF.i18n.t((QF.data.MATERIALS[id] || {}).名稱 || id)} ×${y[id]}`).join(' · ');
    }

    function starred(key) { return !!(S.char().inventory.starred || {})[key]; }
    function toggleStar(key) {
      const c = S.char(); const s = c.inventory.starred || (c.inventory.starred = {});
      if (s[key]) delete s[key]; else s[key] = true;
      S.persist(); draw();
    }
    function starBtn(key) {
      return C.h('button', { class: 'star-btn' + (starred(key) ? ' on' : ''), 'aria-label': '收藏', text: starred(key) ? '★' : '☆',
        onClick: (e) => { e.stopPropagation(); toggleStar(key); } });
    }
    const byStar = (ka, kb, tieBreak) => (starred(kb) ? 1 : 0) - (starred(ka) ? 1 : 0) || tieBreak;

    function draw() {
      const c = S.char();
      container.innerHTML = '';
      const page = C.h('div', { class: 'page inventory' });
      page.appendChild(C.h('div', { class: 'toolbar' }, [
        C.h('div', { class: 'toolbar-title', text: '背包 / 鍛造' }),
        C.h('div', { class: 'muted small', text: `💰 ${U.fmt(c.gold)} · 🪨 ${U.fmt(c.stones)} · 💠 ${U.fmt(c.rareStones)}` }),
      ]));
      page.appendChild(C.h('div', { class: 'tabs' }, ['武器', '防具', '寵物', '製作', '材料'].map((t) =>
        C.h('button', { class: 'tab' + (tab === t ? ' on' : ''), text: t, onClick: () => { tab = t; draw(); } }))));

      // §9.5 v1.3.5:重複裝備一律保留,背包會持續累積 → 軟上限只提示,不擋抽卡
      const gearCount = F.totalGearCount(), gearCap = QF.data.CONFIG.inventoryGearSoftCap;
      if (gearCount > gearCap) {
        page.appendChild(C.h('div', { class: 'muted small', style: { color: 'var(--danger, #e05555)', margin: '-6px 2px 8px' },
          text: QF.i18n.fmt('武器+防具共 {n} 件,已超過建議上限 {cap} 件 —— 可到武器/防具分頁批次分解未強化的重複品。', { n: gearCount, cap: gearCap }) }));
      }

      if (tab === '武器') drawWeapons(page, c);
      else if (tab === '防具') drawArmor(page, c);
      else if (tab === '寵物') drawPets(page, c);
      else if (tab === '材料') drawMaterials(page, c);
      else drawCraft(page, c);
      container.appendChild(page);
    }

    /** 單一產出物件({mats,stones,rareStones,gold})格式化成同一行文字,批次分解逐項/總計共用 */
    function refundStr(y) {
      const parts = [];
      if (y.stones) parts.push(`🪨 ×${y.stones}`);
      if (y.rareStones) parts.push(`💠 ×${y.rareStones}`);
      if (y.gold) parts.push(`💰 ×${y.gold}`);
      const m = matsStr(y.mats);
      if (m && m !== QF.i18n.t('無材料')) parts.push(m);
      return parts.length ? parts.join(' · ') : QF.i18n.t('無');
    }

    /** §9.5 v1.3.5 批次分解入口(武器/防具分頁共用):只清未裝備+未強化+未收藏的素體。
     *  §14 v1.4.1:確認框逐一列出每個項目(裝備 × 件數 → 返還),最後一行維持原本的總量統計。 */
    function batchDismantleBar(kind, label) {
      const preview = F.batchDismantlePreview(kind);
      if (!preview.count) return null;
      const labelT = QF.i18n.t(label); // 先譯詞再代入樣板,避免組出「Batch-dismantle 武器」這種半中半英
      const itemLines = preview.items.map((g) => {
        const item = F.itemRef(g.ref) || {};
        return { k: `${item.圖示 || ''}${QF.i18n.t(item.名稱 || g.ref)} ×${g.count}`, v: refundStr(g) };
      });
      const lines = itemLines.concat([{ k: '總產出', v: refundStr(preview.totals) }]);
      return C.h('div', { class: 'card sect', style: { padding: '10px 12px' } }, [
        C.h('div', { class: 'fp-actions' }, [
          C.h('button', { class: 'btn', text: QF.i18n.fmt('批次分解未強化{label}(共 {n} 件)', { label: labelT, n: preview.count }),
            onClick: () => C.confirmAction({
              title: QF.i18n.fmt('批次分解 {n} 件{label}', { n: preview.count, label: labelT }),
              message: QF.i18n.fmt('只處理「未裝備 + 未強化(+0、未突破)+ 未收藏★」的{label},已投入資源或收藏的不會被動到。此動作無法復原。', { label: labelT }),
              lines, linesScroll: itemLines.length > 5,
              danger: true, okText: '批次分解',
            }, () => {
              const r = F.batchDismantle(kind);
              if (!r.ok) C.toast(r.msg, 'error'); else C.toast(QF.i18n.fmt('已分解 {n} 件', { n: r.count }), 'success');
            }) }),
        ]),
      ]);
    }

    // ---------- 武器(摺疊式)----------
    function drawWeapons(page, c) {
      const weapons = (c.inventory.weapons || []).slice()
        .sort((a, b) => byStar(a.iid, b.iid, (RAR[F.itemRef(a.ref).稀有度] ?? 9) - (RAR[F.itemRef(b.ref).稀有度] ?? 9)));
      if (!weapons.length) { page.appendChild(C.h('div', { class: 'empty' }, [C.h('p', { text: '尚無武器。於抽卡武器池取得,或擊破 Boss 獲得圖紙後製作。' })])); return; }
      const bar = batchDismantleBar('weapon', '武器'); if (bar) page.appendChild(bar);
      const list = C.h('div', { class: 'inv-list' });
      weapons.forEach((w) => list.appendChild(weaponGroup(w, c)));
      page.appendChild(list);
    }

    function weaponGroup(w, c) {
      const item = F.itemRef(w.ref); const atk = F.weaponATK(w);
      const isEq = c.equippedWeapon === w.iid; const isOpen = expanded.has(w.iid);
      const group = C.h('div', { class: 'inv-group' + (isOpen ? ' open' : '') });
      group.appendChild(C.h('div', { class: 'inv-head', onClick: () => { if (isOpen) expanded.delete(w.iid); else expanded.add(w.iid); draw(); } }, [
        C.h('div', { class: 'wp-icon-wrap' }, [
          C.h('div', { class: 'wp-icon', text: item.圖示 }),
          isEq ? C.h('div', { class: 'eq-tag', text: '已裝備' }) : null,
        ]),
        C.h('div', { class: 'inv-body' }, [
          C.h('div', { class: 'wp-name' }, [item.名稱 + ' ', C.rarityBadge(item.稀有度)]),
          C.h('div', { class: 'muted small', text: `${QF.i18n.t(item.子類型)} · +${w.level || 0} · ATK ${atk}` }),
        ]),
        starBtn(w.iid),
        C.h('span', { class: 'chev', text: isOpen ? '▾' : '▸' }),
      ]));
      if (isOpen) group.appendChild(weaponActions(w, c));
      return group;
    }

    /** §9.6.2 詞條列:已解鎖的顯示效果,未解鎖的顯示還差幾次突破 */
    function affixRow(w, nextSlotAt, btMax) {
      const got = F.affixesOf(w);
      const kids = got.map((a) => C.h('span', { class: 'affix-chip', title: a.說明, text: '✦ ' + QF.i18n.t(a.名稱) }));
      if (nextSlotAt <= btMax) {
        kids.push(C.h('span', { class: 'affix-chip empty', text: QF.i18n.fmt('✦ 詞條槽(突破 {n} 解鎖)', { n: nextSlotAt }) }));
      }
      return kids.length ? C.h('div', { class: 'affix-row' }, kids) : null;
    }

    /** §9.8.2 拆解明細:分「基礎(依稀有度)」與「強化返還(依投入)」兩段,玩家看得懂虧在哪 */
    function dismantleLines(inst) {
      const y = F.dismantleYield(inst);
      const lines = [{ k: '基礎材料', v: matsStr(y.base) || '—' }];
      const refundParts = [];
      if (y.stones) refundParts.push(`🪨 ×${y.stones}`);
      if (y.rareStones) refundParts.push(`💠 ×${y.rareStones}`);
      if (y.gold) refundParts.push(`💰 ×${y.gold}`);
      const rm = matsStr(y.refund.mats);
      if (rm) refundParts.push(rm);
      lines.push({ k: '強化返還', v: refundParts.length ? refundParts.join(' · ') : QF.i18n.t('無(尚未投入)') });
      return lines;
    }

    function weaponActions(w, c) {
      const item = F.itemRef(w.ref); const cap = F.enhanceCap(w); const cost = F.enhanceCost(w);
      const isEq = c.equippedWeapon === w.iid; const canEnh = (w.level || 0) < cap;
      const bt = F.btInfo(w);
      const CFG = QF.data.CONFIG;
      const btMax = CFG.forge.breakthroughMax;
      const nextSlotAt = ((Math.floor((w.breakthrough || 0) / CFG.forge.affixPerBreakthrough) + 1) * CFG.forge.affixPerBreakthrough);
      return C.h('div', { class: 'inv-exp' }, [
        C.h('div', { class: 'muted small', text: `強化 +${w.level || 0}/${cap} · 突破 ${w.breakthrough || 0}/${btMax}`
          + (cap > F.baseCap(w) ? QF.i18n.fmt('(突破 +{n})', { n: cap - F.baseCap(w) }) : '') }),
        // §9.6.2 詞條:突破的「質變」層,每 2 次突破解一格
        affixRow(w, nextSlotAt, btMax),
        // §9.5.1 突破材料需求:跟製作頁 matReq 同款「已有/需要」顯示,不足標紅,不必點開突破才知道差多少
        bt.maxed ? null : C.h('div', { class: 'muted small', raw: true, html: QF.i18n.t('突破材料') + ' ' + needStr(bt.need) }),
        C.h('div', { class: 'fp-actions' }, [
          isEq ? C.h('button', { class: 'btn act-equip', text: '卸下', onClick: () => { F.unequip(); C.toast('已卸下武器'); } })
            : C.h('button', { class: 'btn act-equip', text: '裝備', onClick: () => F.equip(w.iid) }),
          canEnh
            ? C.h('button', { class: 'btn primary', html: `強化 +${(w.level || 0) + 1} <span class="cost">🪨${cost.stones} 💰${cost.gold}${cost.rareStones ? ' 💠' + cost.rareStones : ''}</span>`,
                onClick: () => C.confirmAction({
                  tier: 2, key: 'enhance',
                  title: QF.i18n.fmt('強化「{name}」 +{from} → +{to}', { name: item.名稱, from: w.level || 0, to: (w.level || 0) + 1 }),
                  lines: [{ k: '消耗', v: QF.i18n.fmt('🪨 強化石 ×{s} · 💰 金幣 ×{g}', { s: cost.stones, g: cost.gold })
                    + (cost.rareStones ? QF.i18n.fmt(' · 💠 稀有石 ×{r}', { r: cost.rareStones }) : '') }],
                  okText: '強化',
                }, () => { const r = F.enhance(w.iid); if (!r.ok) C.toast(r.msg, 'error'); else C.celebrate('task', '強化成功'); }) })
            : C.h('span', { class: 'muted small', text: '已達強化上限' }),
          bt.maxed
            ? C.h('span', { class: 'muted small', text: '已達突破上限' })
            : bt.levelLocked
            ? C.h('span', { class: 'muted small', text: QF.i18n.fmt('強化至 +{cap} 才能突破', { cap }) })
            : C.h('button', { class: 'btn' + (bt.ok ? ' primary' : ''), text: '突破',
                onClick: () => C.confirmAction({
                  tier: 2, key: 'breakthrough',
                  title: `突破「${item.名稱}」 ${w.breakthrough || 0}/${QF.data.CONFIG.forge.breakthroughMax} → ${(w.breakthrough || 0) + 1}/${QF.data.CONFIG.forge.breakthroughMax}`,
                  lines: [{ k: '消耗', v: needStr(bt.need) }],
                  okText: '突破',
                }, () => {
                  const r = F.breakthrough(w.iid);
                  if (!r.ok) C.toast(r.msg, 'error');
                  else if (r.affix) C.celebrate('task', QF.i18n.fmt('突破成功!獲得詞條「{n}」', { n: QF.i18n.t(r.affix.名稱) }));
                  else C.toast('突破成功!', 'success');
                }) }),
          isEq ? null : C.h('button', { class: 'btn', text: '拆解',
            onClick: () => C.confirmAction({
              title: `拆解「${item.名稱}」`,
              lines: dismantleLines(w),
              danger: true, okText: '拆解',
            }, () => { const r = F.dismantle(w.iid); if (!r.ok) C.toast(r.msg, 'error'); else C.toast('已拆解為材料', 'success'); }) }),
        ]),
      ]);
    }

    // ---------- 防具 ----------
    const SLOT_NAME = { head: '頭盔', chest: '胸甲', feet: '鞋子' };
    function drawArmorSets(page, c) {
      const CFG = QF.data.CONFIG; const P = QF.systems.progression;
      const activeSet = P.activeArmorSetId();
      const sets = Object.keys(CFG.armorSets).filter((cid) => F.ownedArmorParts(cid).size > 0);
      if (!sets.length) return;
      const card = C.h('div', { class: 'card sect' }, [C.h('div', { class: 'muted small', style: { margin: '0 0 6px' }, text: '套裝效果(集齊 3 件裝備觸發;整套可突破升級)' })]);
      sets.forEach((cid) => {
        const set = CFG.armorSets[cid]; const owned = F.ownedArmorParts(cid).size;
        const bt = F.armorSetBtDone(cid); const eff = bt ? set.t2 : set.t1;
        const isActive = activeSet === cid;
        const effLabel = `${QF.i18n.t(CFG.armorSetEffectLabel[eff.type] || eff.type)} +${Math.round(eff.value * 100)}%`;
        const rows = [
          C.h('div', { class: 'kv' }, [
            C.h('span', {}, [QF.i18n.fmt('{name} ({n}/3) ', { name: QF.i18n.t(set.名稱), n: owned }), isActive ? C.h('span', { class: 'tag-eq', text: '生效中' }) : C.h('span', { class: 'muted small', text: owned >= 3 ? '未整套裝備' : '未集齊' })]),
            C.h('span', { class: isActive ? '' : 'muted', raw: true, text: effLabel + (bt ? QF.i18n.t(' · 已突破') : '') }),
          ]),
        ];
        if (owned >= 3 && !bt) {
          const cost = F.armorSetBtCostFor(cid);
          const mats = c.inventory.materials || {};
          const needList = Object.keys(cost).map((id) => ({
            圖示: (QF.data.MATERIALS[id] || {}).圖示, 名稱: (QF.data.MATERIALS[id] || {}).名稱 || id,
            have: mats[id] || 0, need: cost[id],
          }));
          const canBt = needList.every((x) => x.have >= x.need);
          // §9.5.1 套裝突破材料需求:跟製作頁 matReq 同款「已有/需要」顯示,不足標紅
          rows.push(C.h('div', { class: 'muted small', raw: true, html: needStr(needList) }));
          rows.push(C.h('div', { class: 'fp-actions' }, [
            C.h('button', { class: 'btn' + (canBt ? ' primary' : ''), text: '套裝突破',
              onClick: () => { const r = F.breakthroughArmorSet(cid); if (!r.ok) C.toast(r.msg, 'error'); else C.celebrate('task', '套裝突破!效果升級'); } }),
          ]));
        }
        card.appendChild(C.h('div', { class: 'set-row', style: { padding: '6px 0', borderTop: '1px solid var(--border)' } }, rows));
      });
      page.appendChild(card);
    }

    function drawArmor(page, c) {
      drawArmorSets(page, c);
      const bag = (c.inventory.armorBag || []).slice()
        .sort((a, b) => byStar(a.iid, b.iid, (RAR[F.itemRef(a.ref).稀有度] ?? 9) - (RAR[F.itemRef(b.ref).稀有度] ?? 9)));
      if (!bag.length) { page.appendChild(C.h('div', { class: 'empty' }, [C.h('p', { text: '尚無防具。擊破大陸 Boss 高機率掉落部件,或於抽卡防具池取得。' })])); return; }
      const bar = batchDismantleBar('armor', '防具'); if (bar) page.appendChild(bar);
      const list = C.h('div', { class: 'inv-list' });
      bag.forEach((a) => {
        const it = F.itemRef(a.ref); if (!it) return;
        const isEq = (c.armor || {})[it.部位] === a.iid; const atk = F.weaponATK(a);
        list.appendChild(C.h('div', { class: 'inv-card' + (isEq ? ' equipped' : '') }, [
          C.h('div', { class: 'wp-icon', text: it.圖示 }),
          C.h('div', { class: 'inv-body' }, [
            C.h('div', { class: 'wp-name' }, [it.名稱 + ' ', C.rarityBadge(it.稀有度)]),
            C.h('div', { class: 'muted small', text: `${SLOT_NAME[it.部位] || ''} · ATK ${atk}` }),
          ]),
          starBtn(a.iid),
          isEq ? C.h('button', { class: 'btn mini-btn', text: '卸下', onClick: () => { F.unequipArmorByIid(a.iid); C.toast('已卸下防具'); } })
            : C.h('button', { class: 'btn mini-btn', text: '裝備', onClick: () => F.equipArmor(a.iid) }),
          isEq ? null : C.h('button', { class: 'btn mini-btn', text: '分解',
            onClick: () => C.confirmAction({
              title: `分解「${it.名稱}」`,
              message: '此動作無法復原。',
              lines: dismantleLines(a),
              danger: true, okText: '分解',
            }, () => { const r = F.dismantleArmor(a.iid); if (!r.ok) C.toast(r.msg, 'error'); else C.toast('已分解為材料', 'success'); }) }),
        ]));
      });
      page.appendChild(list);
    }

    // ---------- 寵物 ----------
    function drawPets(page, c) {
      const pets = (c.inventory.pets || []).slice().sort((a, b) => byStar(a.iid, b.iid, 0));
      if (!pets.length) { page.appendChild(C.h('div', { class: 'empty' }, [C.h('p', { text: '尚無寵物。抽卡「寵物」分池取得,稀有以上皆有機會。' })])); return; }
      // §10.1 v1.4.0 新增 atk_pct/mat/explore/pierce,與 ui/components.js 的 CX_PET 同一份標籤
      const PET_DESC = { exp: 'EXP', gold: '金幣', stone: '強化石掉率', boss: 'Boss 傷害',
        atk_pct: '總攻擊力', mat: '材料掉率', explore: '探索度', pierce: '無視防禦' };
      const CFGP = QF.data.CONFIG.pet;
      const list = C.h('div', { class: 'inv-list' });
      pets.forEach((p) => {
        const it = F.itemRef(p.ref); if (!it) return;
        const isActive = c.activePet === p.iid;
        /* §10.1 v1.4.0:被動可能不只一條(傳說寵物主+副),逐條列出;數值已含等級/星級係數。
         * §10 v1.4.3:改用 2 位小數 —— 整數顯示會讓基礎值 3.5% 的被動連續 14 級都卡在「4%」,
         * 玩家會誤判「升級沒變強」(實際上每級都有成長,只是被四捨五入吃掉)。 */
        const bonusTxt = QF.systems.pets.passiveDetail(p)
          .map((b) => `${PET_DESC[b.type] || b.type} +${U.pctStr(b.value)}%`).join(' · ') || '—';
        const star = p.star || 0;
        const starTxt = star >= CFGP.starMax ? '★滿星'
          : QF.i18n.fmt('★{n} · 下一星需重複 {p}/{need}', { n: star, p: p.dupProgress || 0, need: CFGP.starDupNeed(star) });
        /* §10 v1.4.3 等級係數封頂提示:levelCoeffCap 在 Lv50 剛好到頂,之後只有星級能再成長。
         * 沒有這行的話,滿級玩家會看到數字「真的」不動,又會被當成同一個四捨五入 bug 回報。 */
        const lvCapped = (1 + (p.level || 1) * CFGP.passiveGrowth) >= CFGP.levelCoeffCap;
        const lvTxt = `Lv.${p.level}` + (lvCapped ? QF.i18n.t('(等級加成已滿)') : '');
        list.appendChild(C.h('div', { class: 'inv-card' + (isActive ? ' equipped' : '') }, [
          C.h('div', { class: 'wp-icon' }, [C.h('span', { text: it.圖示 })]),
          C.h('div', { class: 'inv-body' }, [
            C.h('div', { class: 'wp-name' }, [document.createTextNode(it.名稱 + ' '), C.rarityBadge(it.稀有度)]),
            C.h('div', { class: 'muted small', text: `${lvTxt} · 被動 ${bonusTxt} · ${starTxt}` }),
          ]),
          starBtn(p.iid),
          isActive ? C.h('span', { class: 'tag-eq', text: '出戰中' })
            : C.h('button', { class: 'btn mini-btn', text: '出戰', onClick: () => QF.systems.pets.setActive(p.iid) }),
        ]));
      });
      page.appendChild(list);
    }

    // ---------- 材料 ----------
    function drawMaterials(page, c) {
      const card = C.h('div', { class: 'card sect' }, [
        C.h('div', { class: 'kv' }, [C.h('span', { text: '強化石' }), C.h('span', { text: U.fmt(c.stones) })]),
        C.h('div', { class: 'kv' }, [C.h('span', { text: '稀有強化石' }), C.h('span', { text: U.fmt(c.rareStones) })]),
      ]);
      const mats = c.inventory.materials || {};
      const META = QF.data.MATERIALS || {};
      const owned = Object.keys(mats).filter((k) => mats[k] > 0);
      const isStone = (k) => (META[k] || {}).突破石;
      const matRow = (k) => {
        const md = META[k] || { 名稱: k, 圖示: '' };
        return C.h('div', { class: 'kv star-row' }, [
          C.h('span', {}, [starBtn(k), ' ' + md.圖示 + ' ' + md.名稱]),
          C.h('span', { text: '×' + mats[k] }),
        ]);
      };
      const craftMats = owned.filter((k) => !isStone(k)).sort((a, b) => byStar(a, b, 0));
      if (craftMats.length) {
        card.appendChild(C.h('div', { class: 'muted small', style: { margin: '10px 0 4px' }, text: '製作材料' }));
        craftMats.forEach((k) => card.appendChild(matRow(k)));
      }
      const stones = owned.filter((k) => isStone(k))
        .sort((a, b) => byStar(a, b, (TIER_ORD[META[a].tier] - TIER_ORD[META[b].tier]) || a.localeCompare(b)));
      if (stones.length) {
        card.appendChild(C.h('div', { class: 'muted small', style: { margin: '10px 0 4px' }, text: '突破石(重複武器 → 通用石,可合成類型石)' }));
        stones.forEach((k) => card.appendChild(matRow(k)));
      }
      page.appendChild(card);
      drawStoneCraft(page, c);
    }

    // ---------- 突破石合成(通用石 → 類型石)----------
    const TIER_ORD = { coarse: 0, fine: 1, myth: 2 };
    const TIER_NAME = { coarse: '粗製', fine: '精製', myth: '神祕' };
    let stoneCat = 'sword', stoneTier = 'coarse';
    function drawStoneCraft(page, c) {
      const META = QF.data.MATERIALS || {};
      const cats = Object.keys(META).filter((k) => META[k].突破石 && META[k].cat !== 'uni')
        .reduce((acc, k) => { if (!acc.includes(META[k].cat)) acc.push(META[k].cat); return acc; }, []);
      // 類別短名:去掉階級前綴,只留「劍/刃/弓…」
      const catName = (cat) => ((META['bt_' + cat + '_coarse'] || {}).名稱 || cat).replace(/^(粗製|精製|神祕)/, '').replace(/石$/, '');
      const card = C.h('div', { class: 'card sect' }, [
        C.h('div', { class: 'muted small', style: { margin: '0 0 6px' }, text: '突破石合成:通用石 → 類型石' }),
      ]);
      // 類別選擇
      card.appendChild(C.h('div', { class: 'tabs', style: { flexWrap: 'wrap' } }, cats.map((cat) =>
        C.h('button', { class: 'tab' + (stoneCat === cat ? ' on' : ''), text: catName(cat), onClick: () => { stoneCat = cat; draw(); } }))));
      // 階級選擇
      card.appendChild(C.h('div', { class: 'tabs', style: { flexWrap: 'wrap' } }, ['coarse', 'fine', 'myth'].map((t) =>
        C.h('button', { class: 'tab' + (stoneTier === t ? ' on' : ''), text: TIER_NAME[t], onClick: () => { stoneTier = t; draw(); } }))));
      // 配方與按鈕
      const cost = F.convertCost(stoneCat, stoneTier);
      const ok = cost.every((x) => x.have >= x.need);
      const outMeta = META['bt_' + stoneCat + '_' + stoneTier] || {};
      card.appendChild(C.h('div', { class: 'inv-card' }, [
        C.h('div', { class: 'wp-icon', text: outMeta.圖示 || '🧿' }),
        C.h('div', { class: 'inv-body' }, [
          C.h('div', { class: 'wp-name', text: outMeta.名稱 || '' }),
          C.h('div', { class: 'muted small', text: cost.map((x) => `${x.圖示}${x.名稱} ${x.have}/${x.need}`).join(' · ') }),
        ]),
        C.h('button', { class: 'btn' + (ok ? ' primary' : ''), text: '合成',
          onClick: () => C.confirmAction({
            tier: 2, key: 'convert',
            title: `合成「${outMeta.名稱 || ''}」`,
            lines: [{ k: '消耗', v: cost.map((x) => `${x.圖示}${x.名稱} ×${x.need}`).join(' · ') }],
            okText: '合成',
          }, () => { const r = F.convertStone(stoneCat, stoneTier); if (!r.ok) C.toast(r.msg, 'error'); else C.toast('合成成功!', 'success'); }) }),
      ]));
      page.appendChild(card);
    }

    // ---------- 製作 ----------
    /** §9.8.1 材料/金幣需求格式化為「圖示名稱 已有/需要」,不足標紅;
     *  製作/武器突破/套裝突破共用同一份格式,玩家不必記三套不同的顯示方式。
     *  list 每項:{ 圖示, 名稱, have, need }(名稱可留空,如金幣)。 */
    function needStr(list) {
      return list.map((x) => {
        const short = x.have < x.need;
        const label = (x.圖示 || '') + (x.名稱 ? QF.i18n.t(x.名稱) : '');
        return `<span${short ? ' style="color:#f0a0a0"' : ''}>${label} ${QF.core.utils.fmt(x.have)}/${QF.core.utils.fmt(x.need)}</span>`;
      }).join(' · ');
    }
    function matReq(r, c) {
      const mats = c.inventory.materials || {};
      const list = [];
      for (const m in r.材料) {
        const md = (QF.data.MATERIALS || {})[m] || { 名稱: m, 圖示: '' };
        list.push({ 圖示: md.圖示, 名稱: md.名稱, have: mats[m] || 0, need: r.材料[m] });
      }
      if (r.金幣) list.push({ 圖示: '💰', 名稱: '', have: c.gold, need: r.金幣 });
      return needStr(list);
    }
    /** §9.8.1 產出裝備預覽:玩家在按下「製作」之前就該知道做出來的東西強不強。
     *  回傳 { atk, cur, diff, mainClass, owned } —— 全部由既有資料推導,不需要新資料欄位。 */
    function craftPreview(item) {
      const c = S.char();
      const atk = F.previewATK(item);
      const eq = F.equippedInstance();
      const cur = eq ? F.weaponATK(eq) : 0;
      const cls = c.class ? QF.systems.classes.classById(c.class) : null;
      return {
        atk, cur, diff: atk - cur,
        mainClass: !!(cls && cls.武器類型 === item.子類型),
        hasClass: !!cls,
        owned: (c.inventory.weapons || []).some((w) => w.ref === item.id),
      };
    }
    function openCraftPreview(item) {
      const p = craftPreview(item);
      const cfg = QF.data.CONFIG;
      const rows = [
        ['目前裝備', p.cur ? String(p.cur) : '未裝備武器'],
        ['換裝差異', (p.diff >= 0 ? '+' : '') + p.diff, p.diff >= 0 ? 'atk' : 'bad'],
        ['本職判定', !p.hasClass ? '尚未轉職(無流派被動)'
          : p.mainClass ? `本職武器 · 流派被動生效 · Boss 傷害 +${Math.round(cfg.mainClassWeaponBossBonus * 100)}%`
            : '非本職武器 · 流派被動不生效'],
      ];
      if (p.owned) rows.push(['已擁有', '你已有同款,再製作只會多一把']);
      C.itemPopup(item, { extraRows: rows, title: '製作預覽' });
    }
    function drawCraft(page, c) {
      const bps = c.inventory.blueprints || [];
      if (!bps.length) { page.appendChild(C.h('div', { class: 'empty' }, [C.h('p', { text: '尚無圖紙。擊破 Boss 可獲得圖紙;拆解武器可得材料。' })])); return; }
      const list = C.h('div', { class: 'inv-list' });
      bps.forEach((bpId) => {
        const r = F.recipeById(bpId); if (!r) return;
        const item = F.itemRef(r.產出武器); if (!item) return;
        const ok = F.canCraft(r); const p = craftPreview(item);
        const diffTxt = p.cur ? ` · ${QF.i18n.t('目前裝備')} ${p.cur} → ${p.diff >= 0 ? '+' : ''}${p.diff}` : '';
        list.appendChild(C.h('div', { class: 'inv-card' }, [
          C.h('div', { class: 'wp-icon', text: item.圖示 }),
          C.h('div', { class: 'inv-body' }, [
            C.h('div', { class: 'wp-name' }, [document.createTextNode(item.名稱 + ' '), C.rarityBadge(item.稀有度),
              C.h('button', { class: 'sk-info', 'aria-label': '產出裝備說明', text: 'ⓘ', onClick: (e) => { e.stopPropagation(); openCraftPreview(item); } })]),
            // 一行摘要:不點開也能判斷值不值得做(§9.8.1)
            C.h('div', { class: 'craft-atk small' }, [
              C.h('span', { class: 'cx-atk', text: '⚔ ' + p.atk + ' ATK' }),
              C.h('span', { class: 'muted', text: diffTxt }),
              p.mainClass ? C.h('span', { class: 'craft-main', text: ' · 本職' }) : null,
            ]),
            C.h('div', { class: 'muted small', raw: true, html: matReq(r, c) }),
          ]),
          C.h('button', { class: 'btn' + (ok ? ' primary' : ''), text: '製作',
            onClick: () => C.confirmAction({
              tier: 2, key: 'craft',
              title: QF.i18n.fmt('製作「{name}」', { name: item.名稱 }),
              lines: [{ k: '消耗', v: matReq(r, c) }],
              okText: '製作',
            }, () => { const rr = F.craft(bpId); if (!rr.ok) C.toast(rr.msg, 'error'); else C.celebrate('task', '製作成功'); }) }),
        ]));
      });
      page.appendChild(list);
    }

    const names = ['forge:changed', 'gacha:result', 'task:completed', 'tickets:changed', 'pet:changed'];
    const handler = () => draw();
    names.forEach((e) => evs.on(e, handler));
    this._off = () => names.forEach((e) => evs.off(e, handler));
    draw();
  },
};
