/**
 * ui/pages/auth — 登入 / 註冊登入牆(online 模式)。
 * render(container, { onSuccess }):登入或註冊成功(取得 session)後呼叫 onSuccess(session)。
 */
QF.ui.pages.auth = {
  render(container, params) {
    const C = QF.ui.components, cloud = QF.systems.cloud;
    const onSuccess = (params && params.onSuccess) || function () {};
    let mode = (params && params.mode) || 'login'; // 'login' | 'signup' | 'recover'
    let busy = false;

    function friendlyError(err) {
      const m = (err && err.message) || String(err);
      if (/Invalid login credentials/i.test(m)) return '帳號或密碼錯誤';
      if (/Email not confirmed/i.test(m)) return '此信箱尚未驗證,請至信箱點擊驗證信';
      if (/User already registered/i.test(m)) return '此信箱已註冊,請直接登入';
      if (/Password should be at least/i.test(m)) return '密碼至少需 6 碼';
      if (/rate limit|too many/i.test(m)) return '嘗試過於頻繁,請稍候再試';
      return m;
    }

    /** 重設密碼:信件連結已建立 session,這裡只需設定新密碼 */
    function drawRecover() {
      container.innerHTML = '';
      const pw1 = C.h('input', { class: 'in', type: 'password', placeholder: '新密碼(至少 6 碼)', autocomplete: 'new-password' });
      const pw2 = C.h('input', { class: 'in', type: 'password', placeholder: '再次輸入新密碼', autocomplete: 'new-password' });
      const btn = C.h('button', { class: 'btn primary block', text: '設定新密碼' });

      async function submit() {
        if (busy) return;
        if (pw1.value.length < 6) { C.toast('密碼至少需 6 碼', 'error'); return; }
        if (pw1.value !== pw2.value) { C.toast('兩次輸入的密碼不一致', 'error'); return; }
        busy = true; btn.disabled = true; btn.textContent = QF.i18n.t('設定中…');
        try {
          await cloud.updatePassword(pw1.value);
          cloud.clearUrlHash();
          C.toast('密碼已更新', 'success');
          const s = await cloud.getSession();
          if (s) onSuccess(s);
          else { mode = 'login'; busy = false; draw(); }
        } catch (err) {
          C.toast(friendlyError(err), 'error');
          busy = false; btn.disabled = false; btn.textContent = QF.i18n.t('設定新密碼');
        }
      }
      btn.addEventListener('click', submit);
      pw2.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

      container.appendChild(C.h('div', { class: 'page auth-gate' }, [
        C.h('div', { class: 'auth-card' }, [
          C.h('div', { class: 'auth-brand' }, [
            C.h('span', { class: 'auth-brand-icon', text: '🗡️' }),
            C.h('span', { class: 'auth-brand-name', text: 'Questfall' }),
          ]),
          C.h('p', { class: 'auth-sub', text: '設定新密碼以繼續你的冒險' }),
          C.h('div', { class: 'field' }, [C.h('label', { text: '新密碼' }), pw1]),
          C.h('div', { class: 'field' }, [C.h('label', { text: '確認新密碼' }), pw2]),
          btn,
          C.h('div', { class: 'auth-links' }, [
            C.h('button', { class: 'link-btn muted', text: '取消,改用密碼登入',
              onClick: () => { cloud.clearUrlHash(); mode = 'login'; busy = false; draw(); } }),
          ]),
        ]),
      ]));
      pw1.focus();
    }

    function draw() {
      if (mode === 'recover') return drawRecover();
      container.innerHTML = '';
      const emailIn = C.h('input', { class: 'in', type: 'email', placeholder: '電子郵件', autocomplete: 'email' });
      const pwIn = C.h('input', { class: 'in', type: 'password', placeholder: '密碼(至少 6 碼)', autocomplete: mode === 'login' ? 'current-password' : 'new-password' });

      const submitBtn = C.h('button', { class: 'btn primary block', text: mode === 'login' ? '登入' : '註冊並開始' });

      /* 註冊才需要同意隱私聲明(登入代表先前已同意過)。
       * 勾選狀態刻意不跨重繪保留 —— 切到登入再切回註冊時要重新確認一次。 */
      let agreed = false;
      let agreeRow = null;
      if (mode === 'signup') {
        const box = C.h('span', { class: 'chk-box' });
        agreeRow = C.h('div', { class: 'chk-row agree-row' }, [
          box,
          C.h('span', { text: '我已閱讀並同意' }),
          // 連結另外掛 click 並停止冒泡,否則會連帶切換勾選狀態
          C.h('button', { class: 'link-btn', text: '隱私與使用須知',
            onClick: (e) => { e.stopPropagation(); QF.ui.legal.open(); } }),
        ]);
        agreeRow.addEventListener('click', () => { agreed = !agreed; box.classList.toggle('on', agreed); });
      }

      async function submit() {
        if (busy) return;
        const email = emailIn.value.trim(), pw = pwIn.value;
        if (!email || !pw) { C.toast('請輸入信箱與密碼', 'error'); return; }
        if (mode === 'signup' && !agreed) { C.toast('請先閱讀並同意隱私與使用須知', 'error'); return; }
        busy = true; submitBtn.disabled = true; submitBtn.textContent = QF.i18n.t('處理中…');
        try {
          if (mode === 'login') {
            const data = await cloud.signIn(email, pw);
            onSuccess(data.session);
          } else {
            const data = await cloud.signUp(email, pw);
            if (data.session) {
              onSuccess(data.session); // email 驗證已關 → 直接進遊戲
            } else {
              C.toast('註冊成功!請至信箱點驗證信後再登入', 'success');
              mode = 'login'; draw();
            }
          }
        } catch (err) {
          C.toast(friendlyError(err), 'error');
          busy = false; submitBtn.disabled = false;
          submitBtn.textContent = QF.i18n.t(mode === 'login' ? '登入' : '註冊並開始');
        }
      }

      submitBtn.addEventListener('click', submit);
      pwIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });

      const toggle = C.h('button', {
        class: 'link-btn', text: mode === 'login' ? '還沒有帳號?註冊' : '已有帳號?登入',
        onClick: () => { mode = mode === 'login' ? 'signup' : 'login'; busy = false; draw(); },
      });

      const forgot = C.h('button', {
        class: 'link-btn muted', text: '忘記密碼',
        onClick: async () => {
          const email = emailIn.value.trim();
          if (!email) { C.toast('請先在上方輸入信箱', 'error'); return; }
          try { await cloud.resetPassword(email); C.toast('已寄出重設密碼信,請收信', 'success'); }
          catch (err) { C.toast(friendlyError(err), 'error'); }
        },
      });

      container.appendChild(C.h('div', { class: 'page auth-gate' }, [
        C.h('div', { class: 'auth-card' }, [
          C.h('div', { class: 'auth-brand' }, [
            C.h('span', { class: 'auth-brand-icon', text: '🗡️' }),
            C.h('span', { class: 'auth-brand-name', text: 'Questfall' }),
          ]),
          C.h('p', { class: 'auth-sub', text: mode === 'login' ? '登入以同步你的冒險進度' : '建立帳號,跨裝置同步進度與排行榜' }),
          C.h('div', { class: 'field' }, [C.h('label', { text: '電子郵件' }), emailIn]),
          C.h('div', { class: 'field' }, [C.h('label', { text: '密碼' }), pwIn]),
          agreeRow,
          submitBtn,
          C.h('div', { class: 'auth-links' }, [toggle, mode === 'login' ? forgot : null]),
        ]),
      ]));
    }

    draw();
  },
};
