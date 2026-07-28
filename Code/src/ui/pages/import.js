/**
 * 匯入(§5、§14):貼上框(自動偵測 CSV/簡易文字)→ 預覽確認畫面
 * (逐筆列出解析結果、錯誤行標紅附原因)→ 確認後寫入。
 */
QF.ui.pages.import = {
  render(container) {
    const C = QF.ui.components, I = QF.systems.importer;

    const page = C.h('div', { class: 'page import' });
    page.appendChild(C.h('div', { class: 'toolbar' }, [
      C.h('div', { class: 'toolbar-title', text: '匯入任務' }),
      C.h('div', { class: 'toolbar-actions' }, [C.h('button', { class: 'btn', text: '← 任務管理', onClick: () => QF.ui.router.goto('tasks') })]),
    ]));

    const help = C.h('details', { class: 'help' }, [
      C.h('summary', { text: '格式說明(CSV / 簡易文字,自動偵測)' }),
      C.h('pre', {
        class: 'help-pre', text:
`難度(六階):青銅 < 白銀 < 黃金 < 鑽石 < 史詩 < 神話

CSV(首行表頭):
名稱,類型,難度,截止日,標籤,母任務,備註
背50個NLP單字,每日,黃金,2026-08-01,學習,,
撰寫第三章大綱,一次性,黃金,2026-08-05,研究,完成論文第三章,
整理實驗紀錄,週期,白銀,,研究,,every:3

簡易文字(一行一任務):
[黃金][每日] 背50個NLP單字 @2026-08-01 #學習
[史詩][里程碑] 完成論文第三章 @2026-09-15 #研究
[黃金] 撰寫第三章大綱 @2026-08-05 #研究 >完成論文第三章
[白銀][週期:3] 整理實驗紀錄 #研究
[黃金] 分析資料 #研究 >完成論文第三章 // 這串在 // 之後會存成任務描述

順序不限:子任務可寫在母任務前面,系統會自動先建母任務。
同名任務會在預覽標「已存在」,可勾選略過。`,
      }),
    ]);
    page.appendChild(help);

    const ta = C.h('textarea', { class: 'import-ta', rows: '8', placeholder: '貼上 CSV 或簡易文字…' });
    page.appendChild(ta);

    const btnRow = C.h('div', { class: 'form-actions left' }, [
      C.h('button', { class: 'btn primary', text: '預覽', onClick: () => doPreview() }),
      C.h('button', { class: 'btn ghost', text: '清空', onClick: () => { ta.value = ''; previewBox.innerHTML = ''; } }),
    ]);
    page.appendChild(btnRow);

    const previewBox = C.h('div', { class: 'preview' });
    page.appendChild(previewBox);
    container.appendChild(page);

    function doPreview() {
      previewBox.innerHTML = '';
      const text = ta.value.trim();
      if (!text) { C.toast('請先貼上內容'); return; }
      const { format, rows } = I.preview(text);
      const okRows = rows.filter((r) => r.ok);
      const exactCount = okRows.filter((r) => r.dupType === 'exact').length;
      const nameCount = okRows.filter((r) => r.dupType === 'name').length;
      const buildable = okRows.length - exactCount; // 完全重複不建
      const headNote = [`可匯入 ${buildable} 筆 / 共 ${rows.length} 筆`];
      if (exactCount) headNote.push(`${exactCount} 筆完全重複已排除`);
      if (nameCount) headNote.push(`${nameCount} 筆同名`);
      previewBox.appendChild(C.h('div', { class: 'preview-head' }, [
        C.h('span', { text: `偵測格式:${format === 'csv' ? 'CSV' : '簡易文字'}` }),
        C.h('span', { class: 'muted', text: headNote.join(' · ') }),
      ]));

      rows.forEach((r) => {
        if (r.ok) {
          const t = r.task;
          const meta = [t.類型, t.難度];
          if (t.截止日) meta.push('@' + t.截止日);
          if (t.母任務名) meta.push('▸ ' + t.母任務名);
          if ((t.標籤 || []).length) meta.push(t.標籤.map((x) => '#' + x).join(' '));
          if (t.描述) meta.push('📝 ' + t.描述);
          if (r.dupType === 'exact') meta.push('⛔ 完全重複,不會建立');
          else if (r.dupType === 'name') meta.push('⚠ 同名任務已存在');
          previewBox.appendChild(C.h('div', { class: 'prow ok' + (r.dupType === 'exact' ? ' dup-exact' : (r.dupType === 'name' ? ' dup' : '')) }, [
            C.h('span', { class: 'prow-name', text: t.名稱 }),
            C.h('span', { class: 'prow-meta', text: meta.join(' · ') }),
          ]));
        } else {
          previewBox.appendChild(C.h('div', { class: 'prow err' }, [
            C.h('span', { class: 'prow-name', text: r.raw }),
            C.h('span', { class: 'prow-meta', text: '⚠ ' + r.error }),
          ]));
        }
      });

      if (buildable > 0) {
        const skipChk = C.h('input', { type: 'checkbox' });
        const actions = [];
        if (nameCount) {
          actions.push(C.h('label', { class: 'check-row' }, [skipChk, C.h('span', { text: ` 略過同名的 ${nameCount} 筆(完全重複的 ${exactCount} 筆一律不建)` })]));
        }
        const confirmBtn = C.h('button', {
          class: 'btn primary', text: `確認匯入 ${buildable} 筆`,
          onClick: () => {
            const skip = skipChk.checked;
            const created = I.commit(rows, { skipExisting: skip });
            C.toast(`已匯入 ${created.length} 筆任務`, 'success');
            ta.value = ''; previewBox.innerHTML = '';
            QF.ui.router.goto('tasks');
          },
        });
        skipChk.addEventListener('change', () => { confirmBtn.textContent = QF.i18n.t('確認匯入') + ` ${buildable - (skipChk.checked ? nameCount : 0)} ` + QF.i18n.t('筆'); });
        actions.push(C.h('div', { class: 'form-actions' }, [confirmBtn]));
        previewBox.appendChild(C.h('div', {}, actions));
      }
    }
  },
};
