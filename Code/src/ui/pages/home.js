/**
 * 冒險者主頁(§14):角色卡(名稱/稱號/等級/EXP條/AP槽/金幣)、
 * 今日任務清單、Streak、快速完成按鈕。
 * 佈局:手機單欄堆疊;桌面雙欄儀表板(§14.1,靠 .home-grid CSS 切換)。
 */
QF.ui.pages.home = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, P = QF.systems.progression,
      T = QF.systems.tasks, U = QF.core.utils, cfg = QF.data.CONFIG, evs = QF.core.events;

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
            C.h('div', { class: 'char-name', text: c.名稱 }),
            C.h('div', { class: 'char-title', text: P.currentTitle() + ' · Lv.' + c.level }),
          ]),
          C.h('div', { class: 'char-res' }, [
            C.h('div', { class: 'res', text: '🪙 ' + U.fmt(c.gold) }),
            C.h('div', { class: 'res dim', text: '💎 ' + U.fmt(c.stones) }),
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
      ]);

      const leftKids = [charCard];
      if (c.streak > 0) {
        const pct = Math.round(Math.min(c.streak, cfg.streak.maxDays) * cfg.streak.bonusPerDay * 100);
        leftKids.push(C.h('div', { class: 'streak-banner' }, [
          C.h('span', { class: 'streak-icon', text: '🔥' }),
          C.h('div', {}, [
            C.h('div', { class: 'streak-title', text: '連續達成 ' + c.streak + ' 天' }),
            C.h('div', { class: 'streak-sub', text: 'EXP · 金幣 +' + pct + '%' }),
          ]),
        ]));
      }
      leftKids.push(showcase(c));
      const leftCol = C.h('div', { class: 'home-left' }, leftKids);

      // --- 右欄:今日任務 ---
      const list = T.todayList();
      const done = list.filter((t) => T.isRecurring(t) ? T.isDoneToday(t) : t.狀態 === '完成').length;
      const listEl = C.h('div', { class: 'task-list' });
      if (!list.length) {
        listEl.appendChild(C.h('div', { class: 'empty' }, [
          C.h('p', { text: '今天沒有排定任務。' }),
          C.h('button', { class: 'btn primary', text: '＋ 新增任務', onClick: () => QF.ui.router.goto('tasks', { add: true }) }),
        ]));
      } else {
        list.slice().sort((a, b) => {
          const da = T.isRecurring(a) ? T.isDoneToday(a) : a.狀態 === '完成';
          const db = T.isRecurring(b) ? T.isDoneToday(b) : b.狀態 === '完成';
          return (da ? 1 : 0) - (db ? 1 : 0);
        }).forEach((t) => listEl.appendChild(C.taskCard(t)));
      }
      const rightCol = C.h('div', { class: 'home-right' }, [
        C.h('div', { class: 'section-head' }, [
          C.h('span', { text: '今日任務' }),
          C.h('span', { class: 'muted', text: done + ' / ' + list.length + ' 完成' }),
        ]),
        listEl,
      ]);

      page.appendChild(C.h('div', { class: 'home-grid' }, [leftCol, rightCol]));
      container.appendChild(page);
    }

    // 人物圖:裝備武器 + 出戰寵物 + 總攻擊力(隨裝備/寵物/等級更新)
    function classEmoji(cls) {
      return ({ cls_sword: '🤺', cls_great: '🗡️', cls_dual: '🥷', cls_lance: '🐉', cls_bow: '🏹', cls_dagger: '🗡', cls_hammer: '🛡️', cls_staff: '🧙',
        up_saint: '⚔️', up_overlord: '👑', up_phantom: '🥷', up_dragoon: '🐲', up_sniper: '🎯', up_reaper: '💀', up_titan: '🗿', up_sage: '🔮' })[cls] || '🧑‍🎤';
    }
    function showcase(c) {
      const F = QF.systems.forge, PET = QF.systems.pets, P = QF.systems.progression;
      const w = F.equippedInstance(); const wItem = w ? F.itemRef(w.ref) : null;
      const pet = PET.activePet(); const petItem = pet ? F.itemRef(pet.ref) : null;
      return C.h('div', { class: 'char-showcase' }, [
        C.h('div', { class: 'sc-stage' }, [
          C.h('div', { class: 'sc-avatar', text: classEmoji(c.class) }),
          wItem ? C.h('div', { class: 'sc-badge sc-weapon', title: wItem.名稱, text: wItem.圖示 }) : null,
          petItem ? C.h('div', { class: 'sc-badge sc-pet', title: petItem.名稱, text: petItem.圖示 }) : null,
        ]),
        C.h('div', { class: 'sc-info' }, [
          C.h('div', { class: 'sc-atk' }, [C.h('span', { class: 'sc-atk-v', text: String(P.totalATK()) }), C.h('span', { class: 'sc-atk-l', text: ' 總攻擊力' })]),
          C.h('div', { class: 'sc-row', text: wItem ? `🗡 ${wItem.名稱} +${w.level || 0}` : '🗡 未裝備武器' }),
          C.h('div', { class: 'sc-row', text: petItem ? `🐾 ${petItem.名稱} Lv.${pet.level}` : '🐾 未出戰寵物' }),
        ]),
      ]);
    }

    const handler = () => draw();
    const names = ['task:completed', 'task:changed', 'level:up', 'streak:changed', 'save:written', 'forge:changed', 'pet:changed'];
    names.forEach((e) => evs.on(e, handler));
    const lvl = (p) => C.celebrate('level', '升級! Lv.' + p.to);
    evs.on('level:up', lvl);
    this._off = () => { names.forEach((e) => evs.off(e, handler)); evs.off('level:up', lvl); };

    draw();
  },
};
