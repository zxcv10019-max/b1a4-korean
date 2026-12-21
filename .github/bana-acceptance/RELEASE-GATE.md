# BANA 每版上線前都要跑的驗收

2026-12-21 使用者確認：全部通過才能發布，也不請使用者替自動驗收找錯。
固定六字：비、우산、버스、약속、늦다、연락하다。比較舊字用點閱截圖核實的 점원、변호사、가정주부／주부。
每次在候選內容上重跑下列套件，不得拿上一版的結果充當本版。

1. 依序對網站、Windows 和 Android ZIP 解出的 index 執行 `node test-cross.cjs TARGET`、`node test-sync-mastery.cjs TARGET OUTPUT.json`。
2. 執行 `STORY_COMPONENTS=story-ui STORY_EVIDENCE=evidence node acceptance-story-model.cjs`。
3. 安裝 Playwright，指定 Chromium 路徑；執行 `STORY_HTML=TARGET STORY_SPRITE=SPRITE STORY_WIDTHS=320,390,1100 STORY_EVIDENCE=evidence node acceptance-ui.cjs`。
4. 保留 JSON、手機和桌面截圖以及逐項驗收表（測試名稱、輸入、預期、實際、結果、證據）；失敗時不推送候選包、不切換故事停寫。自動驗收的雜湊、裝置、題庫是隔離資料。
5. 通過並發布後，從正式站讀回網站、Windows、Android 的版本和更新包雜湊，才請本人在手機做一組六字；由 Muse 核對網站接續和現有 239 題庫、5,638 字、既有進度。失敗立刻停寫故事欄位，不改原資料、不同步其他內容、不回算。
