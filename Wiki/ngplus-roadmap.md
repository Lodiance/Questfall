---
type: project-status
domain: project-questfall
created: 2026-08-01
updated: 2026-08-01
sources:
  - "../../../Dev/Questfall/roadmap-ng-plus.md"
tags: [Questfall, 二週目, NG+, 開發規劃]
---

# Questfall — 二週目（New Game+）開發規劃

> 狀態：**規劃中（尚未實作）**。目前程式僅有預留：存檔欄位 `tower['ng+']`（布林）與攻略塔頁一個「二週目開關（v1 僅預留，無新內容）」勾選框（`tower.js`）。`questfall-spec.md` §16 將二週目列為 v1 非目標（見 [[10-projects/Questfall/roadmap]] 的「非目標」章節），本頁為 v1 之後的開發藍圖。
>
> 設計鐵則不變：**唯一輸入=完成現實任務**、無付費、無懲罰、離線單一 HTML（見 [[10-projects/Questfall/game-design]] 的設計原則）。

## 目標與定位

- 給「已通關（擊破 6 大陸 Boss + 攻略塔 100 層）」的玩家一個**延伸成長曲線**與重玩理由。
- 作為**隱藏職業 / 隱藏獎勵**的主要入口之一。
- 不重置玩家的長期資產（等級、圖鑑、武器），而是**提高挑戰並開新內容**。

## 觸發與開關

- **解鎖條件**：擊破攻略塔最終王（floor 100）→ 正式開放「開啟二週目」。
- 目前的勾選框改為：達成前反白+說明條件；達成後可開啟，開啟時彈確認（說明會發生什麼、可否關閉）。
- 存檔：除既有 `tower['ng+']` 外，新增 `ngPlusLevel`（整數，可支援三週目以上）與 `ngPlus: { bossReset: {}, ... }`。`migrate` 補預設。

## 帶入 / 重置規則（草案，待確認）

| 資產 | 二週目處理 |
|------|-----------|
| 等級 / EXP / 稱號 | 帶入（不重置） |
| 圖鑑 codex | 帶入（全帳號共用） |
| 武器 / 防具 / 寵物 / 材料 | 帶入 |
| 大陸「已征服」旗標 | **重置**，可再戰「強化版大陸 Boss」 |
| 攻略塔層數 | 可選：保留最高紀錄，另開「無盡模式」 |

## 內容項目（依優先序，實作時各自進 CONFIG）

1. **強化版大陸 Boss**：HP / 傷害倍率隨 `ngPlusLevel` 提升；掉落 NG+ 專屬材料/圖紙。→ 複用 `combat` boss 引擎 + `CONFIG.ngPlus.bossScale(level)`。
2. **NG+ 專屬掉落**：新突破石階級或新製作材料；新圖紙（可造異種武器如**鐮刀**，順帶補齊月蝕本職武器 —— 此部分已提前完成，見下方「規劃異動」）。
3. **攻略塔無盡模式**：floor 101+ 程序生成（HP/獎勵曲線延伸 `tower.bossHp` / `towerAtkScale`）。
4. ~~**隱藏職業技能線**：月蝕/血劍魔/狂戰的 `skills[]` 於 NG+ 填實（技能特效沿用現有 combat effect type，必要時新增）。~~
5. **NG+ 稱號 / 收藏**：「N 週目通關者」等，進圖鑑稱號頁。

> **規劃異動（已與使用者確認定案）**：原第 4 項「隱藏職業技能線於 NG+ 填實」已**提前於 v1.2 完成**，非二週目專屬內容，故自本規劃移除。依 `AGENTS.md` 記錄，月蝕/血劍魔/狂戰三個隱藏職業各自已有完整 3 技能線（沿用既有 combat effect type），月蝕鐮刀（見習鐮刀 `sw_scythe` + 異種製作 `wp_eclipse_scythe`）與其「全技能 −1 AP」特色皆已在 `combat.apCostOf` 生效。詳見 [[10-projects/Questfall/game-design]] 的「隱藏職業」章節與 [[10-projects/Questfall/roadmap]] 的「功能現況對照」。內容項目序號保留原編號（1/2/3/5）以維持與歷史規劃的對照，第 4 項不重新編號。

## 平衡與數值

- 所有縮放集中 `CONFIG.ngPlus`（bossScale、dropRateBonus、towerEndless 曲線），禁止散落魔術數字。
- 沿用區間獎勵框架（見 [[10-projects/Questfall/game-design]] 的「區間獎勵 + 完成 Bonus」），NG+ 僅調係數，不改結算流程。

## 技術注意

- migrate：舊存檔補 `ngPlusLevel=0`、`ngPlus` 預設物件。
- 圖鑑需能顯示 NG+ 專屬品（codex 目前讀 `GACHA_POOLS`；NG+ 品項若走新池/新類型，確認 codex 分派）。
- 測試：新增 `cases/ngplus.test.js`（解鎖條件、boss 縮放、帶入/重置、無盡層生成）。
- 建置/harness 若新增資料檔，記得同步 `BUILD_ORDER` 與 harness `ORDER`（見 [[10-projects/Questfall/overview]]）。

## 待確認的設計問題

- [ ] 大陸征服旗標是否真的重置？或改為「NG+ 另開一組 boss，不動原征服紀錄」？
- [ ] 攻略塔：無盡模式 vs 重置重爬，擇一或並存？
- [ ] NG+ 是否引入新稀有度 / 新突破石階級，或僅提高既有數值？
- [x] ~~隱藏職業技能線要不要綁定「特定週目」才解鎖?~~ **已解決**：技能線已於 v1.2 提前完整實作，不綁定特定週目，任何時候達成隱藏職解鎖條件即可使用完整技能線（見上方「規劃異動」）。

## Sources

- `Dev/Questfall/roadmap-ng-plus.md`
