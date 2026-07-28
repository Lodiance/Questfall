/**
 * systems/cloudsync — 存檔雲端拉/推 + profiles 攤平 + 帳號感知協調。
 * 依賴:systems/cloud(client)、core/state、systems/progression、ui/components。
 *
 * 帳號綁定:本機快取存檔會標記所屬帳號 uid(saveOwnerKey)。
 *  - 標記 = 目前帳號 → 視為本帳號快取,靜默 LWW。
 *  - 標記 = 別的帳號 → 直接捨棄(避免共用瀏覽器跨帳號污染)。
 *  - 無標記但有存檔 → 未綁定的舊/訪客進度,登入時彈窗詢問是否併入。
 */
QF.systems.cloudsync = (() => {
  const S = () => QF.core.state;
  const CFG = () => QF.data.CONFIG.cloud;
  const KEYS = () => QF.data.CONFIG;
  const cloud = () => QF.systems.cloud;
  const C = () => QF.ui.components;
  const toast = (m, t) => C() && C().toast(m, t);

  let userId = null;
  let pushTimer = null;
  let suppressPush = false;

  function setUser(id) { userId = id; }

  // ---- 本機標記 / 清理 ----
  function stampOwner() { try { localStorage.setItem(KEYS().saveOwnerKey, userId); } catch (e) { /* ignore */ } }
  function cachedOwner() { try { return localStorage.getItem(KEYS().saveOwnerKey); } catch (e) { return null; } }
  function clearLocalSave() {
    try {
      localStorage.removeItem(KEYS().saveKey);
      localStorage.removeItem(KEYS().saveBackupKey);
      localStorage.removeItem(KEYS().saveOwnerKey);
    } catch (e) { /* ignore */ }
  }

  const ts = (save) => new Date((save && save.updatedAt) || 0).getTime();
  function summarize(save) {
    const ch = save && (save.characters || [])[save.activeCharacter || 0];
    if (!ch) return '空存檔';
    return (ch.名稱 || '冒險者') + ' · Lv.' + (ch.level || 1);
  }

  // ---- 雲端讀寫 ----
  async function pull() {
    const c = cloud().getClient();
    const { data, error } = await c.from(CFG().saveTable)
      .select('data, updated_at').eq('owner', userId).maybeSingle();
    if (error) throw error;
    return data ? data.data : null;
  }

  async function push() {
    const save = S().save;
    if (!save || !userId) return;
    const c = cloud().getClient();
    const ch = (save.characters || [])[save.activeCharacter] || {};

    const { error: e1 } = await c.from(CFG().saveTable).upsert({
      owner: userId, data: save, updated_at: save.updatedAt || new Date().toISOString(),
    }, { onConflict: 'owner' });
    if (e1) throw e1;

    const title = (QF.systems.progression && QF.systems.progression.currentTitle)
      ? QF.systems.progression.currentTitle() : null;
    const { error: e2 } = await c.from(CFG().profileTable).upsert({
      owner: userId,
      display_name: ch.名稱 || '冒險者',
      level: ch.level || 1,
      title: title,
      tower_floor: (ch.tower && ch.tower.floor) || 0,
      tasks_completed: (ch.stats && ch.stats.tasksCompleted) || 0,
      bosses_killed: (ch.stats && ch.stats.bossesKilled) || 0,
    }, { onConflict: 'owner' });
    if (e2) throw e2;

    stampOwner(); // 本機快取已對應此帳號
  }

  function schedulePush() {
    if (!userId || suppressPush) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushTimer = null;
      push().catch((e) => { console.warn('雲端同步失敗(稍後重試)', e); });
    }, (CFG().syncDebounceMs) || 1500);
  }

  function adoptRemote(remote) {
    suppressPush = true;
    try { S().replaceSave(remote); stampOwner(); } finally { suppressPush = false; }
  }

  // 捨棄本機快取 → 建立本帳號全新存檔
  function dropAndNew() {
    clearLocalSave();
    suppressPush = true;
    try { S().newSave('冒險者'); stampOwner(); } finally { suppressPush = false; }
  }

  // 本機 → 雲端(遷移/覆蓋),再清舊快取並以雲端版重新綁定寫回
  async function migrateLocalUp() {
    await push();                 // 本機當前存檔上雲
    const fresh = await pull();
    clearLocalSave();             // 清掉「未綁定」的舊快取(滿足匯入成功後清 localStorage)
    if (fresh) adoptRemote(fresh); // 重新寫回並 stamp 綁定帳號
    toast('已將本機進度併入此帳號', 'success');
  }

  // 強制取得選擇的彈窗(不可用背景關閉);resolve 'local' | 'remote'
  function promptChoice(opt) {
    return new Promise((resolve) => {
      const box = C().h('div', { class: 'form migrate-modal' }, [
        C().h('h3', { text: opt.title }),
        C().h('p', { class: 'muted small', html: opt.detail }),
        C().h('div', { class: 'form-actions' }, [
          C().h('button', { class: 'btn', text: opt.rightLabel, onClick: () => { close(); resolve('remote'); } }),
          C().h('button', { class: 'btn primary', text: opt.leftLabel, onClick: () => { close(); resolve('local'); } }),
        ]),
      ]);
      const close = C().modal(box);
      const layer = document.getElementById('modal-layer');
      if (layer) layer.onclick = null; // 需明確選擇,停用點背景關閉
    });
  }

  /** 登入後協調本地與雲端(帳號感知 + 遷移詢問)。進 UI 前 await。 */
  async function reconcile() {
    const local = S().save;         // boot 已 load(可能 null)
    const owner = cachedOwner();
    let remote = null;
    try {
      remote = await pull();
    } catch (e) {
      console.warn('拉取雲端失敗', e);
      toast('雲端讀取失敗,暫用本地存檔', 'error');
      return;
    }

    // A. 本機快取屬於別的帳號 → 直接捨棄,避免污染
    if (local && owner && owner !== userId) {
      if (remote) { clearLocalSave(); adoptRemote(remote); }
      else dropAndNew();
      return;
    }

    // B. 本機快取屬於本帳號 → 靜默 LWW(同帳號:快取 vs 雲端)
    if (local && owner === userId) {
      if (remote) {
        if (ts(remote) > ts(local)) { adoptRemote(remote); toast('已載入較新的雲端進度', 'success'); }
        else if (ts(local) > ts(remote)) { await push(); }
      } else { await push(); }
      return;
    }

    // C. 本機是「未綁定」的舊/訪客進度 → 詢問遷移
    if (local && !owner) {
      if (!remote) {
        const pick = await promptChoice({
          title: '發現本機進度',
          detail: '偵測到這台裝置有一份<b>未綁定帳號</b>的進度:<b>' + summarize(local) + '</b>。<br>要把它併入目前登入的帳號嗎?',
          leftLabel: '併入此帳號', rightLabel: '捨棄、用新帳號',
        });
        if (pick === 'local') await migrateLocalUp();
        else dropAndNew();
      } else {
        const pick = await promptChoice({
          title: '進度衝突',
          detail: '本機與雲端各有一份進度,只能保留一個:<br>· 本機:<b>' + summarize(local) + '</b><br>· 雲端帳號:<b>' + summarize(remote) + '</b>',
          leftLabel: '用本機覆蓋雲端', rightLabel: '用雲端(捨棄本機)',
        });
        if (pick === 'local') await migrateLocalUp();
        else { clearLocalSave(); adoptRemote(remote); toast('已改用雲端帳號進度', 'success'); }
      }
      return;
    }

    // D. 本機無存檔 → 有雲端就採用(否則 startGame 建新檔,ensureUploaded 上傳)
    if (!local && remote) adoptRemote(remote);
  }

  /** 新玩家首次登入:確保雲端有一份(建 saves + profiles → 產生好友碼) */
  async function ensureUploaded() {
    if (!userId) return;
    try { await push(); } catch (e) { console.warn('初次上傳失敗', e); }
  }

  /** 啟動持續同步:存檔後 debounce 推;分頁重新聚焦時拉一次接手另一裝置的新進度 */
  function startAutoSync() {
    QF.core.events.on('save:written', schedulePush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      pull().then((remote) => {
        const local = S().save;
        if (!remote || !local) return;
        if (ts(remote) > ts(local)) {
          adoptRemote(remote);
          QF.ui.router.renderNav();
          QF.ui.router.goto('home');
          toast('已同步較新的雲端進度', 'success');
        }
      }).catch(() => { /* 離線就算了 */ });
    });
  }

  return { setUser, pull, push, schedulePush, reconcile, ensureUploaded, startAutoSync, clearLocalSave };
})();
