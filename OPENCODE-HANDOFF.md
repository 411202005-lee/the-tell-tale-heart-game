# OpenCode 交接報告（給 Codex）

> 用途：回報 OpenCode 從頭到尾在本專案更新過什麼、遇過哪些問題、如何解決，以及目前交付狀態與注意事項。
> 日期：2026-12-18。專案全程原則：`workspace/raw_text/` 英繁原文與 `workspace/raw_audio/` 原始 MP3 **唯讀不改**，所有成果另存新檔。

---

## 1. 專案起點與盤點

- 任務：以《The Tell-Tale Heart》英文原文、繁中譯文與旁白 MP3，產出故事場景切分與音訊／字幕時間軸草案，另存新檔並標記需人工確認處；不假設英繁段落一對一。
- 盤點結果：英文 **18 段**、繁中 **24 段**、MP3 長度 `00:16:34.766`（128 kbps、44.1 kHz 立體聲）。

## 2. OpenCode 完成的工作（依序）

### 2.1 場景切分草案

- 建立 `workspace/story/scene-map.json`（可編輯來源）：切成 **8 場景、18 個英文 line**。
- 對照結果：**14 段一對一**；**4 段英文一段對繁中多段**：
  - `scene-02-line-001`（EN-03 → ZH-03,04,05）
  - `scene-04-line-001`（EN-07 → ZH-09,10）
  - `scene-05-line-001`（EN-11 → ZH-14,15）
  - `scene-08-line-001`（EN-17 → ZH-21,22,23）
- 產出 `workspace/story/scene-segmentation.draft.json` / `.md`：前端可直接讀取的雙語切分，含來源段落、字數指標、待確認 flag。

### 2.2 靜音分析與時間軸草案

- `scripts/analyze-audio-silence.mjs`：用 `ffmpeg silencedetect` 產出 `workspace/audio/silence-analysis.json`（82 段靜音）。
- `scripts/build-timeline-draft.mjs`：以英文詞數比例分配時間、邊界吸附鄰近靜音中點、cue 內插值再吸附；產出 `workspace/audio/timeline.draft.json` / `.md` / `.csv`（UTF-8 BOM 聽校表），共 **107 cues**，全部標 `needs-listening`。
- `scripts/validate-story-data.mjs`：雜湊、ID 唯一、18 EN／24 ZH 各用一次、英繁文字可由 cue 完整重建、時間遞增不重疊且在 MP3 範圍內。

### 2.3 使用者拍板與旁白視窗確認（2026-12-14）

使用者確認：正文 **第 11 秒開始、16:12 結束**、旁白逐字朗讀無誤；4、5 項（低信心邊界、繁中對位）由 OpenCode 自行依文本判斷；教育作業與私人 GitHub 連結用途，授權／分級不列入本次待辦。

- 旁白視窗 `00:00:11.208–00:16:12.150` 由假設升級為 `human-confirmed`（high 信心），並在腳本加**硬性斷言**：靜音偵測值必須落在確認值 ±500 ms 內，否則中止建置。
- `scene-map.json` 的 review checklist 改為聚焦場景邊界、人工對位、字幕用語；移除授權／分級待辦。

### 2.4 4 個一對多段落的人工字幕對位

- 新增 `workspace/story/cue-alignment.json`：逐 cue 人工對位英繁句序，共 **57 個 cue**（scene-02：16、scene-04：10、scene-05：14、scene-08：17）。
- `en` 可為句號或 `{ "s": 句號, "from": 詞, "to": 詞 }`（切長句）；`zh` 為明確字串。
- `scripts/lib/draft-utils.mjs` 新增 `resolveCueEnglish`、`normalizeNoWhitespace`、`countReadingChars`；建置時驗證拼接後可完整重建原始英繁文本，對不上即中止。
- 自動 cue 目標 18 詞、上限 30 詞；人工 cue 允許較長句。

### 2.5 閱讀速度警示與自動延長顯示

- 問題：繁中譯文比英文冗長，部分 cue 閱讀速度過快。指標＝「非標點字元數 ÷ cue 秒數」，≥10 字/秒 `reading-speed-warn`、≥13 `reading-speed-high`。
- 拍板規則（2026-12-14）：保留全部擬聲詞（如「砰砰」）與戲劇化補語；繁中不精簡化；過快 cue 用「自動延長顯示時間，借用後續空白間隔」處理。
- 實作：`build-timeline-draft.mjs` 在建置時把過快 cue 的 `endMs` 延長（同步後移下一 cue 的 `startMs`，目標 ≤9 字/秒）；誤差較大的 3 個邊界（`scene-03-line-002`、`scene-04-line-002`、`scene-07-line-001`）借用停頓後段微調。結果：警示由 3 個（最嚴重 `scene-08-line-001-cue-07` 19.4 字/秒）降為 **0**。

