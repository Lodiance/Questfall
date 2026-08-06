/* v1.3.1 §21.3 回饋計數改以伺服器為權威來源(rpc feedback_stats)
 * 重點在「跨裝置」:本機計數會因為存檔衝突二選一而消失,伺服器不會。 */
const { S, assert } = require('../harness');
const FB = QF.systems.feedback, CFG = QF.data.CONFIG;

// harness 預設 offline(不碰網路);本檔測的正是連線行為,故切回 online
CFG.cloud.mode = 'online';

/** 假的 Supabase client:只需要 rpc() */
function stubRpc(rows, err) {
  QF.systems.cloud.getClient = () => ({ rpc: async () => ({ data: rows || null, error: err || null }) });
}
const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString();

async function main() {
  // ---- 存檔衝突吃掉計數後,syncStats 要能從伺服器補回來(玩家回報的「手機跟電腦數字不一樣」)----
  S.newSave('跨裝置'); S.char().level = 10;
  S.save.feedback = { date: QF.core.utils.todayStr(), counts: {}, lastAt: 0, hashes: [], total: { bug: 1 } };
  assert(FB.progress('bug').count === 1, '前置:本機只記得 1 則(另一台送的那幾則被衝突吃掉了)');

  stubRpc([{ category: 'bug', total: 6, today: 2, last_at: iso(10 * 60 * 1000) }]);
  await FB.syncStats();
  assert(FB.progress('bug').count === 6, '伺服器累計數覆寫本機計數');
  assert(S.save.feedback.total.bug === 6, '同時寫回存檔,之後離線也看得到正確數字');
  assert(S.save.codex.badges.includes('fb:bug:bronze'), '補回計數後,當時該拿而沒拿到的徽章一併補發');

  // ---- 冷卻:本機沒有紀錄,但伺服器知道你剛在另一台送過 ----
  S.save.feedback.lastAt = 0;
  stubRpc([{ category: 'bug', total: 6, today: 2, last_at: iso(5 * 1000) }]);
  await FB.syncStats();
  assert(FB.cooldownLeft() > 0, '換裝置也擋得住冷卻(本機 lastAt=0 但伺服器剛送過)');
  assert(FB.gateCheck('bug', '這是一段夠長的具體描述,說明我在攻略塔遇到的問題與重現步驟。') !== null,
    '冷卻中 → gateCheck 擋下');

  stubRpc([{ category: 'bug', total: 6, today: 2, last_at: iso(10 * 60 * 1000) }]);
  await FB.syncStats();
  assert(FB.cooldownLeft() === 0, '距離上次提交夠久 → 冷卻結束');

  // ---- 取得失敗必須靜默降級,不能讓玩家連回饋都送不出去 ----
  S.newSave('離線'); S.char().level = 10;
  S.save.feedback = { date: QF.core.utils.todayStr(), counts: {}, lastAt: 0, hashes: [], total: { bug: 3 } };
  const warn = console.warn; console.warn = () => {}; // 以下兩段是刻意製造失敗,消掉預期中的警告
  stubRpc(null, { message: 'network down' });
  const r = await FB.syncStats();
  assert(r === null, 'RPC 失敗 → 回傳 null');
  assert(FB.progress('bug').count === 3, '失敗時沿用本機計數,不歸零');
  assert(FB.gateCheck('bug', '這是一段夠長的具體描述,說明我在攻略塔遇到的問題與重現步驟。') === null,
    '統計讀不到,但仍然送得出回饋');

  // client 整個不存在(離線版)也不能爆
  QF.systems.cloud.getClient = () => { throw new Error('no client'); };
  assert(await FB.syncStats() === null, '沒有 client → 靜默回 null');
  assert(FB.progress('bug').count === 3, '本機計數不受影響');
  console.warn = warn;

  console.log('feedback_server.test 完成');
}

main().catch((e) => { console.log('  ✗ 未預期的例外:' + e.message); process.exit(1); });
