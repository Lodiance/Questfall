/**
 * systems/cloud — Supabase 用戶端 + 帳號(Auth)。
 * 僅在 CONFIG.cloud.mode === 'online' 使用;offline(下載版)永不載入 SDK。
 * SDK 於執行時動態載入,保住離線版純淨。
 */
QF.systems.cloud = (() => {
  const CFG = () => QF.data.CONFIG.cloud;
  const SDK_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';

  let client = null;
  let ready = null; // init Promise 單例

  function isOnline() { return CFG() && CFG().mode === 'online'; }

  function loadSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SDK_URL; s.async = true;
      s.onload = () => (window.supabase && window.supabase.createClient)
        ? resolve() : reject(new Error('雲端模組載入異常'));
      s.onerror = () => reject(new Error('無法載入雲端模組(Supabase),請檢查網路連線'));
      document.head.appendChild(s);
    });
  }

  /** 初始化:載 SDK + 建 client(單例)。回傳 Promise。 */
  function init() {
    if (ready) return ready;
    ready = loadSdk().then(() => {
      const c = CFG();
      client = window.supabase.createClient(c.url, c.anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'questfall_auth' },
      });
    });
    return ready;
  }

  function getClient() { return client; }

  async function getSession() {
    if (!client) return null;
    const { data } = await client.auth.getSession();
    return data ? data.session : null;
  }

  async function signIn(email, password) {
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function signUp(email, password) {
    const { data, error } = await client.auth.signUp({ email, password });
    if (error) throw error;
    return data; // 若關閉 email 驗證,data.session 直接可用;否則 session 為 null
  }

  async function signOut() {
    if (client) await client.auth.signOut();
  }

  async function resetPassword(email) {
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
    if (error) throw error;
  }

  function onAuthChange(cb) {
    if (client) client.auth.onAuthStateChange((event, session) => cb(event, session));
  }

  return { isOnline, init, getClient, getSession, signIn, signUp, signOut, resetPassword, onAuthChange };
})();