### 2.6 正式遊戲匯出

- 新增 `scripts/export-game-script.mjs`：讀 `timeline.draft.json`，輸出 `assets/data/script.json`（107 cues，欄位 `id, sceneId, order, textEn, textZhTW, sourceEn, sourceZhTW, audio, startMs, endMs, reviewStatus`，對齊 `README-OpenCode.md` 的建議格式）。
- 音檔：原始 MP3 不覆蓋，複製一份至 `assets/audio/narration.mp3`；`script.json` 的 `audio` 統一填 `"assets/audio/narration.mp3"`。已驗證兩份 MP3 SHA-256 相同。
- 建立／更新根目錄 `STATE.md` 記錄交付狀態；`scripts/README.md` 補上執行順序、對位規則、已確認視窗與閱讀速度說明。

### 2.7 英文優先、正式出版方向與聽檔校正（2026-12-15）

使用者試玩初版後回報 **audio 與 subtitle 不同步**，並願意協助聽檔；方向拍板：以正式遊戲出版為目標、**英文版優先**、繁中次要。

- 新增 `scripts/build-listening-sheet.mjs`，產生 `workspace/audio/listening-sheet.csv`：19 個錨點（18 個 unit 首 cue 起點＋最後 cue 結尾），英文欄位在前，留 `actualStartTimecode`／`actualStartMs` 供填寫。
- 使用者回傳填好的錨點（秒精度，18 個 unit 起點有值）：換算後每段語速 102–180 詞/分，數值合理；最大誤差約 **38 秒**（原估算在中段偏晚），證實不同步主因是定速假設與實際朗讀快慢不一。
- `build-timeline-draft.mjs` 新增 CSV 解析與錨點套用：**17 個 unit 起點**改用聽檔時間（`user-listening-anchor`，分段重分配該 unit 內 cue）；第 1 個保留已確認的 11208 ms；未填的 `final-end` 列不套用；套用紀錄放在 `timeline.draft.json` 的 `listeningAnchors`。
- 結果：`lowConfidenceUnits` 由 15 降為 **0**、閱讀速度警示維持 **0**、驗證通過、已重新匯出。僅 2 個邊界因前一 cue 顯示延長後移 570–1039 ms，其餘錨點與聽檔時間一致。
- `STATE.md` 頂部新增正式版方向與校正狀態；後續段內細部校正流程已寫明。

## 3. 遇過的問題與解決方式

| 問題 | 解法 |
|---|---|
| 英繁段落非一對一（18 vs 24 段），4 段英文對多段繁中 | 以英文語意段落為 line；4 段一對多改逐 cue 人工對位並以文字重建驗證，不再用字數比例猜切分（`cue-alignment.json`） |
| 繁中擴寫、口語化、擬聲（砰砰）導致字幕語意漂移 | 人工對位逐句重切；譯文原貌保留、不精簡、不改寫（使用者拍板） |
| 正文邊界起初只是推測 | 使用者聽校確認 11 秒／16:12 後升級為 `human-confirmed`，並加 ±500 ms 硬性斷言防漂移 |
| 繁中閱讀速度過快（最嚴重 19.4 字/秒） | 新增閱讀速度指標與門檻，建置時自動延長顯示（借用後續間隔、後移下一 cue），目標 ≤9 字/秒 |
| 定速比例估算造成中段最大約 38 秒不同步 | 建立聽校錨點錶，使用者聽檔回填後分段重分配（17 錨點套用），`lowConfidenceUnits` 降為 0 |
| 建置期腳本錯誤（`output` 未初始化即引用、閱讀速度門檻常數重複定義、邊界同步） | 改以 `allCues` 直接計算；門檻常數收進 `lib/draft-utils.mjs` 共用；顯示延長後同步 scene 與 unit 邊界並重算 delta |
| 原始檔案保護 | 全程唯讀：原始文本／MP3 不修改、不覆蓋；匯出音檔另存 `assets/audio/narration.mp3` 並驗證雜湊一致 |

