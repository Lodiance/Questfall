/**
 * 大陸頁(§2.2、§2.5、§14):探索度 + 里程碑(教官/挑戰/Boss)、教官試煉、
 * 冒險者挑戰、Boss 入口(90% 解鎖)、掉落圖鑑、切換駐紮。
 */
QF.ui.pages.continent = {
  render(container, params) {
    const C = QF.ui.components, S = QF.core.state, P = QF.systems.progression, evs = QF.core.events;
    const id = (params && params.id) || S.char().currentContinent || 'c1';

    function draw() {
      const c = S.char();
      const ct = (QF.data.CONTINENTS || []).find((x) => x.id === id);
      const st = P.ensureContinent(id);
      container.innerHTML = '';
      const page = C.h('div', { class: 'page continent' });

      page.appendChild(C.h('div', { class: 'toolbar' }, [
        C.h('button', { class: 'mini', html: '‹ 地圖', onClick: () => QF.ui.router.goto('worldmap') }),
        C.h('div', { class: 'toolbar-title', text: ct.名稱 }),
        c.currentContinent === id ? C.h('span', { class: 'wm-status st-here', text: '駐紮中' })
          : C.h('button', { class: 'btn', text: '切換駐紮', onClick: () => { const r = P.setContinent(id); if (!r.ok) C.toast(r.msg, 'error'); } }),
      ]));

      // 探索度 + 里程碑
      const M = QF.data.CONFIG.exploreMilestones;
      const gc = QF.data.CONFIG.gacha;
      const isHere = c.currentContinent === id;
      page.appendChild(C.h('div', { class: 'card sect' }, [
        C.h('div', { class: 'bar-label' }, [C.h('span', { text: '探索度(里程碑)' }), C.h('span', { text: Math.floor(st.explore) + '%' })]),
        C.progressBar(st.explore, 100, 'exp'),
        C.h('div', { class: 'milestones' }, [
          mstone('教官', M.instructor, st.explore, st.instructorDone),
          mstone('挑戰', M.challenge, st.explore, st.challenge && st.challenge.passed),
          mstone('Boss', M.boss, st.explore, st.bossDefeated),
        ]),
        C.h('div', { class: 'bar-row', style: { marginTop: '10px' } }, [
          C.h('div', { class: 'bar-label' }, [
            C.h('span', { text: '抽卡券進度' }),
            C.h('span', { class: 'muted small', text: isHere ? `${c.explorePoints} / ${gc.explorePerTicket}` : '未駐紮於此' }),
          ]),
          C.progressBar(isHere ? c.explorePoints : 0, gc.explorePerTicket, 'exp'),
        ]),
        C.h('div', { class: 'muted small', text: '探索度達 100% 封頂,只用於解鎖教官/挑戰/Boss;抽卡券進度不封頂,滿了會持續轉券給「目前駐紮」的大陸,和探索度是分開算的兩件事。' }),
        C.h('div', { class: 'muted small', raw: true,
          text: QF.i18n.t(ct.主題) + QF.i18n.fmt(' · 難度係數 {n}', { n: ct.難度係數 }) }),
      ]));

      // 教官
      const ins = (QF.data.INSTRUCTORS || []).find((x) => x.大陸 === id);
      if (ins) {
        const prog = st.instructorTrialProgress || {};
        page.appendChild(C.h('div', { class: 'card sect' }, [
          C.h('h3', { text: '教官試煉' }),
          C.h('div', { class: 'kv' }, [C.h('span', { text: ins.trial.描述 }), C.h('span', { text: st.instructorDone ? '✓ 已習得' : (ins.trial.type === 'consecutive_days' ? `${prog.days || 0}/${ins.trial.days} 天` : '進行中') })]),
          st.explore < M.instructor ? C.h('div', { class: 'muted small', text: '探索度達 30% 開放' }) : null,
        ]));
      }

      // 冒險者挑戰
      const ch = st.challenge || {};
      const chBody = [C.h('h3', { text: '冒險者挑戰' }),
        C.h('div', { class: 'muted small', text: `${ct.挑戰.天數} 天內完成 ${ct.挑戰.任務數} 個任務(其中 ${ct.挑戰.中型以上} 個中型以上)` })];
      if (st.explore < M.challenge) chBody.push(C.h('div', { class: 'muted small', text: '探索度達 60% 開放' }));
      else if (ch.active) chBody.push(C.h('div', { class: 'kv' }, [C.h('span', { text: `進度 ${ch.done}/${ct.挑戰.任務數} · 中型 ${ch.doneMidPlus}/${ct.挑戰.中型以上}` }), C.h('span', { text: '截止 ' + ch.deadline })]));
      else if (ch.passed) chBody.push(C.h('div', { class: 'kv' }, [C.h('span', { text: '已通過' }), C.h('span', { text: '🏅 徽章' })]));
      else chBody.push(C.h('div', { class: 'form-actions left' }, [C.h('button', { class: 'btn primary', text: '開始挑戰', onClick: () => P.startChallenge(id) })]));
      page.appendChild(C.h('div', { class: 'card sect' }, chBody));

      // Boss(§6.4 挑戰前可看完整情報;§6.6.2 前緣大陸可重複挑戰)
      const boss = (QF.data.BOSSES || []).find((b) => b.大陸 === id);
      if (boss) {
        const def = boss.def || 0;
        const mit = Math.round(QF.data.CONFIG.combat.mitigation(def) * 100);
        const canRepeat = P.canRepeatBoss(id);
        const canFight = st.explore >= M.boss && (!st.bossDefeated || canRepeat);
        const blocked = st.bossDefeated ? P.repeatBlockedReason(id) : null;
        const rows = [
          C.h('div', { class: 'boss-row' }, [
            C.h('div', { class: 'boss-emoji', text: boss.圖示 || '☠' }),
            C.h('div', { class: 'boss-info' }, [
              C.h('div', { class: 'boss-name', text: boss.名稱 }),
              C.h('div', { class: 'muted small', text: `HP ${boss.hp.toLocaleString()} · 建議 Lv.${boss.預期等級}`
                + (def ? QF.i18n.fmt(' · 防禦 {d}(−{p}%)', { d: def, p: mit }) : '') }),
            ]),
            C.h('button', { class: 'btn boss-info-btn', text: '情報', onClick: () => openBossInfo(boss, canFight, canRepeat) }),
            st.bossDefeated ? C.h('span', { class: 'wm-status st-conq', text: '已擊破' }) : null,
            canFight
              ? C.h('button', { class: 'btn danger', text: st.bossDefeated ? '再戰' : '挑戰', onClick: () => tryFight(boss) })
              : (st.bossDefeated ? null : C.h('span', { class: 'muted small', text: '探索度 90%' })),
          ]),
        ];
        // 重複挑戰的規則對玩家不是自明的,直接寫在卡片上,不要讓人打完才發現關掉了
        if (canRepeat) rows.push(C.h('div', { class: 'muted small', text: '可重複挑戰(不限次數)。推進到下個大陸或踏入攻略塔後,此關主將關閉重複挑戰。' }));
        else if (blocked) rows.push(C.h('div', { class: 'muted small', text: blocked }));
        page.appendChild(C.h('div', { class: 'card sect boss-card' }, [C.h('h3', { text: '大陸關主' })].concat(rows)));
      }

      // 掉落圖鑑
      const pool = (QF.data.GACHA_POOLS || {})[id] || [];
      if (pool.length) {
        const drops = C.h('div', { class: 'drops' });
        pool.filter((it) => it.稀有度 !== '禁忌').forEach((it) => {
          const got = S.save.codex.weapons.includes(it.id) || S.save.codex.pets.includes(it.id);
          drops.appendChild(C.h('span', { class: 'drop r-' + rarClass(it.稀有度) + (got ? '' : ' silh') },
            got ? (it.圖示 + ' ' + it.名稱) : '？？？'));
        });
        page.appendChild(C.h('div', { class: 'card sect' }, [C.h('h3', { text: '掉落圖鑑' }), drops]));
      }

      container.appendChild(page);
    }

    function mstone(label, thr, explore, done) {
      const state = done ? 'done' : (explore >= thr ? 'ready' : 'lock');
      return C.h('span', { class: 'mstone ' + state, text: label + (done ? ' ✓' : ' ' + thr + '%') });
    }
    function rarClass(n) { return ({ 普通: 'common', 稀有: 'rare', 史詩: 'epic', 傳說: 'legend' })[n] || 'common'; }
    /** 挑戰前的完整情報彈窗;可挑戰時直接從彈窗開打。重複挑戰改顯示重複掉落表 */
    function openBossInfo(boss, canFight, isRepeat) {
      const st = S.char().continents[id] || {};
      C.bossInfoPopup(boss, {
        repeat: isRepeat,
        rewards: isRepeat ? QF.systems.combat.bossRepeatRewards(boss) : null,
        onFight: canFight ? () => tryFight(boss) : null,
        fightText: st.bossDefeated ? '再戰' : '挑戰',
        note: canFight
          ? (isRepeat ? '重複挑戰不再給圖紙/防具/抽卡券,只給消耗性素材。' : null)
          : (st.bossDefeated ? P.repeatBlockedReason(id) : '探索度達 90% 後開放挑戰。'),
      });
    }
    function tryFight(boss) {
      const c = S.char();
      if (c.ap < 1) { C.toast('AP 不足,先完成任務累積戰意', 'error'); return; }
      const r = QF.systems.combat.start({ kind: 'continent', id: boss.id });
      if (!r.ok) { C.toast(r.msg, 'error'); return; }
      QF.ui.router.goto('battle', { bossRef: { kind: 'continent', id: boss.id }, back: id });
    }

    const handler = () => draw();
    const names = ['save:written', 'task:completed', 'explore:milestone', 'challenge:changed', 'instructor:done', 'continent:changed'];
    names.forEach((e) => evs.on(e, handler));
    this._off = () => names.forEach((e) => evs.off(e, handler));
    draw();
  },
};
