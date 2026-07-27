/**
 * 發布任務 AI(§12、§14):表單 → 產生提示詞並複製 → 玩家貼到自己的 Claude 對話 →
 * 回傳簡易文字格式 → 到「匯入」頁貼回建立。
 */
QF.ui.pages.publish = {
  render(container) {
    const C = QF.ui.components, A = QF.systems.aiPrompt;
    const page = C.h('div', { class: 'page publish' });
    page.appendChild(C.h('div', { class: 'toolbar' }, [
      C.h('div', { class: 'toolbar-title', text: '發布任務(AI 拆解)' }),
      C.h('div', { class: 'toolbar-actions' }, [C.h('button', { class: 'btn', text: '← 任務管理', onClick: () => QF.ui.router.goto('tasks') })]),
    ]));

    page.appendChild(C.h('div', { class: 'muted small', style: { marginBottom: '12px' }, text: '填寫任務 → 產生提示詞並複製 → 貼到你自己的 Claude 對話 → 把回傳貼回「匯入」頁。不呼叫任何 API。' }));

    const nameIn = C.h('input', { class: 'in', placeholder: '任務名稱(必填)' });
    const descIn = C.h('textarea', { class: 'import-ta', rows: '2', placeholder: '描述(選填)' });
    const timeIn = C.h('input', { class: 'in', placeholder: '預估總耗時(如 3 小時 / 兩週)' });
    const dateIn = C.h('input', { class: 'in', type: 'date' });
    const tagIn = C.h('input', { class: 'in', placeholder: '標籤(空白分隔)' });
    const splitIn = C.h('input', { type: 'checkbox' });

    page.appendChild(C.h('div', { class: 'form' }, [
      C.h('div', { class: 'field' }, [C.h('label', { text: '名稱' }), nameIn]),
      C.h('div', { class: 'field' }, [C.h('label', { text: '描述' }), descIn]),
      C.h('div', { class: 'field-row' }, [
        C.h('div', { class: 'field' }, [C.h('label', { text: '預估耗時' }), timeIn]),
        C.h('div', { class: 'field' }, [C.h('label', { text: '截止日' }), dateIn]),
      ]),
      C.h('div', { class: 'field' }, [C.h('label', { text: '標籤' }), tagIn]),
      C.h('label', { class: 'check-row' }, [splitIn, C.h('span', { text: ' 希望拆解成子任務' })]),
    ]));

    const out = C.h('textarea', { class: 'import-ta', rows: '10', readonly: 'readonly', style: { display: 'none' } });
    page.appendChild(C.h('div', { class: 'form-actions left' }, [
      C.h('button', { class: 'btn primary', text: '產生提示詞並複製', onClick: () => {
        if (!nameIn.value.trim()) { C.toast('請輸入任務名稱', 'error'); return; }
        const prompt = A.generate({
          名稱: nameIn.value.trim(), 描述: descIn.value.trim(), 耗時: timeIn.value.trim(),
          截止日: dateIn.value, 拆解: splitIn.checked,
          標籤: tagIn.value.split(/\s+/).map((x) => x.replace(/^#/, '')).filter(Boolean),
        });
        out.value = prompt; out.style.display = '';
        Promise.resolve(A.copyToClipboard(prompt)).then((ok) => C.toast(ok ? '提示詞已複製' : '已產生(請手動複製)', ok ? 'success' : ''));
      } }),
      C.h('button', { class: 'btn', text: '前往匯入', onClick: () => QF.ui.router.goto('import') }),
    ]));
    page.appendChild(out);

    container.appendChild(page);
  },
};
