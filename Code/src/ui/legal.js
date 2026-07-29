/**
 * ui/legal — 隱私與使用須知(浮窗)
 *
 * 有註冊系統就會碰到個資,故在註冊前把「收了什麼、拿來做什麼、存在哪、怎麼刪」講清楚。
 * 內容刻意維持白話,對象是親友測試者而非法務。
 *
 * 文字一律走 components.h() 的 i18n 出口(key 即繁體原文),
 * 因此簡體/英文只要在 i18n_*.js 補字典即可,這裡不需要分語系分支。
 */
QF.ui.legal = (() => {
  const CONTACT = 'mouse789tw@gmail.com';

  /** [小標, 內文] —— 順序即顯示順序 */
  const SECTIONS = [
    ['我們收集什麼', '註冊時提供的 Email 與密碼(密碼由後端服務 Supabase 加密處理,開發者無法看到明文)、你設定的暱稱與好友碼,以及你的遊戲進度(任務、裝備等遊戲內資料)。'],
    ['用途', '僅用於帳號登入、跨裝置同步進度、好友排行榜功能。不會用於行銷,不會賣給第三方,也沒有廣告追蹤。'],
    ['資料存放', '遊戲資料透過第三方雲端服務 Supabase 儲存與處理。'],
    ['你的任務內容', '你在任務欄位自行輸入的文字(例如任務名稱、描述)會一併同步儲存,請避免填寫過於敏感的個人資訊。'],
    ['未成年使用者', '若你未滿 18 歲,請先取得家長或監護人同意後再註冊使用本遊戲。'],
    ['刪除帳號', '目前需聯繫開發者協助刪除帳號與相關資料,暫無自助刪除功能。聯絡信箱:' + CONTACT],
    ['服務性質', '本遊戲為業餘開發、持續變動中的測試版本,不保證服務不中斷或資料不遺失。伺服器與存檔可能因維護或版本調整而重置,使用前請自行評估風險。'],
  ];

  /** 開啟隱私聲明浮窗(手機為滿版一頁,桌面為置中浮窗)*/
  function open() {
    const C = QF.ui.components;
    const kids = [
      C.h('h3', { text: '隱私與使用須知' }),
      C.h('p', { class: 'muted small', text: 'Questfall 是個人開發、非商業性質的小遊戲,目前僅開放親友測試使用。' }),
    ];
    SECTIONS.forEach(([title, body]) => {
      kids.push(C.h('div', { class: 'legal-sect' }, [
        C.h('div', { class: 'legal-h', text: title }),
        C.h('p', { class: 'muted small', text: body }),
      ]));
    });
    kids.push(C.h('p', { class: 'muted small', text: '若對隱私權有疑慮,請直接聯繫開發者。' }));

    let close = function () {};
    kids.push(C.h('div', { class: 'modal-actions' }, [
      C.h('button', { class: 'btn primary', text: '關閉', onClick: () => close() }),
    ]));
    close = C.modal(C.h('div', { class: 'legal-doc' }, kids), { fullPage: true, title: '隱私與使用須知' });
    return close;
  }

  return { open, CONTACT };
})();
