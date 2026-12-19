# 資料建置腳本

這些腳本只讀取 `workspace/raw_text/` 與 `workspace/raw_audio/` 的原始素材，輸出另存於 `workspace/story/` 與 `workspace/audio/`。原始文本與 MP3 不會被修改。

## 需求

- Node.js 18 以上（本專案以 Node 24 測試）。
- `ffmpeg` 與 `ffprobe` 在 PATH 中。
- 零 npm 依賴。

## 遊戲資料匯出

在專案根目錄執行 `node scripts/export-game-script.mjs`，會更新 `assets/data/script.json`、本機檔案模式使用的 `assets/data/script-data.js`，並複製遊戲播放用的 MP3 到 `assets/audio/narration.mp3`。

## 執行順序

```powershell
node scripts/analyze-audio-silence.mjs
node scripts/build-story-data.mjs
node scripts/build-timeline-draft.mjs
node scripts/validate-story-data.mjs
```

### 1. `analyze-audio-silence.mjs`

讀取 `workspace/raw_audio/The Tell-Tale Heart by Edgar Allan Poe.mp3`，用 `ffmpeg silencedetect` 找出停頓候選點。

輸出：

- `workspace/audio/silence-analysis.json`

可調整參數：

```powershell
node scripts/analyze-audio-silence.mjs --noise=-32dB --min-silence=0.35
```

### 2. `build-story-data.mjs`

讀取原始英繁文本、`workspace/story/scene-map.json` 與 `workspace/story/cue-alignment.json`，建立場景／line 對照。

輸出：

- `workspace/story/scene-segmentation.draft.json`
- `workspace/story/scene-segmentation.draft.md`

`scene-map.json` 是場景與段落對照的編輯來源；若要調整場景、段落對照或備註，改這個檔案後重跑。

`cue-alignment.json` 是 4 個「英文一段 → 繁中多段」line 的人工字幕對位（`scene-02-line-001`、`scene-04-line-001`、`scene-05-line-001`、`scene-08-line-001`）：

- `en` 是英文句序陣列：整句用句號（例如 `7`），部分詞語用 `{ "s": 句號, "from": 詞, "to": 詞 }`。
- `zh` 是該 cue 的明確繁中字串。
- 建置時會驗證所有 cue 拼接後能完整重建原始英文與繁中文字；對不上就中止。
- 修改對位後必須重跑第 2～4 步。

### 3. `build-timeline-draft.mjs`

讀取切分草案與靜音分析，建立音訊／字幕時間軸草案。

輸出：

- `workspace/audio/timeline.draft.json`
- `workspace/audio/timeline.draft.md`
- `workspace/audio/timeline.draft.csv`（UTF-8 BOM，方便 Excel / 聽校）

人工對位規則：

- 有 `cue-alignment.json` 的 line 直接使用人工 cue（`zhAlignment: manual-aligned`），不再依字數比例猜繁中切分。
- 其餘 line 才用英文詞數比例自動切分（`estimated-proportional`）。

已確認的旁白視窗：

- 正文 `00:00:11.208–00:16:12.150` 已由使用者聽校確認，`startSource` / `endSource` 為 `human-confirmed`。
- 腳本有硬性斷言：靜音偵測值必須落在確認值 ±500 ms 內，否則中止；若更換音檔或調整 `silencedetect` 參數導致失敗，請重新確認邊界。

閱讀速度：

- 每個 cue 會計算 `zhReadingChars`（只計文字與數字，不含標點）與 `readingSpeedCharsPerSec`。
- ≥ 10 字／秒標記 `reading-speed-warn`，≥ 13 字／秒標記 `reading-speed-high`，並列入 `readability.warnings` 與 md 7.1。
- 建置時會自動把過快的 cue 延長顯示（`endMs` 後移並同步後移下一 cue 的 `startMs`，借用後續停頓／間隔，目標 ≤9 字／秒），繁中文字不精簡；`scene-03-line-002`、`scene-04-line-002`、`scene-07-line-001` 邊界僅小幅借用停頓後段。
- 這是繁中譯文比英文長的顯示風險，不是時間軸誤差。

所有時間仍是估算值，`reviewStatus` 一律為 `needs-listening`。

### 4. `validate-story-data.mjs`

檢查：

- 原始素材 SHA-256 是否與草案記錄一致。
- scene / unit / cue ID 是否唯一、排序是否正確。
- 18 個英文段落與 24 個繁中段落是否各使用一次。
- line 的英文、繁中文字是否與原始文本完全一致（忽略空白）。
- cue 是否可重建回 line 文字（含人工對位）。
- cue 時間是否遞增、不重疊、落在 MP3 長度內。
- 繁中字數與閱讀速度標記是否與 cue 內容一致。

有硬錯誤時 exit code 為 1；警告只列出，不會讓驗證失敗。

## 重要限制

- 靜音偵測不是語音辨識；旁白逐字朗讀與正文邊界已由使用者聽校確認，但個別 cue 時間仍需聽校。
- 時間軸以英文詞數比例估算，再吸附靜音；語速不穩定時仍會偏移。
- 4 個一對多 line 已人工對位，其餘 14 個 line 的繁中字幕切分仍依字數比例估算，必須人工校對。
- 繁中閱讀速度警示只是啟發式門檻（10／13 字／秒），實際可讀性仍需以播放器與目標裝置確認。
- `timeline.draft.csv` 的欄位可直接用來邊聽邊標記修正。
- `workspace/audio/listening-sheet.csv` 由 `node scripts/build-listening-sheet.mjs` 產生：19 個錨點（18 個 unit 首 cue 起點＋最後 cue），英文優先；聽檔時填 `actualStartTimecode`／`actualStartMs` 即可回傳校正。`build-timeline-draft.mjs` 會自動套用有填的 unit-start 錨點（第 1 個與未填列除外），並在 `listeningAnchors` 留下套用紀錄。
