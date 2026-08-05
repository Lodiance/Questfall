/**
 * systems/social — 好友 + 好友排行榜(Supabase profiles + friendships RPC)。
 * 僅 online 模式使用;所有讀取受 RLS 保護(profiles 只回自己+好友)。
 */
QF.systems.social = (() => {
  const c = () => QF.systems.cloud.getClient();
  const P = () => QF.data.CONFIG.cloud.profileTable;

  /** 我的身分卡(含好友碼)。
   *  必須明確以 owner 過濾:profiles 的 RLS 是「自己 OR 已成為好友」,
   *  有好友之後不加條件會回多列,maybeSingle() 會拋錯。 */
  async function myProfile() {
    const s = await QF.systems.cloud.getSession();
    const uid = s && s.user && s.user.id;
    if (!uid) return null;
    const { data, error } = await c().from(P())
      .select('owner, display_name, friend_code, level').eq('owner', uid).maybeSingle();
    if (error) throw error;
    return data;
  }

  /** 好友排行榜:RLS 只回「自己 + 已成為好友」;依等級→經驗值→塔層→完成任務排序 */
  async function leaderboard() {
    const { data, error } = await c().from(P())
      .select('owner, display_name, level, exp, title, badges, tower_floor, tasks_completed, bosses_killed')
      .order('level', { ascending: false })
      .order('exp', { ascending: false })
      .order('tower_floor', { ascending: false })
      .order('tasks_completed', { ascending: false })
      .limit(100);
    if (error) throw error;
    return data || [];
  }


  /** §21.4 徽章 id → 顯示資料。id 共三種來源：
   *   大陸 id（冒險者挑戰）/ `ach:{成就id}`（成就）/ `fb:{分類}:{階}`（回饋）。
   *   全部來自玩家已解鎖的內容，沒有自由文字 → 零內容審核風險。 */
  function badgeInfo(id) {
    if (!id) return null;
    if (id.indexOf('ach:') === 0) {
      const a = (QF.data.ACHIEVEMENTS || []).find((x) => 'ach:' + x.id === id);
      return a ? { id, 圖示: '\ud83c\udfc6', 名稱: a.名稱, 說明: a.描述 } : null;
    }
    if (id.indexOf('fb:') === 0) {
      const parts = id.split(':');
      const cat = (QF.data.CONFIG.feedbackCategories || []).find((x) => x.id === parts[1]);
      const tier = (QF.data.CONFIG.feedbackBadges || []).find((x) => x.id === parts[2]);
      if (!cat || !tier) return null;
      return { id, 圖示: tier.圖示, 名稱: cat.名稱 + ' · ' + tier.名稱,
        說明: QF.i18n.fmt('累積 {n} 則有效回饋', { n: tier.count }) };
    }
    const ct = (QF.data.CONTINENTS || []).find((x) => x.id === id);
    if (ct) return { id, 圖示: '\ud83c\udfc5', 名稱: ct.名稱 + ' 挑戰徽章', 說明: '通過該大陸的冒險者挑戰' };
    return null;
  }
  /** 玩家目前擁有、可供展示的徽章清單 */
  function ownedBadges() {
    const s = QF.core.state.save;
    return ((s && s.codex.badges) || []).map(badgeInfo).filter(Boolean);
  }
  /** 顯示稱號 id → 文字（guild = 公會階級） */
  function titleText(id) {
    if (!id || id === 'guild') return QF.systems.progression.currentTitle();
    if (id.indexOf('conquer:') === 0) {
      const ct = (QF.data.CONTINENTS || []).find((x) => x.id === id.slice(8));
      return ct ? ct.名稱 + '的征服者' : QF.systems.progression.currentTitle();
    }
    if (id.indexOf('ach:') === 0) {
      const a = (QF.data.ACHIEVEMENTS || []).find((x) => 'ach:' + x.id === id);
      return (a && a.獎勵 && a.獎勵.title) || QF.systems.progression.currentTitle();
    }
    return QF.systems.progression.currentTitle();
  }

  /** 送出好友邀請(憑好友碼)。回傳狀態字串。 */
  async function addFriend(code) {
    const { data, error } = await c().rpc('send_friend_request', { target_code: code });
    if (error) throw error;
    return data;
  }

  /** 收到的待處理邀請(含對方暱稱/好友碼) */
  async function requests() {
    const { data, error } = await c().rpc('list_friend_requests');
    if (error) throw error;
    return data || [];
  }

  /** 回應邀請:accept=true 接受、false 拒絕 */
  async function respond(other, accept) {
    const { data, error } = await c().rpc('respond_friend_request', { other: other, accept: accept });
    if (error) throw error;
    return data;
  }

  /** 移除好友 / 取消邀請 */
  async function removeFriend(other) {
    const { error } = await c().rpc('remove_friend', { other: other });
    if (error) throw error;
  }

  return { badgeInfo, ownedBadges, titleText, myProfile, leaderboard, addFriend, requests, respond, removeFriend };
})();
