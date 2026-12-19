# 音訊／字幕時間軸草案：The Tell-Tale Heart

> 狀態：**draft-needs-listening**（unit 邊界已套用 17 個使用者聽校錨點，unit 內 cue 時間仍為估算值）
> 產生指令：`node scripts/build-timeline-draft.mjs`
> 原始 MP3 唯讀，未切割、未修改。

## 1. 音訊來源

| 項目 | 值 |
|---|---|
| 檔案 | `workspace/raw_audio/The Tell-Tale Heart by Edgar Allan Poe.mp3` |
| 長度 | 00:16:34.766（994766 ms） |
| 格式 | mp3, 44100 Hz, 2 ch, 128008 bps |
| SHA-256 | `31712d467d52c2a90a912a7afb7a6d376cb57055f010e4e90879f711d4b1cefb` |

## 2. 時間軸模型

- 假設正文旁白區間：00:00:11.208–00:16:12.150（960.9 秒）
- 英文正文詞數：2152
- 估算語速：134.4 words/min
- 段落邊界：以詞數比例估算，吸附到鄰近靜音；容許誤差 8000 ms，場景邊界 12000 ms
- 字幕 cue：以每 18 詞為目標切分，最長 30 詞；cue 邊界再嘗試吸附靜音
- 4 個一對多 line 使用人工 cue 對位，其餘 line 才用自動切分。
- 開頭（已聽校確認）：00:00–00:00:11.208 為書名／作者／引言／音樂
- 結尾（已聽校確認）：00:16:12.150–00:16:34.766 為音樂／名單／空白

### 時間仍然只是草案的原因

- 正文旁白區間 00:11.208–00:16:12.150 已由使用者聽校確認，不再是推測值。
- 使用者確認旁白逐字朗讀英文全文，沒有刪節、合併或額外口白。
- 繁中字幕保留全部擬聲詞（如「砰砰」）與戲劇化補語，不精簡化、不改寫。
- 閱讀速度過快的 cue 自動延長顯示 endMs（同步後移下一 cue 的 startMs，借用後續停頓／間隔），繁中文字不變。
- 誤差較大的邊界（scene-03-line-002、scene-04-line-002、scene-07-line-001）僅小幅借用停頓後段，仍需人工聽校。
- 使用者聽校錨點已套用 17 個 unit 起點（listening-sheet.csv，秒精度）；錨點之間的 cue 仍為段內估算。
- 語速在整段音訊中大致穩定；實際朗讀仍有快慢變化，cue 時間仍需聽校。
- 靜音偵測可能漏掉被背景音樂或音效蓋住的停頓。

## 3. 場景時間表

| # | sceneId | 場景 | 開始 | 結束 | 長度 | cue 數 | 邊界信心 | cue 最低 | low cue 數 |
|---|---|---|---|---|---:|---:|---|---|---:|
| 1 | `scene-01` | 自白與動機 | 00:00:11.208 | 00:01:43.039 | 91.8s | 10 | high | low | 5 |
| 2 | `scene-02` | 七夜潛行 | 00:01:43.039 | 00:04:00.000 | 137.0s | 16 | high | low | 13 |
| 3 | `scene-03` | 第八夜 | 00:04:00.000 | 00:05:25.000 | 85.0s | 11 | high | low | 11 |
| 4 | `scene-04` | 凝視與心跳 | 00:05:25.000 | 00:08:26.000 | 181.0s | 19 | high | low | 11 |
| 5 | `scene-05` | 行凶 | 00:08:26.000 | 00:10:39.000 | 133.0s | 14 | high | low | 13 |
| 6 | `scene-06` | 藏屍 | 00:10:39.000 | 00:11:36.000 | 57.0s | 5 | high | low | 2 |
| 7 | `scene-07` | 警方來訪 | 00:11:36.000 | 00:13:40.000 | 124.0s | 14 | high | low | 12 |
| 8 | `scene-08` | 崩潰招供 | 00:13:40.000 | 00:16:12.150 | 152.2s | 18 | high | low | 14 |

## 4. 段落（line）時間表

