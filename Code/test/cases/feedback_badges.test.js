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

// ---- v1.3.1「其他」分類不計徽章:圖鑑一向跳過它,發放端以前卻沒跳過 → 幽靈徽章 ----
assert(!FB.badgeEligible('other'), '「其他」分類不計入徽章');
assert(FB.badgeEligible('bug') && FB.badgeEligible('feature') && FB.badgeEligible('balance'), '其餘三類照常計徽章');
S.save.feedback.total.other = 999;
assert(FB.grantBadges('other').length === 0, '「其他」累積再多也不發徽章');
assert(!S.save.codex.badges.some((id) => id.indexOf('fb:other:') === 0), '存檔裡不會出現 fb:other:* 徽章');
assert(FB.progress('other').noBadge === true, '進度回報標明此分類不計徽章(UI 才不會顯示誤導的進度)');

// 既有存檔殘留的幽靈徽章要在 migrate 時清掉(含展示設定,否則好友列表會出現空徽章)
const dirty = JSON.parse(JSON.stringify(S.save));
dirty.codex.badges.push('fb:other:bronze');
dirty.settings.displayBadges = ['fb:other:bronze', 'fb:bug:bronze'];
const cleaned = S.migrate(dirty);
assert(!cleaned.codex.badges.includes('fb:other:bronze'), 'migrate 清除既有存檔的幽靈徽章');
assert(cleaned.codex.badges.includes('fb:bug:bronze'), '正常徽章不受影響');
assert(cleaned.settings.displayBadges.join() === 'fb:bug:bronze', '展示設定裡的幽靈徽章一併移除');

// ---- v1.3.1 冷卻文字:縮短到 1 分鐘後,只用「分」會永遠顯示 1 分鐘 ----
assert(CFG.feedbackGate.cooldownMs === 60 * 1000, '冷卻為 1 分鐘');
assert(/秒/.test(FB.cooldownText(20 * 1000)), '未滿一分鐘 → 以秒顯示');
assert(/分/.test(FB.cooldownText(90 * 1000)), '超過一分鐘 → 以分顯示');
S.save.feedback.lastAt = Date.now();
assert(FB.cooldownLeft() > 0 && FB.cooldownLeft() <= CFG.feedbackGate.cooldownMs, '冷卻剩餘落在合理區間');
S.save.feedback.lastAt = 0;
assert(FB.cooldownLeft() === 0, '未送出過 → 無冷卻');

console.log('feedback_badges.test 完成');
