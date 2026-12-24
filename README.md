# 出差旅費報告表

詠雋稅務記帳士事務所 - 客戶出差費用申報單檔前端。

- 國內/國外出差切換
- A4 列印版型
- 送出後由 Cloudflare Worker `businesstrip-submit` 寫入 Ragic「作業用｜出差旅費報告」

部署：

- 前端：Vercel（單一 `index.html`，無 build step）
- 接收程式：使用者 Cloudflare 帳號的 Worker，原始碼在 `worker/`

## 接收程式

```bash
cd worker
npx wrangler secret put RAGIC_API_KEY
npx wrangler deploy
```

`RAGIC_API_KEY` 只放在 Worker Secret，不要寫進前端或儲存庫。Ragic 官方寫入方式是 `Authorization: Basic <API金鑰>`。

部署後把 `index.html` 的 `SUBMIT_URL` 改成 Worker 網址，例如：

`https://businesstrip-submit.<帳號子網域>.workers.dev`

報告編號、國內／國外明細編號、交通明細編號、報帳憑證序號交給 Ragic 自動產生。收件狀態寫入「待處理」。

舊的 Google Apps Script（`businesstrip-backend.js`）與 Vercel `api/submit.js` 不再使用。
