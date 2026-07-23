/**
 * systems/ai_prompt — AI 任務發布:提示詞模板流(§12)
 * 不呼叫任何 API(規格原則 6)。
 */
QF.systems.aiPrompt = (() => {
  /**
   * 提示詞模板全文(§12.2;注意修正原稿錯字「검視」→「檢視」)。
   * {名稱}{描述}{耗時}{截止日}{是/否}{標籤} 為插值欄位。
   */
  const TEMPLATE = `你是《Questfall — 任務冒險錄》的任務設計師。…`; // TODO(P3): 貼入 §12.2 全文

  /** 表單資料 → 完整提示詞字串 */
  function generate(form) { /* TODO(P3) */ throw new Error('not implemented'); }

  /** 複製到剪貼簿(navigator.clipboard,含 fallback) */
  function copyToClipboard(text) { /* TODO(P3) */ throw new Error('not implemented'); }

  return { TEMPLATE, generate, copyToClipboard };
})();
