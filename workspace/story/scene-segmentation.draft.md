# 故事場景切分草案：The Tell-Tale Heart

> 狀態：**draft-needs-review**（未經人工校對）
> 產生指令：`node scripts/build-story-data.mjs`
> 原始文本與 MP3 均為唯讀，本草案另存新檔，未修改原始素材。

## 1. 範圍與來源

| 素材 | 路徑 | SHA-256（前 16 碼） |
|---|---|---|
| 英文原文 | `workspace/raw_text/The Tell-Tale Heart.txt` | `4c33e8085582418c` |
| 繁中譯文 | `workspace/raw_text/The Tell-Tale Heart_zh-TW.txt` | `0d067512a899b2bc` |
| 旁白 MP3 | `workspace/raw_audio/The Tell-Tale Heart by Edgar Allan Poe.mp3` | `31712d467d52c2a9` |
| 場景對照 | `workspace/story/scene-map.json` | `30a17c712cf51a35` |
| 字幕人工對位 | `workspace/story/cue-alignment.json` | `8989f559affe3618` |

- 場景數：8
- line 數：18
- 英文詞數（故事正文）：2152
- 繁中字數（不含空白）：4650
- 英繁一對一：14 段；一對多：4 段

## 2. 切分原則

- 以英文段落的語意單位作為 line；英文 18 段全部保留，不切割英文原文。
- 繁中段落依語意併入對應的英文 line；英文一段可對應繁中多段。
- 不修改、不改寫、不補寫任何原文；notes 只記錄觀察與待確認事項。
- 場景切分是遊戲節奏草案，不是唯一正解；可依垂直切片體驗調整。
- 4 個一對多 line 的字幕切分改用 workspace/story/cue-alignment.json 的人工對位；其餘 line 由 build-timeline-draft.mjs 自動切分並標記為估算。

## 3. 場景總表

| # | sceneId | 場景 | 英文段落 | 繁中段落 | 英文詞數 | 繁中字數 |
|---|---|---|---|---|---:|---:|
| 1 | `scene-01` | 自白與動機 | EN-01, EN-02 | ZH-01, ZH-02 | 191 | 456 |
| 2 | `scene-02` | 七夜潛行 | EN-03 | ZH-03, ZH-04, ZH-05 | 319 | 593 |
| 3 | `scene-03` | 第八夜 | EN-04, EN-05, EN-06 | ZH-06, ZH-07, ZH-08 | 232 | 461 |
| 4 | `scene-04` | 凝視與心跳 | EN-07, EN-08, EN-09, EN-10 | ZH-09, ZH-10, ZH-11, ZH-12, ZH-13 | 447 | 826 |
| 5 | `scene-05` | 行凶 | EN-11 | ZH-14, ZH-15 | 273 | 565 |
| 6 | `scene-06` | 藏屍 | EN-12, EN-13 | ZH-16, ZH-17 | 122 | 259 |
| 7 | `scene-07` | 警方來訪 | EN-14, EN-15, EN-16 | ZH-18, ZH-19, ZH-20 | 307 | 594 |
| 8 | `scene-08` | 崩潰招供 | EN-17, EN-18 | ZH-21, ZH-22, ZH-23, ZH-24 | 261 | 896 |

## 4. 逐場 line 對照

### 1. 自白與動機（`scene-01`）

> 敘述者否認自己瘋狂，強調聽力異常敏銳，並坦承因為老人的「禿鷹眼」而興起殺意。

| lineId | 來源段落 | 英文開頭 | 繁中開頭 | 對照 | 待確認 |
|---|---|---|---|---|---|
| `scene-01-line-001` | EN-01 → ZH-01 | True! — nervous — very, very dreadfully nervous I had bee… | 沒錯，我是真的很緊張不安，我一直以來就是這麼神經兮兮的。什麼？你說我瘋了，才沒有！… | one-to-one | translation-paraphrase |
| `scene-01-line-002` | EN-02 → ZH-02 | It is impossible to say how first the idea entered my bra… | 我是什麼時候興起這個念頭已經不可考，我只知道，打從有此念頭開始，這個想法就日夜在我… | one-to-one | translation-paraphrase |

### 2. 七夜潛行（`scene-02`）

> 連續七夜，敘述者在午夜潛入老人房間，以提燈微光尋找睜開的眼睛，但眼睛始終閉著。

| lineId | 來源段落 | 英文開頭 | 繁中開頭 | 對照 | 待確認 |
|---|---|---|---|---|---|
| `scene-02-line-001` | EN-03 → ZH-03, ZH-04, ZH-05 | Now this is the point. You fancy me mad. Madmen know noth… | 光憑一顆眼珠就興起殺人念頭？你一定覺得我瘋了。然而，瘋子應該是瘋瘋癲癲、神經失常的… | one-to-many | translation-paraphrase, zh-one-to-many |

