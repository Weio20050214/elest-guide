# エレスト 評級與配裝網站：官方資料自動更新

網站：https://elest-guide-wei.web.app

這個資料夾裡的 GitHub Actions 會**每 12 小時自動**做兩件事，完全免費、不需要 Grok Bot：

1. **官方 Wiki 角色／武器更新**  
   到官方 Wiki（https://elementalstory.com/）從資料庫目前最大編號往後檢查，發現新角色、新武器或新的輔助專用角色時，**只新增、不覆寫**到 `public/assets/db.v9.js`。  
   已經人工查證過的評級、倍率、取得方式都不會被改動。新資料的評分一律標「待評級」，官方沒寫數字的倍率一律標「公式未標」，不會自己猜倍率。新角色在補上自動配隊用的戰鬥資料前，會先出現在角色／武器清單，但不會被自動配隊選入。
2. **官方消息更新（官方 X + 官方 NEWS）**  
   抓官方 NEWS（https://elementalstory.com/feed/，失敗時改讀 https://elementalstory.com/category/news-all/），並盡力抓官方 X `@elementalstory` 的最新貼文。結果存成 `public/assets/official-news.json`。  
   X 公開時間軸可能回傳 429。只保留可辨識為官方帳號的貼文，失敗時保留先前成功資料。站內引用的原文與即時同步分開標示。Altema 主站無法使用時，情報面板顯示同一團隊的 note，並標明出處。

有任何資料變更時，Actions 會自動 commit 回儲存庫，並部署到 Firebase Hosting 的 `elest-guide-wei`。沒有變更時不會產生 commit，也不會重新部署。

## 第一次設定（只需要做一次）

1. 在你的 GitHub 帳號建立一個儲存庫（建議設為 **Private**），把這個資料夾的內容放進去，預設分支用 `main`。
2. 打開儲存庫的 **Settings → Secrets and variables → Actions → New repository secret**。
3. 新增一個 Secret：
   - Name：`FIREBASE_SERVICE_ACCOUNT_ELEST_GUIDE_WEI`
   - Value：Firebase 服務帳戶的 JSON 金鑰全文（Firebase 主控台 → 專案設定 → Service accounts → Generate new private key）。
   - 這是唯一需要的 Secret。`GITHUB_TOKEN` 由 GitHub 自動提供，不用自己填。
   - 儲存庫接好之後，可以請助理協助產生並設定這組 Secret。
4. 打開 **Settings → Actions → General**，確認 Actions 已啟用，且 Workflow permissions 允許讀寫（Read and write permissions）。若儲存庫規則禁止 Actions 直接推送到 `main`，需要允許這個 workflow 推送。

## 每 12 小時自動更新

- 排程：每天 10:30 / 22:30 UTC，也就是**每天台北時間 06:30 與 18:30**。
- 不需要手動操作。可以到儲存庫的 **Actions** 分頁查看每次執行結果與摘要。

## 新卡池推出時，手動立刻更新

1. 打開 GitHub 儲存庫 → **Actions**。
2. 左邊選 **每 12 小時同步官方 Wiki／官方消息並部署**。
3. 右邊按 **Run workflow**。
4. 可選項目：
   - **dry_run**：只檢查並在紀錄中列出結果，不寫入、不提交、不部署。
   - **force_deploy**：即使沒有新資料，也重新部署一次網站。
5. 按綠色的 **Run workflow**，等它跑完即可。

## 在自己電腦上先試跑

需要 Node.js 20 以上，不必安裝任何套件：

```bash
node scripts/sync_official_wiki.mjs --dry-run
```

正式寫入（有新資料才會改檔）：

```bash
node scripts/sync_official_wiki.mjs
```

常用選項：

| 選項 | 說明 |
| --- | --- |
| `--dry-run` | 只印出結果，不寫任何檔案 |
| `--delay <毫秒>` | 每次請求之間的間隔，預設 250 |
| `--miss-limit <次數>` | 連續幾個編號不存在就停止往後找，預設 40 |
| `--gap-lookback <個數>` | 另外檢查最大編號之前、資料庫沒收錄的舊編號是否其實存在於官方 Wiki。只列出來供人工判斷，不會自動加入。預設 150，設 0 可關閉 |
| `--skip-wiki` / `--skip-news` | 只跑其中一部分 |

## 資料放在哪裡

本站資料庫的實際欄位名稱是：

- `DB.CH`：角色（等同需求中的角色清單）
- `DB.WE`：武器
- `DB.SUP`：輔助
- `DB.NM` / `DB.AA`：名稱與屬性對照

新角色會附加到 `DB.CH`，輔助專用角色（官方技能寫「発動スキル効果なし」）會附加到 `DB.SUP`，新武器會附加到 `DB.WE`。同時補上 `DB.NM`、`DB.AA`。有新增時才會寫入 `DB.lastWikiSync` 時間（台北時間）。

## 瀏覽器快取設定

`firebase.json` 已設定 `db.v9.js` 與 `official-news.json` 快取 5 分鐘（`max-age=300, must-revalidate`），精靈圖 `/assets/sprites/**` 維持一年快取，確保每次自動更新後重新整理就能看到最新資料。

## 官方 X API（選用，預設關閉）

若要啟用，先查看 [X 開發者平台](https://console.x.com/) 的讀取權限、費用和額度。只有下列兩項皆設定，排程才會呼叫官方 API。

1. 在 GitHub 專案 Settings → Secrets and variables → Actions → Secrets 新增 `X_BEARER_TOKEN`，使用 X 開發者平台的應用程式 Bearer Token。不要放進公開網頁、程式碼、日誌或聊天。
2. 在同一頁 Variables 新增 `ENABLE_X_API`，值為 `true`。設回 `false` 即停用。手動 dry-run 同樣會讀取資料，可能消耗 API 額度。
3. Actions 內執行一次同步，確認摘要中的官方 X 抓取結果。未啟用 API 或 API 失敗時會讀取公開時間軸。公開來源也失敗時只顯示已保存的貼文或站內引用。

[Altema 分頁](https://elest-guide-wei.web.app/?page=news&source=altema) · [官方 X 分頁](https://elest-guide-wei.web.app/?page=news&source=officialX)

本機只檢查情報可用 `node scripts/sync_official_wiki.mjs --skip-wiki --dry-run`。前端情報面板使用 `public/assets/news-feed.v2.js`。
