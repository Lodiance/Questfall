/**
 * 設定(§13、§14):角色名稱、存檔匯出/匯入、重置。
 * P3:戰績碼 / 獎池匯入;P4:多角色槽 / 顯示稱號切換。
 */
QF.ui.pages.settings = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, evs = QF.core.events;

    function draw() {
      const c = S.char(), save = S.save;
      container.innerHTML = '';
      const page = C.h('div', { class: 'page settings' });
      page.appendChild(C.h('div', { class: 'toolbar' }, [C.h('div', { class: 'toolbar-title', text: '設定' })]));

      // 角色
      const nameIn = C.h('input', { class: 'in', value: c.名稱 });
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '角色' }),
        C.h('div', { class: 'field' }, [C.h('label', { text: '名稱' }), nameIn]),
        C.h('div', { class: 'kv' }, [C.h('span', { text: '稱號' }), C.h('span', { text: QF.systems.progression.currentTitle() + ' · Lv.' + c.level })]),
        C.h('div', { class: 'kv' }, [C.h('span', { text: '完成任務數' }), C.h('span', { text: String(c.stats.tasksCompleted) })]),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn primary', text: '儲存名稱', onClick: () => { const v = nameIn.value.trim(); if (v) { c.名稱 = v; S.persist(); C.toast('已儲存', 'success'); draw(); } } }),
        ]),
      ]));

      // 存檔
      const fileIn = C.h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' },
        onChange: (e) => {
          const file = e.target.files[0]; if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try { S.importSave(String(reader.result)); C.toast('存檔已匯入', 'success'); QF.systems.tasks.dailyCheck(); QF.ui.router.renderNav(); draw(); }
            catch (err) { C.toast('匯入失敗:' + err.message, 'error'); }
          };
          reader.readAsText(file);
          e.target.value = '';
        } });
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '存檔' }),
        C.h('p', { class: 'muted small', text: '存檔自動保存於瀏覽器 localStorage(含單層備援)。可匯出 JSON 備份或轉移裝置。' }),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn', text: '⬇ 匯出存檔', onClick: () => S.exportSave() }),
          C.h('button', { class: 'btn', text: '⬆ 匯入存檔', onClick: () => fileIn.click() }),
          fileIn,
        ]),
      ]));

      // 危險區
      page.appendChild(C.h('div', { class: 'card sect danger-zone' }, [
        C.h('h3', { text: '重置' }),
        C.h('p', { class: 'muted small', text: '刪除目前存檔並重新開始(建議先匯出備份)。' }),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn danger', text: '重置存檔', onClick: () => C.confirmModal('確定刪除存檔並重新開始?此動作無法復原。', () => {
            try { localStorage.removeItem(QF.data.CONFIG.saveKey); localStorage.removeItem(QF.data.CONFIG.saveBackupKey); } catch (e) { /* ignore */ }
            S.newSave('冒險者'); QF.systems.tasks.dailyCheck(); QF.ui.router.renderNav(); QF.ui.router.goto('home');
          }, { danger: true, okText: '重置' }) }),
        ]),
      ]));

      // 後續階段
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '即將開放' }),
        C.h('p', { class: 'muted small', text: '戰績碼比較、獎池匯入(P3)、多角色槽 / 顯示稱號切換(P4)。' }),
      ]));

      page.appendChild(C.h('div', { class: 'ver', text: 'Questfall v' + save.version + ' · P1' }));
      container.appendChild(page);
    }

    const handler = () => draw();
    evs.on('save:written', handler);
    this._off = () => evs.off('save:written', handler);
    draw();
  },
};
