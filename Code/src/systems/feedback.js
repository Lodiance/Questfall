/**
 * systems/feedback — 意見回饋(Supabase feedback 表,insert-only)。
 * 僅 online 模式使用;RLS 只允許已登入者新增自己 owner 的資料,無 select/update/delete。
 */
QF.systems.feedback = (() => {
  const c = () => QF.systems.cloud.getClient();
  const T = () => QF.data.CONFIG.cloud.feedbackTable;

  /** 分類 id 合法性檢查(對照 CONFIG.feedbackCategories,避免亂塞未定義分類) */
  function isValidCategory(id) {
    return QF.data.CONFIG.feedbackCategories.some((x) => x.id === id);
  }

  /** 送出意見回饋。category 為 CONFIG.feedbackCategories 的 id;message 為內容文字。
   *  自動帶入登入信箱、角色名稱、目前版本號,方便追蹤與 bug 排查。 */
  async function submit(category, message) {
    const msg = (message || '').trim();
    if (!isValidCategory(category)) throw new Error('未知的回饋分類');
    if (msg.length < 2) throw new Error('請輸入具體內容');
    const s = await QF.systems.cloud.getSession();
    const uid = s && s.user && s.user.id;
    if (!uid) throw new Error('尚未登入');
    return QF.systems.cloud.withNet(c().from(T()).insert({
      owner: uid,
      email: s.user.email || null,
      character_name: (QF.core.state.char() || {}).名稱 || null,
      category,
      message: msg,
      app_version: QF.data.CONFIG.version,
    }).then(({ error }) => { if (error) throw error; }));
  }

  return { submit, isValidCategory };
})();
