/**
 * ui/pages/friends — 好友碼 / 加好友 / 邀請 / 好友排行榜(online 模式)。
 */
QF.ui.pages.friends = {
  render(container) {
    const C = QF.ui.components, social = QF.systems.social;

    const ADD_MSG = {
      requested: ['已送出好友邀請', 'success'],
      accepted: ['對方也邀請了你,已成為好友!', 'success'],
      already_friends: ['你們已經是好友', ''],
      already_pending: ['已送出過邀請,等待對方回應', ''],
      self: ['不能加自己為好友', 'error'],
      not_found: ['找不到此好友碼', 'error'],
      blocked: ['無法邀請此玩家', 'error'],
    };

    async function draw() {
      container.innerHTML = '';
      const page = C.h('div', { class: 'page friends' });
      page.appendChild(C.h('div', { class: 'toolbar' }, [C.h('div', { class: 'toolbar-title', text: '好友' })]));
      const loading = C.h('div', { class: 'card sect', text: '載入中…' });
      page.appendChild(loading);
      container.appendChild(page);

      let me, reqs, board;
      try {
        [me, reqs, board] = await Promise.all([social.myProfile(), social.requests(), social.leaderboard()]);
        QF.systems.cloud.markOnline();
      } catch (e) {
        // 網路層失敗:交給共用的連線提示條(頂部常駐),這裡只顯示可重試的簡短訊息,
        // 避免跟頂部提示重複顯示技術性 e.message。邏輯錯誤(非網路問題)才顯示原始訊息。
        if (QF.systems.cloud.isNetErr(e)) {
          QF.systems.cloud.markOffline();
          loading.innerHTML = '';
          loading.appendChild(C.h('p', { class: 'muted small', text: '連線失敗,請檢查網路後重試' }));
          loading.appendChild(C.h('button', { class: 'btn mini-btn', text: '重試', onClick: () => draw() }));
        } else {
          loading.textContent = QF.i18n.t('載入失敗:') + (e.message || e);
        }
        return;
      }
      page.removeChild(loading);

      // 我的好友碼
      const codeIn = C.h('input', { class: 'in', value: (me && me.friend_code) || '—', readonly: 'readonly' });
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '我的好友碼' }),
        C.h('p', { class: 'muted small', text: '把這組碼給朋友,對方輸入送出邀請,你同意後即成為好友。' }),
        C.h('div', { class: 'field' }, [codeIn]),
        C.h('div', { class: 'form-actions left' }, [
          C.h('button', { class: 'btn', text: '複製', onClick: () => Promise.resolve(QF.systems.aiPrompt.copyToClipboard(me.friend_code))
            .then((ok) => C.toast(ok ? '已複製' : '請手動複製', ok ? 'success' : '')) }),
        ]),
      ]));

      // 加好友
      const addIn = C.h('input', { class: 'in', placeholder: '輸入對方好友碼(例:QF-XXXXXX)' });
      const sendReq = async () => {
        const code = addIn.value.trim();
        if (!code) { C.toast('請輸入好友碼', 'error'); return; }
        try {
          const r = await social.addFriend(code);
          const m = ADD_MSG[r] || ['已處理', ''];
          C.toast(m[0], m[1]);
          addIn.value = '';
          if (r === 'accepted') draw();
        } catch (e) { C.toast('送出失敗:' + (e.message || e), 'error'); }
      };
      addIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendReq(); });
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '加好友' }),
        C.h('div', { class: 'field' }, [addIn]),
        C.h('div', { class: 'form-actions left' }, [C.h('button', { class: 'btn primary', text: '送出邀請', onClick: sendReq })]),
      ]));

      // 好友邀請(收到的)
      if (reqs.length) {
        const rows = reqs.map((rq) => C.h('div', { class: 'req-row' }, [
          C.h('div', { class: 'req-info' }, [
            C.h('span', { class: 'req-name', text: rq.display_name, raw: true }),
            C.h('span', { class: 'req-code muted small', text: rq.friend_code }),
          ]),
          C.h('div', { class: 'req-actions' }, [
            C.h('button', { class: 'btn primary sm', text: '接受', onClick: async () => {
              try { await social.respond(rq.other, true); C.toast('已成為好友', 'success'); draw(); }
              catch (e) { C.toast('失敗:' + e.message, 'error'); } } }),
            C.h('button', { class: 'btn ghost sm', text: '拒絕', onClick: async () => {
              try { await social.respond(rq.other, false); C.toast('已拒絕'); draw(); }
              catch (e) { C.toast('失敗:' + e.message, 'error'); } } }),
          ]),
        ]));
        page.appendChild(C.h('div', { class: 'card sect' }, [C.h('h3', { raw: true, text: QF.i18n.fmt('好友邀請 ({n})', { n: reqs.length }) }), C.h('div', { class: 'req-list' }, rows)]));
      }

      // 好友排行榜
      const myId = me && me.owner;
      const lbRows = board.map((p, i) => C.h('div', { class: 'lb-row' + (p.owner === myId ? ' me' : '') }, [
        C.h('span', { class: 'lb-rank', text: '#' + (i + 1) }),
        C.h('span', { class: 'lb-name', text: p.display_name, raw: true }),
        C.h('span', { class: 'lb-lv', text: 'Lv.' + p.level }),
        C.h('span', { class: 'lb-floor muted small', raw: true, text: QF.i18n.fmt('塔 {n}', { n: p.tower_floor || 0 }) }),
      ]));
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: '好友排行榜' }),
        C.h('p', { class: 'muted small', text: board.length <= 1
          ? '目前只有你自己。加好友後,你和好友的排名會一起顯示。'
          : '依等級排序,只顯示你與好友。' }),
        C.h('div', { class: 'lb-list' }, lbRows),
      ]));
    }

    draw();
  },
};
