# STATE

## 正式版方向（2026-12-15，使用者拍板）

- 本次修改朝**正式遊戲出版**方向處理；**英文版優先**，繁中字幕保留但為次要。
- 已知問題：audio／subtitle 不同步；網頁開啟問題屬前端／託管層問題，資料層維持 `assets/data/script.json`、`assets/audio/narration.mp3` 與 `file://` 用 `assets/data/script-data.js`。
- 同步校正（使用者聽檔已回傳，2026-12-15）：`workspace/audio/listening-sheet.csv` 共填 18 個 unit 起點（秒精度），其中 17 個已套用為邊界錨點（`user-listening-anchor`），第 1 個保留已確認的正文起點 11208 ms，最後一列 `final-end` 未填、不套用。最大修正約 36 秒（中段 scene-04／05 附近，原估算偏晚）；套用後 `lowConfidenceUnits` 為 0、閱讀速度警示為 0，但 unit 內 cue 仍為段內估算，`reviewStatus` 維持 `needs-listening`。其中 2 個邊界因前一 cue 顯示延長而後移 570–1039 ms（scene-02 起點、scene-08-line-002 起點），其餘錨點邊界與聽檔時間一致。
- 下一步：請以英文版複測聆聽同步；若某段內仍明顯偏移，請在 `timeline.draft.csv` 填該 cue 的實際起點（建議毫秒精度）回傳，再做段內校正並重跑 `validate` 與 `export`。聽校表產生指令：`node scripts/build-listening-sheet.mjs`。

## 遊戲前端原型（2026-12-14）

- 新增 `src/index.html`、`src/styles.css`、`src/game.js`：手機直式互動故事介面與 8 幕 CSS／SVG 佔位場景。
- 每幕有 2–3 個可點線索；幕尾會暫停旁白，需調查完場景線索才能繼續。
- 接上 `assets/audio/narration.mp3` 與 `assets/data/script.json`：支援繁中／英文字幕切換、字幕開關、播放／暫停、靜音、章節內拖曳、重播本幕及字幕時間估算提示。
- 新增 `scripts/serve.mjs` 作為零依賴本機預覽伺服器：`node scripts/serve.mjs`，瀏覽器開啟 `http://127.0.0.1:4173/src/`；僅提供 `src/`、`assets/` 內容。
- 目前限制：場景為佔位美術；107 個 cue 的音訊時間仍待聽校。字幕依匯出資料更新，無需修改遊戲程式即可修訂時間碼。

## 手機試玩回饋修正與心跳體驗（2026-12-15）

- 路徑使用相對資源：`./styles.css`、`./game.js`、`../assets/audio/narration.mp3`，HTTP 與本機 HTML 檔皆可載入。
- 手機直式版使用滿版 flex 高度配置；語言／CC、靜音、重播／繼續及線索熱區最小觸控範圍 44×44 px，進度條觸控高度 44 px。
- Toast 改置於播放器上方；線索已集齊但旁白未結束時，狀態列提示「已集齊線索，請聆聽完本幕旁白以繼續。」
- UI 改為藍灰黑暗色系，以暗紅色作高光；熱區增加紅／冷色輪廓與微光，已調查線索改用冷藍光標示。
- 第 4 幕與第 8 幕旁白播放時自動合成雙拍心跳並啟動畫面微震，第 8 幕點擊「招供」後停止；點擊第 4 幕「心跳」或第 8 幕「地板下的聲音」可額外觸發一組心跳。
- 心跳微調位置：`src/game.js` 的 `heartbeatParameters()` 設定各幕 BPM、音量強度、震幅與光暈的起訖值；`scheduleHeartbeatPair()` 調整雙拍間隔；`scheduleThud()` 調整低頻振盪器、濾波雜訊敲擊與衰減；`src/styles.css` 的 `@keyframes screen-shake` 調整震動節奏。靜音按鈕同步控制旁白與合成心跳。

## 直式複測後修正（2026-12-15）

- `scripts/serve.mjs` 將 `/` 轉址至 `/src/`，並支援 `/src/` 與 `/src/index.html`。
- 新增根目錄 `開啟遊戲.cmd`（啟動預設瀏覽器開啟本機頁面）與 `index.html` 轉址入口；新增 `assets/data/script-data.js`，由 `scripts/export-game-script.mjs` 與 JSON 同步匯出，使 `file://` 開啟不依賴 JSON fetch。
- 直式 flex 版型套用至 700 px 以上高度的小螢幕；短螢幕進一步收緊標題與播放器間距，限制字幕區高度為可內部捲動，優先保留播放器操作區。
- Toast 改成場景與播放器之間的文件流區塊，不再固定浮在視窗上，避免捲動或微震時蓋住播放器與熱區。
- 更新第 5 幕翻覆床鋪與提燈、第 6 幕地毯／翹起地板、第 7 幕椅子、第 8 幕警員剪影，並將相應熱區移到圖像物件上。

