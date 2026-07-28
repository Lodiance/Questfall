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
    '戰意槽 AP': 'Morale (AP)', ' 總攻擊力': ' Total ATK', 總攻擊力: 'Total ATK',
    目前探索地: 'Currently exploring', 探索度: 'Exploration', '探索度 ': 'Exploration ',
    連續達成: 'Streak', '連續達成 ': 'Streak ', 目前: 'Current',

    /* ---- 裝備 / 鍛造 ---- */
    裝備: 'Equip', 卸下: 'Unequip', 已裝備: 'Equipped', 拆解: 'Salvage', 分解: 'Salvage',
    強化: 'Enhance', 突破: 'Breakthrough', 合成: 'Combine', 製作: 'Craft',
    收藏: 'Favorite', 出戰: 'Deploy', 出戰中: 'Deployed', 生效中: 'Active',
    武器: 'Weapons', 防具: 'Armor', 寵物: 'Pets', 材料: 'Materials',
    強化石: 'Enhance Stone', 稀有強化石: 'Rare Enhance Stone', 突破石: 'Breakthrough Stone',
    基礎材料: 'Base Materials', 製作材料: 'Crafting Materials', 精魂: 'Essence',
    普通: 'Common', 稀有: 'Rare', 傳說: 'Legendary', 禁忌: 'Forbidden',
    已卸下武器: 'Weapon unequipped', 已卸下防具: 'Armor unequipped',
    '突破成功!': 'Breakthrough success!', '合成成功!': 'Combine success!',
    已達強化上限: 'Enhance limit reached', 已達突破上限: 'Breakthrough limit reached',

    /* ---- 抽卡 ---- */
    機率: 'Rates', '單抽 ×1': 'Single ×1', '十連 ×10': 'Ten-pull ×10',
    本次結果: 'Results', 抽卡券不足: 'Not enough tickets', 塔券: 'Tower Tickets',
    掉落圖鑑: 'Drop Codex',

    /* ---- 世界 / 戰鬥 ---- */
    大陸關主: 'Continent Boss', 冒險者挑戰: "Adventurer's Trial", 教官試煉: "Instructor's Trial",
    開始挑戰: 'Start', 撤退: 'Retreat', 挑戰: 'Challenge', 收集: 'Collect',
    已通過: 'Cleared', 已擊破: 'Defeated', 已通關: 'Completed', 切換駐紮: 'Move Camp',
    駐紮中: 'Camped', 駐紮塔: 'Camp at Tower', 目前層數: 'Current floor',
    已通過層: 'Floors cleared', 本層探索度: 'Floor exploration', '塔 ': 'Tower ',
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
    存檔已匯入: 'Save imported', 匯入獎池: 'Import pool', 即將開放: 'Coming soon',
    有新版本可用: 'A new version is available', '載入中…': 'Loading…', '處理中…': 'Processing…',
    '設定中…': 'Saving…', 已儲存: 'Saved', 未登入: 'Not signed in',
    '語言 / Language': 'Language',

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
    '獎池 JSON 匯入': 'Import pool JSON', '保底進度(此分池獨立)': 'Pity progress (per banner)',
    '無職業被動。Lv.5 起於此選職。': 'No class passive. Choose a class from Lv.5.',
    '點配置中技能移除;點下方技能加入。': 'Tap a deployed skill to remove it; tap one below to add.',
    '抽該大陸武器;重複武器轉通用突破石。': 'Summon weapons from this continent. Duplicates convert into universal breakthrough stones.',
    '抽該大陸防具部件;集齊整套可觸發套裝效果(重複轉突破石)。': 'Summon armor pieces. Complete a set to trigger its bonus (duplicates convert to stones).',
    '抽該大陸寵物(僅傳說級,靠保底);未命中轉通用突破石。': 'Summon pets (Legendary only, via pity). Misses convert to universal stones.',
    '必得通用突破石 + 基礎材料,穩定累積突破資源。': 'Always yields universal stones and base materials — steady breakthrough resources.',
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
    '每天全做完 +1%,最多 +30%。': '+1% per full day, up to +30%.',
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
  };

  QF.i18n.register('en', { 名稱: 'English', 英文名: 'English', dict });
})();