### 3. 第八夜（`scene-03`）

> 第八夜開門時老人驚醒；敘述者靜止一小時，聽見老人因恐懼而發出的呻吟。

| lineId | 來源段落 | 英文開頭 | 繁中開頭 | 對照 | 待確認 |
|---|---|---|---|---|---|
| `scene-03-line-001` | EN-04 → ZH-06 | Upon the eighth night I was more than usually cautious in… | 到了第八天的夜晚，我開門鎖的技巧愈發純熟了。我的動作小心謹慎，可是比手錶分針移動的… | one-to-one | translation-paraphrase |
| `scene-03-line-002` | EN-05 → ZH-07 | I had my head in, and was about to open the lantern, when… | 當我把頭探進房裡，正準備打開提燈蓋時，老人忽然從床上坐起，並大聲叫著：「是誰在那裡… | one-to-one | translation-paraphrase |
| `scene-03-line-003` | EN-06 → ZH-08 | I kept quite still and said nothing. For a whole hour I d… | 忽然聽到老人大叫，我並不心慌，我靜止手邊的動作，保持沉靜。一個小時過去了，我連根汗… | one-to-one | translation-paraphrase |

### 4. 凝視與心跳（`scene-04`）

> 提燈微光落在睜開的禿鷹眼上；老人的心跳聲越來越大，敘述者的恐懼與暴怒也隨之高漲。

| lineId | 來源段落 | 英文開頭 | 繁中開頭 | 對照 | 待確認 |
|---|---|---|---|---|---|
| `scene-04-line-001` | EN-07 → ZH-09, ZH-10 | Presently I heard a slight groan, and I knew it was the g… | 不一會兒，我聽到一聲很輕很輕的呻吟，那不是痛苦或悲傷的呻吟，我知道，那是臨死的恐懼… | one-to-many | translation-paraphrase, zh-one-to-many |
| `scene-04-line-002` | EN-08 → ZH-11 | When I had waited a long time, very patiently, without he… | 我耐心地等了很長一段時間，還是沒聽見老人再次躺回床上的聲音，我因而決定讓提燈透出很… | one-to-one | — |
| `scene-04-line-003` | EN-09 → ZH-12 | It was open — wide, wide open — and I grew furious as I g… | 那隻眼睜著！那隻禿鷹般的眼睛是睜開的，睜得很大、很大！我愈凝望，心中就愈發暴怒生氣… | one-to-one | translation-paraphrase |
| `scene-04-line-004` | EN-10 → ZH-13 | And now have I not told you that what you mistake for mad… | 我不是告訴過你，別錯把我當瘋子看待嗎？瘋子怎可能有如此敏銳的感官知覺呢？此刻，我的… | one-to-one | translation-paraphrase |

### 5. 行凶（`scene-05`）

> 心跳聲大到無法忍受，敘述者撲向老人，將他拖到地上並用床墊悶死。

| lineId | 來源段落 | 英文開頭 | 繁中開頭 | 對照 | 待確認 |
|---|---|---|---|---|---|
| `scene-05-line-001` | EN-11 → ZH-14, ZH-15 | But even yet I refrained and kept still. I scarcely breat… | 我終究還是克制住了行凶的欲望，並保持鎮靜不動，連大氣都不敢喘。我一動也不動地拿著提… | one-to-many | translation-paraphrase, zh-one-to-many |

### 6. 藏屍（`scene-06`）

> 敘述者肢解屍體，撬起三塊地板藏入夾層，清理血跡，並確信無人能察覺。

| lineId | 來源段落 | 英文開頭 | 繁中開頭 | 對照 | 待確認 |
|---|---|---|---|---|---|
| `scene-06-line-001` | EN-12 → ZH-16 | If still you think me mad, you will think so no longer wh… | 如果你到現在還認為我是瘋子，那麼，等你聽完我是何等聰明地藏匿屍體之後，你就不會再這… | one-to-one | content-warning, translation-paraphrase |
| `scene-06-line-002` | EN-13 → ZH-17 | I then took up three planks from the flooring of the cham… | 接著，我從老人的房間地板撬起三塊木板，把肢解後的屍塊全都丟進木頭地板的夾層，然後再… | one-to-one | content-warning, translation-paraphrase |

### 7. 警方來訪（`scene-07`）

> 清晨四點，三名警官因鄰居聽見尖叫而來；敘述者從容招待，甚至坐在藏屍處正上方。

