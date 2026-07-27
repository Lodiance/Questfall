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

      // 清單:里程碑母任務 + 縮排子任務
      const rows = T.query(filter);
      const list = C.h('div', { class: 'task-list' });
      if (!rows.length) {
        list.appendChild(C.h('div', { class: 'empty' }, [C.h('p', { text: '沒有符合的任務。' })]));
      } else {
        const byId = Object.fromEntries(c.tasks.map((t) => [t.id, t]));
        const shown = new Set();
        // 里程碑母任務 → 可摺疊群組
        rows.filter((t) => t.類型 === '里程碑').forEach((parent) => {
          const kids = c.tasks.filter((x) => x.母任務id === parent.id && x.狀態 !== '封存');
          list.appendChild(milestoneGroup(parent, kids));
          shown.add(parent.id);
          kids.forEach((k) => shown.add(k.id));
        });
        rows.filter((t) => !shown.has(t.id)).forEach((t) => {
          const el = row(t);
          if (t.母任務id && byId[t.母任務id]) el.classList.add('subtask');
          list.appendChild(el);
        });
      }
      page.appendChild(list);
      container.appendChild(page);
    }

    function row(t) {
      const card = C.taskCard(t, { onClick: () => openForm(t), showComplete: t.狀態 === '待辦' });
      card.appendChild(taskActions(t));
      return card;
    }

    /** 里程碑母任務可摺疊群組:母任務為標頭(點擊展開/收合),子任務縮排於下 */
    function milestoneGroup(parent, kids) {
      const doneKids = kids.filter((k) => T.isRecurring(k) ? T.isDoneToday(k) : k.狀態 === '完成').length;
      const collapsed = !expanded.has(parent.id);
      const group = C.h('div', { class: 'milestone-group' + (collapsed ? ' collapsed' : '') });

      function toggle() {
        if (expanded.has(parent.id)) { expanded.delete(parent.id); group.classList.add('collapsed'); }
        else { expanded.add(parent.id); group.classList.remove('collapsed'); }
      }

      const header = C.h('div', { class: 'task-card milestone-head', onClick: toggle }, [
        C.h('button', { class: 'ms-toggle', 'aria-label': '展開/收合子任務', html: '▸', onClick: (e) => { e.stopPropagation(); toggle(); } }),
        C.h('span', { class: C.diffClass ? C.diffClass(parent.難度) : 'diff', text: parent.難度 }),
        C.h('div', { class: 'task-body' }, [
          C.h('div', { class: 'task-name' + (parent.狀態 === '完成' ? ' done' : ''), text: parent.名稱 }),
          C.h('div', { class: 'task-meta', text: `里程碑 · ${doneKids}/${kids.length} 子任務完成` }),
        ]),
        C.h('span', { class: 'ms-count' + (kids.length && doneKids === kids.length ? ' full' : ''), text: `${doneKids}/${kids.length}` }),
        taskActions(parent),
      ]);
      group.appendChild(header);

      const childWrap = C.h('div', { class: 'ms-children' });
      if (!kids.length) {
        childWrap.appendChild(C.h('div', { class: 'ms-empty', text: '尚無子任務。編輯子任務時可指定此母任務。' }));
      } else {
        kids.forEach((k) => { const el = row(k); el.classList.add('subtask'); childWrap.appendChild(el); });
      }
      group.appendChild(childWrap);
      return group;
    }

    function openForm(task) { C.taskForm(task); } // 共用表單(§14),就地彈窗、不跳頁

    /** 刪除任務(§4:母任務不可早於子任務刪除 → 有子任務則一併刪) */
    function deleteTask(t) {
      const c = S.char();
      const kids = c.tasks.filter((x) => x.母任務id === t.id);
      if (kids.length) {
        C.confirmModal(`「${t.名稱}」為里程碑母任務,含 ${kids.length} 個子任務,將一併刪除?`,
          () => { const r = T.remove(t.id, { cascade: true }); if (!r.ok) C.toast(r.msg, 'error'); }, { danger: true, okText: '一併刪除' });
      } else {
        C.confirmModal(`確定刪除「${t.名稱}」?此動作無法復原。`,
          () => { const r = T.remove(t.id); if (!r.ok) C.toast(r.msg, 'error'); }, { danger: true, okText: '刪除' });
      }
    }
    /** 任務操作列:編輯 / 封存(未封存時)/ 刪除 */
    function taskActions(t) {
      return C.h('div', { class: 'task-actions' }, [
        C.h('button', { class: 'mini', title: '編輯', text: '✎', onClick: (e) => { e.stopPropagation(); openForm(t); } }),
        t.狀態 !== '封存'
          ? C.h('button', { class: 'mini', title: '封存', text: '📦', onClick: (e) => { e.stopPropagation(); T.archive(t.id); } })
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
