# The Tell-Tale Heart：手機直式點擊遊戲

## 專案目標

以 Edgar Allan Poe 的短篇小說《The Tell-Tale Heart》及現有繁中譯文為基底，製作一款可在手機瀏覽器遊玩的 HTML 網頁遊戲。遊戲採直式畫面、point-and-click 互動，並以旁白、字幕、場景與可點擊物件帶玩家經歷故事。

第一版可玩前端原型已完成，使用 CSS／SVG 佔位場景、現有 MP3 與 107 個字幕 cue；尚未經瀏覽器實測。場景美術仍是原型圖，字幕時間仍待逐段聽校。

## 目前資料

- `workspace/raw_text/The Tell-Tale Heart.txt`：英文文本。
- `workspace/raw_text/The Tell-Tale Heart_zh-TW.txt`：繁體中文文本。
- `workspace/raw_audio/The Tell-Tale Heart by Edgar Allan Poe.mp3`：已提供的演繹旁白，待聆聽、切段與建立字幕時間軸。
- `assets/audio/narration.mp3`：網頁播放用旁白檔。
- `assets/data/script.json`：遊戲資料原始 JSON。
- `assets/data/script-data.js`：JSON 的瀏覽器載入版本，支援直接開啟本機 HTML 檔。
- `src/`：手機直式遊戲前端。
- `scripts/`：素材處理腳本與本機預覽伺服器。
- `out/`：可交付或建置輸出。

請保留 `workspace/raw_text/` 與 `workspace/raw_audio/` 中的原始素材，不要直接覆寫；整理後的章節、字幕與資料檔應另存於 `workspace/` 或 `assets/data/`。

## 預期遊戲方向

- 手機優先，直式版面；桌面瀏覽器也應可預覽。
- 點擊／觸控推進故事、調查物件或觸發場景反應。
- 旁白播放時顯示對應字幕；音訊與字幕採可維護的時間軸資料。
- 互動流程應有明確狀態及回復／繼續方式，避免玩家被鎖在場景中。
- 視覺與音效以懸疑、壓迫的氛圍呈現，不必逐字逐句把小說做成線性朗讀器。

目前原型已含 8 幕場景及 point-and-click 線索調查流程。先以佔位美術體驗故事節奏，再依實際體驗調整互動密度與美術需求。

## 素材需求與注意事項

1. **UI 與互動規格**：直式安全區、字幕區、提示方式、熱區回饋、暫停／重播／靜音等基本控制。
2. **文本切割**：將故事整理成場景／段落單位，保留英文原文與繁中譯文的對照來源。翻譯段落不一定與英文逐段對齊，需逐場校對。
3. **音訊切割**：使用 `workspace/raw_audio/The Tell-Tale Heart by Edgar Allan Poe.mp3` 作為演繹旁白。時間軸已有草案；逐段聽校後需同步更新 `assets/data/script.json`。
4. **場景圖與人物圖**：目前由 CSS／SVG 場景佔位。後續可替換成正式場景圖與人物圖，並維持一致的畫面構圖。
5. **可點擊部件**：每個互動物件需有場景 ID、熱區座標或相對尺寸、觸發條件、狀態變化、玩家回饋及無障礙標籤。觸控熱區需適合手機操作。

MP3 直接作為本機遊戲音訊，需驗證手機瀏覽器中的啟動、跳轉、暫停及字幕同步行為。

## 建議協作方式

- Codex 負責遊戲核心前端與互動流程。
- OpenCode 負責大量文本整理、檔案轉換及可重複使用的命令列腳本。
- Antigravity 負責瀏覽器中的手機直式視覺檢查與互動體驗回饋。
- 三方共用同一份專案約定；每次提交前先閱讀本文件及對應的角色說明。不要同時改動同一檔案；若需交接，先說明檔案、變更與未完成事項。

詳細分工見 [`README-Codex.md`](README-Codex.md)、[`README-OpenCode.md`](README-OpenCode.md)、[`README-Antigravity.md`](README-Antigravity.md)。

專題介紹、AI 分工、資料整理方法與問題解法見 [`PROJECT-REPORT.zh-TW.md`](PROJECT-REPORT.zh-TW.md)。

## 建議里程碑

1. 用手機直式尺寸試玩目前 8 幕原型，確認故事互動節奏。
2. 聽校字幕時間並更新音訊／字幕資料。
3. 確認正式美術方向，替換 CSS／SVG 佔位場景。
4. 依預覽結果調整熱區、字幕可讀性與音訊同步。
5. 整理交付版本與執行說明。

## 本機預覽

**直接開啟：**在檔案總管雙擊根目錄的 `開啟遊戲.cmd`（或 `index.html`）。遊戲會在預設瀏覽器開啟，不需先啟動伺服器；也可直接開啟 `src/index.html`。

**本機伺服器預覽：**需安裝 Node.js 18 以上。在專案根目錄執行：

```powershell
node scripts/serve.mjs
```

接著在瀏覽器開啟 `http://127.0.0.1:4173/`、`http://127.0.0.1:4173/src/` 或 `http://127.0.0.1:4173/src/index.html`。伺服器只提供 `src/` 與 `assets/` 供遊戲預覽，按 Ctrl+C 停止。根目錄網址會轉到 `/src/`。

## 交付前檢查

- 遊戲可用手機直式瀏覽器操作，觸控區域不會互相遮擋。
- 音訊播放、暫停、結束及失敗情況都有明確處理；字幕可與旁白同步。
- 場景能正常進入與離開，點擊不會造成無法繼續的狀態。
- MP3 旁白在目標手機瀏覽器中可播放，並配合字幕時間軸。
- 使用說明、必要執行方式與已知限制已更新。