## 雙語直式版與結尾來源頁（2026-12-18）

- 全站語言切換支援繁體中文（台灣）與英文；入口、章節標題／場景描述／線索、互動提示、旁白控制、字幕、音訊提示、結尾與來源文字會一起切換。入口頁與結尾頁也提供語言切換。
- 遊戲主介面固定在 9:16 畫布內，依手機可用寬高縮放；頁面本身禁止上下／左右捲動，場景舞台彈性縮放，字幕超出時在字幕區內捲動。
- 通關後顯示「謝謝遊玩」與來源：原作 *The Tell-Tale Heart by Edgar Allan Poe*、中文文本 [關鍵評論網](https://www.thenewslens.com/article/97501)、演繹音檔 [Gates of Imagination（YouTube）](https://www.youtube.com/watch?v=M1GMvZelD_Y)。結尾可切語言或重新遊玩。
- 主要版型設定位於 `src/styles.css` 的 `Fixed portrait game canvas` 區塊；場景英文名稱／線索與雙語介面字串位於 `src/game.js` 的 `EN_SCENES`、`EN_NOTES`、`UI_COPY`。

## 目前交付（音訊／字幕資料）

- 遊戲腳本（正式匯出）：`assets/data/script.json`
  - 來源：`workspace/audio/timeline.draft.json` + `workspace/story/scene-segmentation.draft.json`
  - 匯出腳本：`node scripts/export-game-script.mjs`
  - 格式：每 cue 含 `id, sceneId, order, textEn, textZhTW, sourceEn, sourceZhTW, audio, startMs, endMs, reviewStatus`
  - 音訊：單一完整檔 `assets/audio/narration.mp3`（由 `workspace/raw_audio/The Tell-Tale Heart by Edgar Allan Poe.mp3` 複製；raw 原檔唯讀），`audio` 欄位統一為 `"assets/audio/narration.mp3"`
- 總 cues：**107**（8 幕、18 個英文章節 line；全部 `reviewStatus: needs-listening`）
- 旁白正文視窗（已聽校確認）：`00:00:11.208–00:16:12.150`

## 8 幕時間區間（ms）

| sceneId | startMs | endMs |
|---|---:|---:|
| scene-01 | 11208 | 103039 |
| scene-02 | 103039 | 240000 |
| scene-03 | 240000 | 325000 |
| scene-04 | 325000 | 506000 |
| scene-05 | 506000 | 639000 |
| scene-06 | 639000 | 696000 |
| scene-07 | 696000 | 820000 |
| scene-08 | 820000 | 972150 |

## 已套用規則

- 保留所有繁中擬聲詞（如「砰砰」）與戲劇化補語，不精簡化。
- 閱讀速度過快的 cue（含 `scene-08-line-001-cue-07`）已由 `build-timeline-draft.mjs` 自動延長顯示 `endMs`（同步後移下一 cue 的 `startMs`，借用後續停頓／間隔，目標 ≤9 字／秒），繁中文字不精簡；目前 reading-speed 警示 0。
- 3 個誤差較大邊界（`scene-03-line-002`、`scene-04-line-002`、`scene-07-line-001`）已由使用者聽校錨點直接校正（不再只是借用停頓微調）；借用停頓的顯示延長邏輯仍保留在腳本中。

## 後續聽校流程

- 人工聽校時只需在 `workspace/audio/timeline.draft.csv` 邊聽邊標記／修正 `startMs`/`endMs`，將修正值同步到 `workspace/audio/timeline.draft.json` 後，重跑：
  - `node scripts/validate-story-data.mjs`
  - `node scripts/export-game-script.mjs`
- 微調規則已寫入 `build-timeline-draft.mjs`，重建會自動重現，不需再手改 JSON。若修改 `workspace/story/scene-map.json` 或 `workspace/story/cue-alignment.json`，重跑 `node scripts/build-story-data.mjs` → `node scripts/build-timeline-draft.mjs` → 驗證 → 匯出。
- 原始素材 `workspace/raw_text/`、`workspace/raw_audio/` 維持唯讀。
