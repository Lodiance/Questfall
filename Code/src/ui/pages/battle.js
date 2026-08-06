/**
 * Boss 戰(§6.4、§14):Boss HP、玩家 ATK/AP、6 技能格(顯示預估傷害)、
 * 點技能格即出招、戰鬥記錄、增益/減益、撤退、結算。
 *
 * §6.6.1:結算是「頁面狀態」而非彈窗 —— 舊版把勝利結果放進全域 #modal-layer,
 * 任何同時開啟的疊層(如雲端衝突彈窗)都會無聲清掉它,結算函式一拋錯更是直接
 * 讓結算畫面永遠不出現,玩家只看到畫面卡在最後一招。
 */
QF.ui.pages.battle = {
  render(container, params) {
    const C = QF.ui.components, S = QF.core.state, K = QF.systems.combat, P = QF.systems.progression;
    const back = (params && params.back) || S.char().currentContinent || 'c1';
    const goBack = () => back === 'tower' ? QF.ui.router.goto('tower') : QF.ui.router.goto('continent', { id: back });

    let resultView = null;   // 有值 = 目前顯示結算畫面
    let timer = null;        // 最後一擊 → 結算畫面的過場
    let settling = false;    // 本頁正在結算(過場中),battle:end 由本頁自己處理
    let disposed = false;

    if (!K.battle) {
      if (params && params.bossRef) {
        const r = K.start(params.bossRef);
        if (!r.ok) { C.toast(r.msg, 'error'); goBack(); return; }
      } else if (K.lastResult) {
        resultView = K.lastResult; // 切走再回來:補顯示上一場結算,而不是空白或彈回
      } else { QF.ui.router.goto('worldmap'); return; }
    }

    function draw() {
      if (disposed) return;
      if (resultView) return drawResult(resultView);
      const b = K.battle;
      if (!b) { // 沒有戰鬥也沒有結算可顯示 → 不要停在死畫面
        if (K.lastResult) { resultView = K.lastResult; return drawResult(resultView); }
        goBack(); return;
      }
      container.innerHTML = '';
      const atk = P.totalATK();
      const page = C.h('div', { class: 'page battle' });
      const over = !!b.result;

      // Boss
      const hpPct = b.bossHp / b.maxHp * 100;
      page.appendChild(C.h('div', { class: 'boss-head' }, [
        C.h('div', { class: 'boss-title' }, [C.h('span', { text: (b.boss.圖示 || '☠') + ' ' + b.boss.名稱 }), C.h('span', { class: 'muted small', text: b.bossRef.kind === 'tower' ? '塔層主' : '大陸關主' })]),
        C.h('div', { class: 'bar-label' }, [C.h('span', { text: 'HP' }), C.h('span', { text: Math.max(0, Math.round(b.bossHp)).toLocaleString() + ' / ' + b.maxHp.toLocaleString() })]),
        C.h('div', { class: 'bar boss-hp' }, [C.h('div', { class: 'bar-fill', style: { width: Math.max(0, hpPct) + '%' } })]),
        b.baseDef ? C.h('div', { class: 'muted small', text: QF.i18n.fmt('防禦力 {d}(減傷 {p}%)', {
          d: Math.max(0, b.baseDef - (b.defDown || 0)),
          p: Math.round(QF.data.CONFIG.combat.mitigation(Math.max(0, b.baseDef - (b.defDown || 0))) * 100),
        }) }) : null,
        effectsRow(b),
      ]));

      // log
      const log = C.h('div', { class: 'battle-log' });
      if (!b.log.length) log.appendChild(C.h('div', { class: 'muted small', text: '點技能格出招。無敵方攻擊,純攻略。' }));
      b.log.forEach((l) => log.appendChild(C.h('div', { html: `你使用 <b>${l.name}</b>,造成 <span class="dmg">${l.dmg.toLocaleString()}</span> 傷害。`
        + (l.dot ? ` 灼傷 <span class="dmg">${l.dot.toLocaleString()}</span>。` : '') })));
      page.appendChild(log);

      // status
      page.appendChild(C.h('div', { class: 'battle-status' }, [
        C.h('span', { class: 'muted', html: `總攻擊力 <b>${atk}</b>` }),
        C.h('span', { class: 'muted', html: `本場 AP <b class="ap-val">${b.apSpent}</b> / ${b.apCap}` }),
      ]));

      // skill slots(§7.1.1 冷卻中顯示剩餘招數並灰化;ⓘ 開技能說明)
      const grid = C.h('div', { class: 'skill-grid' });
      K.loadout().forEach((sk) => {
        const est = K.estimate(sk.id);
        const cd = K.cdLeft(sk.id);
        const ready = K.skillReady(sk);
        // AP 一律走 apCostOf:秘術師/月蝕有 AP 折扣,用原始 AP消耗 判斷會把付得起的技能誤鎖
        const apCost = K.apCostOf(sk);
        const afford = b.apSpent + apCost <= b.apCap;
        const usable = ready && afford && !over;
        const meta = cd === Infinity ? '本場已用過'
          : cd > 0 ? QF.i18n.fmt('冷卻 {n} 招', { n: cd })
            : `AP${apCost} · ×${sk.倍率}` + (K.cdOf(sk) ? QF.i18n.fmt(' · CD{n}', { n: K.cdOf(sk) }) : '');
        // 外層保留整格可點(出招),ⓘ 以 stopPropagation 攔下自己的點擊 → 看說明不會誤觸出招。
        // 外層改用 div(button 不可巢狀 button),故補回 role/tabindex 維持鍵盤可操作。
        grid.appendChild(C.h('div', { class: 'skill-slot' + (usable ? '' : ' disabled') + (cd > 0 ? ' cooling' : ''),
          role: 'button', tabindex: usable ? '0' : '-1', 'aria-disabled': usable ? null : 'true',
          onClick: usable ? () => cast(sk.id) : null,
          onKeydown: usable ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cast(sk.id); } } : null }, [
          C.h('button', { class: 'sk-info', 'aria-label': '技能說明', text: 'ⓘ',
            onClick: (e) => { if (e && e.stopPropagation) e.stopPropagation(); C.skillInfoPopup(sk, { battle: b }); } }),
          C.h('div', { class: 'sk-name', text: sk.名稱 }),
          C.h('div', { class: 'sk-meta', text: meta }),
          C.h('div', { class: 'sk-est', text: ready ? '≈ ' + est.toLocaleString() : '—' }),
        ]));
      });
      page.appendChild(grid);

      const actions = [];
      // 所有技能都在冷卻 → 允許等待一招(不耗 AP,但什麼都沒打到),避免卡死(§7.1.1)
      if (!over && K.canRest()) actions.push(C.h('button', { class: 'btn primary', text: '等待冷卻', onClick: () => { K.rest(); draw(); } }));
      actions.push(over
        ? C.h('span', { class: 'muted small', text: '結算中…' })
        : C.h('button', { class: 'btn', text: '撤退', onClick: () => finish('lose') }));
      page.appendChild(C.h('div', { class: 'form-actions' }, actions));

      container.appendChild(page);
    }

    function effectsRow(b) {
      const chips = [];
      b.effects.forEach((e) => {
        if (e.type === 'debuff_amp') chips.push(C.h('span', { class: 'fx-chip buff', text: `增傷 +${Math.round(e.value * 100)}% ·剩${e.remaining}` }));
        if (e.type === 'def_down') chips.push(C.h('span', { class: 'fx-chip debuff', text: `破甲 −${e.value} DEF ·剩${e.remaining}` }));
      });
      (b.dots || []).forEach((d) => chips.push(C.h('span', { class: 'fx-chip debuff', text: `灼傷 ·剩${d.remaining}` })));
      if (b.critMark) chips.push(C.h('span', { class: 'fx-chip buff', text: `下招暴擊 ×${b.critMark}` }));
      if (b.comboStack > 0) chips.push(C.h('span', { class: 'fx-chip', text: `連段 +${Math.round(b.comboStack * 100)}%` }));
      if (b.pendingSelfStun) chips.push(C.h('span', { class: 'fx-chip debuff', text: `硬直 下招 −${Math.round(b.pendingSelfStun * 100)}%` }));
      if (b.pendingDouble) chips.push(C.h('span', { class: 'fx-chip buff', text: '下招 ×2' }));
      return C.h('div', { class: 'fx-row' }, chips);
    }

    function cast(skillId) {
      const r = K.useSkill(skillId);
      if (!r.ok) { C.toast(r.msg || '無法出招', 'error'); return; }
      draw(); // 先把最後一擊畫出來(HP 歸零 + 進戰鬥紀錄),再決定要不要結算
      if (r.result) finish(r.result);
    }

    /** 結算:獎勵立刻入帳(切頁也不會遺失),畫面切換稍等一拍讓玩家看見最後一擊 */
    function finish(result) {
      if (settling) return;
      settling = true;
      const res = K.settle(result);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; settling = false; if (disposed) return; resultView = res; draw(); }, 650);
    }

    function drawResult(res) {
      container.innerHTML = '';
      const win = res.result === 'win';
      const boss = res.boss || {};
      const page = C.h('div', { class: 'page battle-result' });

      page.appendChild(C.h('div', { class: 'result-banner ' + (win ? 'win' : 'lose') }, [
        C.h('div', { class: 'result-icon', text: win ? '⚔' : '💀' }),
        C.h('div', { class: 'result-title', text: win ? '勝利!' : '戰敗' }),
        C.h('div', { class: 'result-sub muted', text: win
          ? (res.repeat ? QF.i18n.fmt('再次擊破 {n}!', { n: boss.名稱 || '關主' })
            : (boss.名稱 ? `擊破 ${boss.名稱}!` : '擊破關主!'))
          : `${boss.名稱 || 'Boss'} 滿血重生,可再次挑戰。` }),
      ]));

      if (res.error) {
        page.appendChild(C.h('div', { class: 'card sect' }, [
          C.h('p', { class: 'muted small', text: '獎勵已入帳,但結算明細顯示異常。可到背包/世界地圖確認進度。' }),
        ]));
      } else if (win) {
        const r = res.rewards || {};
        const rows = [];
        const add = (k, v) => { if (v) rows.push(C.h('div', { class: 'cost-row' }, [C.h('span', { class: 'cost-k', text: k }), C.h('span', { class: 'cost-v', text: '+' + v.toLocaleString() })])); };
        add('💰 金幣', r.gold); add('🪨 強化石', r.stones); add('💠 稀有強化石', r.rareStones);
        // 重複挑戰不發抽卡券,這裡不能沿用「沒有就補預設值」的寫法,否則會顯示根本沒拿到的券
        if (!res.repeat) add('🎟 抽卡券', r.tickets || (res.tower ? res.tower.tickets : QF.data.CONFIG.gacha.ticketRewards.continentBoss));
        if (r.blueprint) rows.push(C.h('div', { class: 'cost-row' }, [C.h('span', { class: 'cost-k', text: '📜 設計圖紙' }), C.h('span', { class: 'cost-v', text: '×1' })]));
        if (r.armorDropped) { const it = QF.systems.forge.itemRef(r.armorDropped); if (it) rows.push(C.h('div', { class: 'cost-row' }, [C.h('span', { class: 'cost-k', text: (it.圖示 || '🛡') + ' 防具' }), C.h('span', { class: 'cost-v', text: it.名稱 })])); }
        // 逐項列出材料:重複挑戰的精魂/稀有石是重點掉落,併成一行「製作材料 N」會看不到
        for (const m in (r.materials || {})) add(C.bossDropLabel(m), r.materials[m]);
        if (!rows.length) rows.push(C.h('div', { class: 'muted small', text: '這次沒有掉落。' }));
        page.appendChild(C.h('div', { class: 'card sect' }, [C.h('h3', { text: '獲得獎勵' }), C.h('div', { class: 'cost-box' }, rows)]));
        if (res.tower) {
          page.appendChild(C.h('div', { class: 'card sect' }, [C.h('p', { class: 'muted small',
            text: res.final ? '攻略塔 100 層全數通關!' : `已推進至第 ${res.tower.floor + 1} 層。` })]));
        }
      } else {
        page.appendChild(C.h('div', { class: 'card sect' }, [C.h('div', { class: 'cost-box' }, [
          C.h('div', { class: 'cost-row' }, [C.h('span', { class: 'cost-k', text: '⚡ AP 損耗' }), C.h('span', { class: 'cost-v cost-res', text: '−' + (res.loss || 0) })]),
          C.h('div', { class: 'cost-row' }, [C.h('span', { class: 'cost-k', text: '其餘 AP' }), C.h('span', { class: 'cost-v', text: '退回戰意槽' })]),
        ])]));
      }

      const actions = [];
      // 戰敗可再挑戰;重複挑戰勝利也直接給「再戰」,不必繞回大陸頁(§6.6.2 不限次數)
      const canRefight = res.bossRef && (!win || (res.repeat && P.canRepeatBoss(boss.大陸)));
      if (canRefight) {
        actions.push(C.h('button', { class: 'btn primary', text: win ? '再戰' : '再次挑戰', onClick: () => {
          const r = K.start(res.bossRef);
          if (!r.ok) { C.toast(r.msg, 'error'); return; }
          resultView = null; draw();
        } }));
      }
      actions.push(C.h('button', { class: 'btn' + (win ? ' primary' : ''), text: back === 'tower' ? '返回攻略塔' : '返回大陸',
        onClick: () => { K.clearResult(); goBack(); } }));
      page.appendChild(C.h('div', { class: 'form-actions' }, actions));

      container.appendChild(page);
    }

    // 其他路徑結束戰鬥時(非本頁觸發)也要切到結算畫面
    const onEnd = (res) => { if (disposed || settling || resultView) return; resultView = res; draw(); };
    QF.core.events.on('battle:end', onEnd);
    this._off = () => { disposed = true; if (timer) clearTimeout(timer); QF.core.events.off('battle:end', onEnd); };

    draw();
  },
};