| lineId | 場景 | 開始 | 結束 | 信心 | 開始來源 | 結束來源 | 開始誤差 | 結束誤差 |
|---|---|---|---|---|---|---:|---:|
| `scene-01-line-001` | 自白與動機 | 00:00:11.208 | 00:00:51.000 | high | human-confirmed-intro | user-listening-anchor | +0 ms | +6302 ms |
| `scene-01-line-002` | 自白與動機 | 00:00:51.000 | 00:01:43.039 | high | user-listening-anchor | user-listening-anchor | +6302 ms | +6543 ms |
| `scene-02-line-001` | 七夜潛行 | 00:01:43.039 | 00:04:00.000 | high | user-listening-anchor | user-listening-anchor | +6543 ms | +1059 ms |
| `scene-03-line-001` | 第八夜 | 00:04:00.000 | 00:04:55.000 | high | user-listening-anchor | user-listening-anchor | +1059 ms | -9135 ms |
| `scene-03-line-002` | 第八夜 | 00:04:55.000 | 00:05:06.000 | high | user-listening-anchor | user-listening-anchor | -9135 ms | -12870 ms |
| `scene-03-line-003` | 第八夜 | 00:05:06.000 | 00:05:25.000 | high | user-listening-anchor | user-listening-anchor | -12870 ms | -17537 ms |
| `scene-04-line-001` | 凝視與心跳 | 00:05:25.000 | 00:06:57.000 | high | user-listening-anchor | user-listening-anchor | -17537 ms | -35384 ms |
| `scene-04-line-002` | 凝視與心跳 | 00:06:57.000 | 00:07:23.000 | high | user-listening-anchor | user-listening-anchor | -35384 ms | -37069 ms |
| `scene-04-line-003` | 凝視與心跳 | 00:07:23.000 | 00:07:52.000 | high | user-listening-anchor | user-listening-anchor | -37069 ms | -37987 ms |
| `scene-04-line-004` | 凝視與心跳 | 00:07:52.000 | 00:08:26.000 | high | user-listening-anchor | user-listening-anchor | -37987 ms | -36137 ms |
| `scene-05-line-001` | 行凶 | 00:08:26.000 | 00:10:39.000 | high | user-listening-anchor | user-listening-anchor | -36137 ms | -25041 ms |
| `scene-06-line-001` | 藏屍 | 00:10:39.000 | 00:11:03.000 | high | user-listening-anchor | user-listening-anchor | -25041 ms | -25154 ms |
| `scene-06-line-002` | 藏屍 | 00:11:03.000 | 00:11:36.000 | high | user-listening-anchor | user-listening-anchor | -25154 ms | -22518 ms |
| `scene-07-line-001` | 警方來訪 | 00:11:36.000 | 00:12:19.000 | high | user-listening-anchor | user-listening-anchor | -22518 ms | -24618 ms |
| `scene-07-line-002` | 警方來訪 | 00:12:19.000 | 00:13:07.000 | high | user-listening-anchor | user-listening-anchor | -24618 ms | -25737 ms |
| `scene-07-line-003` | 警方來訪 | 00:13:07.000 | 00:13:40.000 | high | user-listening-anchor | user-listening-anchor | -25737 ms | -35605 ms |
| `scene-08-line-001` | 崩潰招供 | 00:13:40.000 | 00:15:59.570 | high | user-listening-anchor | user-listening-anchor | -35605 ms | -1863 ms |
| `scene-08-line-002` | 崩潰招供 | 00:15:59.570 | 00:16:12.150 | high | user-listening-anchor | human-confirmed-outro | -1863 ms | +0 ms |

## 5. 低信心段落（優先聽校）

目前沒有低信心段落。

## 6. 字幕 cue 範例（前 5 個）

| cueId | 開始 | 結束 | 信心 | 英文 | 繁中 |
|---|---|---|---|---|---|
| `scene-01-line-001-cue-01` | 00:00:11.208 | 00:00:23.073 | medium | True! — nervous — very, very dreadfully nervous I had… | 沒錯，我是真的很緊張不安，我一直以來就是這麼神經兮兮的。什… |
| `scene-01-line-001-cue-02` | 00:00:23.073 | 00:00:33.814 | medium | The disease had sharpened my senses — not destroyed —… | 神經緊張，不但沒危害，反而使我的知覺更敏銳；尤其是聽力，我… |
| `scene-01-line-001-cue-03` | 00:00:33.814 | 00:00:44.786 | medium | I heard all things in the heaven and in the earth. I … | 這麼一來，你倒說說看，我這樣像是瘋了嗎？ |
| `scene-01-line-001-cue-04` | 00:00:44.786 | 00:00:51.000 | medium | Hearken! and observe how healthily — how calmly I can… | 你且仔細聽聽我是怎麼說這故事的，仔細觀察，你就知道我有多健… |
| `scene-01-line-002-cue-01` | 00:00:51.000 | 00:01:00.065 | high | It is impossible to say how first the idea entered my… | 我是什麼時候興起這個念頭已經不可考，我只知道，打從有此念頭… |

