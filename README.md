# nutimstrike LINE Bot 團購平台

LINE Bot 電商團購系統，使用者可透過 LINE 直接下單、查詢訂單狀態，並完成會員註冊。後端以 Firebase Cloud Functions 部署，訂單資料儲存於 Firestore，並整合 OpenAI GPT 進行訊息格式化與顏色防呆。

---

## 功能特色

- **會員註冊**：使用者加入好友後輸入 IG 帳號與姓名，即完成會員建立
- **智慧下單**：GPT 自動將非標準格式的訊息轉換成結構化訂單
- **顏色防呆**：GPT 判斷用戶輸入的顏色是否對應資料庫中的選項（如「黃色」→「黃」）
- **補件流程**：若訂單缺少顏色或尺寸，自動引導用戶逐步補填
- **取消訂單**：透過圖文選單一鍵取消暫存訂單

---

## 技術架構

| 項目 | 使用技術 |
|------|----------|
| 執行環境 | Node.js 22 |
| 雲端平台 | Firebase Cloud Functions (v2) |
| 資料庫 | Cloud Firestore |
| LINE SDK | @line/bot-sdk v9 |
| AI 格式化 | OpenAI GPT-4o-mini |

---

## 資料夾結構

```
functions/
├── index.js                      # Webhook 入口（Cloud Function 進入點）
├── updateUserSummary.js          # 用戶訂單總結（暫未啟用）
├── updateProductSummary.js       # 商品訂單總結（暫未啟用）
│
├── config/
│   └── index.js                  # 環境變數設定（LINE Token、OpenAI Key）
│
├── constants/
│   └── collections.js            # Firestore collection 名稱常數
│
├── handlers/
│   ├── followHandler.js          # follow 事件：歡迎訊息
│   ├── messageHandler.js         # 訊息事件：路由與下單邏輯
│   ├── pendingOrderHandler.js    # 補填顏色 / 尺寸邏輯
│   └── registrationHandler.js   # 會員註冊邏輯
│
└── services/
    ├── memberService.js          # 會員查詢
    ├── productService.js         # 商品查詢
    ├── orderService.js           # 訂單 CRUD
    └── normalizerService.js      # GPT 格式化與顏色防呆
```

---

## Firestore 資料結構

| Collection | 文件 ID | 說明 |
|------------|---------|------|
| `members` | userId | 會員資料（IG、姓名） |
| `pendingOrders` | userId | 待補件訂單（暫存顏色/尺寸） |
| `orders` | 自動 ID | 完成的訂單 |
| `merchandise` | 自動 ID | 商品資料（SKU、Name、Price、Color[]、Size[]） |

---

## 安裝與本地開發

### 1. 安裝依賴

```bash
cd functions
npm install
```

### 2. 設定環境變數

複製範本並填入你的金鑰：

```bash
cp functions/.env.example functions/.env
```

編輯 `functions/.env`：

```
LINE_CHANNEL_ACCESS_TOKEN=你的_LINE_Channel_Access_Token
LINE_CHANNEL_SECRET=你的_LINE_Channel_Secret
OPENAI_API_KEY=你的_OpenAI_API_Key
GPT_MODEL=gpt-4o-mini-2024-07-18
```

> LINE Token 和 Secret 請至 [LINE Developers Console](https://developers.line.biz/) 取得。

### 3. 啟動本地模擬器

```bash
cd functions
npm run serve
```

Firebase Emulator 啟動後，使用 [ngrok](https://ngrok.com/) 或類似工具將本機端口暴露為公開 URL，再填入 LINE Webhook URL。

---

## 部署

```bash
# 部署到 Firebase（使用 .firebaserc 中的 default 專案）
npm run deploy

# 查看 Cloud Function logs
npm run logs
```

---

## 下單格式

使用者在 LINE 中輸入以下格式即可下單（支援非標準格式，GPT 會自動整理）：

```
貨號：ABC123
顏色：紅
尺寸：M
數量：2
```

若商品有顏色或尺寸選項但用戶未填寫，Bot 會自動詢問並引導補填。

---

## 注意事項

- `functions/.env` 已加入 `.gitignore`，請勿將金鑰提交至版本控制
- 部署至 Firebase 後，環境變數需透過 [Firebase Secret Manager](https://firebase.google.com/docs/functions/config-env) 另外設定
