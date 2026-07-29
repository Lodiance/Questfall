/**
 * 技能/職業 公會頁(§7、§8、§14):轉職(不可逆確認/卷軸)、職業技能線進度、
 * 6 格出戰配置(點選)、教官/通用技能一覽。
 */
QF.ui.pages.guild = {
  render(container) {
    const C = QF.ui.components, S = QF.core.state, X = QF.systems.classes, K = QF.systems.combat, evs = QF.core.events;
    function passiveText(p) {
      const v = p.value;
      return ({
        exp_all: `全任務 EXP +${Math.round(v * 100)}%`, epic_ap_bonus: `史詩任務 AP +${v}`,
        combo_stack_amp: `連段效果 +${Math.round(v * 100)}%`, boss_dmg: `Boss 戰全傷害 +${Math.round(v * 100)}%`,
        daily_gold: `每日任務金幣 +${Math.round(v * 100)}%`, small_exp_mult: `小型任務 EXP ×${v}`,
        stone_rate_add: `強化石掉率 +${Math.round(v * 100)}%`, instructor_ap_discount: `教官技能 AP −${v}`,
      })[p.type] || '';
    }

    function draw() {
      const c = S.char();
      container.innerHTML = '';
      const page = C.h('div', { class: 'page guild' });
      page.appendChild(C.h('div', { class: 'toolbar' }, [C.h('div', { class: 'toolbar-title', text: '技能 / 職業' })]));

      // 職業卡
      const cls = c.class ? X.classById(c.class) : null;
      const passiveActive = !!X.activePassive();
      page.appendChild(C.h('div', { class: 'class-card' }, [
        C.h('div', { class: 'class-head' }, [
          C.h('div', { class: 'class-name', text: cls ? cls.名稱 : '流浪者' }),
          c.level >= QF.data.CONFIG.classChange.minLevel
            ? C.h('button', { class: 'btn', text: c.class ? '轉職' : '選擇職業', onClick: () => openClassModal() })
            : C.h('span', { class: 'muted small', text: 'Lv.5 起可選職' }),
        ]),
        cls ? C.h('div', { class: 'class-passive' + (passiveActive ? ' on' : '') },
          [C.h('span', { text: '流派被動:' + passiveText(cls.被動) }),
           C.h('span', { class: 'muted small', raw: true,
             text: passiveActive ? QF.i18n.t('✓ 生效中')
               : QF.i18n.fmt('需裝備本職武器({w})', { w: QF.i18n.t(cls.武器類型) }) })])
          : C.h('div', { class: 'muted small', text: '無職業被動。Lv.5 起於此選職。' }),
      ]));

      // 上位職晉升(§8.4)
      const upg = c.class ? X.upgradeFor(c.class) : null;
      if (upg) {
        const r = X.promoteReqs(upg);
        page.appendChild(C.h('div', { class: 'card sect' }, [
          C.h('h3', { text: '上位職晉升 → ' + upg.名稱 }),
          C.h('div', { class: 'muted small', style: { marginBottom: '8px' }, text: '繼承本職技能,強化被動:' + passiveText(upg.被動) }),
          C.h('div', { class: 'kv' }, [C.h('span', { text: '擊破霧隱古森 Boss' }), C.h('span', { text: r.c4 ? '✓' : '未達' })]),
          C.h('div', { class: 'kv' }, [C.h('span', { text: '本職大型以上任務' }), C.h('span', { text: r.big + ' / ' + r.bigNeed })]),
          C.h('div', { class: 'kv' }, [C.h('span', { text: '精魂' }), C.h('span', { text: r.ess + ' / ' + r.essNeed })]),
          C.h('div', { class: 'form-actions left' }, [C.h('button', { class: 'btn' + (r.ok ? ' primary' : ''), text: '晉升為 ' + upg.名稱, onClick: () => {
            if (!r.ok) { const rr = X.promote(upg.id); if (!rr.ok) C.toast(rr.msg, 'error'); return; }
            C.confirmAction({ tier: 1, danger: true, title: '晉升為「' + upg.名稱 + '」?',
              message: '消耗 <b>精魂 ×' + r.essNeed + '</b>。晉升後<span style="color:#f0a0a0">無法退回基礎職</span>。', okText: '晉升' },
              () => { const rr = X.promote(upg.id); if (!rr.ok) C.toast(rr.msg, 'error'); else C.toast('晉升為 ' + upg.名稱 + '!', 'success'); });
          } })]),
        ]));
      }

      // 職業技能線
      if (cls && cls.skills && cls.skills.length) {
        const owned = c.skillsOwned.class || [];
        const line = C.h('div', { class: 'card sect' }, [C.h('h3', { text: '職業技能線' })]);
        const cond = ['轉職即得', `以本職完成 ${QF.data.CONFIG.classSkillUnlock.skill2Tasks} 任務(${Math.min(c.classTaskCounter, 30)}/30)`, '以本職擊破任一 Boss'];
        cls.skills.forEach((s, i) => {
          const got = owned.includes(s.id);
          line.appendChild(C.h('div', { class: 'kv' }, [
            C.h('span', { text: (got ? '✓ ' : '🔒 ') + s.名稱 + ` · AP${s.AP消耗} ×${s.倍率}` }),
            C.h('span', { class: 'muted small', text: got ? '已習得' : cond[i] }),
          ]));
        });
        page.appendChild(line);
      }

      // 出戰配置
      page.appendChild(loadoutPanel(c));

      container.appendChild(page);
    }

    function loadoutPanel(c) {
      const max = X.maxSlots();
      const load = (c.skillLoadout || []).slice(0, max);
      const panel = C.h('div', { class: 'card sect' }, [
        C.h('h3', { text: `出戰配置(${load.length}/${max})` }),
        C.h('div', { class: 'muted small', style: { marginBottom: '8px' }, text: '點配置中技能移除;點下方技能加入。' }),
      ]);
      const slots = C.h('div', { class: 'skill-grid' });
      for (let i = 0; i < max; i++) {
        const id = load[i];
        const sk = id ? K.skillById(id) : null;
        slots.appendChild(sk
          ? C.h('button', { class: 'skill-slot', onClick: () => X.setLoadout(load.filter((x) => x !== id)) },
              [C.h('div', { class: 'sk-name', text: sk.名稱 }), C.h('div', { class: 'sk-meta', text: `AP${sk.AP消耗} ×${sk.倍率}` })])
          : C.h('div', { class: 'skill-slot empty', text: '＋' }));
      }
      panel.appendChild(slots);

      panel.appendChild(C.h('div', { class: 'muted small', style: { margin: '10px 0 6px' }, text: '可用技能' }));
      const pool = C.h('div', { class: 'skill-pool' });
      X.ownedSkills().forEach((sk) => {
        const inLoad = load.includes(sk.id);
        const src = sk.來源 && sk.來源.startsWith('教官') ? '教' : (sk.來源 === '通用' ? '通' : '職');
        pool.appendChild(C.h('button', { class: 'sk-chip' + (inLoad ? ' on' : ''),
          onClick: () => { if (inLoad) X.setLoadout(load.filter((x) => x !== sk.id)); else if (load.length < max) X.setLoadout([...load, sk.id]); else C.toast('配置已滿'); } },
          [C.h('span', { class: 'sk-src', text: src }), ' ' + sk.名稱]));
      });
      panel.appendChild(pool);
      return panel;
    }

    function openClassModal() {
      const c = S.char();
      const list = C.h('div', { class: 'form' }, [C.h('h3', { text: c.class ? '轉職(不可逆)' : '選擇職業' })]);
      if (c.class) list.appendChild(C.h('div', { class: 'reward-note', text: `平行轉職不可逆,且職業技能重新收集。卷軸費用:${X.scrollPrice().toLocaleString()} 金幣(現有 ${c.gold.toLocaleString()})。` }));
      (QF.data.CLASSES || []).forEach((cl) => {
        const isCur = c.class === cl.id;
        list.appendChild(C.h('div', { class: 'class-opt' + (isCur ? ' cur' : ''), onClick: isCur ? null : () => pick(cl) }, [
          C.h('div', {}, [C.h('div', { class: 'co-name', text: cl.名稱 + '(' + cl.武器類型 + ')' }),
            C.h('div', { class: 'muted small', text: passiveText(cl.被動) })]),
          isCur ? C.h('span', { class: 'tag-eq', text: '目前' }) : C.h('span', { class: 'muted', text: '›' }),
        ]));
      });
      (c.hiddenClassesUnlocked || []).forEach((hid) => {
        const h = X.classById(hid); if (!h) return; const isCur = c.class === hid;
        list.appendChild(C.h('div', { class: 'class-opt' + (isCur ? ' cur' : ''), onClick: isCur ? null : () => pick(h) }, [
          C.h('div', {}, [C.h('div', { class: 'co-name', text: '★ ' + h.名稱 + '(' + h.武器類型 + ')' }), C.h('div', { class: 'muted small', text: '隱藏職業 · 技能線待後續版本' })]),
          isCur ? C.h('span', { class: 'tag-eq', text: '目前' }) : C.h('span', { class: 'muted', text: '›' }),
        ]));
      });
      list.appendChild(C.h('div', { class: 'form-actions' }, [C.h('button', { class: 'btn ghost', text: '關閉', onClick: () => close() })]));
      const close = C.modal(list, { fullPage: true, title: '選擇職業' });

      function pick(cl) {
        const doIt = () => { const r = X.changeClass(cl.id); if (!r.ok) C.toast(r.msg, 'error'); else { close(); C.toast('已轉職為 ' + cl.名稱, 'success'); } };
        if (c.class) {
          const price = X.scrollPrice();
          C.confirmAction({ tier: 1, danger: true, title: `轉職為「${cl.名稱}」?`,
            message: '將重置職業技能配置,消耗 <b>金幣 ×' + QF.core.utils.fmt(price) + '</b>。<span style="color:#f0a0a0">此動作不可逆</span>。', okText: '轉職' }, doIt);
        } else doIt();
      }
    }

    const handler = () => draw();
    const names = ['class:changed', 'loadout:changed', 'skill:unlocked', 'forge:changed', 'save:written'];
    names.forEach((e) => evs.on(e, handler));
    this._off = () => names.forEach((e) => evs.off(e, handler));
    draw();
  },
};
