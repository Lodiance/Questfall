/**
 * 冒險者主頁(§14):角色卡(名稱/稱號/等級/EXP條/AP槽/金幣)、
 * 今日任務清單、Streak、快速完成按鈕。
 * 佈局:手機單欄堆疊;桌面雙欄儀表板(§14.1,靠 .home-grid CSS 切換)。
 */
QF.ui.pages.home = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, P = QF.systems.progression,
      T = QF.systems.tasks, U = QF.core.utils, cfg = QF.data.CONFIG, evs = QF.core.events;
    const homeExpanded = new Set(); // 主頁今日任務:展開中的母任務(跨重繪保留)
    function contName(id) {
      if (id === 'tower') return '攻略塔';
      const ct = (QF.data.CONTINENTS || []).find((x) => x.id === id);
      return ct ? ct.名稱 : (id || '');
    }

    /** 今日任務遞迴巢狀渲染(與任務管理頁同機制;母任務可摺疊,預設收合)*/
    function homeNode(t, kidsOf, passDeep, seen) {
      if (seen.has(t.id)) return C.h('span'); seen.add(t.id);
      const kids = kidsOf(t.id).filter((k) => passDeep(k));
      if (!kids.length) return C.taskCard(t);
      const collapsed = !homeExpanded.has(t.id);
      const done = kids.filter((k) => T.isRecurring(k) ? T.isDoneToday(k) : k.狀態 === '完成').length;
      const group = C.h('div', { class: 'milestone-group' + (collapsed ? ' collapsed' : '') });
      const head = C.taskCard(t); head.classList.add('milestone-head');
      const toggle = C.h('button', { class: 'ms-toggle', 'aria-label': '展開/收合子任務', html: '▸',
        onClick: (e) => { e.stopPropagation(); if (homeExpanded.has(t.id)) homeExpanded.delete(t.id); else homeExpanded.add(t.id); draw(); } });
      head.insertBefore(toggle, head.firstChild);
      head.appendChild(C.h('span', { class: 'ms-count' + (done === kids.length ? ' full' : ''), text: `${done}/${kids.length}` }));
      group.appendChild(head);
      const wrap = C.h('div', { class: 'ms-children' });
      kids.forEach((k) => wrap.appendChild(homeNode(k, kidsOf, passDeep, seen)));
      group.appendChild(wrap);
      return group;
    }

    /** §14.3 角色卡職業列:職業 + 本職武器類型。
     *  裝備非本職武器時轉為警示色 —— 流派被動與 Boss +10% 都不會生效,
     *  而這個資訊過去只藏在背包裡,玩家常常不知道自己白白少吃兩個加成(§8.2)。 */
    function classChips(c) {
      const cls = c.class ? QF.systems.classes.classById(c.class) : null;
      if (!cls) return C.h('div', { class: 'char-chips' }, [C.h('span', { class: 'chip chip-dim', text: '流浪者' })]);
      const main = QF.systems.forge.isMainClassWeapon();
      const pct = Math.round(cfg.mainClassWeaponBossBonus * 100);
      return C.h('div', { class: 'char-chips' }, [
        C.h('span', { class: 'chip chip-class', text: '⚔ ' + QF.i18n.t(cls.名稱) }),
        C.h('span', {
          class: 'chip ' + (main ? 'chip-dim' : 'chip-warn'),
          title: main ? QF.i18n.t('本職武器 · 流派被動生效') : QF.i18n.fmt('未裝備本職武器:流派被動未生效 · Boss 傷害 −{pct}%', { pct }),
          text: (main ? '' : '⚠ ') + QF.i18n.t(cls.武器類型),
        }),
      ]);
    }

    /** §14.2 進行中的大目標:大目標最大的心理阻力是「不知道從哪繼續」,
     *  所以每張卡都直接把最近的待辦子任務(下一步)撈出來。 */
    function goalBlock() {
      const goals = T.goalList();
      if (!goals.length) return null;
      const box = C.h('div', { class: 'goal-box' }, [
        C.h('div', { class: 'section-head' }, [
          C.h('span', { text: '🏁 進行中的大目標' }),
          C.h('button', { class: 'btn mini-btn ghost', text: '查看全部 ›', onClick: () => QF.ui.router.goto('tasks') }),
        ]),
      ]);
      goals.slice(0, cfg.homeGoalLimit).forEach((g) => {
        const pct = g.total ? Math.round(g.done / g.total * 100) : 0;
        const state = g.ready ? 'ready' : (g.overdue ? 'late' : '');
        const card = C.h('div', { class: 'goal-card ' + state, onClick: () => QF.ui.router.goto('tasks') }, [
          C.h('div', { class: 'goal-head' }, [
            C.h('span', { class: 'goal-name', text: g.task.名稱, raw: true }),
            C.h('span', { class: 'goal-count', text: g.ready ? `${g.done} / ${g.total} ✓` : `${g.done} / ${g.total}` }),
          ]),
          C.h('div', { class: 'bar goal-bar' }, [C.h('div', { class: 'bar-fill', style: { width: pct + '%' } })]),
        ]);
        if (g.ready) {
          card.appendChild(C.h('button', { class: 'btn primary goal-btn', text: '完成大目標 · 領取結算',
            onClick: (e) => { e.stopPropagation(); completeGoal(g.task); } }));
        } else if (g.next) {
          const due = g.next.截止日 ? ' · ' + QF.i18n.t('截止') + ' ' + g.next.截止日.slice(5) : '';
          card.appendChild(C.h('div', { class: 'goal-next muted small', raw: true,
            text: QF.i18n.t('下一步') + ':' + g.next.名稱 + due }));
        }
        box.appendChild(card);
      });
      return box;
    }
    function completeGoal(t) {
      const r = T.complete(t.id);
      if (r) { C.celebrate('task', QF.i18n.t('大目標達成!')); C.defaultComplete && QF.core.events.emit('task:changed'); }
      draw();
    }

    function draw() {
      const c = S.char();
      container.innerHTML = '';
      const page = C.h('div', { class: 'page home' });

      // --- 大陸底圖(依駐紮地)§2.5 ---
      page.appendChild(C.continentBanner(c.currentContinent || 'c1'));

      // --- 左欄:角色卡 + Streak ---
      const need = cfg.expToNext(c.level);
      const charCard = C.h('div', { class: 'char-card' }, [
        C.h('div', { class: 'char-top' }, [
          C.h('div', { class: 'avatar', text: '🗡️' }),
          C.h('div', { class: 'char-id' }, [
            C.h('div', { class: 'char-name', text: c.名稱, raw: true }),
            C.h('div', { class: 'char-title', text: QF.i18n.t(P.currentTitle()) + ' · Lv.' + c.level }),
            classChips(c), // §14.3 職業 + 本職武器類型
          ]),
          C.h('div', { class: 'char-res' }, [
            C.h('div', { class: 'res', text: '💰 ' + U.fmt(c.gold) }),
            // 強化石全站統一用 🪨(💠 為稀有強化石,避免混淆)
            C.h('div', { class: 'res dim', text: '🪨 ' + U.fmt(c.stones) }),
          ]),
        ]),
        C.h('div', { class: 'bar-row' }, [
          C.h('div', { class: 'bar-label' }, [C.h('span', { text: 'EXP' }), C.h('span', { text: U.fmt(c.exp) + ' / ' + U.fmt(need) })]),
          C.progressBar(c.exp, need, 'exp'),
        ]),
        C.h('div', { class: 'bar-row' }, [
          C.h('div', { class: 'bar-label' }, [C.h('span', { text: '戰意槽 AP' }), C.h('span', { class: 'ap-val', text: String(c.ap) })]),
          C.progressBar(Math.min(c.ap, cfg.apMax), cfg.apMax, 'ap'),
        ]),
        C.h('div', { class: 'bar-row' }, [
          C.h('div', { class: 'bar-label' }, [
            C.h('span', { text: '探索值(下一張券)' }),
            C.h('span', { class: 'muted small', raw: true, text: QF.i18n.fmt('{a} / {b} · 綁{name}', { a: c.explorePoints, b: cfg.gacha.explorePerTicket, name: QF.i18n.t(contName(c.currentContinent)) }) }),
          ]),
          C.progressBar(c.explorePoints, cfg.gacha.explorePerTicket, 'exp'),
        ]),
      ]);

      const leftKids = [charCard];
      if (c.streak > 0) {
        const pct = Math.round(Math.min(c.streak, cfg.streak.maxDays) * cfg.streak.bonusPerDay * 100);
        leftKids.push(C.h('div', { class: 'streak-banner' }, [
          C.h('span', { class: 'streak-icon', text: '🔥' }),
          C.h('div', {}, [
            C.h('div', { class: 'streak-title', text: QF.i18n.fmt('連續達成 {n} 天', { n: c.streak }), raw: true }),
            C.h('div', { class: 'streak-sub', text: QF.i18n.fmt('EXP · 金幣 +{pct}%', { pct }), raw: true }),
          ]),
        ]));
      }
      const goals = goalBlock(); // §14.2 進行中的大目標
      if (goals) leftKids.push(goals);
      leftKids.push(showcase(c));
      const leftCol = C.h('div', { class: 'home-left' }, leftKids);

      // --- 右欄:今日任務 ---
      const list = T.todayList();
      const isTaskDone = (t) => T.isRecurring(t) ? T.isDoneToday(t) : t.狀態 === '完成';
      const done = list.filter(isTaskDone).length;
      const remaining = list.filter((t) => !isTaskDone(t));
      const estTotal = remaining.reduce((sum, t) => sum + (cfg.diffOf(t.難度).estMin || 0), 0);
      const listEl = C.h('div', { class: 'task-list' });
      if (!list.length) {
        listEl.appendChild(C.h('div', { class: 'empty' }, [
          C.h('p', { text: '今天沒有排定任務。' }),
          C.h('button', { class: 'btn primary', text: '＋ 新增任務', onClick: () => C.taskForm() }),
        ]));
      } else {
        // 遞迴巢狀:母任務可摺疊(預設收合),把今日任務歸到其母任務下,方便任務多時尋找
        const byId = Object.fromEntries(c.tasks.map((t) => [t.id, t]));
        const todayIds = new Set(list.map((t) => t.id));
        const active = c.tasks.filter((t) => t.狀態 !== '封存');
        const kidsOf = (id) => active.filter((x) => x.母任務id === id);
        const passDeep = (t, seen) => { seen = seen || new Set(); if (seen.has(t.id)) return false; seen.add(t.id); return todayIds.has(t.id) || kidsOf(t.id).some((k) => passDeep(k, seen)); };
        const roots = active.filter((t) => (!t.母任務id || !byId[t.母任務id] || byId[t.母任務id].狀態 === '封存') && passDeep(t));
        roots.forEach((t) => listEl.appendChild(homeNode(t, kidsOf, passDeep, new Set())));
      }
      // 剩餘任務預估耗時(取各難度下限分鐘加總;全完成或無下限時不顯示)
      let doneText = done + ' / ' + list.length + ' ' + QF.i18n.t('完成');
      if (estTotal > 0) {
        const parts = U.fmtDurationParts(estTotal);
        doneText += ' · ' + QF.i18n.fmt('預估 ≥{n}' + parts.unit, { n: parts.n });
      }
      const rightCol = C.h('div', { class: 'home-right' }, [
        C.h('div', { class: 'section-head' }, [
          C.h('span', { text: '今日任務' }),
          // 有任務時右上角顯示小新增鈕;無任務時交由空狀態的紫色鈕顯示(永遠只一顆)
          list.length
            ? C.h('div', { class: 'sh-right' }, [
                C.h('span', { class: 'muted', text: doneText, raw: true }),
                C.h('button', { class: 'btn mini-btn', text: '＋ 新增', onClick: () => C.taskForm() }),
              ])
            : C.h('span', { class: 'muted', text: doneText, raw: true }),
        ]),
        // 難度組成一覽(獎牌 ×N,僅計未完成,高難度在前);另起一行以免與完成數擠在同一列
        C.diffSummary(remaining),
        listEl,
      ]);

      page.appendChild(C.h('div', { class: 'home-grid' }, [leftCol, rightCol]));
      container.appendChild(page);
    }

    // 人物圖(紙娃娃):人體 + 頭盔/胸甲/雙手武器/鞋 裝備欄 + 寵物格
    const DOLL_SVG = `<svg viewBox="0 0 160 190" width="160" height="190" xmlns="http://www.w3.org/2000/svg">
      <circle cx="80" cy="34" r="17" fill="#2a2a38"/>
      <path d="M62 53 h36 l-5 52 h-26 z" fill="#242432"/>
      <path d="M64 57 L30 92" stroke="#2a2a38" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M96 57 L130 92" stroke="#2a2a38" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M70 104 L62 162" stroke="#242432" stroke-width="11" stroke-linecap="round" fill="none"/>
      <path d="M90 104 L98 162" stroke="#242432" stroke-width="11" stroke-linecap="round" fill="none"/>
    </svg>`;
    function slot(pos, content, filled, title) {
      return C.h('div', { class: 'slot slot-' + pos + (filled ? ' filled' : ''), title: title || '', text: content });
    }
    function showcase(c) {
      const F = QF.systems.forge, PET = QF.systems.pets, P = QF.systems.progression, cfg = QF.data.CONFIG;
      const w = F.equippedInstance(); const wItem = w ? F.itemRef(w.ref) : null;
      const pet = PET.activePet(); const petItem = pet ? F.itemRef(pet.ref) : null;
      const hands = wItem ? (cfg.weaponHands[wItem.子類型] || 'one') : null;

      const doll = C.h('div', { class: 'doll', onClick: () => openDetail(c) }, [C.h('div', { class: 'doll-body', html: DOLL_SVG })]);
      // 防具欄(空欄不畫,只在有裝備時顯示)
      ['head', 'chest', 'feet'].forEach((sl) => {
        const a = F.equippedArmor(sl); if (a) { const it = F.itemRef(a.ref); if (it) doll.appendChild(slot(sl, it.圖示, true, it.名稱)); }
      });
      // 武器欄
      if (wItem && hands === 'two') {
        doll.appendChild(slot('twohand', wItem.圖示, true, wItem.名稱 + '(雙手)'));
      } else if (wItem) {
        doll.appendChild(slot('handr', wItem.圖示, true, wItem.名稱));
        if (hands === 'dual') doll.appendChild(slot('handl', wItem.圖示, true, wItem.名稱 + '(副手)'));
      }
      // 寵物格(空則不畫)
      if (petItem) doll.appendChild(slot('pet', petItem.圖示, true, petItem.名稱));

      return C.h('div', { class: 'char-showcase' }, [
        doll,
        C.h('div', { class: 'sc-info' }, [
          C.h('div', { class: 'sc-atk' }, [C.h('span', { class: 'sc-atk-v', text: String(P.totalATK()) }), C.h('span', { class: 'sc-atk-l', text: ' ' + QF.i18n.t('總攻擊力'), raw: true })]),
          C.h('button', { class: 'btn sc-detail-btn', text: '裝備詳情 ›', onClick: () => openDetail(c) }),
        ]),
      ]);
    }

    // 側邊抽屜:完整裝備詳情(避免主頁欄寬擠壓字體)
    function openDetail(c) {
      const F = QF.systems.forge, PET = QF.systems.pets, P = QF.systems.progression, cfg = QF.data.CONFIG;
      const w = F.equippedInstance(); const wItem = w ? F.itemRef(w.ref) : null;
      const pet = PET.activePet(); const petItem = pet ? F.itemRef(pet.ref) : null;
      const base = cfg.baseATK(c.level); const watk = w ? F.weaponATK(w) : 0; const aatk = F.armorATKTotal();
      const row = (item, sub, atk) => C.h('div', { class: 'det-row' }, [
        C.h('div', { class: 'det-ic', text: item ? item.圖示 : '·' }),
        C.h('div', { class: 'det-body' }, [C.h('div', { class: 'det-name' + (item ? '' : ' muted'), text: item ? item.名稱 : '未裝備' }), C.h('div', { class: 'muted small', text: sub })]),
        atk != null ? C.h('div', { class: 'det-atk', text: '+' + atk }) : null,
      ]);
      const armorRow = (sl, label) => { const a = F.equippedArmor(sl); const it = a ? F.itemRef(a.ref) : null; return row(it, label, it ? F.weaponATK(a) : null); };
      let close;
      const node = C.h('div', {}, [
        C.h('div', { class: 'drawer-head' }, [C.h('span', { text: '裝備詳情' }), C.h('button', { class: 'mini', html: '✕', onClick: () => close() })]),
        C.h('div', { class: 'det-total' }, [C.h('span', { class: 'det-total-v', text: String(P.totalATK()) }), C.h('span', { class: 'muted', text: ' ' + QF.i18n.t('總攻擊力'), raw: true })]),
        C.h('div', { class: 'muted small', style: { marginBottom: '12px' }, text: `基礎 ${base} + 武器 ${watk} + 防具 ${aatk}` }),
        row(wItem, wItem ? `武器 · ${wItem.子類型} · +${w.level || 0}` : '武器', wItem ? watk : null),
        armorRow('head', '頭盔'), armorRow('chest', '胸甲'), armorRow('feet', '鞋子'),
        row(petItem, petItem ? QF.i18n.t('寵物') + ` · Lv.${pet.level}` : '寵物', null),
        C.h('div', { class: 'form-actions', style: { marginTop: '14px' } }, [C.h('button', { class: 'btn primary', text: '前往背包', onClick: () => { close(); QF.ui.router.goto('inventory'); } })]),
      ]);
      close = C.drawer(node, { title: '裝備詳情' }); // 手機為全頁、桌面維持右側抽屜
    }

    const handler = () => draw();
    const names = ['task:completed', 'task:changed', 'level:up', 'streak:changed', 'save:written', 'forge:changed', 'pet:changed'];
    names.forEach((e) => evs.on(e, handler));
    const lvl = (p) => C.celebrate('level', QF.i18n.fmt('升級! Lv.{lv}', { lv: p.to }));
    evs.on('level:up', lvl);
    /* §10.3 v1.4.4:寵物升級原本完全沒有提示——玩家反映「升級沒感覺」,追出來發現
     * pets.js 早就有 emit('pet:levelup', …) 卻沒有任何監聽端,升級是靜音發生的,
     * 玩家得自己跑去背包才會看到(而且舊制還被整數顯示蓋掉)。這裡把它接上,
     * 同時直接秀出被動的舊值 → 新值,讓玩家不用點開背包就能確認數字真的變了。 */
    const petLvl = (e) => {
      const pet = (S.char().inventory.pets || []).find((p) => p.iid === e.iid);
      const it = QF.systems.forge.itemRef(e.ref);
      if (!pet || !it) return;
      C.celebrate('level', QF.i18n.fmt('{icon} {name} 升級! Lv.{lv}', { icon: it.圖示, name: QF.i18n.t(it.名稱), lv: e.to }));
      const before = QF.systems.pets.passiveDetail({ ref: e.ref, level: e.from, star: pet.star });
      const after = QF.systems.pets.passiveDetail(pet);
      const PET_DESC = { exp: 'EXP', gold: '金幣', stone: '強化石掉率', boss: 'Boss 傷害',
        atk_pct: '總攻擊力', mat: '材料掉率', explore: '探索度', pierce: '無視防禦' };
      const detail = after.map((b, i) => `${QF.i18n.t(PET_DESC[b.type] || b.type)} +${U.pctStr(before[i] ? before[i].value : 0)}% → +${U.pctStr(b.value)}%`).join(' · ');
      if (detail) C.toast(detail);
    };
    evs.on('pet:levelup', petLvl);
    this._off = () => { names.forEach((e) => evs.off(e, handler)); evs.off('level:up', lvl); evs.off('pet:levelup', petLvl); };

    draw();
  },
};
