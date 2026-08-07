// supabase/functions/feedback-notify — Database Webhook 目標函式。
// feedback 表 INSERT 時由 Supabase Dashboard 設定的 webhook 呼叫此函式,
// 把新回饋內容轉發成一封信寄到 FEEDBACK_TO_EMAIL,不落地任何額外資料庫。
//
// 部署:
//   supabase functions deploy feedback-notify --no-verify-jwt
//   supabase secrets set RESEND_API_KEY=re_xxx FEEDBACK_TO_EMAIL=you@example.com WEBHOOK_SECRET=一段自訂亂數字串
//
// Database Webhook 設定(Dashboard → Database → Webhooks):
//   Table: feedback / Events: Insert / Type: HTTP Request
//   URL: 這個函式部署後的 URL(deploy 完 CLI 會印出來)
//   HTTP Headers 加一筆:x-webhook-secret: 跟上面 WEBHOOK_SECRET 一樣的字串
//   (Database Webhook 不會帶 Supabase 使用者的 JWT,所以用 --no-verify-jwt 關掉
//    平台層驗證,改用這個自訂 header 當簡單的共享密鑰,擋掉外部亂打這支函式)

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!;
const TO_EMAIL = Deno.env.get('FEEDBACK_TO_EMAIL')!;
const FROM_EMAIL = Deno.env.get('FEEDBACK_FROM_EMAIL') || 'onboarding@resend.dev';
const WEBHOOK_SECRET = Deno.env.get('WEBHOOK_SECRET');

const CATEGORY_LABEL: Record<string, string> = {
  bug: 'Bug 回報', feature: '功能建議', balance: '平衡調整', other: '其他',
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  if (WEBHOOK_SECRET && req.headers.get('x-webhook-secret') !== WEBHOOK_SECRET) {
    return new Response('forbidden', { status: 403 });
  }

  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return new Response('invalid json', { status: 400 });
  }

  const row = payload && payload.record;
  if (!row) return new Response('no record in payload', { status: 400 });

  const category = CATEGORY_LABEL[row.category] || row.category || '未分類';
  const subject = `[Questfall 意見回饋] ${category}`;
  // v1.3.5:玩家送出當下的本機日期(client_date)+ 時區(client_tz)才是「玩家當時看到的時間」;
  // created_at 是伺服器 UTC 時刻,只當備註保留(信件寄丟/被歸類垃圾信時仍查得到絕對時間)。
  const localTime = row.client_date
    ? `${row.client_date}${row.client_tz ? `(${row.client_tz})` : ''}`
    : '未提供(舊版前端)';
  const text = [
    `分類:${category}`,
    `角色:${row.character_name || '-'}`,
    `信箱:${row.email || '-'}`,
    `版本:${row.app_version || '-'}`,
    `玩家當地時間:${localTime}`,
    `伺服器時間(UTC):${row.created_at || '-'}`,
    '',
    '內容:',
    row.message || '',
  ].join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: FROM_EMAIL, to: TO_EMAIL, subject, text }),
  });

  if (!res.ok) {
    const err = await res.text();
    return new Response(`resend error: ${err}`, { status: 502 });
  }
  return new Response('ok', { status: 200 });
});
