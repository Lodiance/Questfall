/* v1.3.0 §21 回饋閘門 + 參與制徽章 + 展示設定 */
const { S, assert } = require('../harness');
const FB = QF.systems.feedback, CFG = QF.data.CONFIG;

S.newSave('回饋'); const c = S.char();
const LONG = '這是一段夠長的具體 bug 描述,說明我在攻略塔第十層遇到的顯示問題與重現步驟。';

// ---- 閘門 ----
assert(FB.gateCheck('bug', 'too short') !== null, '內容過短被擋');
assert(FB.gateCheck('nope', LONG) === '未知的回饋分類', '未知分類被擋');
assert(FB.gateCheck('bug', LONG) !== null, `Lv.1 未達帳號門檻(需 Lv.${CFG.feedbackGate.minLevel})`);
c.level = 10;
assert(FB.gateCheck('bug', LONG) === null, '達門檻 + 內容夠長 → 通過');
assert(FB.gateCheck('bug', 'ㄅ'.repeat(40)) !== null, '單一字元重複 → 判為低品質');

// ---- 記錄與冷卻 / 每日上限 / 重複內容 ----
FB.grantBadges('bug'); // 不應在 0 則時發出任何徽章
assert(S.save.codex.badges.length === 0, '尚未回報 → 無徽章');

// 用公開 API 模擬:grantBadges 依 total 發放
S.save.feedback = { date: QF.core.utils.todayStr(), counts: {}, lastAt: 0, hashes: [], total: { bug: 5 } };
let got = FB.grantBadges('bug');
assert(got.length === 1 && got[0].tier.id === 'bronze', '累積 5 則 → 銅徽章');
assert(S.save.codex.badges.includes('fb:bug:bronze'), '徽章寫入圖鑑');
assert(S.save.codexMeta['fb:bug:bronze'], 'codexMeta 記錄取得時間');
assert(FB.grantBadges('bug').length === 0, '重複呼叫不會重發');

S.save.feedback.total.bug = 20;
got = FB.grantBadges('bug');
assert(got.length === 1 && got[0].tier.id === 'silver', '累積 20 則 → 銀徽章');
assert(FB.grantBadges('feature').length === 0, '各分類獨立累積,建議分類仍為 0');

// 進度回報
const p = FB.progress('bug');
assert(p.count === 20 && p.next.id === 'gold', `進度 ${p.count},下一階 ${p.next.id}`);
assert(FB.remainingToday('bug') === CFG.feedbackGate.dailyLimit.bug, '今日尚未送出 → 額度全滿');

// 每日上限
S.save.feedback.counts.bug = CFG.feedbackGate.dailyLimit.bug;
assert(FB.gateCheck('bug', LONG) !== null, '達每日上限 → 擋下');
S.save.feedback.counts.bug = 0;

// 冷卻
S.save.feedback.lastAt = Date.now();
assert(FB.gateCheck('bug', LONG) !== null, '冷卻中 → 擋下');
S.save.feedback.lastAt = 0;

// 重複內容
const h = (str) => { let x = 0; for (let i = 0; i < str.length; i++) x = ((x << 5) - x + str.charCodeAt(i)) | 0; return String(x); };
S.save.feedback.hashes = [h(LONG)];
assert(FB.gateCheck('bug', LONG) !== null, '同一段內容重複送出 → 擋下');

// ---- §21.4 展示:只認得已擁有的徽章,且全部來自已解鎖內容(無自由文字)----
const owned = QF.systems.social.ownedBadges().map((b) => b.id);
assert(owned.includes('fb:bug:bronze') && owned.includes('fb:bug:silver'), '可展示清單來自已擁有徽章');
const info = QF.systems.social.badgeInfo('fb:bug:silver');
assert(info && info.名稱.indexOf('Bug') >= 0, '徽章 id → 顯示名稱');
assert(QF.systems.social.badgeInfo('fb:bug:nonexistent') === null, '無效徽章 id 不會被顯示');
assert(QF.systems.social.titleText('guild') === QF.systems.progression.currentTitle(), 'guild → 公會階級稱號');

console.log('feedback_badges.test 完成');
