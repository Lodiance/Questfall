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

      // 帳號(僅 online 模式)
      if (QF.systems.cloud && QF.systems.cloud.isOnline()) {
        const emailKv = C.h('span', { text: '載入中…' });
        QF.systems.cloud.getSession().then((s) => { emailKv.textContent = (s && s.user && s.user.email) || QF.i18n.t('未登入'); });
        page.appendChild(C.h('div', { class: 'card sect' }, [
          C.h('h3', { text: '帳號' }),
          C.h('div', { class: 'kv' }, [C.h('span', { text: '登入信箱' }), emailKv]),
          C.h('p', { class: 'muted small', text: '進度已雲端同步;換裝置登入同一帳號即可接續。' }),
          C.h('div', { class: 'form-actions left' }, [
            C.h('button', { class: 'btn', text: '登出', onClick: () => C.confirmModal('確定登出?雲端進度已保存,再次登入即可繼續。', async () => {
              try { await QF.systems.cloud.signOut(); } catch (e) { /* ignore */ }
              try { QF.systems.cloudsync.clearLocalSave(); } catch (e) { /* ignore */ }
              location.reload();
            }, { okText: '登出' }) }),
          ]),
        ]));
      }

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

      // 新手指南
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '新手指南' }),
        C.h('p', { class: 'muted small', text: '三分鐘上手、難度怎麼選、各系統簡介。隨時可以再看一次。' }),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn', text: '📖 開啟指南', onClick: () => QF.ui.router.goto('guide') }),
        ]),
      ]));

      // 語言
      const langSel = C.h('select', { class: 'sel', onChange: (e) => {
        QF.i18n.set(e.target.value);
        QF.ui.router.renderNav(); draw();
      } }, QF.i18n.available().map((l) => C.h('option', {
        value: l.code, text: l.名稱, raw: true, selected: QF.i18n.get() === l.code ? 'selected' : null,
      })));
      langSel.value = QF.i18n.get();
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '語言 / Language' }),
        C.h('div', { class: 'field' }, [langSel]),
        C.h('p', { class: 'muted small', text: '介面與遊戲內容的顯示語言;不影響存檔內容。' }),
      ]));

      // 安裝到主畫面(僅線上版;已安裝則不顯示)
      if (QF.systems.cloud && QF.systems.cloud.isOnline() && !C.isStandalone()) {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
          || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const card = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '安裝到主畫面' })]);
        if (C.canInstall()) {
          card.appendChild(C.h('p', { class: 'muted small', text: '安裝後以獨立視窗開啟,沒有網址列,並可離線遊玩。' }));
          card.appendChild(C.h('div', { class: 'form-actions left' }, [
            C.h('button', { class: 'btn primary', text: '⬇ 安裝', onClick: async () => {
              const r = await C.promptInstall();
              if (r === 'accepted') C.toast('已安裝到主畫面', 'success');
              else if (r === 'unavailable') C.toast('此瀏覽器目前無法安裝', 'error');
            } }),
          ]));
        } else if (isIOS) {
          card.appendChild(C.h('p', { class: 'muted small', text: '在 Safari 點下方的「分享」→「加入主畫面」,即可全螢幕遊玩(沒有網址列)。' }));
        } else {
          card.appendChild(C.h('p', { class: 'muted small', text: '用 Chrome 開啟本站即可安裝;若沒看到安裝按鈕,請從瀏覽器選單選「安裝應用程式」。' }));
        }
        page.appendChild(card);
      }

      // 遊戲 — 重要操作二次確認全域開關(預設開;關閉時需再確認)
      const confirmOn = save.settings.confirmActions !== false;
      const sw = C.h('div', { class: 'toggle-sw' + (confirmOn ? ' on' : ''), role: 'switch', 'aria-checked': confirmOn ? 'true' : 'false',
        onClick: () => {
          const cur = S.save.settings.confirmActions !== false;
          if (cur) {
            C.confirmModal('關閉「重要操作二次確認」?關閉後強化 / 突破 / 合成等消耗操作將直接執行(轉職、拆解等破壞性操作仍會確認)。',
              () => { S.save.settings.confirmActions = false; S.persist(); draw(); }, { danger: true, okText: '關閉確認' });
          } else { S.save.settings.confirmActions = true; S.persist(); draw(); }
        } }, [C.h('i')]);
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '遊戲' }),
        C.h('div', { class: 'set-row' }, [
          C.h('div', { class: 'set-txt' }, [
            C.h('div', { text: '重要操作二次確認' }),
            C.h('div', { class: 'muted small', text: '關閉後,強化 / 突破 / 合成等消耗操作不再跳確認;轉職、拆解等破壞性操作仍會確認。' }),
          ]),
          sw,
        ]),
      ]));

      // 存檔
      const fileIn = C.h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' },
        onChange: (e) => {
          const file = e.target.files[0]; if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const apply = () => {
              try { S.importSave(String(reader.result)); C.toast('存檔已匯入', 'success'); QF.systems.tasks.dailyCheck(); QF.ui.router.renderNav(); draw(); }
              catch (err) { C.toast('匯入失敗:' + err.message, 'error'); }
            };
            // online 模式:匯入會經 save:written 自動推上雲端 → 先確認以免蓋掉雲端進度
            if (QF.systems.cloud && QF.systems.cloud.isOnline()) {
              C.confirmModal('匯入會以此檔覆蓋目前(含雲端)進度,確定?建議先「匯出存檔」備份。', apply, { okText: '匯入並覆蓋' });
            } else { apply(); }
          };
          reader.readAsText(file);
          e.target.value = '';
        } });
      const online = QF.systems.cloud && QF.systems.cloud.isOnline();
      // 下載「含目前進度」的離線單檔 HTML:抓同源 offline 版 → 注入存檔 → 下載
      async function downloadOffline() {
        try {
          const res = await fetch('questfall-offline.html', { cache: 'no-store' });
          if (!res.ok) throw new Error('找不到離線版檔案');
          let html = await res.text();
          if (html.indexOf('<!--QF_SEED_SLOT-->') === -1) throw new Error('離線版缺少注入點');
          const seed = JSON.stringify(S.save).replace(/</g, '\\u003c'); // 轉義 < 以免 seed 內容提前結束 script 標籤
          html = html.replace('<!--QF_SEED_SLOT-->', '<script>window.__QF_SEED__=' + seed + ';<\/script>');
          const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
          const a = C.h('a', { href: url, download: 'questfall_' + (S.char().名稱 || 'save') + '_' + QF.core.utils.todayStr() + '.html' });
          document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
          C.toast('已下載離線版(含目前進度)', 'success');
        } catch (e) { C.toast('下載失敗:' + e.message, 'error'); }
      }
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '存檔' }),
        C.h('p', { class: 'muted small', text: online
          ? '進度已雲端同步。可匯出 JSON 備份,或下載「含目前進度」的離線 HTML 單檔,離線也能玩;之後再用「匯入存檔」把離線進度帶回雲端。'
          : '存檔自動保存於瀏覽器 localStorage(含單層備援)。可匯出 JSON 備份或轉移裝置。' }),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn', text: '⬇ 匯出存檔', onClick: () => S.exportSave() }),
          C.h('button', { class: 'btn', text: '⬆ 匯入存檔', onClick: () => fileIn.click() }),
          online ? C.h('button', { class: 'btn', text: '💾 下載離線版', onClick: downloadOffline }) : null,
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
            cmp.insertBefore(C.h('div', { class: 'cmp-row head' }, [C.h('span', { class: 'cmp-me', text: c.名稱, raw: true }), C.h('span', { class: 'cmp-l', text: 'vs' }), C.h('span', { class: 'cmp-you', text: f.名稱, raw: true })]), cmp.firstChild);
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
