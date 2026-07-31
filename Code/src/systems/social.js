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
      .select('owner, display_name, level, exp, title, tower_floor, tasks_completed, bosses_killed')
      .order('level', { ascending: false })
      .order('exp', { ascending: false })
      .order('tower_floor', { ascending: false })
      .order('tasks_completed', { ascending: false })
      .limit(100);
    if (error) throw error;
    return data || [];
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

  return { myProfile, leaderboard, addFriend, requests, respond, removeFriend };
})();
