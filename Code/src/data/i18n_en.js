/**
 * English — 整句對照表。key 為繁體原文。
 * 未列入的字串會自動 fallback 顯示中文,因此可分批補齊、隨時上線。
 * 術語取 RPG 慣例而非直譯:任務=Quest、抽卡=Summon、圖鑑=Codex、拆解/分解=Salvage。
 */
(() => {
  const dict = {
    /* ---- 導覽 / 頁面標題 ---- */
    主頁: 'Home', 任務: 'Quests', 世界: 'World', 抽卡: 'Summon', 背包: 'Bag',
    公會: 'Guild', 圖鑑: 'Codex', 設定: 'Settings', 好友: 'Friends',
    冒險者主頁: 'Adventurer', 任務管理: 'Quests', 世界地圖: 'World Map',
    '背包/鍛造': 'Bag / Forge', '技能/職業': 'Skills / Class', 中央攻略塔: 'Central Tower',
    發布任務: 'Create Quest', 匯入任務: 'Import Quests', 大陸: 'Continent',
    攻略塔: 'Tower', 裝備詳情: 'Equipment', '裝備詳情 ›': 'Equipment ›',

    /* ---- 通用按鈕 ---- */
    確認: 'OK', 取消: 'Cancel', 返回: 'Back', 關閉: 'Close', 稍後: 'Later',
    儲存: 'Save', 刪除: 'Delete', 編輯: 'Edit', 封存: 'Archive', 解除封存: 'Unarchive',
    '↩ 解除封存': '↩ Unarchive', '📦 封存': '📦 Archive', '🗑 刪除': '🗑 Delete',
    複製: 'Copy', 比較: 'Compare', 匯入: 'Import', 匯出: 'Export', 重置: 'Reset',
    清空: 'Clear', 預覽: 'Preview', 接受: 'Accept', 拒絕: 'Decline',
    '＋ 新增': '+ New', '＋ 新增任務': '+ New Quest', 重新載入: 'Reload',
    '⬇ 安裝': '⬇ Install', 前往背包: 'Go to Bag', 前往匯入: 'Go to Import',
    '← 任務管理': '← Quests', 送出邀請: 'Send Request', 加好友: 'Add Friend',

    /* ---- 任務 ---- */
    名稱: 'Name', 類型: 'Type', 難度: 'Difficulty', 標籤: 'Tags', 描述: 'Notes',
    '描述(選填)': 'Notes (optional)', 截止日: 'Due date', 任務名稱: 'Quest name',
    '(無母任務)': '(No parent)', 今日任務: "Today's Quests", 完成任務: 'Completed',
    完成任務數: 'Quests completed', 任務完成: 'Quest complete', 預估耗時: 'Est. time',
    一次性: 'One-time', 每日: 'Daily', 週期: 'Recurring', 里程碑: 'Milestone',
    待辦: 'To do', 完成: 'Done', 全部: 'All', 逾期: 'Overdue',
    青銅: 'Bronze', 白銀: 'Silver', 黃金: 'Gold', 鑽石: 'Diamond', 史詩: 'Epic', 神話: 'Mythic',

    /* ---- 角色 / 成長 ---- */
    角色: 'Character', 稱號: 'Title', 公會階級: 'Guild Rank', 征服稱號: 'Conquest Titles',
    '戰意槽 AP': 'Morale (AP)', 總攻擊力: 'Total ATK', 材料掉率: 'Material drop rate', 無視防禦: 'Armor pierce',
    目前探索地: 'Currently exploring', 探索度: 'Exploration',
    連續達成: 'Streak', 目前: 'Current',

    /* ---- 裝備 / 鍛造 ---- */
    裝備: 'Equip', 卸下: 'Unequip', 已裝備: 'Equipped', 拆解: 'Salvage', 分解: 'Salvage',
    強化: 'Enhance', 突破: 'Breakthrough', 合成: 'Combine', 製作: 'Craft',
    突破材料: 'Breakthrough materials', 套裝突破: 'Set Breakthrough',
    收藏: 'Favorite', 出戰: 'Deploy', 出戰中: 'Deployed', 生效中: 'Active',
    武器: 'Weapons', 防具: 'Armor', 寵物: 'Pets', 材料: 'Materials', 總產出: 'Total yield',
    強化石: 'Enhance Stone', 稀有強化石: 'Rare Enhance Stone', 突破石: 'Breakthrough Stone',
    基礎材料: 'Base Materials', 製作材料: 'Crafting Materials', 精魂: 'Essence',
    普通: 'Common', 稀有: 'Rare', 傳說: 'Legendary', 禁忌: 'Forbidden',
    已卸下武器: 'Weapon unequipped', 已卸下防具: 'Armor unequipped',
    '突破成功!': 'Breakthrough success!', '合成成功!': 'Combine success!',
    已達強化上限: 'Enhance limit reached', 已達突破上限: 'Breakthrough limit reached',
    本場狀態: 'This battle', '本場 AP': 'Battle AP',
    /* Boss 情報 / 重複挑戰(§6.4、§6.6.2) */
    情報: 'Intel', 再戰: 'Fight again', 戰鬥情報: 'Battle intel', 'Boss 情報': 'Boss intel',
    首次擊破獎勵: 'First-kill rewards', 重複挑戰獎勵: 'Re-challenge rewards',
    防禦力: 'Defense', 建議等級: 'Recommended level', '本場 AP 上限': 'AP cap this battle',
    你的總攻擊力: 'Your total attack', '目前戰意(AP)': 'Current AP',
    '🛡 防具(隨機 1 件)': '🛡 Armor (1 random piece)',
    '這次沒有掉落。': 'Nothing dropped this time.',
    '重複挑戰不再給圖紙/防具/抽卡券,只給消耗性素材。':
      'Re-challenges no longer grant blueprints, armor, or tickets — consumable materials only.',
    '可重複挑戰(不限次數)。推進到下個大陸或踏入攻略塔後,此關主將關閉重複挑戰。':
      'Re-challengeable, with no limit. Beating the next continent’s boss or entering the Tower closes this one for good.',
    '已踏入攻略塔,大陸關主不再開放重複挑戰': 'You have entered the Tower — continent bosses can no longer be re-challenged',
    '已推進到更後面的大陸,此關主不再開放重複挑戰': 'You have pushed past this continent — its boss can no longer be re-challenged',
    '探索度達 90% 後開放挑戰。': 'Unlocks at 90% exploration.',
    '再次擊破 {n}!': 'Defeated {n} again!',
    '{d}(全傷害 −{p}%)': '{d} (−{p}% to all damage)',
    ' · 防禦 {d}(−{p}%)': ' · DEF {d} (−{p}%)',
    '{p}% 機率': '{p}% chance',
    '攻略塔 第 {n} 層 · {label}': 'Tower floor {n} · {label}',
    '本層探索度達 {n}% 後開放挑戰。': 'Unlocks at {n}% exploration on this floor.',
    '本場已用過,無法再使用。': 'Already used this battle — unavailable.',
    '冷卻中,還需 {n} 招才能再使用。': 'On cooldown — {n} more strike(s) before it is ready.',
    '本場可用 AP 不足(需 {need},剩 {left})。': 'Not enough AP this battle (needs {need}, {left} left).',
    '可使用 · 預估傷害 ≈ {d}': 'Ready · est. damage ≈ {d}',
    需先強化至目前上限才能突破: 'Enhance to the current limit before breaking through',
    '強化至 +{cap} 才能突破': 'Enhance to +{cap} to break through',

    /* ---- 抽卡 ---- */
    機率: 'Rates', '單抽 ×1': 'Single ×1', '十連 ×10': 'Ten-pull ×10',
    本次結果: 'Results', 抽卡券不足: 'Not enough tickets', 塔券: 'Tower Tickets',
    掉落圖鑑: 'Drop Codex',

    /* ---- 世界 / 戰鬥 ---- */
    大陸關主: 'Continent Boss', 冒險者挑戰: "Adventurer's Trial", 教官試煉: "Instructor's Trial",
    開始挑戰: 'Start', 撤退: 'Retreat', 挑戰: 'Challenge', 收集: 'Collect',
    已通過: 'Cleared', 已擊破: 'Defeated', 已通關: 'Completed', 切換駐紮: 'Move Camp',
    駐紮中: 'Camped', 駐紮塔: 'Camp at Tower', 目前層數: 'Current floor',
    已通過層: 'Floors cleared', 本層探索度: 'Floor exploration',
    'AP 不足': 'Not enough AP', 本場已用過: 'Already used this battle', '下招 ×2': 'Next ×2',

    /* ---- 職業 / 技能 ---- */
    選擇職業: 'Choose Class', 職業技能線: 'Class Skill Line', 可用技能: 'Available Skills',
    '流派被動:': 'Passive: ', 配置已滿: 'Loadout full', 無此職業: 'No such class',
    無此上位職: 'No such advanced class', 已是該職業: 'Already this class',
    尚未解鎖: 'Not unlocked', '🏅 徽章': '🏅 Badges',

    /* ---- 帳號 / 好友 ---- */
    帳號: 'Account', 登入: 'Sign in', 登出: 'Sign out', 註冊: 'Sign up',
    電子郵件: 'Email', 密碼: 'Password', 新密碼: 'New password',
    設定新密碼: 'Set new password', 確認新密碼: 'Confirm new password',
    密碼已更新: 'Password updated', 忘記密碼: 'Forgot password', 登入信箱: 'Signed in as',
    我的好友碼: 'My friend code', 好友排行榜: 'Friend Leaderboard', 請輸入好友碼: 'Enter a friend code',
    已成為好友: 'Now friends', 已拒絕: 'Declined', 好友邀請: 'Friend Requests',
    戰績碼: 'Battle Code', 我的戰績碼: 'My battle code', 好友戰績碼: "Friend's battle code",
    戰績碼無效: 'Invalid battle code',

    /* ---- 設定 / 存檔 ---- */
    存檔: 'Save Data', 遊戲: 'Game', 儲存名稱: 'Save name', 重置存檔: 'Reset save',
    存檔已匯入: 'Save imported', 即將開放: 'Coming soon',
    有新版本可用: 'A new version is available', '確認並更新': 'Confirm & update', '載入中…': 'Loading…', '處理中…': 'Processing…',
    '設定中…': 'Saving…', 已儲存: 'Saved', 未登入: 'Not signed in',
    '語言 / Language': 'Language',

    /* ---- 意見回饋 ---- */
    意見回饋: 'Feedback', 寫意見回饋: 'Write feedback',
    'Bug 回報、功能建議或其他想法,直接告訴我們。': 'Bug reports, feature requests, or any other thoughts — send them our way.',
    分類: 'Category', 內容: 'Message', '請描述你遇到的問題或建議…': 'Describe the issue or suggestion…',
    送出: 'Submit', '送出中…': 'Sending…', 請輸入具體內容: 'Please enter some details',
    '感謝回饋!': 'Thanks for the feedback!',
    '網路異常,請稍後再試': 'Network issue, please try again later',
    '送出失敗,請稍後再試': 'Failed to send, please try again later',
    'Bug 回報': 'Bug report', 功能建議: 'Feature request', 平衡調整: 'Balance', 其他: 'Other',
    '字數 {a} / {b}': '{a} / {b} characters',
    '已計入 {n} / {t}（下一枚：{name}徽章）': 'Counted {n} / {t} (next: {name} badge)',
    '已計入 {n}（該分類徽章已全數集齊）': 'Counted {n} (all badges in this category collected)',
    '今日還可送 {n} 則': '{n} left today',
    '冷卻中，{t} 後可再送': 'Cooling down — {t} until you can send again',
    '送出太頻繁,請 {t} 後再試': 'Too frequent — try again in {t}',
    /* 伺服器端閘門(trg_feedback_rate_limit)擋下時的訊息;部分與前端共用 */
    '送出太頻繁,請稍後再試': 'Too frequent — please try again shortly',
    '今日的回饋數量已達上限,明天再來': 'You have hit today’s feedback limit — come back tomorrow',
    '這則內容你已經回報過了': 'You have already sent this exact message',
    '內容太短,請描述得具體一點': 'Too short — please be a bit more specific',
    未知的回饋分類: 'Unknown feedback category',
    '{n} 秒': '{n}s', '{n} 分鐘': '{n} min',

    /* ---- 錯誤 / 提示 ---- */
    '失敗:': 'Failed: ', '送出失敗:': 'Send failed: ', '匯入失敗:': 'Import failed: ',
    '下載失敗:': 'Download failed: ', '載入失敗:': 'Load failed: ',
    金幣不足: 'Not enough gold', 強化石不足: 'Not enough enhance stones',
    找不到武器: 'Weapon not found', 找不到防具: 'Armor not found', 找不到任務: 'Quest not found',
    無此配方: 'No such recipe', 無此套裝: 'No such set', 無此突破石: 'No such breakthrough stone',
    請先貼上內容: 'Paste content first',

    /* ---- 第二批:實機掃描後補上的漏網 ---- */
    素材: 'Resources', 徽章: 'Badges', 'AI 發布': 'AI Create',
    '⬇ 匯出存檔': '⬇ Export save', '⬆ 匯入存檔': '⬆ Import save',
    '⬇ 下載離線版': '⬇ Download offline copy',
    '背包 / 鍛造': 'Bag / Forge', '技能 / 職業': 'Skills / Class',
    '沒有符合的任務。': 'No matching quests.', '今天沒有排定任務。': 'No quests scheduled today.',
    '保底進度(此分池獨立)': 'Pity progress (per banner)',
    '無職業被動。Lv.5 起於此選職。': 'No class passive. Choose a class from Lv.5.',
    '點配置中技能移除;點下方技能加入。': 'Tap a deployed skill to remove it; tap one below to add.',
    '抽該大陸武器;重複也會保留(可能是不同強化程度),想清空可到背包批次分解。':
      "Summon weapons from this continent. Duplicates are kept too (they might be at a different enhancement level) — batch-dismantle them from your bag if you want to clear them out.",
    '抽該大陸防具部件;集齊整套可觸發套裝效果。重複同樣保留,可批次分解。':
      'Summon armor pieces. Complete a set to trigger its bonus. Duplicates are kept as well and can be batch-dismantled.',
    '抽該大陸寵物;重複自動升星(滿星後改發通用突破石),不用選擇。':
      "Summon pets from this continent. Duplicates automatically raise the pet's star rank (once maxed, they grant universal stones instead) — no choice needed.",
    '必得通用突破石 + 基礎材料,穩定累積突破資源。': 'Always yields universal stones and base materials — steady breakthrough resources.',
    '本陸寵物 {o}/{t} · 星級 {s}/{m}': 'Pets {o}/{t} · Stars {s}/{m}',
    '(等級加成已滿)': ' (level bonus maxed)',
    '多角色槽 / 顯示稱號切換(P4)。': 'Multiple character slots / title display (P4).',
    '介面與遊戲內容的顯示語言;不影響存檔內容。': 'Display language for the UI and game content. Save data is unaffected.',
    '刪除目前存檔並重新開始(建議先匯出備份)。': 'Delete this save and start over (export a backup first).',
    '安裝後以獨立視窗開啟,沒有網址列,並可離線遊玩。': 'Installs as its own window — no address bar, and playable offline.',
    '進度已雲端同步;換裝置登入同一帳號即可接續。': 'Progress syncs to the cloud. Sign in on any device to continue.',
    '登入以同步你的冒險進度': 'Sign in to sync your adventure',
    '建立帳號,跨裝置同步進度與排行榜': 'Create an account to sync progress and leaderboards',
    '設定新密碼以繼續你的冒險': 'Set a new password to continue your adventure',
    '還沒有帳號?註冊': 'No account? Sign up', '已有帳號?登入': 'Have an account? Sign in',
    '註冊並開始': 'Sign up and play', '取消,改用密碼登入': 'Cancel and sign in instead',
    '把這組碼給朋友,對方輸入送出邀請,你同意後即成為好友。': 'Share this code. Once they send a request and you accept, you become friends.',
    '依等級排序,只顯示你與好友。': 'Ranked by level — you and your friends only.',
    '目前只有你自己。加好友後,你和好友的排名會一起顯示。': "Only you so far. Add friends to see everyone's ranking here.",

    'Questfall — 任務冒險錄': 'Questfall — A Quest Adventure Log',

    /* ---- 六大陸與主題(手冊與遊戲共用同一組譯名)---- */
    晨曦草海: 'Dawnlight Meadows', 燼日沙境: 'Emberwaste', 霜語冰原: 'Frostwhisper Tundra',
    霧隱古森: 'Mistveil Forest', 焚天熔嶺: 'Skyburn Ridge', 星懸浮嶼: 'Starhaven Isles',
    新手草原: 'Starter plains', 烈日沙漠: 'Blazing desert', 霜雪之地: 'Frozen wastes',
    迷霧森林: 'Misty forest', 火山: 'Volcano', 浮空島: 'Floating isles',
    探險值: 'Expedition', 抽卡券: 'Summon ticket', 駐紮地: 'Camp',

    /* ---- 分享遊戲 ---- */
    分享遊戲: 'Share the Game', 複製連結: 'Copy Link',
    '把連結複製給朋友,對方打開就能直接玩。': 'Copy the link and send it to a friend — they can just open it and play.',

    /* ---- 新手指南 ---- */
    新手指南: "Beginner's Guide", '📖 開啟指南': '📖 Open guide', 開始冒險: 'Start adventuring',
    '三分鐘上手、難度怎麼選、各系統簡介。隨時可以再看一次。': 'Getting started, picking a difficulty, and a tour of the systems. Open it any time.',
    '把你現實生活的待辦事項,變成一場冒險。你完成的每一件事,都會讓你的角色真的變強。':
      'Turn your real-life to-do list into an adventure. Everything you actually finish makes your character stronger.',
    三分鐘上手: 'Start in three minutes',
    建立一個任務: 'Create a quest',
    '在「任務」頁按「＋ 新增」。寫下你今天真的要做的一件事。': 'Open Quests and tap + New. Write down one thing you genuinely need to do today.',
    選一個難度: 'Pick a difficulty',
    '依這件事大概要花多久來選。不確定就選青銅或白銀,寧可低估。': 'Choose by how long it will actually take. When unsure, pick Bronze or Silver — better to underestimate.',
    '做完,然後打勾': 'Finish it, then check it off',
    '按下勾的瞬間會揭曉獎勵:EXP、金幣、戰意,還有機率掉落強化石。': 'The moment you tap ✓, your rewards are revealed: EXP, gold, morale, and a chance at enhance stones.',
    '其餘系統(職業、抽卡、攻略塔)會隨等級慢慢開放,不需要一開始就懂。': 'Everything else — classes, summons, the tower — unlocks as you level. No need to learn it all now.',
    核心循環: 'The core loop',
    完成現實任務: 'Finish real tasks', 'EXP · 金幣': 'EXP · Gold', 累積戰意: 'Build morale',
    '挑戰 Boss': 'Fight bosses', 裝備變強: 'Gear up',
    '唯一的能量來源是你真的完成了什麼,沒辦法靠一直點按鈕推進度。': 'The only fuel is what you genuinely complete — you cannot progress by tapping buttons.',
    難度怎麼選: 'Picking a difficulty',
    '判準只有一個:實際要花多少時間。': 'One rule: how long it actually takes.',
    '15 分鐘內': 'Under 15 min', '15–45 分鐘': '15–45 min', '45 分–2 小時': '45 min – 2 hr',
    '2–5 小時': '2–5 hr', '5–12 小時 / 跨日': '5–12 hr / multi-day', 數日的大型工程: 'A multi-day undertaking',
    '回一封信、倒垃圾': 'Reply to an email, take out the trash',
    '整理桌面、採買': 'Tidy your desk, do the shopping',
    '背 50 個單字': 'Learn 50 vocabulary words', 寫報告草稿: 'Draft a report',
    完成論文一章: 'Finish a thesis chapter', 完成整份論文: 'Finish the whole thesis',
    '別灌水。難度愈高獎勵愈好,但把倒垃圾設成神話,你只是在騙自己。這個遊戲唯一的對手是你自己。':
      'Do not inflate. Higher difficulty means better rewards, but calling "take out the trash" Mythic only fools you. The only opponent here is yourself.',
    你會拿到什麼: 'What you earn',
    '升等。每 10 級換一個稱號。': 'Level up. A new title every 10 levels.',
    '強化裝備、轉職用。': 'For enhancing gear and changing class.',
    '打 Boss 的燃料。': 'Fuel for boss fights.',
    '每 100 點換 1 張抽卡券。': 'Every 100 points becomes a summon ticket.',
    '有機率掉落,強化武器用。': 'Drops by chance; used to enhance weapons.',
    '每天完成至少一項任務 +1%,最多 +30%。': 'Complete at least one quest a day for +1%, up to +30%.',
    '獎勵在建立任務時就暗中擲定,完成才揭曉,且有機率出現額外 Bonus。':
      'Rewards are rolled in secret when you create a quest and revealed on completion — sometimes with a bonus.',
    任務的四種類型: 'The four quest types',
    '做完就結束的事。': 'Something you finish once.',
    '每天要做的習慣。可指定星期幾;設了截止日就只到那天為止。': 'A daily habit. Pick specific weekdays; with a due date it stops after that day.',
    '每隔幾天做一次,例如每 3 天運動。': 'Repeats every few days — e.g. exercise every 3 days.',
    '大目標,底下可掛子任務;子任務全完成後自動結算。': 'A big goal with sub-quests beneath it; it settles automatically once they are all done.',
    '把大事拆成里程碑加子任務,是這個遊戲最好用的地方。': 'Breaking big goals into a milestone plus sub-quests is where this game shines.',
    接下來做什麼: 'What to do next',
    '先固定每天完成任務把等級推上去,Lv.5 選職業,有券再抽卡,拿到好武器再談強化。不用急著什麼都碰。':
      'Build a daily habit and push your level first. Choose a class at Lv.5, summon once you have tickets, and only then worry about enhancing. No rush to touch everything.',
    '進度會存在雲端,手機和電腦登入同一帳號即可接續;在好友頁交換好友碼就能一起上排行榜。':
      'Progress syncs to the cloud — sign in on any device to continue. Swap friend codes on the Friends page to share a leaderboard.',

    /* ---- 武器子類型(組字串中單獨翻譯)---- */
    單手劍: 'Sword', 雙手大劍: 'Greatsword', 雙持單手劍: 'Dual Swords', 匕首: 'Dagger',
    雙刀: 'Twin Blades', 鐮刀: 'Scythe', 弓: 'Bow', 法杖: 'Staff', 戰錘: 'Warhammer', 長槍: 'Lance',
    頭盔: 'Helm', 胸甲: 'Chestplate', 鞋子: 'Boots',

    /* ---- 稱號(§3.2)---- */
    見習冒險者: 'Apprentice Adventurer', 銅牌冒險者: 'Bronze Adventurer',
    銀牌冒險者: 'Silver Adventurer', 金牌冒險者: 'Gold Adventurer',
    白金冒險者: 'Platinum Adventurer', 秘銀冒險者: 'Mithril Adventurer',
    山銅冒險者: 'Orichalcum Adventurer', 聖銀冒險者: 'Sacred Silver Adventurer',
    龍金冒險者: 'Dragongold Adventurer', 傳說冒險者: 'Legendary Adventurer',

    /* ==========================================================================
     * 第三批:全面英文化(掃描 src/ 所有字串常值後補齊)
     * ========================================================================== */

    /* ---- 帶變數的句子(走 i18n.fmt,{} 內是佔位符,英文可自由調語序)---- */
    '預估 ≥{n}分': 'Est. ≥{n}m', '預估 ≥{n}時': 'Est. ≥{n}h', '預估 ≥{n}天': 'Est. ≥{n}d',
    '連續達成 {n} 天': '{n}-day streak', 'EXP · 金幣 +{pct}%': 'EXP · Gold +{pct}%',
    '升級! Lv.{lv}': 'Level up! Lv.{lv}', '🍀 幸運!額外 {b}': '🍀 Lucky! Bonus {b}',
    '{icon} {name} 升級! Lv.{lv}': '{icon} {name} leveled up! Lv.{lv}',
    '母任務「{n}」自動結算': 'Parent quest "{n}" auto-settled',
    '🏁 大目標「{n}」已可結算': '🏁 Big goal "{n}" is ready to settle',
    '子任務全部完成了。回任務列表按下 🏁 領取結算獎勵,或先繼續加新的子任務。':
      'All sub-quests are done. Head back to the quest list and hit 🏁 to claim the rewards — or keep adding sub-quests first.',
    '子任務全部完成時自動結算': 'Settle automatically when all sub-quests are done',
    '不勾選 → 子任務全部完成後出現「🏁 完成大目標」按鈕,由你決定要結算、還是繼續加子任務':
      'Unchecked → once every sub-quest is done a 🏁 button appears, and you decide whether to settle or keep adding sub-quests',
    大目標自動結算: 'Auto-settle big goals',
    '子任務全部完成時,母任務自動結算並發獎。這是新建任務的預設值,每個任務仍可各自調整。':
      'Parent quests settle and pay out the moment their sub-quests are all done. This is the default for new quests; each quest can still be set individually.',
    '子任務全部完成時不自動結算,改為出現「🏁 完成大目標」按鈕,由你決定要結算、還是繼續加子任務。這是新建任務的預設值,每個任務仍可各自調整。':
      'Parent quests do not settle on their own — a 🏁 button appears instead so you decide whether to settle or keep adding sub-quests. This is the default for new quests; each quest can still be set individually.',
    重複裝備自動分解: 'Auto-dismantle duplicate gear',
    '預設關閉:抽到重複武器/防具一律保留在背包(可能是不同強化程度)。開啟後,指定稀有度以下的重複會自動分解為材料,不再詢問。':
      "Off by default: duplicate weapons/armor are always kept in your bag (they might be at a different enhancement level). When enabled, duplicates at or below the chosen rarity are auto-dismantled into materials without asking.",
    '自動分解上限稀有度(含以下)': 'Auto-dismantle up to rarity (inclusive)',
    '開啟自動分解': 'Enable auto-dismantle',
    '開啟後,抽到「{list}」稀有度的重複武器/防具會自動分解為材料與突破石,不再詢問。已擁有的重複品不受影響,僅套用於之後抽到的。':
      'Once enabled, duplicate weapons/armor of rarity "{list}" will be dismantled into materials and breakthrough stones automatically, no more asking. Duplicates you already own are unaffected — this only applies going forward.',
    '批次分解未強化{label}(共 {n} 件)': 'Batch-dismantle un-enhanced {label} ({n} items)',
    '批次分解 {n} 件{label}': 'Batch-dismantle {n} {label}',
    '只處理「未裝備 + 未強化(+0、未突破)+ 未收藏★」的{label},已投入資源或收藏的不會被動到。此動作無法復原。':
      'Only affects {label} that are unequipped, un-enhanced (+0, no breakthrough), and unstarred — anything you invested in or starred is left untouched. This cannot be undone.',
    批次分解: 'Batch dismantle',
    '已分解 {n} 件': 'Dismantled {n} items',
    '武器+防具共 {n} 件,已超過建議上限 {cap} 件 —— 可到武器/防具分頁批次分解未強化的重複品。':
      'You have {n} weapons + armor combined, over the suggested cap of {cap} — batch-dismantle un-enhanced duplicates from the Weapons/Armor tabs.',
    '週期 · 每 {n} 天': 'Every {n} days', '逾期 · {d}': 'Overdue · {d}', ' · 截止 {d}': ' · due {d}',
    '💰 金幣 +{n}': '💰 Gold +{n}', '🪨 強化石 +{n}': '🪨 Enhance Stone +{n}', '⭐ EXP +{n}': '⭐ EXP +{n}',
    '🎟 抽卡券 ×1': '🎟 Summon Ticket ×1', '💠 稀有強化石 ×1': '💠 Rare Enhance Stone ×1',
    '攻略塔 · 第 {n} 層': 'Tower · Floor {n}', '十連抽 · {pool}': 'Ten-pull · {pool}',
    '消耗 <b>抽卡券 ×10</b>(目前持有 {n} 張)。': 'Costs <b>10 summon tickets</b> (you have {n}).',
    ' · 難度係數 {n}': ' · difficulty ×{n}', '{theme} 主題 · {label}': '{theme} theme · {label}',
    '探索度 {n}%': 'Exploration {n}%', '塔 {n}': 'Tower {n}', '好友邀請 ({n})': 'Friend Requests ({n})',
    '需裝備本職武器({w})': 'Requires a class weapon ({w})',
    '強化「{name}」 +{from} → +{to}': 'Enhance "{name}" +{from} → +{to}',
    '製作「{name}」': 'Craft "{name}"',
    '🪨 強化石 ×{s} · 💰 金幣 ×{g}': '🪨 Enhance Stone ×{s} · 💰 Gold ×{g}',
    ' · 💠 稀有石 ×{r}': ' · 💠 Rare Stone ×{r}', '{name} ({n}/3) ': '{name} ({n}/3) ',
    ' + ⛓️鐵料 ×{n}': ' + ⛓️ Iron Stock ×{n}',
    '此靈獸與冒險者結伴同行,能{tone}。': 'This spirit beast travels at your side, and {tone}.',
    '✓ 生效中': '✓ Active', ' · 已突破': ' · broken through', 獎池匯入已停用: 'Pool import is disabled',

    /* ---- 技能/被動範圍說明彈窗 + 探索值/抽卡券進度(v1.2.0 新增,§guild.js/home.js)---- */
    '{a} / {b} · 綁{name}': '{a} / {b} · goes to {name}',
    '流派被動:{t} ⓘ': 'Class passive: {t} ⓘ', '繼承本職技能,強化被動:{t} ⓘ': 'Inherits your class skills, stronger passive: {t} ⓘ',
    '{name} · 流派被動': '{name} · Class Passive', '詳見數值說明。': 'See the numbers above.',
    '來源:{src} · AP{ap} · 倍率 ×{mult}{hits}': 'Source: {src} · AP{ap} · ×{mult}{hits}', ' × {n}段': ' × {n} hits',
    '全任務 EXP +{v}%': 'All quests EXP +{v}%', '史詩以上任務 AP +{v}%': 'Epic+ quests AP +{v}%',
    '連段效果 +{v}%': 'Combo effect +{v}%', 'Boss 戰全傷害 +{v}%': 'Boss fight damage +{v}%',
    '每日任務金幣 +{v}%': 'Daily quests Gold +{v}%', '小型任務 EXP ×{v}': 'Small quests EXP ×{v}',
    '強化石掉率 +{v}%': 'Enhance Stone drop rate +{v}%', '教官技能 AP −{v}(最低可減至1AP)': 'Instructor skills AP −{v} (floor 1 AP)',
    '任何難度、任何類型的任務結算時都會加成,不限任務種類。': 'Applies on any quest, any difficulty, any type — no restriction.',
    '只有難度=史詩或神話的任務,結算時的 AP 才會加成;其餘難度不受影響。': 'Only quests at Epic or Mythic difficulty get the AP bonus on completion; other difficulties are unaffected.',
    '只加成技能效果類型為「連段(combo_stack)」的疊加幅度,對其他效果類型的技能無影響。': 'Only boosts the stacking amount of "Combo (combo_stack)" type skills; skills with other effect types are unaffected.',
    '只影響 Boss 戰中每一招的傷害,不影響任務結算的獎勵。': 'Only affects per-hit damage in boss fights; does not affect quest completion rewards.',
    '只有類型=每日的任務,結算時的金幣才會加成;一次性/週期/里程碑任務不受影響。': 'Only Daily-type quests get the Gold bonus on completion; one-time/recurring/milestone quests are unaffected.',
    '只有難度=青銅或白銀的任務,結算時的 EXP 才會套用倍率;黃金以上不受影響。': 'Only quests at Bronze or Silver difficulty get the EXP multiplier on completion; Gold and above are unaffected.',
    '任何難度、任何類型的任務都會加成強化石掉率(上限 100%)。': 'Boosts Enhance Stone drop rate on any quest, any difficulty, any type (capped at 100%).',
    '只對「來源=教官」的技能生效,且有下限保護(最低仍需 1 AP),已經是 1 AP 的教官技能不會再變便宜。': 'Only applies to skills sourced from Instructors, with a floor of 1 AP — an instructor skill already at 1 AP won’t get any cheaper.',
    '純傷害,無額外效果。': 'Pure damage, no extra effect.',
    '不影響本招自身,只對你「接下來 {d} 招」生效,傷害 +{p}%。': 'Does not affect this hit itself — only boosts your next {d} hits, damage +{p}%.',
    '每次使用會疊加連段值,本招按目前疊加量加成;疊加會在你使用非連段技能時中斷歸零。': 'Each use stacks the combo value, and this hit scales with the current stack; using a non-combo skill breaks the combo and resets it to zero.',
    '會吃掉目前已疊加的連段值換算成本招加成,使用後疊加歸零(打斷連段)。': 'Consumes the current combo stack and converts it into a bonus for this hit; the stack resets to zero after use (ends the combo).',
    '只影響「本招之後的下一招」,傷害 −{p}%;若連續使用本技能,每一招都會吃到硬直。': 'Only affects the single hit right after this one, damage −{p}%; if you use this skill back-to-back, every hit will eat the stun.',
    '下一招傷害 ×2,整場戰鬥限觸發一次。': 'Next hit damage ×2, once per battle.',
    '施放時有 {p}% 機率退回本招消耗的 AP,其餘機率正常扣除。': 'On cast, {p}% chance to refund this hit’s AP cost; otherwise it’s spent normally.',
    '整場戰鬥只能使用一次,用過後本場無法再選它。': 'Usable once per battle — once used, it can’t be selected again this fight.',
    '只有在「上一招是{name}」時才生效,傷害 +{p}%;上一招是其他技能則無加成。': 'Only triggers if your previous hit was "{name}", damage +{p}%; no bonus if the previous hit was any other skill.',
    '只有本場戰鬥的第一次出招才生效,傷害 ×{v};之後使用回到原本倍率。': 'Only triggers on the very first hit of the battle, damage ×{v}; later casts use the normal multiplier.',
    '依「本場已消耗的 AP」計算,每滿 {per} 點,傷害額外 +{p}%。': 'Scales with total AP spent this battle — for every {per} points spent, damage gets an extra +{p}%.',
    '只有當「本場剩餘可用 AP < {th}」時才生效,傷害 ×{v};AP 充足時無加成。': 'Only triggers when your remaining usable AP this battle is below {th}, damage ×{v}; no bonus while AP is plentiful.',
    '只有場上還有其他增益效果進行中(如破甲/詠唱的加成)才生效,額外加成疊加在原本傷害上。': 'Only triggers while another buff effect is active (e.g. Armor Break/Chant’s bonus); the extra bonus stacks on top of the base damage.',
    '只對攻略塔層主生效,額外 +{p}%;大陸 Boss 無此加成。': 'Only applies against Tower floor bosses, extra +{p}%; continent bosses get no bonus.',
    '只對塔強化層主(每 10 層)/最終王生效,額外 +{p}%;一般層主無此加成。': 'Only applies against Tower elite bosses (every 10th floor) / the final boss, extra +{p}%; regular floor bosses get no bonus.',
    '特殊效果,詳見技能敘述。': 'Special effect — see the skill description.',
    技能說明: 'Skill Info', 被動說明: 'Passive Info',
    '探索度(里程碑)': 'Exploration (milestones)', 抽卡券進度: 'Summon ticket progress', 未駐紮於此: 'Not stationed here',
    '探索度達 100% 封頂,只用於解鎖教官/挑戰/Boss;抽卡券進度不封頂,滿了會持續轉券給「目前駐紮」的大陸,和探索度是分開算的兩件事。':
      'Exploration caps at 100% and is only used to unlock the Instructor/Challenge/Boss milestones. Summon ticket progress has no cap — it keeps converting into tickets for whichever continent you’re currently stationed at. The two are tracked completely separately.',
    '探索值(下一張券)': 'Expedition (next ticket)',

    /* ---- 星期(任務表單的每週指定;整串就只有一個字)---- */
    一: 'Mon', 二: 'Tue', 三: 'Wed', 四: 'Thu', 五: 'Fri', 六: 'Sat', 日: 'Sun',

    /* ---- 任務表單 / 任務操作 ---- */
    新增任務: 'New Quest', 編輯任務: 'Edit Quest', 建立: 'Create', 仍要建立: 'Create anyway',
    一併刪除: 'Delete both', 一併封存: 'Archive both', '母任務(里程碑)': 'Parent quest (milestone)',
    '每週指定(空=每天)': 'Weekdays (blank = every day)', '週期間隔(天)': 'Repeat interval (days)',
    '截止日(選填)': 'Due date (optional)', '標籤(空白分隔,免 #)': 'Tags (space-separated, no #)',
    '標籤(空白分隔)': 'Tags (space-separated)', 全部標籤: 'All tags',
    '請輸入任務名稱': 'Enter a quest name', '任務名稱(必填)': 'Quest name (required)',
    '展開/收合子任務': 'Expand / collapse sub-quests', 未知之地: 'Unknown Lands',
    '本次登入起,此類操作不再詢問': "Don't ask again this session",
    '已有同名任務(截止日或母任務不同),仍要建立?': 'A quest with this name exists (different due date or parent). Create anyway?',
    '已有完全相同的任務(名稱/截止日/母任務皆相同),未建立': 'An identical quest already exists (same name, due date and parent) — not created.',
    '已解除封存,還原為待辦': 'Unarchived — restored to to-do',
    '有子任務的任務不可設為每日/週期': 'A quest with sub-quests cannot be daily or recurring',
    '每日/週期任務不可作為母任務': 'Daily or recurring quests cannot be a parent quest',
    '此母任務仍有子任務,需一併刪除': 'This parent still has sub-quests — they will be deleted too',
    '此母任務仍有子任務,需一併封存': 'This parent still has sub-quests — they will be archived too',
    未裝備: 'Not equipped', '(雙手)': ' (two-handed)', '(副手)': ' (off-hand)',

    /* ---- 帳號 / 登入 ---- */
    '密碼(至少 6 碼)': 'Password (min. 6 characters)', '新密碼(至少 6 碼)': 'New password (min. 6 characters)',
    再次輸入新密碼: 'Confirm new password', '密碼至少需 6 碼': 'Password must be at least 6 characters',
    兩次輸入的密碼不一致: 'The two passwords do not match', 請輸入信箱與密碼: 'Enter your email and password',
    請先在上方輸入信箱: 'Enter your email above first', 帳號或密碼錯誤: 'Wrong email or password',
    '此信箱尚未驗證,請至信箱點擊驗證信': 'This email is not verified yet — check your inbox for the verification link',
    '此信箱已註冊,請直接登入': 'This email is already registered — sign in instead',
    '嘗試過於頻繁,請稍候再試': 'Too many attempts — try again shortly',
    '已寄出重設密碼信,請收信': 'Password reset email sent — check your inbox',
    '註冊成功!請至信箱點驗證信後再登入': 'Signed up! Verify your email, then sign in.',

    /* ---- 隱私與使用須知 ---- */
    隱私與使用須知: 'Privacy and Terms', 我已閱讀並同意: 'I have read and agree to the',
    請先閱讀並同意隱私與使用須知: 'Please read and accept the Privacy and Terms first',
    我們收集什麼: 'What we collect', 用途: 'How it is used', 資料存放: 'Where data is stored',
    你的任務內容: 'Your quest content', 未成年使用者: 'Minors', 刪除帳號: 'Deleting your account',
    服務性質: 'Nature of the service',
    '本遊戲收集了哪些資料、用途、以及如何刪除帳號。': 'What data this game collects, how it is used, and how to delete your account.',
    '🔒 查看聲明': '🔒 View notice',
    'Questfall 是個人開發、非商業性質的小遊戲,目前僅開放親友測試使用。':
      'Questfall is a personal, non-commercial hobby game, currently open only to friends and family for testing.',
    '註冊時提供的 Email 與密碼(密碼由後端服務 Supabase 加密處理,開發者無法看到明文)、你設定的暱稱與好友碼,以及你的遊戲進度(任務、裝備等遊戲內資料)。':
      'The email and password you provide at sign-up (passwords are hashed by the backend service Supabase — the developer never sees them in plain text), the nickname and friend code you set, and your game progress (quests, equipment and other in-game data).',
    '僅用於帳號登入、跨裝置同步進度、好友排行榜功能。不會用於行銷,不會賣給第三方,也沒有廣告追蹤。':
      'Only for signing in, syncing progress across devices, and the friend leaderboard. Never for marketing, never sold to third parties, and there is no ad tracking.',
    '遊戲資料透過第三方雲端服務 Supabase 儲存與處理。': 'Game data is stored and processed through the third-party cloud service Supabase.',
    '你在任務欄位自行輸入的文字(例如任務名稱、描述)會一併同步儲存,請避免填寫過於敏感的個人資訊。':
      'Text you type into quest fields (names, notes) is synced and stored as well — please avoid putting highly sensitive personal information there.',
    '若你未滿 18 歲,請先取得家長或監護人同意後再註冊使用本遊戲。':
      'If you are under 18, please get a parent or guardian’s consent before signing up.',
    '目前需聯繫開發者協助刪除帳號與相關資料,暫無自助刪除功能。聯絡信箱:':
      'Account and data deletion is currently handled by contacting the developer; there is no self-service deletion yet. Contact: ',
    '本遊戲為業餘開發、持續變動中的測試版本,不保證服務不中斷或資料不遺失。伺服器與存檔可能因維護或版本調整而重置,使用前請自行評估風險。':
      'This is a hobby project and a moving test build. Uninterrupted service and data retention are not guaranteed — servers and saves may be reset for maintenance or version changes, so please judge the risk for yourself.',
    '若對隱私權有疑慮,請直接聯繫開發者。': 'If you have any privacy concerns, contact the developer directly.',

    /* ---- 設定 / 存檔 / 安裝 ---- */
    重要操作二次確認: 'Confirm important actions', 關閉確認: 'Turn off confirmation',
    匯入並覆蓋: 'Import and overwrite', 安裝到主畫面: 'Add to home screen',
    '💾 下載離線版': '💾 Download offline copy', 貼上好友戰績碼: "Paste a friend's battle code",
    塔層: 'Tower floor', 等級: 'Level', 冒險者: 'Adventurer', '擊破 Boss': 'Boss defeated',
    '關閉後,強化 / 突破 / 合成等消耗操作不再跳確認;轉職、拆解等破壞性操作仍會確認。':
      'When off, resource-spending actions (enhance / breakthrough / combine) run immediately. Destructive ones (class change, salvage) still ask.',
    '關閉「重要操作二次確認」?關閉後強化 / 突破 / 合成等消耗操作將直接執行(轉職、拆解等破壞性操作仍會確認)。':
      'Turn off "Confirm important actions"? Enhance / breakthrough / combine will then run immediately (class change and salvage still ask).',
    '確定刪除存檔並重新開始?此動作無法復原。': 'Delete this save and start over? This cannot be undone.',
    '確定登出?雲端進度已保存,再次登入即可繼續。': 'Sign out? Your progress is saved in the cloud — sign back in to continue.',
    '匯入會以此檔覆蓋目前(含雲端)進度,確定?建議先「匯出存檔」備份。':
      'Importing overwrites your current progress, cloud included. Continue? Export a backup first.',
    '匯出你的戰績碼給朋友,或貼上好友的碼並列比較(純同樂,不防篡改)。':
      'Share your battle code, or paste a friend’s to compare side by side. Just for fun — not tamper-proof.',
    '進度已雲端同步。可匯出 JSON 備份,或下載「含目前進度」的離線 HTML 單檔,離線也能玩;之後再用「匯入存檔」把離線進度帶回雲端。':
      'Progress syncs to the cloud. Export a JSON backup, or download a single offline HTML file with your current progress to play offline — then bring it back with Import save.',
    '存檔自動保存於瀏覽器 localStorage(含單層備援)。可匯出 JSON 備份或轉移裝置。':
      'Saves are kept in browser localStorage (with one backup layer). Export JSON to back up or move devices.',
    '在 Safari 點下方的「分享」→「加入主畫面」,即可全螢幕遊玩(沒有網址列)。':
      'In Safari, tap Share → Add to Home Screen to play full-screen with no address bar.',
    '用 Chrome 開啟本站即可安裝;若沒看到安裝按鈕,請從瀏覽器選單選「安裝應用程式」。':
      'Open this site in Chrome to install. If you don’t see the install button, choose "Install app" from the browser menu.',
    已安裝到主畫面: 'Added to home screen', 此瀏覽器目前無法安裝: 'This browser cannot install the app',
    '已下載離線版(含目前進度)': 'Offline copy downloaded (includes your progress)',
    找不到離線版檔案: 'Offline build not found', 離線版缺少注入點: 'Offline build is missing its injection point',
    已複製: 'Copied', 請手動複製: 'Please copy manually',

    /* ---- 雲端同步 / 存檔錯誤 ---- */
    進度衝突: 'Progress conflict', 發現本機進度: 'Local progress found', 空存檔: 'Empty save',
    保留這台: 'Keep this device', 改用另一台: 'Use the other device', 併入此帳號: 'Merge into this account',
    '捨棄、用新帳號': 'Discard and use the new account', 用本機覆蓋雲端: 'Overwrite cloud with local',
    '用雲端(捨棄本機)': 'Use cloud (discard local)',
    已同步較新的雲端進度: 'Synced newer cloud progress', 已載入較新的雲端進度: 'Loaded newer cloud progress',
    已用這台裝置的進度覆蓋: 'Overwritten with this device’s progress',
    已改用另一台裝置的進度: 'Switched to the other device’s progress',
    已改用雲端帳號進度: 'Switched to the cloud account’s progress',
    已將本機進度併入此帳號: 'Local progress merged into this account',
    初次上傳失敗: 'Initial upload failed', 拉取雲端失敗: 'Could not fetch from the cloud',
    衝突處理失敗: 'Conflict resolution failed',
    '雲端同步失敗(稍後重試)': 'Cloud sync failed (will retry)',
    '雲端讀取失敗,暫用本地存檔': 'Cloud read failed — using the local save for now',
    '同步衝突處理失敗,進度僅保存在本機': 'Conflict resolution failed — progress is saved locally only',
    雲端模組載入異常: 'Cloud module failed to load',
    '無法載入雲端模組(Supabase),請檢查網路連線': 'Could not load the cloud module (Supabase) — check your connection',
    '另一台裝置已更新了這個帳號的進度,兩份只能保留一個:<br>': 'Another device has newer progress for this account. Only one can be kept:<br>',
    '本機與雲端各有一份進度,只能保留一個:<br>· 本機:<b>': 'There is progress both locally and in the cloud. Only one can be kept:<br>· This device: <b>',
    '偵測到這台裝置有一份<b>未綁定帳號</b>的進度:<b>': 'This device has progress <b>not linked to any account</b>: <b>',
    '</b>。<br>要把它併入目前登入的帳號嗎?': '</b>.<br>Merge it into the account you just signed in to?',
    '</b><br>· 雲端帳號:<b>': '</b><br>· Cloud account: <b>',
    '· 這台裝置:<b>': '· This device: <b>', '· 另一台(雲端):<b>': '· The other device (cloud): <b>',
    存檔失敗: 'Save failed', '存檔失敗:': 'Save failed: ',
    'JSON 格式錯誤,無法解析': 'Malformed JSON — could not parse',
    '存檔缺少必要欄位(playerId / characters)': 'Save is missing required fields (playerId / characters)',

    /* ---- 路由 / 通用提示 ---- */
    此功能將於後續階段開放: 'This feature opens in a later stage',
    此功能僅在線上版可用: 'This feature is only available in the online build',
    '頁面載入錯誤:': 'Page failed to load: ', '連結無效或已過期:': 'Invalid or expired link: ',
    '雲端連線失敗,改用本地存檔:': 'Cloud connection failed — using the local save: ',
    '⚠ 連線中斷,雲端同步/好友功能暫不可用': '⚠ Connection lost — cloud sync/friends are unavailable',
    '連線失敗,請檢查網路後重試': 'Connection failed — check your network and retry', 重試: 'Retry',
    'Boss 戰': 'Boss Battle',

    /* ---- 好友 ---- */
    已送出好友邀請: 'Friend request sent', '已送出過邀請,等待對方回應': 'Request already sent — waiting for a reply',
    '對方也邀請了你,已成為好友!': 'They invited you too — you are now friends!',
    你們已經是好友: 'You are already friends', 不能加自己為好友: 'You cannot add yourself',
    無法邀請此玩家: 'Cannot invite this player', 找不到此好友碼: 'No such friend code', 已處理: 'Handled',
    '輸入對方好友碼(例:QF-XXXXXX)': 'Enter their friend code (e.g. QF-XXXXXX)',

    /* ---- 匯入 / 發布 ---- */
    確認匯入: 'Confirm import', 筆: ' quests', 簡易文字: 'Plain text',
    '貼上 CSV 或簡易文字…': 'Paste CSV or plain text…',
    '⚠ 同名任務已存在': '⚠ A quest with this name exists', '⛔ 完全重複,不會建立': '⛔ Exact duplicate — will not be created',
    '格式說明(CSV / 簡易文字,自動偵測)': 'Format guide (CSV / plain text, auto-detected)',
    缺少任務名稱: 'Missing quest name', 母任務關係形成循環: 'Parent relationship forms a loop',
    '週期任務需指定間隔天數(週期:N 或 every:N)': 'Recurring quests need an interval (週期:N or every:N)',
    '發布任務(AI 拆解)': 'Create Quest (AI breakdown)', 產生提示詞並複製: 'Generate prompt and copy',
    提示詞已複製: 'Prompt copied', '已產生(請手動複製)': 'Generated (copy it manually)',
    '預估總耗時(如 3 小時 / 兩週)': 'Estimated total time (e.g. 3 hours / two weeks)',
    ' 希望拆解成子任務': ' — break into sub-quests',
    '填寫任務 → 產生提示詞並複製 → 貼到你自己的 Claude 對話 → 把回傳貼回「匯入」頁。不呼叫任何 API。':
      'Fill in the quest → generate and copy the prompt → paste it into your own Claude chat → paste the reply back on the Import page. No API calls are made.',

    /* ---- 背包 / 鍛造 ---- */
    強化成功: 'Enhanced', 製作成功: 'Crafted', 已拆解為材料: 'Salvaged into materials',
    已分解為材料: 'Broken down into materials', '套裝突破!效果升級': 'Set breakthrough! Bonus upgraded',
    未集齊: 'Incomplete', 未整套裝備: 'Set not fully equipped', 消耗: 'Cost',
    粗製: 'Coarse', 精製: 'Fine', 神祕: 'Mythic', 粗: 'C', 精: 'F', 神: 'M',
    '突破石(重複武器 → 通用石,可合成類型石)': 'Breakthrough stones (duplicate weapons → universal stones, combinable into type stones)',
    '突破石合成:通用石 → 類型石': 'Stone combining: universal → type-specific',
    '套裝效果(集齊 3 件裝備觸發;整套可突破升級)': 'Set bonus (triggers with all 3 pieces equipped; the set can be broken through to upgrade)',
    '尚無武器。於抽卡武器池取得,或擊破 Boss 獲得圖紙後製作。': 'No weapons yet. Summon from the weapon banner, or defeat bosses for blueprints and craft them.',
    '尚無防具。擊破大陸 Boss 高機率掉落部件,或於抽卡防具池取得。': 'No armor yet. Continent bosses often drop pieces, or summon from the armor banner.',
    '尚無圖紙。擊破 Boss 可獲得圖紙;拆解武器可得材料。': 'No blueprints yet. Defeat bosses for blueprints; salvage weapons for materials.',
    '尚無寵物。抽卡傳說級有機會獲得。': 'No pets yet. Legendary summons can yield them.',
    找不到武器資料: 'Weapon data not found', 材料或金幣不足: 'Not enough materials or gold',
    稀有強化石不足: 'Not enough rare enhance stones', 無此合成配方: 'No such combining recipe',
    尚未取得此圖紙: 'You do not have this blueprint', 此套裝已突破: 'This set is already broken through',
    '需先集齊整套(3 件)': 'Complete the full set (3 pieces) first',
    此武器類型無對應突破石: 'No breakthrough stone matches this weapon type',
    至少保留一把武器: 'Keep at least one weapon', 裝備中的武器無法拆解: 'Cannot salvage an equipped weapon',
    裝備中的防具無法分解: 'Cannot break down equipped armor',

    /* ---- 抽卡 ---- */
    十連抽: 'Ten-pull', 十連結果: 'Ten-pull results', 抽卡結果: 'Summon result',
    '史詩出貨!': 'Epic drop!', '傳說出貨!': 'Legendary drop!', 史詩保底: 'Epic pity', 傳說保底: 'Legendary pity',
    '稀有↑保底': 'Rare+ pity', 駐紮大陸池: 'Camped continent banner', 攻略塔專屬池: 'Tower-only banner',
    '抽卡券不足(需 10 張)': 'Not enough tickets (10 required)',
    ' · 突破資源': ' · breakthrough resources', ' · 重複→通用突破石': ' · duplicates → universal stones',

    /* ---- 世界 / 戰鬥 / 攻略塔 ---- */
    已征服: 'Conquered', 已解鎖: 'Unlocked', 未解鎖: 'Locked', '已解鎖 · 100 層': 'Unlocked · 100 floors',
    進入: 'Enter', 進行中: 'In progress', '✓ 已習得': '✓ Learned', 已習得: 'Learned', 未達: 'Not met',
    '⚔ 勝利!': '⚔ Victory!', 戰敗: 'Defeated', 無法出招: 'Cannot act',
    返回大陸: 'Back to continent', 返回攻略塔: 'Back to tower',
    '點技能格出招。無敵方攻擊,純攻略。': 'Tap a skill slot to attack. Enemies do not strike back — this is pure strategy.',
    '大 Boss': 'Major Boss', '中 Boss': 'Mid Boss', 最終王: 'Final Boss', 層主: 'Floor Boss',
    '找不到 Boss': 'Boss not found', '此 Boss 已擊破': 'This boss is already defeated',
    技能不在配置: 'Skill is not in your loadout', 攻略塔尚未解鎖: 'The tower is not unlocked yet',
    'AP 不足,先完成任務累積戰意': 'Not enough AP — complete quests to build morale',
    完成任務累積本層探索度: 'Complete quests to build exploration on this floor',
    需駐紮塔才能累積本層探索度: 'You must camp at the tower to build floor exploration',
    '需擊破 6 大陸 Boss 才能進入攻略塔。': 'Defeat all six continent bosses to enter the tower.',
    '🏆 攻略塔 100 層通關!': '🏆 Tower cleared — 100 floors!',
    已關閉: 'Off', ' 二週目(v1 僅預留,無新內容)': ' New Game+ (reserved in v1 — no new content)',
    '二週目開關已開(v1 僅預留)': 'New Game+ enabled (reserved in v1)',
    '‹ 地圖': '‹ Map', '截止 ': 'Due ', '探索度 90%': 'Exploration 90%',
    '探索度達 30% 開放': 'Unlocks at 30% exploration', '探索度達 60% 開放': 'Unlocks at 60% exploration',

    /* ---- 職業 / 公會 ---- */
    轉職: 'Change class', '轉職(不可逆)': 'Change class (irreversible)', 轉職即得: 'Granted on class change',
    晉升: 'Promote', '晉升為 ': 'Promote to ', '晉升為「': 'Promote to "', '上位職晉升 → ': 'Advanced class → ',
    '已轉職為 ': 'Class changed to ', 流浪者: 'Wanderer', 教官: 'Instructor',
    教: 'I', 通: 'G', 職: 'C', 通用: 'General',
    'Lv.5 起可選職': 'Choose a class from Lv.5', 本職大型以上任務: 'A large or bigger quest in your class',
    '以本職擊破任一 Boss': 'Defeat any boss as your current class',
    '擊破霧隱古森 Boss': 'Defeat the Mistveil Forest boss', '需裝備本職武器(': 'Requires your class weapon (',
    '繼承本職技能,強化被動:': 'Inherits class skills, upgraded passive: ',
    '隱藏職業 · 技能線待後續版本': 'Hidden class · skill line coming in a later version',
    '將重置職業技能配置,消耗 <b>金幣 ×': 'This resets your skill loadout and costs <b>gold ×',
    '消耗 <b>精魂 ×': 'Costs <b>essence ×',
    '</b>。<span style="color:#f0a0a0">此動作不可逆</span>。': '</b>. <span style="color:#f0a0a0">This cannot be undone</span>.',
    '</b>。晉升後<span style="color:#f0a0a0">無法退回基礎職</span>。': '</b>. After promoting you <span style="color:#f0a0a0">cannot return to the base class</span>.',
    需先為其基礎職: 'You must be its base class first',
    '需先擊破霧隱古森(c4)Boss': 'Defeat the Mistveil Forest (c4) boss first',

    /* ---- 圖鑑 ---- */
    攻擊力: 'ATK', 經驗: 'EXP', 特殊: 'Special', 特殊效果: 'Special effect', 被動: 'Passive',
    部位: 'Slot', 護甲: 'armor', 兵刃: 'blade', 戰靴: 'Boots', 解鎖: 'Unlock',
    強化上限: 'Enhance cap', 強化石掉率: 'Enhance stone drop rate', 突破所需: 'Breakthrough cost',
    獲得途徑: 'How to obtain', 通過挑戰: 'Trial cleared', 達成後現蹤: 'Revealed once earned',
    '持有 ×': 'Owned ×', 已獲得: 'Obtained', 的征服者: ' Conqueror', 隱藏職業: 'Hidden class',
    冒險者挑戰徽章: "Adventurer's Trial Badges", ' 挑戰徽章': ' Trial Badges',
    ' Boss 掉落': ' boss drop', 攻略塔專屬抽卡: 'Tower-exclusive summon', ' · 亦可製作': ' · also craftable',
    '{c} Boss 掉落 · {c}抽卡(防具池)': '{c} boss drop · {c} summon (armor pool)',
    '寵物 · ': 'Pet · ',
    '武器製作材料;拆解武器取得': 'Weapon crafting material; obtained by salvaging weapons',
    '武器/防具製作、突破消耗;拆解武器或任務掉落取得': 'Used for weapon/armor crafting and breakthroughs; from salvaging weapons or quest drops',
    '高階製作、上位職晉升、突破消耗;Boss 與拆解取得': 'Used for advanced crafting, class promotion and breakthroughs; from bosses and salvage',
    '重複武器 → 通用石;通用石可於背包「材料」頁合成為對應類型石,用於武器與套裝突破。階級依稀有度:粗製 < 精製 < 神祕。':
      'Duplicate weapons become universal stones. Combine them into type stones on the Materials tab for weapon and set breakthroughs. Tiers by rarity: Coarse < Fine < Mythic.',

    /* ---- 大陸描述 / 主題 ---- */
    基礎鐵製武器: 'Basic iron weapons', '炎系/曲刃武器': 'Fire and curved-blade weapons',
    '冰系/水晶武器': 'Ice and crystal weapons', '木靈/毒系武器': 'Woodspirit and venom weapons',
    '熔岩/黑曜武器': 'Lava and obsidian weapons', '星辰/風系武器': 'Star and wind weapons',
    '晨曦草海的微風拂過無盡青草,是每位冒險者啟程的起點。': 'A breeze drifts over endless grass in the Dawnlight Meadows — where every adventurer begins.',
    '燼日沙境烈陽灼地,曲刃與炎焰在無盡熱浪中淬鍊。': 'The sun scorches the Emberwaste, where curved blades and flame are tempered in endless heat.',
    '霜語冰原萬里冰封,寒風裡低語著結晶般的鋒芒。': 'The Frostwhisper Tundra lies frozen for a thousand miles, its winds whispering of crystalline edges.',
    '霧隱古森終年濃霧繚繞,木靈與毒瘴潛伏於幽深小徑。': 'Mist never lifts from the Mistveil Forest, where woodspirits and venomous fog haunt the deep paths.',
    '焚天熔嶺熔岩奔流,黑曜與烈火鑄就毀滅般的力量。': 'Lava runs through Skyburn Ridge, where obsidian and fire forge ruinous power.',
    '星懸浮嶼漂浮於雲海之上,星辰與長風在此交會。': 'The Starhaven Isles drift above a sea of cloud, where starlight and high winds meet.',
    '攻略塔銘刻著歷代挑戰者的足跡,愈往高層,兵刃愈是不凡。': 'The tower is etched with the steps of every challenger before you — the higher you climb, the finer the blades.',

    /* ---- 難度說明(§4.1)---- */
    '≤15 分 · 隨手完成 · 例:回一封信、倒垃圾': '≤15 min · trivial · e.g. reply to an email, take out the trash',
    '15–45 分 · 例行小事 · 例:整理桌面、購物清單': '15–45 min · routine · e.g. tidy your desk, do the shopping',
    '45 分–2 時 · 需專注 · 例:背 50 單字、寫一節筆記': '45 min–2 hr · needs focus · e.g. learn 50 words, write a section of notes',
    '2–5 時 · 高負荷 · 例:寫報告草稿、除難 bug': '2–5 hr · heavy · e.g. draft a report, fix a hard bug',
    '5–12 時 / 跨日 · 重大 · 例:完成論文一章': '5–12 hr / multi-day · major · e.g. finish a thesis chapter',
    '數日大型 · 里程碑級 · 例:完成整份論文、辦活動': 'Several days · milestone-scale · e.g. finish a thesis, run an event',

    /* ---- Bonus / 補償 ---- */
    'EXP 暴擊': 'EXP crit', 金幣暴發: 'Gold burst', 額外強化石: 'Bonus enhance stone', 額外抽卡券: 'Bonus summon ticket',
    'Boss 傷害': 'Boss damage', 金幣: 'Gold', '戰意 AP': 'Morale (AP)',
    '補發起始武器 鐵製長劍': 'Reissued starter weapon: Iron Longsword',
    補發精鋼長劍圖紙: 'Reissued Fine Steel Broadsword blueprint',

    /* ---- 套裝(§config)---- */
    晨曦套裝: 'Dawnlight Set', 燼日套裝: 'Emberwaste Set', 霜語套裝: 'Frostwhisper Set',
    霧隱套裝: 'Mistveil Set', 焚天套裝: 'Skyburn Set', 星懸套裝: 'Starhaven Set',

    /* ---- 防具(§armor)---- */
    晨曦頭盔: 'Dawnlight Helm', 晨曦胸甲: 'Dawnlight Chestplate', 晨曦戰靴: 'Dawnlight Boots',
    燼日頭盔: 'Emberwaste Helm', 燼日胸甲: 'Emberwaste Chestplate', 燼日戰靴: 'Emberwaste Boots',
    霜語頭盔: 'Frostwhisper Helm', 霜語胸甲: 'Frostwhisper Chestplate', 霜語戰靴: 'Frostwhisper Boots',
    霧隱頭盔: 'Mistveil Helm', 霧隱胸甲: 'Mistveil Chestplate', 霧隱戰靴: 'Mistveil Boots',
    焚天頭盔: 'Skyburn Helm', 焚天胸甲: 'Skyburn Chestplate', 焚天戰靴: 'Skyburn Boots',
    星懸頭盔: 'Starhaven Helm', 星懸胸甲: 'Starhaven Chestplate', 星懸戰靴: 'Starhaven Boots',

    /* ---- Boss ---- */
    蒼角獸王: 'Azurehorn Beast King', 烈陽巨蠍: 'Solar Scorpion', 玄冰魔像: 'Deepfrost Golem',
    幽森古樹妖: 'Elderwood Treant', 熔岩魔君: 'Magma Overlord', 星蝕天龍: 'Star-Eclipse Dragon',

    /* ---- 武器 / 寵物(抽卡池)---- */
    見習劍: 'Apprentice Sword', 見習大劍: 'Apprentice Greatsword', 見習匕首: 'Apprentice Dagger',
    見習雙刀: 'Apprentice Twin Blades', 見習弓: 'Apprentice Bow', 見習法杖: 'Apprentice Staff',
    見習鎚: 'Apprentice Hammer', 見習長槍: 'Apprentice Lance', 見習鐮刀: 'Apprentice Scythe',
    鐵製長劍: 'Iron Longsword', 鐵頭木鎚: 'Ironhead Mallet', 晨露之刃: 'Dewfall Blade',
    破曉巨劍: 'Daybreak Greatsword', 藤蔓劍: 'Vinebrand', 翠羽弓: 'Emerald Plume Bow',
    獵人短弓: "Hunter's Shortbow", 曦光聖劍: 'Dawnlight Holy Blade', 草原幼狼: 'Meadow Wolf Pup',
    精鋼闊劍: 'Fine Steel Broadsword',
    烈陽大刀: 'Sunblaze Saber', 沙鷹弓: 'Sandhawk Bow', 蠍尾匕: 'Scorpiontail Dagger',
    熔核匕: 'Moltencore Dagger', 焰語法杖: 'Flamewhisper Staff', 炎紋長戟: 'Emberglyph Halberd',
    赤鳳之劍: 'Crimson Phoenix Blade', 火蜥蜴: 'Fire Salamander', 燼鐵刀: 'Emberiron Blade',
    岩漿槍: 'Magma Lance',
    霜刃劍: 'Frostedge Sword', 冰弦弓: 'Icestring Bow', 碎冰匕: 'Icebreaker Dagger',
    玄冰鎚: 'Deepfrost Hammer', 霜語法杖: 'Frostwhisper Staff', 冰晶槍: 'Ice Crystal Lance',
    永凍之刃: 'Everfrost Blade', 冰狐: 'Frost Fox', 極寒巨劍: 'Hoarfrost Greatsword',
    雙霜刀: 'Twin Frost Blades',
    古樹巨劍: 'Elderwood Greatsword', 森靈法杖: 'Grovespirit Staff', 毒牙匕: 'Venomfang Dagger',
    樹瘤鎚: 'Burlwood Hammer', 荊棘長槍: 'Thornspire Lance', 落葉雙刀: 'Fallingleaf Blades',
    幽森聖劍: 'Mistveil Holy Blade', 森鹿: 'Grove Stag', 疾風弓: 'Gale Bow',
    熔岩鎚: 'Lava Hammer', 熔渣戰鎚: 'Slag Warhammer', 黑曜劍: 'Obsidian Sword',
    黑曜雙刀: 'Obsidian Twin Blades', 火心法杖: 'Fireheart Staff', 火山弓: 'Volcano Bow',
    焚天巨劍: 'Skyburn Greatsword', 熔滅之劍: 'Meltdown Blade', 火岩獸: 'Magmabeast',
    星鐵劍: 'Starsteel Sword', 星辰法杖: 'Starlight Staff', 流星匕: 'Meteor Dagger',
    風刃雙刀: 'Windedge Blades', 天穹槍: 'Skyvault Lance', 星河巨劍: 'Galaxy Greatsword',
    蒼穹聖劍: 'Azure Heaven Blade', 風靈鷲: 'Windspirit Eagle', 曲月雙刃: 'Crescent Moon Blades',
    塔銘劍: 'Tower-Etched Sword', 塔銘巨劍: 'Tower-Etched Greatsword', 塔銘匕: 'Tower-Etched Dagger',
    塔銘雙刀: 'Tower-Etched Twin Blades', 塔銘弓: 'Tower-Etched Bow', 塔銘法杖: 'Tower-Etched Staff',
    塔銘鎚: 'Tower-Etched Hammer', 塔銘槍: 'Tower-Etched Lance', 登臨之劍: 'Ascendant Blade',
    塔靈: 'Tower Wisp', 緋色雙星: 'Crimson Twin Stars', 隕石鎚: 'Meteorite Hammer',
    雙生匕首: 'Twin Daggers', 長柄鐵槍: 'Iron Pike',

    /* ---- 圖紙 / 材料(§recipes)---- */
    '晨露之刃・圖紙': 'Dewfall Blade · Blueprint', '精鋼闊劍・圖紙': 'Fine Steel Broadsword · Blueprint',
    '烈陽大刀・圖紙': 'Sunblaze Saber · Blueprint', '極寒巨劍・圖紙': 'Hoarfrost Greatsword · Blueprint',
    '古樹巨劍・圖紙': 'Elderwood Greatsword · Blueprint', '焚天巨劍・圖紙': 'Skyburn Greatsword · Blueprint',
    '星河巨劍・圖紙': 'Galaxy Greatsword · Blueprint', '蝕月鐮・圖紙': 'Moonshadow Scythe · Blueprint',
    '長柄鐵槍・圖紙': 'Iron Pike · Blueprint', '雙生匕首・圖紙': 'Twin Daggers · Blueprint',
    蝕月鐮: 'Moonshadow Scythe',
    鐵料: 'Iron Stock', 皮革: 'Leather', 通用石: 'Universal Stone',
    劍石: 'Sword Stone', 刃石: 'Blade Stone', 弓石: 'Bow Stone', 杖石: 'Staff Stone',
    槍石: 'Lance Stone', 錘石: 'Hammer Stone',

    /* ---- 職業(§classes)---- */
    職業: 'Class', 獨立: 'Standalone',
    劍士: 'Swordsman', 劍聖: 'Sword Saint', 狂戰: 'Berserker', 破軍: 'Warbreaker', 霸王: 'Overlord',
    龍騎: 'Dragoon', 聖龍將: 'Holy Dragon General', 遊俠: 'Ranger', 神射手: 'Marksman',
    刺客: 'Assassin', 影舞者: 'Shadow Dancer', 秘術師: 'Arcanist', 大賢者: 'Grand Sage',
    終焉魔導: 'Archmage of the End', 死神: 'Reaper', 血劍魔: 'Blood Blade Fiend',
    撼地者: 'Earthshaker', 破山神: 'Mountainrender',
    狂戰士之魂: 'Soul of the Berserker', 破軍之勢: "Warbreaker's Momentum",
    連斬: 'Combo Slash', 突刺: 'Thrust', 天翔劍: 'Skyward Blade', 秘剣一閃: 'Secret Blade Flash',
    燕返: 'Swallow Return', 千刃亂舞: 'Thousand Blade Dance', 剛斷: 'Rigid Cleave',
    血怒: 'Blood Rage', 嗜血: 'Bloodthirst', 血刃: 'Blood Edge', 血祭斬: 'Blood Rite Slash',
    死亡宣告: 'Death Sentence', 狂斬: 'Frenzied Slash',
    天崩: 'Sky Collapse', 崩山: 'Mountain Crusher', 崩地: 'Earth Crusher', 裂地斬: 'Earthrend Slash',
    天地崩壞: 'Cataclysm', 震盪波: 'Shockwave', 錘擊: 'Hammer Blow',
    龍牙: 'Dragon Fang', 天龍咆哮: "Dragon's Roar", 天霸絕: 'Heaven Breaker', 屠龍撃: 'Dragonslayer Strike',
    貫穿: 'Pierce', 速射: 'Rapid Shot', 三連矢: 'Triple Shot', 貫日矢: 'Sunpiercer Arrow',
    破魔箭: 'Banishing Arrow', 心眼: "Mind's Eye", 弱點看破: 'Weakpoint Read',
    急襲: 'Ambush', 影分身: 'Shadow Clone', 影縫: 'Shadow Bind', 幻刃: 'Phantom Blade',
    殘影: 'Afterimage', 絕影: 'Vanishing Shadow', 雙蝶: 'Twin Butterflies',
    蝕月斬: 'Moonshadow Slash', 月蝕: 'Lunar Eclipse', 月蝕終焉: 'Lunar Eclipse Finale',
    死神鐮: "Reaper's Scythe",
    詠唱: 'Incantation', 魔彈: 'Magic Bolt', 星爆: 'Starburst', 流星群: 'Meteor Shower',
    禁咒: 'Forbidden Spell', 萬華鏡: 'Kaleidoscope',
    '累計擊破 6 個 Boss': 'Defeat 6 bosses in total',
    '單日完成 10 任務且塔達 50 層': 'Complete 10 quests in one day and reach tower floor 50',
    '收集禁忌武器「緋色雙星」': 'Obtain the Forbidden weapon "Crimson Twin Stars"',

    /* ---- 技能效果(§skills)---- */
    基本攻擊: 'Basic attack', 強力一擊: 'Power strike', 重擊: 'Heavy blow', 疾斬: 'Swift slash',
    破甲: 'Armor break', 蓄力斬: 'Charged slash', 星隕擊: 'Starfall strike', 冰晶棘: 'Ice crystal thorns',
    晨風步: 'Dawnwind Step', 霧隱襲: 'Mistveil Strike', 熔火怒: 'Moltenfire Fury', 燼日爆: 'Emberburst',
    每場限用一次: 'Once per battle', '20% 機率退回 AP': '20% chance to refund AP',
    '下一招傷害−50%(硬直)': 'Next attack −50% damage (recovery)',
    '硬直:下一招−40%': 'Recovery: next attack −40%',
    '其後2招傷害+30%': 'Next 2 attacks +30% damage',
    '傷害×0.8,其後3招傷害+20%': 'Damage ×0.8, next 3 attacks +20%',
    '若為本場第一招×2': 'Doubled if it is your first attack of the battle',
    '對強化層主額外+25%': '+25% extra against enhanced floor bosses',
    '教官:c1': 'Instructor: c1', '教官:c2': 'Instructor: c2', '教官:c3': 'Instructor: c3',
    '教官:c4': 'Instructor: c4', '教官:c5': 'Instructor: c5', '教官:c6': 'Instructor: c6',

    /* ---- 教官試煉條件(§instructors)---- */
    學習: 'study', '單日完成 6 個任務': 'Complete 6 quests in one day',
    '連續 5 天每天完成 ≥3 任務': 'Complete ≥3 quests a day for 5 days straight',
    '7 天內完成 3 個鑽石以上任務': 'Complete 3 Diamond-or-higher quests within 7 days',
    '完成 1 個史詩任務': 'Complete 1 Epic quest',
    '累積 10 個含 #學習 標籤任務': 'Accumulate 10 quests tagged #study',
    'Streak 達 14': 'Reach a 14-day streak',

    /* ---- 武器傳說 / 寵物敘述(§lore)---- */
    劍: 'sword', 刃: 'blade', 槍: 'lance', 杖: 'staff', 鎚: 'hammer', 鐮: 'scythe',
    /* 這四句會被代入「此靈獸與冒險者結伴同行,能{tone}。」,故用小寫動詞接續 */
    為夥伴汲取更多成長的經驗: 'draws extra growth experience for your party',
    為旅途招來額外的財富: 'draws extra wealth to your journey',
    嗅出藏於各地的強化石: 'sniffs out enhance stones hidden across the land',
    在強敵之前激發夥伴的鬥志: 'stirs your party’s fighting spirit before a mighty foe',
    在旅途中給予夥伴助力: 'lends your party its aid along the way',
    '此{稱謂}樸實可靠,是踏上旅途的穩健起點。': 'This {稱謂} is plain and dependable — a steady start to the journey.',
    '此{稱謂}經巧匠打磨,鋒芒已勝過尋常之作。': 'Honed by a skilled smith, this {稱謂} cuts far above the ordinary.',
    '此{稱謂}蘊含一方大陸之力,唯強者能駕馭其威。': 'This {稱謂} holds the power of a whole continent — only the strong can wield it.',
    '此{稱謂}乃傳說中的至寶,名號足以震懾群敵。': 'This {稱謂} is a treasure of legend; its name alone cows an army.',
    '此{稱謂}封印著禁忌之力,駕馭它需付出相應的代價。': 'This {稱謂} seals a forbidden power — wielding it demands a price.',
    '「曦光聖劍承接第一縷晨光而生,劍身流轉著溫暖的金輝。相傳它只在心懷希望者手中,綻放真正的光芒。」':
      '"Born of the first ray of dawn, the Dawnlight Holy Blade carries a warm golden glow. They say it shines truly only for those who still hope."',
    '「赤鳳之劍淬自燼日沙境的烈焰核心,揮動時彷彿有火鳳隨劍尾振翅。灼熱的劍氣,能將沙暴一併焚盡。」':
      '"Quenched in the fiery heart of the Emberwaste, the Crimson Phoenix Blade seems to trail a phoenix in flight. Its searing edge burns away sandstorms themselves."',
    '「永凍之刃封存著霜語冰原亙古的嚴寒,凡其所觸,時間彷彿也隨之凝結。持之者,心須如冰一般沉靜。」':
      '"The Everfrost Blade holds the ancient cold of the Frostwhisper Tundra. Whatever it touches, time seems to freeze with it — its bearer must be as still as ice."',
    '「幽森聖劍由古森最深處的千年樹心所鑄,劍身纏繞著低語的藤蔓。它守護迷途者,也審判闖入者。」':
      '"Forged from a thousand-year heartwood in the forest’s depths, the Mistveil Holy Blade is wound with whispering vines. It shelters the lost and judges the intruder."',
    '「熔滅之劍取焚天熔嶺的熔岩為芯,劍脊至今仍隱隱發燙。一劍落下,足以劃開大地與烈焰。」':
      '"Cored with lava from Skyburn Ridge, the Meltdown Blade still runs hot along its spine. One stroke parts earth and flame alike."',
    '「蒼穹聖劍映照著星懸浮嶼永恆的星海,劍光所至如流星劃過夜幕。唯有登頂之人,方能執此問天。」':
      '"The Azure Heaven Blade mirrors the eternal starfield of the Starhaven Isles; its light streaks like a meteor across the night. Only those who reach the summit may raise it to the sky."',
    '「登臨之劍是攻略塔對登頂者的獻禮,劍身刻滿無數挑戰者的名。握起它,便是站上了世界的頂端。」':
      '"The Ascendant Blade is the tower’s gift to those who reach the top, its blade covered in the names of countless challengers. To hold it is to stand at the summit of the world."',
    '「雙星緋落,血色的雙劍映照著背叛者的誓言。相傳唯有捨棄凡俗之名者,方能同時握起這對相剋的兵刃——而代價,是再也無法回頭的道路。」':
      '"Twin stars falling crimson, this pair of blades reflects a traitor’s oath. Only one who abandons their ordinary name may hold both opposing weapons at once — and the price is a road with no way back."',
    '「晨曦草海的幼狼,眼神清澈而堅定。牠始終走在夥伴身側,以微光般的陪伴,加快每一分成長。如今牠奔跑的步伐,也為旅途探得更多前路。」':
      '"A wolf pup of the Dawnlight Meadows, clear-eyed and resolute. It walks at your side always, and its faint, steady company quickens every bit of growth. These days its running stride also scouts further roads ahead."',
    '「棲身於燼日沙境熔岩縫隙的火蜥蜴,體表流動著餘燼的紅。面對強敵時,牠的鬥志會灼燒整個戰場。牠噴吐的烈焰,足以熔穿最堅硬的鎧甲。」':
      '"A salamander dwelling in the lava fissures of the Emberwaste, ember-red rippling across its hide. Facing a strong foe, its spirit sets the whole battlefield alight. The flame it breathes can melt through the sturdiest armor."',
    '「霜語冰原的冰狐踏雪無痕,呼吸間凝出細小的冰晶。牠靈巧的直覺,總能為夥伴指引成長的捷徑。牠的爪尖,也總能在雪地裡刨出強化石的蹤跡。」':
      '"The frost fox of the Frostwhisper Tundra leaves no track in snow, tiny ice crystals forming with each breath. Its nimble instinct always finds the shortcut to growth. Its claws, too, always turn up traces of enhance stones in the snow."',
    '「霧隱古森的森鹿角上纏著會發光的藤蔓,行經之處萬物滋長。牠為同行者引來土地的餽贈與財富。牠行經之處,林中珍稀的素材也隨之顯露。」':
      '"Glowing vines twine the antlers of the Mistveil grove stag, and life flourishes where it walks. It draws the land’s bounty and wealth to those who travel with it. Wherever it passes, the forest’s rare materials come to light as well."',
    '「焚天熔嶺的火岩獸以黑曜為甲、熔火為心。牠能從灼熱的岩層中,替夥伴掘出珍稀的強化之石。牠灼熱的體溫,能讓夥伴的每一擊都更加沉重。」':
      '"The magmabeast of Skyburn Ridge is armored in obsidian and hearted in molten fire. From the scorching strata it digs out rare enhance stones for your party. Its searing warmth lends extra weight to every blow you land."',
    '「翱翔於星懸浮嶼的風靈鷲,雙翼裁開長風與星塵。牠俯瞰戰局,在關鍵時刻替夥伴喚起無畏的鬥志。牠俯瞰的視野,也替夥伴揭開了更廣闊的疆域。」':
      '"The windspirit eagle soars over the Starhaven Isles, its wings cutting wind and stardust. It watches the battle from above and calls up fearless resolve at the decisive moment. That same vantage also lays open wider territory to explore."',
    '「塔靈是攻略塔本身意志的凝聚,那隻眼見證過所有登塔者。有牠同行,強敵的弱點無所遁形——連護甲深處也一樣。」':
      '"The tower wisp is the tower’s own will made manifest; that single eye has watched every climber. With it beside you, no foe’s weakness stays hidden — not even deep within their armor."',

    /* ---- §10.1 v1.4.0 新增稀有/史詩寵物:名稱 ---- */
    晨兔: 'Meadow Hare', 薄暮梟: 'Dusk Owl', 赤蠍: 'Crimson Scorpion', 炎豹: 'Ember Leopard',
    霜蟹: 'Frost Crab', 雪獾: 'Snow Badger', 毒蛛: 'Venom Spider', 霧蝶: 'Mistwing Moth',
    熔蛇: 'Magma Serpent', 熔獅: 'Magma Lion', 星鵠: 'Star Swan', 星龍: 'Star Wyrmling',
    拾晶獸: 'Crystal Digger', 頁靈: 'Page Wisp',

    /* ---- §10.1 v1.4.0 新增稀有/史詩寵物:圖鑑文案 ---- */
    '「晨曦草海裡跳躍的野兔,總在旁人察覺之前先一步發現前方的路。」':
      '"A hare bounding through the Dawnlight Meadows, always spotting the way ahead before anyone else notices."',
    '「棲於晨曦草海林緣的貓頭鷹,夜色中的目光能看穿商隊藏起的財貨。」':
      '"An owl perched at the edge of the Dawnlight Meadows, its night-gaze piercing straight through whatever a caravan tries to hide."',
    '「燼日沙境沙丘下的赤蠍,螯間夾著旅人遺落的錢幣,從不空手而歸。」':
      '"A scorpion beneath the dunes of the Emberwaste, coins from passing travelers clutched in its claws — it never comes back empty-handed."',
    '「掠過燼日沙境熱浪的炎豹,撲擊之勢能將夥伴的攻勢一同點燃。」':
      '"A leopard streaking through the heat-shimmer of the Emberwaste; the force of its pounce sets your own strikes ablaze too."',
    '「霜語冰原冰層下的巨蟹,鉗足所至,冰晶深處的強化石紛紛裂出。」':
      '"A crab beneath the ice of the Frostwhisper Tundra — wherever its claws dig, enhance stones crack free from deep within the frost."',
    '「於霜語冰原雪地掘穴的獾,總能替夥伴翻出埋藏地底的稀有材料。」':
      '"A badger burrowing through the snowfields of the Frostwhisper Tundra, always turning up rare materials buried beneath the ground."',
    '「霧隱古森陰影裡結網的毒蛛,絲線之上淬著能溶穿護甲的劇毒。」':
      '"A spider spinning webs in the shadows of the Mistveil Forest, its silk quenched with venom potent enough to dissolve armor."',
    '「穿梭霧隱古森濃霧的蝶,翅上光點是牠替夥伴標記的隱密路徑。」':
      '"A moth weaving through the fog of the Mistveil Forest, the glowing spots on its wings marking hidden paths for you to follow."',
    '「潛行於焚天熔嶺熔岩縫隙的蛇,纏繞而上的熱力能助長每一次揮擊。」':
      '"A serpent slipping through the lava fissures of Skyburn Ridge; the heat it coils around you lends force to every swing."',
    '「焚天熔嶺深處嘶吼的熔獅,鬃毛如烈焰,咆哮足以撼動強敵的陣腳。」':
      '"A lion roaring in the depths of Skyburn Ridge, its mane like living flame — a roar strong enough to shake a fierce enemy’s footing."',
    '「翱翔星懸浮嶼雲海之上的鵠鳥,總能替夥伴指出尚未踏足的疆域。」':
      '"A swan gliding above the cloud sea of the Starhaven Isles, always able to point out territory you haven’t set foot on yet."',
    '「盤踞星懸浮嶼星軌邊緣的幼龍,鱗片吞吐星光,力量隨之匯聚。」':
      '"A young dragon coiled at the edge of the Starhaven Isles’ star-trails, starlight rippling across its scales as power gathers within."',
    '「藏身岩隙的拾晶獸,總能從碎石堆裡篩出稀有的礦材,送到夥伴手中。」':
      '"A creature hiding in rock crevices, always sifting rare ore from rubble piles to bring back to you."',
    '「攻略塔藏書深處飄出的頁靈,翻頁之間低語著前人淬鍊的智慧。」':
      '"A wisp drifting out from deep within the tower’s archives, its turning pages whispering the hard-won wisdom of climbers past."',

    /* ---- Changelog v1.3.0(data/changelog.js;v1.3.1 補譯,發版當時漏了)---- */
    '修正 Boss 通關後畫面卡在最後一招、看不到結算畫面的問題；結算改成完整的結算頁，戰敗還可直接再挑戰':
      'Fixed the screen freezing on the final blow after a boss kill and never showing the results; the summary is now a full results page, and you can retry straight away after a defeat',
    '傷害計算改為四捨五入：以往強化武器加的攻擊力常常被取整吃掉，現在每一點投入都看得到':
      'Damage now rounds to the nearest whole number: attack from weapon enhancement used to get swallowed by truncation, so every point you invest is visible',
    'Boss 新增「防禦力」，技能新增「冷卻」：破甲現在真的是降敌人防禦（對所有攻擊都生效），蓄力斬也改成「先蓄勢、下一招雙倍」':
      'Bosses gain Defense and skills gain Cooldowns: Sunder now genuinely lowers enemy defense (affecting every attack), and Charged Slash becomes "wind up, then double damage on the next hit"',
    '技能全面重新調整：燼日爆改灼傷、冰晶棘改暴擊、熔火怒改空視防禦、星隕擊大幅強化；所有「打完下一招變弱」的硬直改成冷卻':
      'Sweeping skill rework: Emberburst now burns, Frost Thorn forces a crit, Magma Fury ignores defense entirely, and Starfall hits far harder; every "your next hit is weaker" penalty is now a cooldown instead',
    '強化改為階梯式成長（越高級每級加得越多）；突破除了加攻擊力，還會提高強化上限，並每 2 次解鎖一個武器詞條':
      'Enhancement now scales in tiers (higher levels give more per level); breakthroughs raise attack, lift the enhancement cap, and unlock a weapon affix every 2 breakthroughs',
    '拆解改為依投入返還：強化過的武器拆解會退回部分強化石與材料，舊有武器的歷史投入也已補登記':
      'Dismantling now refunds what you put in: enhanced weapons return a share of their stones and materials, and past investment in older weapons has been backfilled',
    '大目標（有子任務的任務）結算現在會計入探索度、冒險者挑戰、教官試煉與職業進度；可改成「親手按下結算」，完成還額外給抽卡券':
      'Settling a big goal (any quest with sub-quests) now counts toward exploration, adventurer trials, instructor trials and class progress; it can be switched to manual settling, and completing one grants an extra summon ticket',
    '主頁新增「進行中的大目標」區塊（進度條 + 下一步要做什麼），角色卡也加上職業與本職武器提示':
      'The home page gains an "Active big goals" section (progress bar plus what to do next), and the character card now shows your class and its weapon type',
    '圖鑑新增「成就」分頁（近 40 項，按進度排序）；稱號與徽章也可點開看取得條件與達成時間':
      'The codex gains an Achievements tab (nearly 40 entries, sorted by progress); titles and badges can be tapped to see their unlock conditions and the date you earned them',
    '製作頁新增產出裝備預覽（含「與目前裝備比較」），不用再盲賭':
      'The crafting page now previews the gear you will get, including a comparison against what you have equipped — no more blind gambles',
    '意見回饋新增參與徽章（三類各分銅/銀/金），可選擇展示在好友列表；回饋不發任何遊戲資源':
      'Feedback now earns participation badges (bronze/silver/gold in each of three categories) that you can show on your friends list; feedback grants no in-game resources',
    '「里程碑」任務類型已取消：任何任務只要掛上子任務就是母任務，舊資料會自動轉為一次性任務':
      'The "Milestone" quest type is gone: any quest with sub-quests attached is a parent quest, and old data converts automatically to one-off quests',

    /* ---- Changelog v1.4.4(data/changelog.js;每次新增版本記得補譯)---- */
    '寵物升級終於有提示了:先前升級是完全靜音的,現在會跳出「XX 升級! Lv.N」,並直接顯示被動數值從幾%變成幾%':
      'Pet level-ups finally have a notification: they used to happen silently, now you get a "XX leveled up! Lv.N" popup showing the passive value change',

    /* ---- Changelog v1.4.3(data/changelog.js;每次新增版本記得補譯)---- */
    '修正寵物被動的百分比顯示:改為顯示到小數點後兩位(如 3.57%)。先前四捨五入到整數,基礎值較低的寵物會連續十幾級都顯示同一個數字,讓人以為升級沒有變強——實際上每一級都有成長,只是被進位吃掉了':
      'Pet passive percentages now show two decimal places (e.g. 3.57%). They were previously rounded to whole numbers, so lower-base pets displayed the same figure for a dozen levels straight and levelling up looked like it did nothing — the growth was always there, just lost to rounding',
    '修正圖鑑裡寵物基礎被動顯示錯誤:傳說寵物的副被動基礎值 3.5% 被顯示成 4%,現在顯示正確數值':
      "Fixed a wrong figure in the codex: a legendary pet's secondary passive has a 3.5% base but was displayed as 4% — it now shows the real value",
    '寵物等級加成到頂時(等級係數已封頂)會在卡片上標示,不會再讓人誤以為是數字卡住':
      "Pet cards now mark when the level bonus has maxed out, so a genuinely static number isn't mistaken for a display bug",

    /* ---- Changelog v1.4.2(data/changelog.js;每次新增版本記得補譯)---- */
    '武器突破、套裝突破現在會直接列出所需材料的「已有/需要」數量,不夠的會標紅,不用先按下去才知道差多少':
      'Weapon and set breakthroughs now list each required material as "have/need" right on the card, highlighted red when short, so you know the gap before you even click',
    '製作圖紙改為按下「製作」後跳出確認框,列出這次會扣的材料與金幣,再次確認才會真正消耗,避免手滑誤按':
      'Crafting now pops up a confirmation showing the materials and gold it will consume — nothing is spent until you confirm, so a stray tap can\'t cost you resources',

    /* ---- Changelog v1.4.1(data/changelog.js;每次新增版本記得補譯)---- */
    '設定頁新增「分享遊戲」卡片,一鍵複製遊戲連結轉傳給朋友':
      'A new "Share the Game" card in Settings lets you copy the game link with one tap to send to friends',
    '好友排行榜的稱號現在直接顯示在名字下面,不用點開才看得到':
      "Titles now show right under a friend's name on the leaderboard, instead of only inside their profile",
    '背包批次分解改成逐項列出每種裝備各自的返還材料,不再只有一行總計(總量統計仍保留在最後一行)':
      "Batch-dismantle now lists each item's own refund instead of just one grand total (the total is still shown as the last line)",

    /* ---- Changelog v1.4.0(data/changelog.js;每次新增版本記得補譯)---- */
    '每個大陸的寵物從 1 隻擴充為 3 隻(稀有/史詩/傳說),攻略塔也新增 2 隻,寵物池終於不再只靠保底才抽得到':
      'Each continent now has 3 pets (Rare/Epic/Legendary) instead of 1, and the Tower gains 2 more — pet banners no longer rely on pity alone to land a pull',
    '寵物被動新增 4 種:總攻擊力、材料掉率、探索度、無視防禦,加上原本的 EXP/金幣/強化石/Boss 傷害,共 8 種效果分散在各隻寵物身上':
      'Pets gain 4 new passive effects — total ATK, material drop rate, exploration, and armor pierce — on top of the original EXP/gold/enhance stone/boss damage, for 8 effects spread across the roster',
    '傳說寵物現在有兩條被動(原本的加強一手 + 新的一條),原本的被動數值也一併調高':
      'Legendary pets now carry two passives (the original one, boosted, plus a new second one)',
    '寵物圖鑑補上全部新寵物的專屬介紹文字':
      "The codex now has unique flavor text for every new pet",

    /* ---- Changelog v1.3.5(data/changelog.js;每次新增版本記得補譯)---- */
    '抽到重複武器/防具改為一律保留在背包(可能是不同強化程度),不再自動分解成材料;想清空的話,背包分頁新增「批次分解」一次清掉未強化、未收藏的重複品':
      'Duplicate weapons/armor are now always kept in your inventory (they might be at different enhancement levels) instead of being auto-broken into materials; the inventory tab adds a "Batch dismantle" option to clear out un-enhanced, unstarred duplicates in one go if you want to',
    '拆解武器/防具一律會補發通用突破石(不限重複品),整體產出量與以前相同,只是由你決定什麼時候拆':
      'Dismantling any weapon/armor now always grants universal breakthrough stones (not just duplicates) — the total output is the same as before, you just decide when to dismantle',
    '新增「重複裝備自動分解」設定(預設關閉):開啟後可指定稀有度以下的重複品在抽到時直接自動分解,不用手動整理':
      'Added an "Auto-dismantle duplicates" setting (off by default): when enabled, duplicates at or below a chosen rarity are dismantled automatically the moment you pull them, no manual cleanup needed',
    '重複寵物改為自動升星(最高 ★5),被動效果隨星級提升;已滿星的重複改發通用突破石,全程不用選擇,結果會直接顯示給你看':
      'Duplicate pets now automatically upgrade the pet\'s star rank (up to ★5) instead of asking you to choose, boosting its passive effect; once maxed, duplicates grant universal breakthrough stones instead — the result is always shown to you',
    '寵物的等級加成加上上限,避免高等級寵物疊上星級後效果過強':
      'Pet level scaling now has a cap, so a high-level pet stacked with star ranks can no longer become disproportionately strong',
    '意見回饋每日上限調升:Bug 回報 5→7 則,其餘分類 3→5 則':
      'Feedback daily limits raised: bug reports 5→7, other categories 3→5',
    '修正意見回饋的每日額度沒有跟著所在時區重置:改用你手機/電腦當下的本機日期計算「今天」,出差或旅遊到其他時區時額度不會再對不上':
      'Fixed feedback\'s daily quota not resetting with your local timezone: "today" is now computed from your device\'s local date, so the quota no longer gets out of sync when you travel across timezones',

    /* ---- Changelog v1.3.4(data/changelog.js;每次新增版本記得補譯)---- */
    '修正 Boss 情報彈窗中「重複挑戰獎勵」的稀有強化石/強化石/金幣機率顯示成英文原始代碼(如 rareStones),現在會正確顯示中文名稱':
      'Fixed the "Re-challenge rewards" section of the boss intel popup showing raw internal codes like "rareStones" instead of proper item names for rare enhance stones, enhance stones, and gold',

    /* ---- Changelog v1.3.3(data/changelog.js;每次新增版本記得補譯)---- */
    '大陸關主打贏後可以「再戰」了:次數不限、獎勵也不會越打越少,讓你想多打幾場收集素材時有地方去':
      'Continent bosses can be re-challenged after you beat them — no limit on how often, and the rewards never shrink, so there is somewhere to go when you want extra fights for materials',
    '重複挑戰只掉消耗品(金幣、強化石、鐵料皮革,以及低機率的稀有強化石與精魂),不會再掉圖紙、防具或抽卡券':
      'Re-challenges drop consumables only (gold, enhance stones, iron and leather, plus a small chance of rare enhance stones and essence) — never blueprints, armor, or summon tickets',
    '重複挑戰只開放在「你目前推進到的那個大陸」:一旦打通下一個大陸的關主、或踏進攻略塔,先前的關主就會關閉再戰,不能回頭挑軟的打':
      'Re-challenging is only available on the continent you have currently pushed to: once you beat the next continent’s boss or enter the Tower, earlier bosses close for good — no farming easier targets',
    '越後面的大陸,重複挑戰的獎勵越好':
      'The further along the continent, the better its re-challenge rewards',
    '關主挑戰前新增「情報」按鈕:防禦力與實際減傷、建議等級、本場 AP 上限、你的攻擊力與戰意,還有完整的獎勵明細,全部打之前就看得到':
      'Bosses gain an "Intel" button you can open before fighting: defense and the damage reduction it actually causes, recommended level, the AP cap for the battle, your attack and current AP, plus the full reward breakdown',
    '戰鬥中每個技能格新增 ⓘ 說明:看得到這招的實際效果範圍,以及本場的冷卻、AP 夠不夠、預估傷害':
      'Every skill slot in battle gains an ⓘ info button showing exactly what the skill does, plus its cooldown, whether you can afford it, and its estimated damage this battle',
    '修正部分職業(秘術師、月蝕)的技能 AP 折扣沒有反映在戰鬥技能格上,導致明明付得起的技能被顯示成不能用':
      'Fixed AP discounts for some classes (Mage, Eclipse) not being applied to the battle skill grid, which greyed out skills you could actually afford',

    /* ---- Changelog v1.3.2(data/changelog.js;每次新增版本記得補譯)---- */
    '武器突破改為必須先把當前強化上限「打滿」才能進行下一次突破,不再能用低強化等級的武器連續突破':
      'Weapon breakthroughs now require maxing out the current enhancement cap first — you can no longer chain breakthroughs on a weapon that is still under-enhanced',

    /* ---- Changelog v1.3.1(data/changelog.js;每次新增版本記得補譯)---- */
    '大目標改為預設「親手按下結算」:子任務全部完成後會出現 🏁 按鈕,由你決定要結算、還是繼續加子任務;做完最後一個子任務時也會明確告訴你大目標已經可以領了':
      'Big goals now default to manual settling: once every sub-quest is done a 🏁 button appears and you decide whether to settle or keep adding sub-quests — and finishing the last sub-quest now tells you plainly that the goal is ready to claim',
    '「大目標自動結算」可在設定頁切換,任務表單裡也一律看得到這個選項(以前只有編輯已有子任務的任務時才會出現)':
      '"Auto-settle big goals" can be toggled in Settings, and the per-quest option is now always visible in the quest form (previously it only appeared when editing a quest that already had sub-quests)',
    '意見回饋:送出冷卻由 5 分鐘縮短為 1 分鐘,並加上即時字數與冷卻倒數':
      'Feedback: the send cooldown drops from 5 minutes to 1 minute, with a live character count and cooldown timer',
    '修正手機與電腦的回饋累積數量不一致:數量改以伺服器為準,先前因為多裝置同步而遺失的進度與徽章會在下次開啟回饋表單時補回來':
      'Fixed feedback counts differing between phone and desktop: the count now comes from the server, and any progress or badges lost to multi-device syncing are restored the next time you open the feedback form',
    '突破石的圖示改為 🧿,不再與稀有強化石 💠 在部分裝置上長得一模一樣':
      'Breakthrough stones now use the 🧿 icon, so they no longer look identical to rare enhance stones 💠 on some devices',
    '防具圖鑑的「獲得途徑」補上抽卡防具池(以前只寫 Boss 掉落)':
      'Armor codex entries now list the summon armor pool under "How to obtain" (previously only boss drops were shown)',
    '修正「其他」分類的回饋會發出一枚圖鑑查不到的徽章,既有存檔會自動清除':
      'Fixed feedback in the "Other" category granting a badge that never appeared in the codex; existing saves are cleaned up automatically',

    /* ---- Changelog v1.2.0(data/changelog.js;每次新增版本記得補譯)---- */
    '職業被動平衡調整:破軍/霸王/狂戰的「史詩以上任務 AP 加成」改為百分比計算;已轉職玩家補發 1 張免費轉職券,下次轉職時可選擇要用免費券還是花金幣':
      'Class-passive rebalance: the Great Sword line (Warbreaker/Overlord/Berserker) "AP bonus on Epic+ quests" is now percentage-based; players who already picked a class get 1 free class-change ticket — choose to use it or pay gold next time you change class',
    '秘術師「教官技能省 AP」被動,現在對晨曦草海的教官技能也能生效(同步強化了晨風步)':
      'The Mage’s "reduced Instructor-skill AP cost" passive now actually applies on Dawnmere’s instructor skill too (Dawnwind Step was strengthened to match)',
    '通用技能調整:疾斬傷害小幅下修、蓄力斬硬直減輕,讓破甲等連段技能更值得使用':
      'Common skill tuning: Swift Slash damage trimmed slightly, Charge Slash’s self-stun eased, making combo skills like Armor Break more worth using',
    '技能與職業被動旁新增「說明」,點擊可查看實際生效範圍,不用再自己猜':
      'Added an info button next to skills and class passives — tap it to see exactly what it affects instead of guessing',
    '主頁與大陸頁新增「抽卡券進度」顯示,不再只看得到探索度,滿了會持續轉券,不會卡住':
      'Added a gacha-ticket progress meter to the home page and continent page — it keeps converting into tickets even after exploration hits 100%, no more guessing',
    '製作頁的配方材料清單改顯示「已有／需要」的數量,一眼看出還缺多少':
      'The crafting recipe list now shows "have / need" quantities so you can see what you’re still missing at a glance',

    /* ---- Changelog v1.1.4(data/changelog.js;每次新增版本記得補譯)---- */
    '新增「意見回饋」功能(設定頁):可直接回報 Bug 或提出建議':
      'Added a Feedback feature (Settings page): report bugs or share suggestions directly',
    '母任務(有子任務的任務)自動結算的獎勵,改成跟子任務的完成獎勵顯示在同一個彈窗,並同樣有機會觸發幸運 Bonus':
      'Parent-quest auto-settlement rewards now appear in the same popup as the sub-quest reward, and can trigger a Lucky Bonus too',
    '修正巢狀子任務清單摺疊/展開時,箭頭方向顯示錯誤的問題':
      'Fixed the collapse arrow pointing the wrong way for nested sub-quests',
    '已完成的任務不會再出現在「母任務」的選單中':
      'Completed quests no longer appear in the parent-quest selector',

    /* ---- Changelog v1.1.3(data/changelog.js;每次新增版本記得補譯)---- */
    '手機版鎖定直向,轉為橫向時會顯示提示畫面,避免版面跑版':
      'Mobile is now locked to portrait; rotating to landscape shows a prompt instead of a broken layout',

    /* ---- Changelog v1.1.2(data/changelog.js;每次新增版本記得補譯)---- */
    '金幣圖示改為錢袋樣式,修正在部分裝置上顯示成銀色的問題':
      'The gold-coin icon is now a money-bag, fixing it rendering as silver on some devices',
    '好友排行榜同等級時改依經驗值高低排序,不再是完成任務次數':
      'Friend leaderboard ties at the same level are now broken by EXP instead of completed-task count',

    /* ---- Changelog v1.1.1(data/changelog.js;每次新增版本記得補譯)---- */
    '連續達成(Streak)改為「當天完成至少一項任務」即可延續,不再要求當天所有每日任務都做完':
      'Streak now continues as long as you complete at least one quest that day, instead of requiring every daily quest to be done',

    /* ---- Changelog v1.1.0(data/changelog.js;每次新增版本記得補譯)---- */
    '今日任務難度徽章改為顯示「剩餘」未完成的任務數,不再是總數': 'Today’s task difficulty badges now show the remaining incomplete count instead of the total',
    '今日任務新增預估完成時間(取各難度下限加總)': 'Today’s tasks now show an estimated time remaining (sum of each difficulty’s minimum)',
    '拆解/分解裝備前,確認框會列出預計獲得的材料明細': 'The dismantle/salvage confirmation now lists the exact materials you’ll get',
    '偵測到新版本時會直接彈出更新內容浮窗,確認後才套用更新': 'A new-version popup now shows what changed and applies the update only after you confirm',
    '新增連線狀態提示:雲端連線失敗時會顯示提示,避免卡在空白畫面': 'Added a connection-status notice so a failed cloud connection no longer leaves you on a blank screen',
  };

  QF.i18n.register('en', { 名稱: 'English', 英文名: 'English', dict });
})();