| lineId | 來源段落 | 英文開頭 | 繁中開頭 | 對照 | 待確認 |
|---|---|---|---|---|---|
| `scene-07-line-001` | EN-14 → ZH-18 | When I had made an end of these labors, it was four o ‘cl… | 處置完屍體已是清晨四點鐘，夜色仍舊深沉漆黑。當時鐘敲起整點四點的鐘聲，大門也傳來了… | one-to-one | translation-paraphrase |
| `scene-07-line-002` | EN-15 → ZH-19 | I smiled, — for what had I to fear? I bade the gentlemen … | 聽了警官們的來意，我微笑以對，畢竟，我已處理好了一切，還有什麼好怕的呢？我對他們說… | one-to-one | translation-paraphrase |
| `scene-07-line-003` | EN-16 → ZH-20 | The officers were satisfied. My manner had convinced them… | 我的舉止神態一派輕鬆自在，讓警官們對我不疑有他，這也使我更感到放心。他們坐著閒聊了… | one-to-one | translation-paraphrase |

### 8. 崩潰招供（`scene-08`）

> 敘述者耳中的心跳聲越來越響，認為警官在嘲弄他，最終崩潰招認。

| lineId | 來源段落 | 英文開頭 | 繁中開頭 | 對照 | 待確認 |
|---|---|---|---|---|---|
| `scene-08-line-001` | EN-17 → ZH-21, ZH-22, ZH-23 | No doubt I now grew very pale; — but I talked more fluent… | 無疑地，我的臉色一定變得非常蒼白，但我卻更加高談闊論，想壓制住「砰砰」聲。沒想到，… | one-to-many | translation-paraphrase, zh-one-to-many |
| `scene-08-line-002` | EN-18 → ZH-24 | “Villains!” I shrieked, “dissemble no more! I admit the d… | 「人是我殺的，」我放聲尖叫著，「我不想再隱瞞下去了，我承認我殺了那老頭。撬開這些木… | one-to-one | ending-dialogue, translation-paraphrase |

## 5. 英繁對照差異（需人工校對）

### 5.1 英文一段 → 繁中多段

| lineId | 英文段落 | 繁中段落 |
|---|---|---|
| `scene-02-line-001` | EN-03 | ZH-03, ZH-04, ZH-05 |
| `scene-04-line-001` | EN-07 | ZH-09, ZH-10 |
| `scene-05-line-001` | EN-11 | ZH-14, ZH-15 |
| `scene-08-line-001` | EN-17 | ZH-21, ZH-22, ZH-23 |

- 這 4 個 line 另提供 `zhBlocks`（英文句序 ↔ 繁中段落）與逐 cue 人工對位：`workspace/story/cue-alignment.json`。
  - `scene-02-line-001`：16 個 cue，已人工對位。
  - `scene-04-line-001`：10 個 cue，已人工對位。
  - `scene-05-line-001`：14 個 cue，已人工對位。
  - `scene-08-line-001`：17 個 cue，已人工對位。

- 本專案作為教育作業與私人 GitHub 連結使用；譯者、版本與授權欄位不在本次處理範圍。
- 英文 18 段、繁中 24 段，不是一對一；本草案以語意段落為單位對照。
- 4 個英文段落被繁中拆成多段：EN-03、EN-07、EN-11、EN-17；已逐 cue 人工對位。
- 繁中譯文有口語化、擴寫與擬聲（例如「砰砰」）處理；本草案不改寫譯文，只標記待校對處。

### 5.2 譯文風格與內容警示

- 內容警示：謀殺與心理恐怖、屍體肢解與藏屍描述、強烈壓迫感與幻聽描寫
- 各 line 的具體譯文差異記在 JSON 的 `notes` 與 `reviewFlags`，未擅自改寫。

## 6. 需要人工確認 / 聽校

- [ ] 確認 8 個場景邊界與 18 個英文段落的起訖（正文 00:11.208–00:16:12.150 已由使用者聽校確認）。
- [ ] 抽查 4 個一對多 line 的人工字幕對位與直式手機顯示長度：EN-03、EN-07、EN-11、EN-17。
- [ ] 確認其餘 14 個 line 的自動繁中切分點是否需要微調。
- [ ] 確認字幕斷句、繁中擬聲（砰砰）與結尾招供的用語策略。
- [ ] 確認遊戲中是否需要同時顯示英文原文與繁中字幕。

## 7. 交接

### 給 Codex
- 可直接讀取 scenes[].units[].textEn / textZhTW；不要假設英文與繁中句數相同。
- startMs / endMs 在切分草案中刻意留 null；時間軸草案見 workspace/audio/timeline.draft.json。
- unit.reviewFlags 可用來決定是否顯示「待校對」提示或切換字幕語言。

### 給 Antigravity
- 請以 360×640、390×844、430×932 等直式尺寸檢查長段落字幕的可讀性。
- scene-04 與 scene-08 的句子密度最高，優先檢查字幕換行與遮擋。

### 檔案

- `workspace/story/scene-map.json`：可編輯的場景/段落對照來源。
- `workspace/story/cue-alignment.json`：4 個一對多 line 的人工字幕對位。
- `workspace/story/scene-segmentation.draft.json`：前端可讀的切分草案。
- `workspace/story/scene-segmentation.draft.md`：本文件。
