/**
 * 冒險者主頁(§14):角色卡(名稱/稱號/等級/EXP條/AP槽/金幣)、
 * 今日任務清單、Streak、快速完成按鈕。
 */
QF.ui.pages.home = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, P = QF.systems.progression,
      T = QF.systems.tasks, U = QF.core.utils, cfg = QF.data.CONFIG, evs = QF.core.events;

    function draw() {
      const c = S.char();
      container.innerHTML = '';
      const page = C.h('div', { class: 'page home' });

      const need = cfg.expToNext(c.level);
      page.appendChild(C.h('div', { class: 'char-card' }, [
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
      ]));

      if (c.streak > 0) {
        const pct = Math.round(Math.min(c.streak, cfg.streak.maxDays) * cfg.streak.bonusPerDay * 100);
        page.appendChild(C.h('div', { class: 'streak-banner' }, [
          C.h('span', { class: 'streak-icon', text: '🔥' }),
          C.h('div', {}, [
            C.h('div', { class: 'streak-title', text: '連續達成 ' + c.streak + ' 天' }),
            C.h('div', { class: 'streak-sub', text: 'EXP · 金幣 +' + pct + '%' }),
          ]),
        ]));
      }

      const list = T.todayList();
      const done = list.filter((t) => T.isRecurring(t) ? T.isDoneToday(t) : t.狀態 === '完成').length;
      page.appendChild(C.h('div', { class: 'section-head' }, [
        C.h('span', { text: '今日任務' }),
        C.h('span', { class: 'muted', text: done + ' / ' + list.length + ' 完成' }),
      ]));

      const listEl = C.h('div', { class: 'task-list' });
      if (!list.length) {
        listEl.appendChild(C.h('div', { class: 'empty' }, [
          C.h('p', { text: '今天沒有排定任務。' }),
          C.h('button', { class: 'btn primary', text: '＋ 新增任務', onClick: () => QF.ui.router.goto('tasks', { add: true }) }),
        ]));
      } else {
        // 未完成在前
        list.slice().sort((a, b) => {
          const da = T.isRecurring(a) ? T.isDoneToday(a) : a.狀態 === '完成';
          const db = T.isRecurring(b) ? T.isDoneToday(b) : b.狀態 === '完成';
          return (da ? 1 : 0) - (db ? 1 : 0);
        }).forEach((t) => listEl.appendChild(C.taskCard(t)));
      }
      page.appendChild(listEl);
      container.appendChild(page);
    }

    const handler = () => draw();
    const names = ['task:completed', 'task:changed', 'level:up', 'streak:changed', 'save:written'];
    names.forEach((e) => evs.on(e, handler));
    this._off = () => names.forEach((e) => evs.off(e, handler));

    evs.on('level:up', this._lvl = (p) => C.celebrate('level', '升級! Lv.' + p.to));
    const prevOff = this._off;
    this._off = () => { prevOff(); evs.off('level:up', this._lvl); };

    draw();
  },
};
