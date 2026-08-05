/**
 * 新手指南(遊戲內精簡版;完整版見 Doc/beginner-guide.md)
 * 文字沿用 i18n 管道:繁體為原文、簡體自動轉換、英文由 i18n_en 的 dict 對照。
 * params.first = true 時顯示為「首次進入」語氣並在底部提供開始按鈕。
 */
QF.ui.pages.guide = {
  render(container, params) {
    const C = QF.ui.components;
    const first = !!(params && params.first);
    container.innerHTML = '';
    const page = C.h('div', { class: 'page guide' });

    page.appendChild(C.h('div', { class: 'toolbar' }, [
      C.h('div', { class: 'toolbar-title', text: '新手指南' }),
      C.h('button', { class: 'btn', text: '關閉', onClick: () => QF.ui.router.goto('home') }),
    ]));

    page.appendChild(C.h('div', { class: 'guide-lead' }, [
      C.h('div', { class: 'guide-crest', text: '🗡️' }),
      C.h('p', { text: '把你現實生活的待辦事項,變成一場冒險。你完成的每一件事,都會讓你的角色真的變強。' }),
    ]));

    /* 1. 三分鐘上手 */
    const steps = [
      ['建立一個任務', '在「任務」頁按「＋ 新增」。寫下你今天真的要做的一件事。'],
      ['選一個難度', '依這件事大概要花多久來選。不確定就選青銅或白銀,寧可低估。'],
      ['做完,然後打勾', '按下勾的瞬間會揭曉獎勵:EXP、金幣、戰意,還有機率掉落強化石。'],
    ];
    page.appendChild(C.h('div', { class: 'card sect' }, [
      C.h('h3', { text: '三分鐘上手' }),
      C.h('div', { class: 'g-steps' }, steps.map(([t, d]) => C.h('div', { class: 'g-step' }, [
        C.h('b', { text: t }), C.h('span', { class: 'muted small', text: d }),
      ]))),
      C.h('p', { class: 'muted small', style: { margin: '10px 0 0' },
        text: '其餘系統(職業、抽卡、攻略塔)會隨等級慢慢開放,不需要一開始就懂。' }),
    ]));

    /* 2. 核心循環 */
    page.appendChild(C.h('div', { class: 'card sect' }, [
      C.h('h3', { text: '核心循環' }),
      C.h('div', { class: 'g-loop' }, [
        C.h('span', { class: 'g-node', text: '完成現實任務' }), C.h('span', { class: 'g-arw', text: '→' }),
        C.h('span', { class: 'g-node exp', text: 'EXP · 金幣' }), C.h('span', { class: 'g-arw', text: '→' }),
        C.h('span', { class: 'g-node ap', text: '累積戰意' }), C.h('span', { class: 'g-arw', text: '→' }),
        C.h('span', { class: 'g-node gold', text: '挑戰 Boss' }), C.h('span', { class: 'g-arw', text: '→' }),
        C.h('span', { class: 'g-node', text: '裝備變強' }),
      ]),
      C.h('p', { class: 'muted small', style: { margin: '8px 0 0' },
        text: '唯一的能量來源是你真的完成了什麼,沒辦法靠一直點按鈕推進度。' }),
    ]));

    /* 3. 難度怎麼選 */
    const DIFFS = [
      ['青銅', '15 分鐘內', '回一封信、倒垃圾'],
      ['白銀', '15–45 分鐘', '整理桌面、採買'],
      ['黃金', '45 分–2 小時', '背 50 個單字'],
      ['鑽石', '2–5 小時', '寫報告草稿'],
      ['史詩', '5–12 小時 / 跨日', '完成論文一章'],
      ['神話', '數日的大型工程', '完成整份論文'],
    ];
    const diffCard = C.h('div', { class: 'card sect' }, [
      C.h('h3', { text: '難度怎麼選' }),
      C.h('p', { class: 'muted small', text: '判準只有一個:實際要花多少時間。' }),
    ]);
    DIFFS.forEach(([d, time, eg]) => diffCard.appendChild(C.h('div', { class: 'g-diff' }, [
      C.h('span', { class: C.diffClass(d), text: d }),
      C.h('span', { class: 'g-time', text: time }),
      C.h('span', { class: 'muted small g-eg', text: eg }),
    ])));
    diffCard.appendChild(C.h('div', { class: 'g-tip', text: '別灌水。難度愈高獎勵愈好,但把倒垃圾設成神話,你只是在騙自己。這個遊戲唯一的對手是你自己。' }));
    page.appendChild(diffCard);

    /* 4. 你會拿到什麼 */
    const RES = [
      ['⭐', 'EXP', '升等。每 10 級換一個稱號。'],
      ['💰', '金幣', '強化裝備、轉職用。'],
      ['⚔️', '戰意 AP', '打 Boss 的燃料。'],
      ['🧭', '探險值', '每 100 點換 1 張抽卡券。'],
      ['🪨', '強化石', '有機率掉落,強化武器用。'],
      ['🔥', '連續達成', '每天完成至少一項任務 +1%,最多 +30%。'],
    ];
    page.appendChild(C.h('div', { class: 'card sect' }, [
      C.h('h3', { text: '你會拿到什麼' }),
      C.h('div', { class: 'g-grid' }, RES.map(([ic, t, d]) => C.h('div', { class: 'g-tile' }, [
        C.h('div', { class: 'g-ic', text: ic }), C.h('b', { text: t }), C.h('p', { class: 'muted small', text: d }),
      ]))),
      C.h('p', { class: 'muted small', style: { margin: '10px 0 0' },
        text: '獎勵在建立任務時就暗中擲定,完成才揭曉,且有機率出現額外 Bonus。' }),
    ]));

    /* 5. 任務四型 */
    const TYPES = [
      ['一次性', '做完就結束的事。'],
      ['每日', '每天要做的習慣。可指定星期幾;設了截止日就只到那天為止。'],
      ['週期', '每隔幾天做一次,例如每 3 天運動。'],
      ['母任務', '任何任務都能掛子任務成為大目標;子任務全完成後自動結算(也可改成親手按下結算)。'],
    ];
    page.appendChild(C.h('div', { class: 'card sect' }, [
      C.h('h3', { text: '任務的四種類型' }),
      ...TYPES.map(([t, d]) => C.h('div', { class: 'kv g-kv' }, [
        C.h('span', { text: t }), C.h('span', { class: 'muted small', text: d }),
      ])),
      C.h('p', { class: 'muted small', style: { margin: '10px 0 0' },
        text: '把大事拆成母任務加子任務,是這個遊戲最好用的地方。' }),
    ]));

    /* 6. 新手順序建議 */
    page.appendChild(C.h('div', { class: 'card sect' }, [
      C.h('h3', { text: '接下來做什麼' }),
      C.h('div', { class: 'g-tip', text: '先固定每天完成任務把等級推上去,Lv.5 選職業,有券再抽卡,拿到好武器再談強化。不用急著什麼都碰。' }),
      C.h('p', { class: 'muted small', style: { margin: '4px 0 0' },
        text: '進度會存在雲端,手機和電腦登入同一帳號即可接續;在好友頁交換好友碼就能一起上排行榜。' }),
    ]));

    page.appendChild(C.h('div', { class: 'form-actions', style: { marginTop: '4px' } }, [
      C.h('button', { class: 'btn primary', text: first ? '開始冒險' : '關閉',
        onClick: () => QF.ui.router.goto(first ? 'tasks' : 'home') }),
    ]));

    container.appendChild(page);
  },
};
