/**
 * 任務管理(§14):全部任務(篩選:類型/標籤/狀態)、新增/編輯表單、
 * 里程碑樹狀顯示、逾期標紅、封存。
 * 編輯難度時顯示「難度與獎勵連動,無法單獨調整獎勵」(§12.3)。
 */
QF.ui.pages.tasks = {
  render(container, params) {
    const C = QF.ui.components, S = QF.core.state, T = QF.systems.tasks, evs = QF.core.events;
    const filter = { 狀態: '待辦', 類型: '全部', 標籤: '全部' };
    const expanded = new Set(); // 展開中的里程碑母任務 id(跨重繪保留)

    function draw() {
      const c = S.char();
      container.innerHTML = '';
      const page = C.h('div', { class: 'page tasks' });

      page.appendChild(C.h('div', { class: 'toolbar' }, [
        C.h('div', { class: 'toolbar-title', text: '任務管理' }),
        C.h('div', { class: 'toolbar-actions' }, [
          C.h('button', { class: 'btn', text: 'AI 發布', onClick: () => QF.ui.router.goto('publish') }),
          C.h('button', { class: 'btn', text: '匯入', onClick: () => QF.ui.router.goto('import') }),
          C.h('button', { class: 'btn primary', text: '＋ 新增', onClick: () => openForm() }),
        ]),
      ]));

      // 篩選列
      const statusChips = C.h('div', { class: 'chips' }, ['待辦', '完成', '封存', '全部'].map((s) =>
        C.h('button', { class: 'chip' + (filter.狀態 === s ? ' on' : ''), text: s, onClick: () => { filter.狀態 = s; draw(); } })));
      const typeSel = C.h('select', { class: 'sel', onChange: (e) => { filter.類型 = e.target.value; draw(); } },
        ['全部', ...T.TYPES].map((v) => C.h('option', { value: v, text: v, selected: filter.類型 === v ? 'selected' : null })));
      const tags = T.allTags();
      const tagSel = C.h('select', { class: 'sel', onChange: (e) => { filter.標籤 = e.target.value; draw(); } },
        ['全部', ...tags].map((v) => C.h('option', { value: v, text: v === '全部' ? '全部標籤' : '#' + v, selected: filter.標籤 === v ? 'selected' : null })));
      page.appendChild(C.h('div', { class: 'filters' }, [statusChips, typeSel, tagSel]));

      // 清單:遞迴巢狀樹 —— 任何「有子任務」的母任務(不限里程碑)皆可摺疊,預設收合。
      const rows = T.query(filter);
      const list = C.h('div', { class: 'task-list' });
      if (!rows.length) {
        list.appendChild(C.h('div', { class: 'empty' }, [C.h('p', { text: '沒有符合的任務。' })]));
      } else if (filter.狀態 === '封存') {
        rows.forEach((t) => list.appendChild(row(t))); // 封存檢視:平鋪(可解除封存/刪除)
      } else {
        const byId = Object.fromEntries(c.tasks.map((t) => [t.id, t]));
        const rowIds = new Set(rows.map((t) => t.id));
        const active = c.tasks.filter((t) => t.狀態 !== '封存');
        const kidsOf = (id) => active.filter((x) => x.母任務id === id);
        // 自身或任一後代符合篩選 → 需顯示(讓被篩到的子任務,其祖先鏈一併出現)
        const passesDeep = (t, seen) => {
          seen = seen || new Set(); if (seen.has(t.id)) return false; seen.add(t.id);
          return rowIds.has(t.id) || kidsOf(t.id).some((k) => passesDeep(k, seen));
        };
        // 根:無母任務,或母任務不存在/已封存
        const roots = active.filter((t) => (!t.母任務id || !byId[t.母任務id] || byId[t.母任務id].狀態 === '封存') && passesDeep(t));
        roots.forEach((t) => list.appendChild(renderNode(t, kidsOf, passesDeep, new Set())));
      }
      page.appendChild(list);
      container.appendChild(page);
    }

    function row(t) {
      const card = C.taskCard(t, { onClick: () => openForm(t), showComplete: t.狀態 === '待辦' });
      card.appendChild(taskActions(t));
      return card;
    }

    /** 遞迴渲染:有子任務 → 可摺疊群組(標頭仍為完整任務卡),否則普通卡。含循環保護。 */
    function renderNode(t, kidsOf, passesDeep, seen) {
      if (seen.has(t.id)) return C.h('span');
      seen.add(t.id);
      const kids = kidsOf(t.id).filter((k) => passesDeep(k));
      if (!kids.length) return row(t);
      const collapsed = !expanded.has(t.id);
      const group = C.h('div', { class: 'milestone-group' + (collapsed ? ' collapsed' : '') });
      group.appendChild(parentHeader(t, kids));
      const wrap = C.h('div', { class: 'ms-children' });
      kids.forEach((k) => wrap.appendChild(renderNode(k, kidsOf, passesDeep, seen)));
      group.appendChild(wrap);
      return group;
    }

    /** 母任務標頭:完整任務卡(可完成/編輯/封存/刪除)+ 摺疊鈕 + 子任務完成數 */
    function parentHeader(t, kids) {
      const doneKids = kids.filter((k) => T.isRecurring(k) ? T.isDoneToday(k) : k.狀態 === '完成').length;
      const card = C.taskCard(t, { onClick: () => openForm(t), showComplete: t.狀態 === '待辦' && t.類型 !== '里程碑' });
      card.classList.add('milestone-head');
      const toggle = C.h('button', { class: 'ms-toggle', 'aria-label': '展開/收合子任務', html: '▸',
        onClick: (e) => { e.stopPropagation(); if (expanded.has(t.id)) expanded.delete(t.id); else expanded.add(t.id); draw(); } });
      card.insertBefore(toggle, card.firstChild);
      card.appendChild(C.h('span', { class: 'ms-count' + (doneKids === kids.length ? ' full' : ''), text: `${doneKids}/${kids.length}` }));
      card.appendChild(taskActions(t));
      return card;
    }

    function openForm(task) { C.taskForm(task); } // 共用表單(§14),就地彈窗、不跳頁

    /** 刪除任務(§4:母任務不可早於子任務刪除 → 有子任務則一併刪) */
    function deleteTask(t) {
      const c = S.char();
      const kids = c.tasks.filter((x) => x.母任務id === t.id);
      if (kids.length) {
        const blocked = T.remove(t.id); // 探測:回傳含所有後代數(不會真的刪)
        const total = blocked.descendantCount || kids.length;
        C.confirmModal(`「${t.名稱}」含 ${total} 個子孫任務,將一併刪除?`,
          () => { const r = T.remove(t.id, { cascade: true }); if (!r.ok) C.toast(r.msg, 'error'); }, { danger: true, okText: '一併刪除' });
      } else {
        C.confirmModal(`確定刪除「${t.名稱}」?此動作無法復原。`,
          () => { const r = T.remove(t.id); if (!r.ok) C.toast(r.msg, 'error'); }, { danger: true, okText: '刪除' });
      }
    }
    /** 封存(母子相依:有子任務則一併封存)*/
    function archiveTask(t) {
      const r = T.archive(t.id); // 探測(有子任務時不會真封存,回傳後代數)
      if (r.ok) return;
      C.confirmModal(`「${t.名稱}」含 ${r.descendantCount} 個子孫任務,將一併封存?`,
        () => { T.archive(t.id, { cascade: true }); }, { danger: true, okText: '一併封存' });
    }
    /** 任務操作列:編輯 / 封存(未封存時)/ 刪除 */
    function taskActions(t) {
      return C.h('div', { class: 'task-actions' }, [
        C.h('button', { class: 'mini', title: '編輯', text: '✎', onClick: (e) => { e.stopPropagation(); openForm(t); } }),
        t.狀態 !== '封存'
          ? C.h('button', { class: 'mini', title: '封存', text: '📦', onClick: (e) => { e.stopPropagation(); archiveTask(t); } })
          : C.h('button', { class: 'mini', title: '解除封存', text: '↩', onClick: (e) => { e.stopPropagation(); T.unarchive(t.id); C.toast('已解除封存,還原為待辦', 'success'); } }),
        C.h('button', { class: 'mini', title: '刪除', text: '🗑', onClick: (e) => { e.stopPropagation(); deleteTask(t); } }),
      ]);
    }

    const handler = () => draw();
    ['task:changed', 'task:completed'].forEach((e) => evs.on(e, handler));
    this._off = () => ['task:changed', 'task:completed'].forEach((e) => evs.off(e, handler));

    draw();
    if (params && params.add) openForm();
    if (params && params.edit) { const t = S.char().tasks.find((x) => x.id === params.edit); if (t) openForm(t); }
  },
};
