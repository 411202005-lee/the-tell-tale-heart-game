# OpenCode 工作說明

請先閱讀根目錄 [`README.md`](README.md)。本說明聚焦於大量文本整理與可重複執行的本機腳本。

## 主要任務

- 比較 `workspace/raw_text/` 內的英文原文與繁中譯文，建立故事切段草案及對照索引。
- 將選定段落整理成方便前端讀取的資料格式，例如 JSON；保留穩定 ID、場景順序、英文與繁中欄位、來源段落及待校對註記。
- 使用 `workspace/raw_audio/The Tell-Tale Heart by Edgar Allan Poe.mp3`，協助分析／切分音訊並產生時間軸資料；記錄切點及字幕對應。
- 在 `scripts/` 建立可重複執行的轉換、檢查或素材清單腳本，避免手動處理大量段落。

## 資料處理原則

- 原始文本唯讀保留，不在原檔上修訂或加入標記。
- 不假設英文與繁中段落一對一；保存各自來源索引，將不確定的對應標為待校對。
- 不擅自改寫翻譯或補寫故事。切段與標點調整應可追溯，必要時放入獨立草案。
- 旁白來源為 `workspace/raw_audio/The Tell-Tale Heart by Edgar Allan Poe.mp3`。建立音訊時間碼與字幕對應表，將無法自動確認的對應標為待聽校。
- 腳本輸出需穩定排序、明確編碼（UTF-8），並在說明中寫出執行方式與預期輸出。

## 建議資料欄位

可依前端需求調整，但至少保留可追溯資訊：

```json
{
  "id": "scene-01-line-001",
  "sceneId": "scene-01",
  "order": 1,
  "textEn": "",
  "textZhTW": "",
  "sourceEn": "The Tell-Tale Heart.txt",
  "sourceZhTW": "The Tell-Tale Heart_zh-TW.txt",
  "audio": null,
  "startMs": null,
  "endMs": null,
  "reviewStatus": "draft"
}
```

## 交接格式

回報新增／更新的檔案、切段規則、需人工確認的文本差異、腳本執行方式及輸出範例。音訊時間碼應能對回 MP3，並標記尚未人工聽校的切點與字幕。
