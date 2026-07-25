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
      // 操作列:封存 / 刪除
      const actions = C.h('div', { class: 'task-actions' }, [
        C.h('button', { class: 'mini', title: '編輯', text: '✎', onClick: (e) => { e.stopPropagation(); openForm(t); } }),
        t.狀態 !== '封存'
          ? C.h('button', { class: 'mini', title: '封存', text: '📦', onClick: (e) => { e.stopPropagation(); T.archive(t.id); } })
          : C.h('button', { class: 'mini', title: '刪除', text: '🗑', onClick: (e) => { e.stopPropagation(); C.confirmModal('確定刪除此任務?', () => T.remove(t.id), { danger: true, okText: '刪除' }); } }),
      ]);
      card.appendChild(actions);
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
        C.h('div', { class: 'task-actions' }, [
          C.h('button', { class: 'mini', title: '編輯', text: '✎', onClick: (e) => { e.stopPropagation(); openForm(parent); } }),
          parent.狀態 !== '封存'
            ? C.h('button', { class: 'mini', title: '封存', text: '📦', onClick: (e) => { e.stopPropagation(); T.archive(parent.id); } })
            : C.h('button', { class: 'mini', title: '刪除', text: '🗑', onClick: (e) => { e.stopPropagation(); C.confirmModal('確定刪除此任務?', () => T.remove(parent.id), { danger: true, okText: '刪除' }); } }),
        ]),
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

    function openForm(task) {
      const isEdit = !!task;
      const c = S.char();
      const f = {
        名稱: task ? task.名稱 : '',
        類型: task ? task.類型 : '一次性',
        難度: task ? task.難度 : '黃金',
        截止日: task ? (task.截止日 || '') : '',
        標籤: task ? (task.標籤 || []).join(' ') : '',
        母任務id: task ? (task.母任務id || '') : '',
        intervalDays: task ? (task.intervalDays || 3) : 3,
        weekdays: task ? (task.weekdays || []).slice() : [],
      };
      const parents = c.tasks.filter((x) => x.類型 === '里程碑' && (!task || x.id !== task.id));

      const nameIn = C.h('input', { class: 'in', value: f.名稱, placeholder: '任務名稱' });
      const typeSel = C.h('select', { class: 'in' }, T.TYPES.map((v) => C.h('option', { value: v, text: v, selected: f.類型 === v ? 'selected' : null })));
      const diffSel = C.h('select', { class: 'in' }, T.DIFFS.map((v) => C.h('option', { value: v, text: v, selected: f.難度 === v ? 'selected' : null })));
      const dateIn = C.h('input', { class: 'in', type: 'date', value: f.截止日 });
      const tagIn = C.h('input', { class: 'in', value: f.標籤, placeholder: '標籤(空白分隔,免 #)' });
      const parentSel = C.h('select', { class: 'in' }, [C.h('option', { value: '', text: '(無母任務)' }),
        ...parents.map((p) => C.h('option', { value: p.id, text: p.名稱, selected: f.母任務id === p.id ? 'selected' : null }))]);
      const intervalIn = C.h('input', { class: 'in', type: 'number', min: '1', value: String(f.intervalDays) });
      typeSel.value = f.類型; diffSel.value = f.難度; parentSel.value = f.母任務id || '';
      const WD = ['日', '一', '二', '三', '四', '五', '六'];
      const wdBtns = WD.map((lbl, i) => C.h('button', {
        type: 'button', class: 'wd' + (f.weekdays.includes(i) ? ' on' : ''), text: lbl,
        onClick: (e) => { e.preventDefault(); const el = e.currentTarget; if (f.weekdays.includes(i)) { f.weekdays = f.weekdays.filter((x) => x !== i); el.classList.remove('on'); } else { f.weekdays.push(i); el.classList.add('on'); } },
      }));
      const wdRow = C.h('div', { class: 'field cond', dataset: { cond: 'daily' } }, [C.h('label', { text: '每週指定(空=每天)' }), C.h('div', { class: 'wd-row' }, wdBtns)]);
      const intervalRow = C.h('div', { class: 'field cond', dataset: { cond: 'interval' } }, [C.h('label', { text: '週期間隔(天)' }), intervalIn]);

      const rewardNote = C.h('div', { class: 'reward-note' });
      function updateReward() {
        const d = QF.data.CONFIG.diffOf(diffSel.value);
        if (!d) return;
        const lv = QF.core.state.char().level; const R = QF.data.CONFIG.reward; const m = R.levelScale(lv);
        const rng = (b) => `${Math.round(b * m * (1 - R.variance))}–${Math.round(b * m * (1 + R.variance))}`;
        rewardNote.innerHTML = `<div class="diff-hint">${d.提示}</div>獎勵(Lv.${lv}):EXP <b>${rng(d.exp)}</b> · 金幣 <b>${rng(d.gold)}</b> · AP ${d.ap} · 探險 ${d.explore}<br>建立時擲定(隱藏),完成揭曉;有機率額外 Bonus`;
      }
      function updateCond() {
        wdRow.style.display = typeSel.value === '每日' ? '' : 'none';
        intervalRow.style.display = typeSel.value === '週期' ? '' : 'none';
      }
      diffSel.addEventListener('change', updateReward);
      typeSel.addEventListener('change', updateCond);
      updateReward(); updateCond();

      const form = C.h('div', { class: 'form' }, [
        C.h('h3', { text: isEdit ? '編輯任務' : '新增任務' }),
        C.h('div', { class: 'field' }, [C.h('label', { text: '名稱' }), nameIn]),
        C.h('div', { class: 'field-row' }, [
          C.h('div', { class: 'field' }, [C.h('label', { text: '類型' }), typeSel]),
          C.h('div', { class: 'field' }, [C.h('label', { text: '難度' }), diffSel]),
        ]),
        intervalRow, wdRow,
        C.h('div', { class: 'field-row' }, [
          C.h('div', { class: 'field' }, [C.h('label', { text: '截止日(選填)' }), dateIn]),
          C.h('div', { class: 'field' }, [C.h('label', { text: '母任務(里程碑)' }), parentSel]),
        ]),
        C.h('div', { class: 'field' }, [C.h('label', { text: '標籤' }), tagIn]),
        rewardNote,
        C.h('div', { class: 'form-actions' }, [
          C.h('button', { class: 'btn ghost', text: '取消', onClick: () => close() }),
          C.h('button', {
            class: 'btn primary', text: isEdit ? '儲存' : '建立',
            onClick: () => {
              const fields = {
                名稱: nameIn.value.trim(), 類型: typeSel.value, 難度: diffSel.value,
                截止日: dateIn.value || null,
                標籤: tagIn.value.split(/\s+/).map((x) => x.replace(/^#/, '')).filter(Boolean),
                母任務id: parentSel.value || null,
                intervalDays: typeSel.value === '週期' ? Math.max(1, parseInt(intervalIn.value, 10) || 1) : null,
                weekdays: typeSel.value === '每日' ? f.weekdays.slice() : [],
              };
              if (!fields.名稱) { C.toast('請輸入任務名稱', 'error'); return; }
              if (isEdit) T.update(task.id, fields); else T.create(fields);
              close();
            },
          }),
        ]),
      ]);
      const close = C.modal(form);
      nameIn.focus();
    }

    const handler = () => draw();
    ['task:changed', 'task:completed'].forEach((e) => evs.on(e, handler));
    this._off = () => ['task:changed', 'task:completed'].forEach((e) => evs.off(e, handler));

    draw();
    if (params && params.add) openForm();
    if (params && params.edit) { const t = S.char().tasks.find((x) => x.id === params.edit); if (t) openForm(t); }
  },
};
