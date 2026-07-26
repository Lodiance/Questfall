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

      // 戰績碼(§13.3)
      const myCode = QF.systems.battlecode.exportCode();
      const codeIn = C.h('input', { class: 'in', value: myCode, readonly: 'readonly' });
      const friendIn = C.h('input', { class: 'in', placeholder: '貼上好友戰績碼' });
      const cmp = C.h('div', { class: 'compare' });
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '戰績碼' }),
        C.h('p', { class: 'muted small', text: '匯出你的戰績碼給朋友,或貼上好友的碼並列比較(純同樂,不防篡改)。' }),
        C.h('div', { class: 'field' }, [C.h('label', { text: '我的戰績碼' }), codeIn]),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn', text: '複製', onClick: () => { Promise.resolve(QF.systems.aiPrompt.copyToClipboard(myCode)).then((ok) => C.toast(ok ? '已複製' : '請手動複製', ok ? 'success' : '')); } }),
        ]),
        C.h('div', { class: 'field' }, [C.h('label', { text: '好友戰績碼' }), friendIn]),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn primary', text: '比較', onClick: () => {
            const f = QF.systems.battlecode.parseCode(friendIn.value);
            cmp.innerHTML = '';
            if (!f) { C.toast('戰績碼無效', 'error'); return; }
            const me = { 名稱: c.名稱, level: c.level, 稱號: QF.systems.progression.currentTitle(), towerFloor: c.tower.floor || 0, bossesKilled: c.stats.bossesKilled, tasksCompleted: c.stats.tasksCompleted };
            [['稱號', '稱號'], ['level', '等級'], ['towerFloor', '塔層'], ['bossesKilled', '擊破 Boss'], ['tasksCompleted', '完成任務']].forEach(([k, label]) => {
              cmp.appendChild(C.h('div', { class: 'cmp-row' }, [
                C.h('span', { class: 'cmp-me', text: String(me[k]) }),
                C.h('span', { class: 'cmp-l', text: label }),
                C.h('span', { class: 'cmp-you', text: String(f[k]) }),
              ]));
            });
            cmp.insertBefore(C.h('div', { class: 'cmp-row head' }, [C.h('span', { class: 'cmp-me', text: c.名稱 }), C.h('span', { class: 'cmp-l', text: 'vs' }), C.h('span', { class: 'cmp-you', text: f.名稱 })]), cmp.firstChild);
          } }),
        ]),
        cmp,
      ]));

      // 獎池 JSON 匯入(§9.5)
      const poolTa = C.h('textarea', { class: 'import-ta', rows: '6',
        placeholder: '貼上獎池 JSON,格式:{ "c1": [ { "id":"wp_x", "名稱":"…", "類型":"武器", "子類型":"單手劍", "稀有度":"稀有", "所屬大陸":"c1", "圖示":"🗡️", "基礎ATK":20 } ] }' });
      const importedCount = (save.importedPools || []).reduce((n, m) => n + Object.keys(m).reduce((a, k) => a + (Array.isArray(m[k]) ? m[k].length : 0), 0), 0);
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '獎池 JSON 匯入' }),
        C.h('p', { class: 'muted small', text: '合併自訂武器/寵物/圖紙/材料至抽卡池(同 id 覆蓋);存檔保留、開機自動重載。已匯入 ' + importedCount + ' 筆。' }),
        C.h('div', { class: 'field' }, [poolTa]),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn primary', text: '匯入獎池', onClick: () => {
            const r = QF.systems.gacha.importPools(poolTa.value);
            if (!r.ok) { C.toast(r.msg, 'error'); return; }
            poolTa.value = '';
            C.toast(`已匯入(新增 ${r.added} · 覆蓋 ${r.updated})`, 'success');
            draw();
          } }),
        ]),
      ]));

      // 後續階段
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '即將開放' }),
        C.h('p', { class: 'muted small', text: '多角色槽 / 顯示稱號切換(P4)。' }),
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
