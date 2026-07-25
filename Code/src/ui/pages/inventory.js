/**
 * 背包 / 鍛造(§9.6、§8.2):武器列表、裝備、強化、突破;寵物、材料。
 * 武器列表點「裝備」鈕即換裝;點卡片其他區域選取 → 上方鍛造面板顯示詳情。
 * 製作(圖紙+材料)於 P2 後續開放。
 */
QF.ui.pages.inventory = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, F = QF.systems.forge, U = QF.core.utils, evs = QF.core.events;
    let tab = '武器';
    let selected = null;
    const RAR = { 傳說: 0, 史詩: 1, 稀有: 2, 普通: 3, 禁忌: -1 };

    function draw() {
      const c = S.char();
      container.innerHTML = '';
      const weapons = c.inventory.weapons || [];
      if (!selected || !weapons.some((w) => w.iid === selected)) selected = c.equippedWeapon;

      const page = C.h('div', { class: 'page inventory' });
      page.appendChild(C.h('div', { class: 'toolbar' }, [
        C.h('div', { class: 'toolbar-title', text: '背包 / 鍛造' }),
        C.h('div', { class: 'muted small', text: `🪙 ${U.fmt(c.gold)} · 🪨 ${U.fmt(c.stones)} · 💠 ${U.fmt(c.rareStones)}` }),
      ]));
      page.appendChild(C.h('div', { class: 'tabs' }, ['武器', '寵物', '製作', '材料'].map((t) =>
        C.h('button', { class: 'tab' + (tab === t ? ' on' : ''), text: t, onClick: () => { tab = t; draw(); } }))));

      if (tab === '武器') drawWeapons(page, c, weapons);
      else if (tab === '寵物') drawPets(page, c);
      else if (tab === '材料') drawMaterials(page, c);
      else drawCraft(page, c);

      container.appendChild(page);
    }

    function drawWeapons(page, c, weapons) {
      const sel = weapons.find((w) => w.iid === selected);
      if (sel) page.appendChild(forgePanel(sel, c));
      const list = C.h('div', { class: 'inv-list' });
      weapons.slice().sort((a, b) => (RAR[F.itemRef(a.ref).稀有度] ?? 9) - (RAR[F.itemRef(b.ref).稀有度] ?? 9))
        .forEach((w) => list.appendChild(weaponCard(w, c)));
      page.appendChild(list);
    }

    function forgePanel(w, c) {
      const item = F.itemRef(w.ref); const atk = F.weaponATK(w); const cap = F.enhanceCap(w);
      const cost = F.enhanceCost(w); const isEq = c.equippedWeapon === w.iid; const canEnh = (w.level || 0) < cap;
      const btMats = (c.inventory.breakMats || {})[w.ref] || 0;
      return C.h('div', { class: 'forge-panel' }, [
        C.h('div', { class: 'fp-head' }, [
          C.h('div', { class: 'wp-icon big', text: item.圖示 }),
          C.h('div', { class: 'fp-id' }, [
            C.h('div', { class: 'wp-name' }, [document.createTextNode(item.名稱 + ' '), C.rarityBadge(item.稀有度)]),
            C.h('div', { class: 'muted small', text: `${item.子類型} · 強化 +${w.level || 0}/${cap} · 突破 ${w.breakthrough || 0}/${QF.data.CONFIG.forge.breakthroughMax}` }),
          ]),
          C.h('div', { class: 'fp-atk' }, [C.h('div', { class: 'atk-num', text: String(atk) }), C.h('div', { class: 'atk-lbl', text: 'ATK' })]),
        ]),
        C.h('div', { class: 'fp-actions' }, [
          isEq ? C.h('span', { class: 'tag-eq', text: '✓ 已裝備' })
            : C.h('button', { class: 'btn', text: '裝備', onClick: () => F.equip(w.iid) }),
          canEnh
            ? C.h('button', { class: 'btn primary', onClick: () => { const r = F.enhance(w.iid); if (!r.ok) C.toast(r.msg, 'error'); else C.celebrate('task', '強化成功'); },
                html: `強化 +${(w.level || 0) + 1} <span class="cost">🪨${cost.stones} 🪙${cost.gold}${cost.rareStones ? ' 💠' + cost.rareStones : ''}</span>` })
            : C.h('span', { class: 'muted small', text: '已達強化上限' }),
          C.h('button', { class: 'btn', onClick: () => { const r = F.breakthrough(w.iid); if (!r.ok) C.toast(r.msg, 'error'); else C.toast('突破成功!', 'success'); },
            html: `突破 <span class="cost">素材 ${btMats}/1</span>` }),
          isEq ? null : C.h('button', { class: 'btn', text: '拆解', onClick: () => C.confirmModal(`拆解「${item.名稱}」換材料?`, () => { const r = F.dismantle(w.iid); if (!r.ok) C.toast(r.msg, 'error'); else C.toast('已拆解為材料', 'success'); }, { danger: true, okText: '拆解' }) }),
        ]),
      ]);
    }

    function weaponCard(w, c) {
      const item = F.itemRef(w.ref); const atk = F.weaponATK(w);
      const isEq = c.equippedWeapon === w.iid; const isSel = selected === w.iid;
      return C.h('div', { class: 'inv-card' + (isSel ? ' sel' : '') + (isEq ? ' equipped' : ''), onClick: () => { selected = w.iid; draw(); } }, [
        C.h('div', { class: 'wp-icon', text: item.圖示 }),
        C.h('div', { class: 'inv-body' }, [
          C.h('div', { class: 'wp-name' }, [document.createTextNode(item.名稱 + ' '), C.rarityBadge(item.稀有度)]),
          C.h('div', { class: 'muted small', text: `${item.子類型} · +${w.level || 0} · ATK ${atk}` }),
        ]),
        isEq ? C.h('span', { class: 'tag-eq', text: '已裝備' })
          : C.h('button', { class: 'btn mini-btn', text: '裝備', onClick: (e) => { e.stopPropagation(); F.equip(w.iid); } }),
      ]);
    }

    function drawPets(page, c) {
      const pets = c.inventory.pets || [];
      if (!pets.length) { page.appendChild(C.h('div', { class: 'empty' }, [C.h('p', { text: '尚無寵物。抽卡傳說級有機會獲得。' })])); return; }
      const PET_DESC = { exp: 'EXP', gold: '金幣', stone: '強化石掉率', boss: 'Boss 傷害' };
      const list = C.h('div', { class: 'inv-list' });
      pets.forEach((p) => {
        const it = F.itemRef(p.ref); if (!it) return;
        const isActive = c.activePet === p.iid;
        const bonus = it.被動 ? Math.round(it.被動.基礎值 * (1 + p.level * QF.data.CONFIG.pet.passiveGrowth) * 100) : 0;
        list.appendChild(C.h('div', { class: 'inv-card' + (isActive ? ' equipped' : '') }, [
          C.h('div', { class: 'wp-icon', text: it.圖示 }),
          C.h('div', { class: 'inv-body' }, [
            C.h('div', { class: 'wp-name' }, [document.createTextNode(it.名稱 + ' '), C.rarityBadge(it.稀有度)]),
            C.h('div', { class: 'muted small', text: `Lv.${p.level} · 被動 ${PET_DESC[it.被動 ? it.被動.type : ''] || ''} +${bonus}%` }),
          ]),
          isActive ? C.h('span', { class: 'tag-eq', text: '出戰中' })
            : C.h('button', { class: 'btn mini-btn', text: '出戰', onClick: () => QF.systems.pets.setActive(p.iid) }),
        ]));
      });
      page.appendChild(list);
    }

    function drawMaterials(page, c) {
      const card = C.h('div', { class: 'card sect' }, [
        C.h('div', { class: 'kv' }, [C.h('span', { text: '強化石' }), C.h('span', { text: U.fmt(c.stones) })]),
        C.h('div', { class: 'kv' }, [C.h('span', { text: '稀有強化石' }), C.h('span', { text: U.fmt(c.rareStones) })]),
      ]);
      const mats = c.inventory.materials || {}; const mk = Object.keys(mats).filter((k) => mats[k] > 0);
      if (mk.length) {
        card.appendChild(C.h('div', { class: 'muted small', style: { margin: '10px 0 4px' }, text: '製作材料' }));
        mk.forEach((k) => { const md = (QF.data.MATERIALS || {})[k] || { 名稱: k, 圖示: '' }; card.appendChild(C.h('div', { class: 'kv' }, [C.h('span', { text: md.圖示 + ' ' + md.名稱 }), C.h('span', { text: '×' + mats[k] })])); });
      }
      const bm = c.inventory.breakMats || {}; const bk = Object.keys(bm).filter((k) => bm[k] > 0);
      if (bk.length) {
        card.appendChild(C.h('div', { class: 'muted small', style: { margin: '10px 0 4px' }, text: '突破素材(重複武器轉換)' }));
        bk.forEach((k) => { const it = F.itemRef(k); card.appendChild(C.h('div', { class: 'kv' }, [C.h('span', { text: (it ? it.名稱 : k) + ' 突破素材' }), C.h('span', { text: '×' + bm[k] })])); });
      }
      page.appendChild(card);
    }

    function matReq(r) {
      const parts = [];
      for (const m in r.材料) { const md = (QF.data.MATERIALS || {})[m] || { 名稱: m, 圖示: '' }; parts.push(`${md.圖示}${md.名稱} ${r.材料[m]}`); }
      if (r.金幣) parts.push('🪙' + r.金幣);
      return parts.join(' · ');
    }
    function drawCraft(page, c) {
      const bps = c.inventory.blueprints || [];
      if (!bps.length) { page.appendChild(C.h('div', { class: 'empty' }, [C.h('p', { text: '尚無圖紙。擊破 Boss 可獲得圖紙;拆解武器可得材料。' })])); return; }
      const list = C.h('div', { class: 'inv-list' });
      bps.forEach((bpId) => {
        const r = F.recipeById(bpId); if (!r) return;
        const item = F.itemRef(r.產出武器); const ok = F.canCraft(r);
        list.appendChild(C.h('div', { class: 'inv-card' }, [
          C.h('div', { class: 'wp-icon', text: item.圖示 }),
          C.h('div', { class: 'inv-body' }, [
            C.h('div', { class: 'wp-name' }, [document.createTextNode(item.名稱 + ' '), C.rarityBadge(item.稀有度)]),
            C.h('div', { class: 'muted small', text: matReq(r) }),
          ]),
          C.h('button', { class: 'btn' + (ok ? ' primary' : ''), text: '製作', onClick: () => { const rr = F.craft(bpId); if (!rr.ok) C.toast(rr.msg, 'error'); else C.celebrate('task', '製作成功'); } }),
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
