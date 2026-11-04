# 🏎️ Pitstop - 高中遊戲製作人第 6 課協作專案

這是我們團隊（組員：31118、31124）在**高中遊戲製作人第 6 課**的第一個協作專案！

---

## 🎮 專案簡介

本專案使用原生 **HTML5 Canvas** 與 **JavaScript (ES Modules)** 打造極簡遊戲原型。
目前核心功能為：
- **畫布規格**：480 × 640 像素。
- **玩家角色**：綠色方塊。
- **操作方式**：支援鍵盤左右方向鍵（`◀` / `▶`）或 `A` / `D` 鍵平滑左右移動，具備左右邊界碰撞防出界限制。

---

## 📁 專案目錄結構

```text
31118-31124-pitstop/
├── index.html           # 遊戲主頁面與 Canvas 容器 (480x640)
├── src/
│   ├── main.js          # 遊戲主邏輯入口、事件監聽與 Game Loop
│   ├── player.js        # 玩家綠色方塊類別模組 (Player)
│   └── exampleModule.js # 組員擴充模組範本 (可複製參考)
├── .gitignore           # Git 忽略設定
└── README.md            # 專案說明文件
```

---

## 🚀 如何執行

1. **直接透過瀏覽器開啟**：
   因為專案使用 ES Modules (`import`/`export`)，推薦使用本地伺服器開啟以避免 CORS 限制：
   - 使用 VS Code 的 **Live Server** 擴充套件，右鍵點擊 `index.html` 選擇 `Open with Live Server`。
   - 或使用 Python 快速架設本地伺服器：
     ```bash
     python -m http.server 8000
     ```
     接著在瀏覽器打開 `http://localhost:8000`。

---

## 👥 協作指引（給組員）

本專案採用模組化設計，在 `src/main.js` 中已預留組員模組的引入與執行區塊：

1. **建立新功能模組**：
   - 在 `src/` 底下新增你的模組檔案（例如 `obstacles.js`、`score.js` 等），可參考 `src/exampleModule.js` 範本。
2. **引入至主程式**：
   - 打開 `src/main.js`，依照註解引導完成：
     - `import` 你的模組類別。
     - 建立物件實例。
     - 在 `gameLoop()` 中加入 `update()` 與 `draw()`。
3. **版本控制**：
   - 建立新分支開發功能，完成後發起 Pull Request (PR) 進行代碼審查與合併。