完整 107 個 cue 見 `workspace/audio/timeline.draft.json` 與 `workspace/audio/timeline.draft.csv`。

## 7. 繁中字幕對位狀態

4 個「英文一段 → 繁中多段」line 已逐 cue 人工對位（`workspace/story/cue-alignment.json`）；繁中文字可完整重建，時間與顯示長度仍需聽校。

| lineId | 英文段落 | 繁中段落 | cue 數 | 狀態 |
|---|---|---|---:|---|
| `scene-02-line-001` | EN-03 | ZH-03, ZH-04, ZH-05 | 16 | manual-aligned-needs-listening |
| `scene-04-line-001` | EN-07 | ZH-09, ZH-10 | 10 | manual-aligned-needs-listening |
| `scene-05-line-001` | EN-11 | ZH-14, ZH-15 | 14 | manual-aligned-needs-listening |
| `scene-08-line-001` | EN-17 | ZH-21, ZH-22, ZH-23 | 17 | manual-aligned-needs-listening |

### 7.1 繁中閱讀速度警示

以「非標點字元數 ÷ cue 秒數」估算；≥ 10 字／秒標記 `reading-speed-warn`，≥ 13 字／秒標記 `reading-speed-high`。繁中譯文通常比英文長，這是顯示可讀性的風險，不是時間軸誤差。

- 有警示的 cue：0 / 107（其中 high：0）

目前沒有 cue 超過閱讀速度門檻。

建置時已自動處理：閱讀速度過快的 cue 會延長顯示 endMs 並同步後移下一 cue 的 startMs（借用後續停頓／間隔，目標 9 字／秒以下），繁中文字不精簡；誤差較大的邊界僅借用停頓後段。仍有警示的 cue 見下表。

## 8. 需要人工聽校 / 確認

- [ ] 逐一聽校 lowConfidenceUnits 列出的段落邊界，特別是 delta 較大的段落。
- [ ] 確認 8 個場景的 startMs/endMs 是否符合遊戲節奏。
- [ ] 抽查 scene-04（凝視與心跳）與 scene-08（崩潰招供）的字幕 cue 是否落在正確句子上。
- [ ] 檢查 4 個人工對位 line 的繁中字幕顯示長度：scene-02-line-001、scene-04-line-001、scene-05-line-001、scene-08-line-001。
- [ ] 確認其餘 14 個 line 由字數比例估算的繁中切分點是否需要微調。
- [ ] 處理 0 個繁中閱讀速度偏高的 cue（見 7.1；優先處理 reading-speed-high）。
- [ ] 確認最後一句「it is the beating of his hideous heart!」與 outro 的銜接。
- [ ] 確認背景音樂或音效是否會蓋住旁白停頓，導致靜音切點不可靠。

## 9. 信心定義

- **high**：邊界吸附到明顯靜音且距離估算點在 2 秒內，或邊界已由人工聽校確認。
- **medium**：邊界吸附到靜音，但距離估算點較遠或停頓較短。
- **low**：沒有可靠靜音可吸附，使用比例插值。

## 10. 交接

### 給 Codex
- scenes[].cues[] 可直接作為字幕與播放時間軸；所有 cue 都標記 needs-listening。
- 請保留 timingConfidence 與 reviewStatus，讓 QA 能優先檢查 low 的 cue。
- cue.textZhTW 是繁中字幕草案；zhAlignment=manual-aligned 代表已人工對位，estimated-proportional 代表切分點仍待校對。
- cue.readingSpeedFlag 標記繁中可能看不完的 cue（reading-speed-warn / reading-speed-high）；詳細清單見 readability.warnings。
- 音訊播放器請以 MP3 的實際時間為準；本檔的毫秒值只是草案。

### 給 Antigravity
- 請以 timeline.draft.csv 搭配音訊播放，抽查 cue 與字幕是否同步。
- 優先檢查 scene-04 與 scene-08 的長句與快速對話。
- readingSpeedFlag 非空的 cue 已在建置時自動延長顯示時間；若仍有警示，再縮短繁中字幕或拆 cue。

### 重新產生

```powershell
node scripts/analyze-audio-silence.mjs
node scripts/build-story-data.mjs
node scripts/build-timeline-draft.mjs
node scripts/validate-story-data.mjs
```