## 4. 目前交付狀態（2026-12-18 核對）

- 遊戲資料：`assets/data/script.json`（107 cues，8 幕）＋ `assets/data/script-data.js`（`file://` 用同步匯出）＋ `assets/audio/narration.mp3`（與原始 MP3 雜湊相同）。
- 旁白視窗：`00:00:11.208–00:16:12.150`（已聽校確認）。
- 8 幕時間區間（ms）：scene-01 11208–103039（10 cues）、scene-02 103039–240000（16）、scene-03 240000–325000（11）、scene-04 325000–506000（19）、scene-05 506000–639000（14）、scene-06 639000–696000（5）、scene-07 696000–820000（14）、scene-08 820000–972150（18）。
- 驗證：`node scripts/validate-story-data.mjs` 通過（ID、覆蓋、文字重建、時間範圍、閱讀速度標記一致）；`lowConfidenceUnits = 0`、閱讀速度警示 = 0。
- 仍標 `needs-listening`：unit 邊界已用聽校錨點校正，但 **unit 內 cue 時間仍是段內估算**，且錨點為秒精度；全數複測完成前不要宣稱逐 cue 精準同步。
- 前端工作（`src/` 互動原型、手機版修正、`scripts/serve.mjs`、雙語直式版與結尾來源頁等）由前端側完成並記錄在 `STATE.md` 對應章節，非 OpenCode 資料管線範圍；OpenCode 只保證其讀取的 `script.json`／`script-data.js` 與音檔路徑正確。

## 5. 重跑順序與注意事項

```powershell
node scripts/analyze-audio-silence.mjs   # 僅更換音檔或調整參數時；會觸發 ±500 ms 邊界斷言檢查
node scripts/build-story-data.mjs        # 改 scene-map.json 或 cue-alignment.json 後
node scripts/build-timeline-draft.mjs    # 會套用 listening-sheet.csv 目前有填的錨點
node scripts/validate-story-data.mjs
node scripts/export-game-script.mjs      # 同時更新 script.json、script-data.js 與 assets 音檔複本
```

注意事項：

- **不要直接重跑 `build-listening-sheet.mjs` 覆蓋已填的 `listening-sheet.csv`**：它會以新估算值重寫該檔，遺失使用者填好的 `actualStart*` 欄位。需要新錨點時請另存或先備份。
- 若更換 MP3 或調整 `silencedetect` 參數導致 ±500 ms 斷言失敗，須重新聽校確認正文邊界，不要硬改常數繞過。
- 人工段內校正：在 `workspace/audio/timeline.draft.csv` 標記修正值並同步到 `timeline.draft.json`，再重跑驗證＋匯出；勿直接手改 `assets/data/script.json`（會被匯出覆蓋）。
- 英文優先：字幕同步以英文朗讀為準；繁中為次要顯示，不得為求速度精簡而改寫譯文既有擬聲詞與補語。

## 6. 檔案總覽（OpenCode 相關）

- 編輯來源：`workspace/story/scene-map.json`、`workspace/story/cue-alignment.json`
- 資料草案：`workspace/story/scene-segmentation.draft.json` / `.md`、`workspace/audio/timeline.draft.json` / `.md` / `.csv`
- 分析：`workspace/audio/silence-analysis.json`、`workspace/audio/listening-sheet.csv`（使用者已填）
- 正式匯出：`assets/data/script.json`、`assets/data/script-data.js`、`assets/audio/narration.mp3`
- 腳本：`scripts/analyze-audio-silence.mjs`、`scripts/build-story-data.mjs`、`scripts/build-timeline-draft.mjs`、`scripts/validate-story-data.mjs`、`scripts/export-game-script.mjs`、`scripts/build-listening-sheet.mjs`、`scripts/lib/draft-utils.mjs`（說明見 `scripts/README.md`）
- 交接：`STATE.md`

## 7. 建議下一步（給 Codex）

1. 以英文版複測全段同步，特別是 scene-04、scene-05（原誤差最大）與各場景開頭 cue。
2. 若段內仍偏移，收集具體 cue 的實際起始時間（毫秒精度）回傳，再做段內校正後重新匯出。
3. 網頁開啟問題屬前端／託管層，優先沿用現有相對路徑與 `script-data.js` 方案；資料層路徑維持 `assets/audio/narration.mp3`、`assets/data/script.json`。
