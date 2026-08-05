/**
 * systems/cloudsync — 存檔雲端拉/推 + profiles 攤平 + 帳號感知協調 + rev 樂觀鎖。
 * 依賴:systems/cloud(client)、core/state、systems/progression、ui/components。
 *
 * 帳號綁定:本機快取存檔會標記所屬帳號 uid(saveOwnerKey)。
 *  - 標記 = 目前帳號 → 視為本帳號快取,靜默 LWW。
 *  - 標記 = 別的帳號 → 直接捨棄(避免共用瀏覽器跨帳號污染)。
 *  - 無標記但有存檔 → 未綁定的舊/訪客進度,登入時彈窗詢問是否併入。
 *
 * rev 樂觀鎖(§防同時在線覆蓋):
 *  每次成功寫入雲端 rev +1。推送時以「本機已知的 rev」為條件更新;
 *  若條件不符,代表另一台裝置在這之間寫過 → 不覆蓋,改跳衝突選擇。
 *  這讓「兩台同時開著」不再無聲丟失進度。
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
  let lastRev = null;       // 這台裝置已知的雲端版本;null = 尚未有雲端列
  let conflictOpen = false; // 衝突彈窗是否已開啟(避免重複跳)

  function setUser(id) { userId = id; lastRev = null; }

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
  /** 回傳 { save, rev } 或 null */
  async function pull() {
    const c = cloud().getClient();
    const { data, error } = await c.from(CFG().saveTable)
      .select('data, rev').eq('owner', userId).maybeSingle();
    if (error) throw error;
    return data ? { save: data.data, rev: data.rev || 0 } : null;
  }

  async function pushProfile() {
    const save = S().save;
    const ch = (save.characters || [])[save.activeCharacter] || {};
    // §21.4 展示設定：玩家從「已擁有」的稱號/徽章中挑選（無自由文字）
    const st = save.settings || {};
    const title = (QF.systems.social && QF.systems.social.titleText)
      ? QF.systems.social.titleText(st.displayTitle)
      : ((QF.systems.progression && QF.systems.progression.currentTitle) ? QF.systems.progression.currentTitle() : null);
    const owned = (save.codex && save.codex.badges) || [];
    const badges = (st.displayBadges || []).filter((b) => owned.includes(b))
      .slice(0, QF.data.CONFIG.displayBadgeMax);
    const { error } = await cloud().getClient().from(CFG().profileTable).upsert({
      owner: userId,
      display_name: ch.名稱 || '冒險者',
      level: ch.level || 1,
      exp: ch.exp || 0,
      title: title,
      tower_floor: (ch.tower && ch.tower.floor) || 0,
      tasks_completed: (ch.stats && ch.stats.tasksCompleted) || 0,
      bosses_killed: (ch.stats && ch.stats.bossesKilled) || 0,
      badges: badges,
    }, { onConflict: 'owner' });
    if (error) throw error;
  }

  /** 寫入雲端。回傳 { ok:true } 或 { ok:false, conflict:true }(被別台先寫走) */
  async function push() {
    const save = S().save;
    if (!save || !userId) return { ok: true };
    const c = cloud().getClient();
    const payload = { data: save, updated_at: save.updatedAt || new Date().toISOString() };

    if (lastRev === null) {
      // 尚未知道有雲端列 → 嘗試建立
      const { data, error } = await c.from(CFG().saveTable)
        .insert(Object.assign({ owner: userId, rev: 1 }, payload)).select('rev');
      if (error) {
        if (error.code === '23505') return { ok: false, conflict: true }; // 已存在 = 另一台先建立
        throw error;
      }
      lastRev = (data && data[0] && data[0].rev) || 1;
    } else {
      const { data, error } = await c.from(CFG().saveTable)
        .update(Object.assign({ rev: lastRev + 1 }, payload))
        .eq('owner', userId).eq('rev', lastRev).select('rev');
      if (error) throw error;
      if (!data || !data.length) return { ok: false, conflict: true };   // rev 不符 = 有人先寫
      lastRev = data[0].rev;
    }
    await pushProfile();
    stampOwner();
    return { ok: true };
  }

  function schedulePush() {
    if (!userId || suppressPush) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushTimer = null;
      push()
        .then((r) => { cloud().markOnline(); if (r && !r.ok && r.conflict) handleConflict(); })
        .catch((e) => { console.warn('雲端同步失敗(稍後重試)', e); if (cloud().isNetErr(e)) cloud().markOffline(); });
    }, (CFG().syncDebounceMs) || 1500);
  }

  function adoptRemote(remote) {
    suppressPush = true;
    try { S().replaceSave(remote.save); lastRev = remote.rev; stampOwner(); }
    finally { suppressPush = false; }
  }

  function dropAndNew() {
    clearLocalSave();
    suppressPush = true;
    try { S().newSave('冒險者'); stampOwner(); } finally { suppressPush = false; }
  }

  async function migrateLocalUp() {
    await push();
    const fresh = await pull();
    clearLocalSave();
    if (fresh) adoptRemote(fresh);
    toast('已將本機進度併入此帳號', 'success');
  }

  /** 強制選擇的彈窗(不可點背景關閉);resolve 'local' | 'remote' */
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
      if (layer) layer.onclick = null;
    });
  }

  /** rev 不符 → 拉回雲端版本,讓玩家決定保留哪一份(絕不無聲覆蓋) */
  async function handleConflict() {
    if (conflictOpen) return;
    conflictOpen = true;
    try {
      const remote = await pull();
      if (!remote) { lastRev = null; await push(); return; }
      const local = S().save;
      const pick = await promptChoice({
        title: '進度衝突',
        detail: '另一台裝置已更新了這個帳號的進度,兩份只能保留一個:<br>'
          + '· 這台裝置:<b>' + summarize(local) + '</b><br>'
          + '· 另一台(雲端):<b>' + summarize(remote.save) + '</b>',
        leftLabel: '保留這台', rightLabel: '改用另一台',
      });
      lastRev = remote.rev;               // 兩種選擇都以雲端最新版本號為基準
      if (pick === 'local') {
        S().save.updatedAt = new Date().toISOString();
        const r = await push();
        if (r && !r.ok && r.conflict) { conflictOpen = false; return handleConflict(); } // 期間又被寫 → 再問
        toast('已用這台裝置的進度覆蓋', 'success');
      } else {
        adoptRemote(remote);
        QF.ui.router.renderNav();
        QF.ui.router.goto('home');
        toast('已改用另一台裝置的進度', 'success');
      }
    } catch (e) {
      console.warn('衝突處理失敗', e);
      toast('同步衝突處理失敗,進度僅保存在本機', 'error');
    } finally { conflictOpen = false; }
  }

  /** 登入後協調本地與雲端(帳號感知 + 遷移詢問)。進 UI 前 await。 */
  async function reconcile() {
    const local = S().save;
    const owner = cachedOwner();
    let remote = null;
    try {
      remote = await pull();
      cloud().markOnline();
    } catch (e) {
      console.warn('拉取雲端失敗', e);
      if (cloud().isNetErr(e)) cloud().markOffline();
      toast('雲端讀取失敗,暫用本地存檔', 'error');
      return;
    }
    lastRev = remote ? remote.rev : null;

    // A. 本機快取屬於別的帳號 → 捨棄
    if (local && owner && owner !== userId) {
      if (remote) { clearLocalSave(); adoptRemote(remote); }
      else dropAndNew();
      return;
    }

    // B. 本機快取屬於本帳號 → 靜默 LWW
    if (local && owner === userId) {
      if (remote) {
        if (ts(remote.save) > ts(local)) { adoptRemote(remote); toast('已載入較新的雲端進度', 'success'); }
        else if (ts(local) > ts(remote.save)) { await push(); }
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
          detail: '本機與雲端各有一份進度,只能保留一個:<br>· 本機:<b>' + summarize(local) + '</b><br>· 雲端帳號:<b>' + summarize(remote.save) + '</b>',
          leftLabel: '用本機覆蓋雲端', rightLabel: '用雲端(捨棄本機)',
        });
        if (pick === 'local') await migrateLocalUp();
        else { clearLocalSave(); adoptRemote(remote); toast('已改用雲端帳號進度', 'success'); }
      }
      return;
    }

    // D. 本機無存檔 → 有雲端就採用
    if (!local && remote) adoptRemote(remote);
  }

  /** 新玩家首次登入:確保雲端有一份(建 saves + profiles → 產生好友碼) */
  async function ensureUploaded() {
    if (!userId) return;
    try {
      const r = await push();
      cloud().markOnline();
      if (r && !r.ok && r.conflict) await handleConflict();
    } catch (e) { console.warn('初次上傳失敗', e); if (cloud().isNetErr(e)) cloud().markOffline(); }
  }

  /** 啟動持續同步:存檔後 debounce 推;分頁重新聚焦時拉一次接手另一裝置的新進度 */
  function startAutoSync() {
    QF.core.events.on('save:written', schedulePush);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      pull().then((remote) => {
        cloud().markOnline();
        const local = S().save;
        if (!remote || !local) return;
        if (remote.rev === lastRev) return;          // 沒人動過
        if (ts(remote.save) > ts(local)) {
          adoptRemote(remote);
          QF.ui.router.renderNav();
          QF.ui.router.goto('home');
          toast('已同步較新的雲端進度', 'success');
        } else {
          lastRev = remote.rev;                      // 對方較舊:更新基準,待本機下次推送
        }
      }).catch((e) => { if (cloud().isNetErr(e)) cloud().markOffline(); /* 離線就算了 */ });
    });
  }

  return { setUser, pull, push, schedulePush, reconcile, ensureUploaded, startAutoSync, clearLocalSave };
})();
