# 魔法氣泡俄羅斯方塊（Puyo Magic Tetris）

本專案採用 React 與 Vite 開發，結合「魔法氣泡」糖果系奇幻視覺與標準俄羅斯方塊規則，並透過獨立 Google Apps Script 與 Google Sheets「遊戲紀錄」試算表的「Tetris」工作表進行後端計分與雲端戰績管理。

---

## 核心功能

- **玩家 ID 登入與戰績追蹤**：首頁輸入玩家 ID 後即可開始挑戰，結算與排行榜直接綁定玩家 ID。
- **魔法氣泡果凍方塊引擎**：標準 7 種方塊、7-Bag 隨機系統、SRS 旋轉與踢牆、Hold 暫存、Next 3 預覽、幽靈落點、鎖定延遲與每 10 行升級加速。
- **奇幻連鎖視覺與音效**：同方塊相連魔法氣泡渲染、消行氣泡爆破粒子與連鎖字卡、原創氣泡精靈應援動畫，以及 Web Audio API 合成音效／輕快背景音樂開關。
- **後端重算與防覆蓋保護**：遊戲結束後將消行與落塊明細送交 Google Apps Script 獨立重算成績並驗證合理性，再寫入「Tetris」工作表（欄位：`ID`、`闖關次數`、`最高分`、`第一次通關分數`、`最近遊玩時間`）；同 ID 若已通關過，後續遊玩不覆蓋「第一次通關分數」。
- **本機模擬降級模式**：未設定 Apps Script 網址時自動切換為 `LocalStorage` 本機模擬模式，方便直接測試完整遊戲與結算流程。

---

## Google Sheets 與獨立 Apps Script 設定步驟

> 注意：為避免覆蓋「遊戲紀錄」試算表內原有的「打地鼠」Apps Script，請建立**獨立的 Google Apps Script 專案**。

1. 前往 [Google Apps Script](https://script.google.com/) 點選 **「新專案」**。
2. 將本專案 `google-apps-script/Code.gs` 的完整內容貼入編輯器並儲存（程式內已透過 `openById` 指定您的「遊戲紀錄」試算表 ID）。
3. 於上方函式下拉選單選擇 `setupSheets` 並執行一次（首次執行需授權存取試算表；此函式會安全檢查並建立 **「Tetris」** 工作表與 5 個欄位，絕不清空既有資料與其他工作表）。
4. 點選右上角 **「部署」>「新增部署作業」**：
   - 類型：**網頁應用程式**
   - 執行身分：**我自己**
   - 誰可以存取：**所有人 (Anyone)**
5. 複製部署後的 **網頁應用程式網址**（`https://script.google.com/macros/s/.../exec`），填入 `.env` 的 `GOOGLE_APP_SCRIPT_URL` 與 `VITE_GOOGLE_APP_SCRIPT_URL`（若部署至 GitHub Pages，請設定於 Repo 的 `Settings > Secrets and variables > Actions > Variables`）。

---

## 本地開發與建置

```bash
cd D:\Antigravity-JF\Game\Tetris
npm.cmd install
npm.cmd test
npm.cmd run dev
npm.cmd run build
```

建置完成後，可將 `dist` 資料夾部署至 GitHub Pages 或 Netlify。
