/**
 * systems/ai_prompt — AI 任務發布:提示詞模板流(§12)
 * 不呼叫任何 API(規格原則 6)。玩家自行貼到 Claude 對話,回傳簡易文字格式再匯入。
 */
QF.systems.aiPrompt = (() => {
  /** 提示詞模板全文(§12.2;已修正原稿錯字「검視」→「檢視」) */
  const TEMPLATE = `你是《Questfall — 任務冒險錄》的任務設計師。請把下面的任務資訊拆解並分級,只輸出指定格式,不要其他文字。

【任務資訊】
名稱:{名稱}
描述:{描述}
預估總耗時:{耗時}
截止日:{截止日}
希望拆解:{拆解}
標籤:{標籤}

【分級方法】
先估「需專注投入的時間」對照下表選階;若高度燒腦 / 有硬截止壓力 / 高重要性,可上調一階。
- 青銅:≤15分鐘、隨手完成(例:回一封信、倒垃圾)
- 白銀:15–45分鐘、例行小事(例:整理桌面、購物清單)
- 黃金:45分鐘–2小時、需專注(例:背50個單字、寫一節筆記)
- 鑽石:2–5小時、高認知負荷或有截止壓力(例:寫一份報告草稿)
- 史詩:5–12小時或跨日、高負荷+高重要性(例:完成論文一章)
- 神話:數日大型、里程碑級(例:完成整份論文、辦一場活動)
拆解型任務:母任務取整體難度,子步驟各自獨立分級(母任務難度不可低於任一子步驟)。

【輸出格式(每行一個任務)】
[難度][類型] 任務名稱 @YYYY-MM-DD #標籤
難度 ∈ {青銅, 白銀, 黃金, 鑽石, 史詩, 神話}。
子步驟加上 >母任務名稱;母任務不需要特別標記,有子步驟即自動成為母任務。
類型 ∈ {一次性, 每日, 週期:N},省略視為一次性。

【協商規則】
使用者可要求調高/調低某任務難度,你必須檢視其理由:合理則重新輸出;
若使用者只想要更多獎勵而工作量不變,請拒絕並說明,維持誠實分級。`;

  /** 表單資料 → 完整提示詞字串 */
  function generate(form) {
    return TEMPLATE
      .replace('{名稱}', form.名稱 || '')
      .replace('{描述}', form.描述 || '(無)')
      .replace('{耗時}', form.耗時 || '(未指定)')
      .replace('{截止日}', form.截止日 || '(無)')
      .replace('{拆解}', form.拆解 ? '是' : '否')
      .replace('{標籤}', (form.標籤 && form.標籤.length) ? form.標籤.join(' ') : '(無)');
  }

  /** 複製到剪貼簿(navigator.clipboard + fallback) */
  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallback(text));
    }
    return Promise.resolve(fallback(text));
  }
  function fallback(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      return true;
    } catch (e) { return false; }
  }

  return { TEMPLATE, generate, copyToClipboard };
})();
