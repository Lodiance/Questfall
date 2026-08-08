/**
 * 設定(§13、§14):角色名稱、存檔匯出/匯入、重置。
 * P3:戰績碼 / 獎池匯入;P4:多角色槽 / 顯示稱號切換。
 */
QF.ui.pages.settings = {
  render(container) {
    const P_ = QF.systems.progression;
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

        // 意見回饋(僅 online 模式:需要登入信箱才帶得出去)
        page.appendChild(C.h('div', { class: 'card sect' }, [
          C.h('h3', { text: '意見回饋' }),
          C.h('p', { class: 'muted small', text: 'Bug 回報、功能建議或其他想法,直接告訴我們。' }),
          C.h('div', { class: 'form-actions left' }, [
            C.h('button', { class: 'btn', text: '寫意見回饋', onClick: () => C.feedbackModal() }),
          ]),
        ]));

        page.appendChild(displaySection(c)); // §21.4 展示設定(好友列表看得到的稱號 + 徽章)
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

      // 分享遊戲(§14):把遊戲連結給其他玩家,一鍵複製轉傳
      const shareIn = C.h('input', { class: 'in', value: QF.data.CONFIG.shareUrl, readonly: 'readonly' });
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '分享遊戲' }),
        C.h('p', { class: 'muted small', text: '把連結複製給朋友,對方打開就能直接玩。' }),
        C.h('div', { class: 'field' }, [shareIn]),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn', text: '複製連結', onClick: () => { Promise.resolve(QF.systems.aiPrompt.copyToClipboard(QF.data.CONFIG.shareUrl)).then((ok) => C.toast(ok ? '已複製' : '請手動複製', ok ? 'success' : '')); } }),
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

      // 隱私與使用須知(註冊時同意過,之後仍要能隨時翻閱)
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '隱私與使用須知' }),
        C.h('p', { class: 'muted small', text: '本遊戲收集了哪些資料、用途、以及如何刪除帳號。' }),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn', text: '🔒 查看聲明', onClick: () => QF.ui.legal.open() }),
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
      /* §4.2.1 母任務自動結算 —— 這是「新建母任務時的預設值」,不是全域強制:
       * 每個任務仍可在任務表單各自勾選,既有任務一律不受影響。 */
      const autoOn = save.settings.parentAutoSettle === true;
      const autoSw = C.h('div', { class: 'toggle-sw' + (autoOn ? ' on' : ''), role: 'switch', 'aria-checked': autoOn ? 'true' : 'false',
        onClick: () => {
          S.save.settings.parentAutoSettle = !(S.save.settings.parentAutoSettle === true);
          S.persist(); draw();
        } }, [C.h('i')]);
      /* §9.5 v1.3.5:重複武器/防具改為一律保留,「自動分解」是選配、預設關閉——
       * 玩家想保留不同強化程度的重複裝備是常見需求,不該替他做這個決定。開啟時二次確認,
       * 明列會被自動處理的稀有度,避免玩家事後才發現東西被默默分解掉。 */
      const RARITY_ORDER = ['普通', '稀有', '史詩', '傳說', '禁忌'];
      const adCfg = save.settings.autoDismantleDupe || { enabled: false, maxRarity: '稀有' };
      const adOn = adCfg.enabled === true;
      const affectedRarities = () => RARITY_ORDER.slice(0, RARITY_ORDER.indexOf(adCfg.maxRarity || '稀有') + 1);
      const adSw = C.h('div', { class: 'toggle-sw' + (adOn ? ' on' : ''), role: 'switch', 'aria-checked': adOn ? 'true' : 'false',
        onClick: () => {
          const cur = save.settings.autoDismantleDupe || (save.settings.autoDismantleDupe = { enabled: false, maxRarity: '稀有' });
          if (!cur.enabled) {
            const listTxt = affectedRarities().map((r) => QF.i18n.t(r)).join(QF.i18n.get() === QF.i18n.DEFAULT ? '、' : ', ');
            C.confirmModal(QF.i18n.fmt('開啟後,抽到「{list}」稀有度的重複武器/防具會自動分解為材料與突破石,不再詢問。已擁有的重複品不受影響,僅套用於之後抽到的。',
              { list: listTxt }),
              () => { cur.enabled = true; S.persist(); draw(); }, { okText: '開啟自動分解' });
          } else { cur.enabled = false; S.persist(); draw(); }
        } }, [C.h('i')]);
      const adSel = C.h('select', { class: 'sel', disabled: adOn ? null : 'disabled' },
        RARITY_ORDER.map((r) => C.h('option', { value: r, text: r, selected: (adCfg.maxRarity || '稀有') === r ? 'selected' : null })));
      adSel.value = adCfg.maxRarity || '稀有';
      adSel.addEventListener('change', () => {
        const cur = save.settings.autoDismantleDupe || (save.settings.autoDismantleDupe = { enabled: false, maxRarity: '稀有' });
        cur.maxRarity = adSel.value; S.persist(); draw();
      });
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '遊戲' }),
        C.h('div', { class: 'set-row' }, [
          C.h('div', { class: 'set-txt' }, [
            C.h('div', { text: '重要操作二次確認' }),
            C.h('div', { class: 'muted small', text: '關閉後,強化 / 突破 / 合成等消耗操作不再跳確認;轉職、拆解等破壞性操作仍會確認。' }),
          ]),
          sw,
        ]),
        C.h('div', { class: 'set-row' }, [
          C.h('div', { class: 'set-txt' }, [
            C.h('div', { text: '大目標自動結算' }),
            C.h('div', { class: 'muted small', text: autoOn
              ? '子任務全部完成時,母任務自動結算並發獎。這是新建任務的預設值,每個任務仍可各自調整。'
              : '子任務全部完成時不自動結算,改為出現「🏁 完成大目標」按鈕,由你決定要結算、還是繼續加子任務。這是新建任務的預設值,每個任務仍可各自調整。' }),
          ]),
          autoSw,
        ]),
        C.h('div', { class: 'set-row' }, [
          C.h('div', { class: 'set-txt' }, [
            C.h('div', { text: '重複裝備自動分解' }),
            C.h('div', { class: 'muted small', text: '預設關閉:抽到重複武器/防具一律保留在背包(可能是不同強化程度)。開啟後,指定稀有度以下的重複會自動分解為材料,不再詢問。' }),
          ]),
          adSw,
        ]),
        adOn ? C.h('div', { class: 'set-row' }, [
          C.h('div', { class: 'set-txt' }, [C.h('div', { class: 'muted small', text: '自動分解上限稀有度(含以下)' })]),
          adSel,
        ]) : null,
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

      // 獎池 JSON 匯入(§9.5)已於多人連線版停用 —— 詳見 systems/gacha.importPools

      // 後續階段
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '即將開放' }),
        C.h('p', { class: 'muted small', text: '多角色槽 / 顯示稱號切換(P4)。' }),
      ]));

      page.appendChild(C.h('div', { class: 'ver', text: 'Questfall v' + save.version }));
      container.appendChild(page);
    }

    const handler = () => draw();
    evs.on('save:written', handler);
    this._off = () => evs.off('save:written', handler);

    /** §21.4 展示設定：只能從「已擁有」的稱號/徽章中挑選。
     *  沒有自由文字輸入 → 不可能出現騂話、仇恨言論或冒充官方，零內容審核風險。 */
    function displaySection(c) {
      const save = S.save;
      const st = save.settings;
      const MAX = QF.data.CONFIG.displayBadgeMax;

      // 可選稱號：公會階級 + 已獲得的征服/成就稱號
      const opts = [{ id: 'guild', text: QF.i18n.t('公會階級') + '（' + QF.i18n.t(P_.currentTitle()) + '）' }];
      (save.codex.titles || []).forEach((id) => {
        const t = QF.systems.social.titleText(id);
        if (t) opts.push({ id, text: t });
      });
      const sel = C.h('select', { class: 'in' }, opts.map((o) =>
        C.h('option', { value: o.id, text: o.text, raw: true })));
      sel.value = st.displayTitle || 'guild';
      sel.addEventListener('change', () => { st.displayTitle = sel.value; S.persist(); C.toast('已更新顯示稱號', 'success'); });

      // 可選徽章：已擁有的全部，最多選 MAX 枚
      const owned = QF.systems.social.ownedBadges();
      const picked = (st.displayBadges || []).filter((id) => owned.some((b) => b.id === id));
      const row = C.h('div', { class: 'chip-row' });
      function redraw() {
        row.innerHTML = '';
        if (!owned.length) { row.appendChild(C.h('span', { class: 'muted small', text: '尚未取得任何徽章。完成成就、冒險者挑戰或送出回饋都能取得。' })); return; }
        owned.forEach((b) => {
          const on = picked.includes(b.id);
          row.appendChild(C.h('button', {
            class: 'tab mini' + (on ? ' on' : ''), title: b.說明,
            text: b.圖示 + ' ' + b.名稱,
            onClick: () => {
              const i = picked.indexOf(b.id);
              if (i >= 0) picked.splice(i, 1);
              else if (picked.length >= MAX) { C.toast(QF.i18n.fmt('最多展示 {n} 枚', { n: MAX }), 'error'); return; }
              else picked.push(b.id);
              st.displayBadges = picked.slice();
              S.persist(); redraw();
            },
          }));
        });
      }
      redraw();

      return C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '展示設定' }),
        C.h('p', { class: 'muted small', text: '選你想讓好友看到的稱號與徽章（徽章最多 3 枚）。' }),
        C.h('div', { class: 'field' }, [C.h('label', { text: '顯示稱號' }), sel]),
        C.h('div', { class: 'field' }, [C.h('label', { text: QF.i18n.fmt('展示徽章（{a}/{b}）', { a: picked.length, b: MAX }) }), row]),
      ]);
    }

    draw();
  },
};
