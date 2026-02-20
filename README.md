# OpenAPI CRUD Generator（純前端 + GitHub Pages + PWA）

這個專案已改為 **不需 npm build** 的純前端工具，直接由原始 `HTML + CSS + JavaScript` 執行，並透過 **CDN React** 建立 UI。

## 目標與特性

- 純靜態架構，可直接部署到 GitHub Pages。
- 支援 `file://` 開啟（核心生成功能可運作）。
- 支援 PWA（可安裝、可離線；需 `http/https`）。
- 支援 RWD（手機上可直接操作 API/參數按鈕式編輯）。
- 支援 i18n（繁中 / English / 日本語）。
- 支援 OpenAPI 可視化編輯（按鈕 + input）：API/參數可新增、刪除、修改。
- 支援生成 Node.js CRUD 專案並下載 ZIP。
- 首頁內建 WebMCP API 呼叫區，可直接用目前 OpenAPI + 選項送到外部 API。
- 支援一鍵 WebMCP 健康檢查（OPTIONS/GET）。
- 生成框架支援：Express / Koa / Fastify / NestJS。

## 快速開始

### 方式 1：直接用 `file://` 開啟

1. 直接開啟 `index.html`。
2. 可編輯 OpenAPI 並生成程式碼。

> 注意：`file://` 下無法啟用 Service Worker，因此 PWA 安裝與完整離線快取不會生效。
> 已避免 `manifest.webmanifest` 在 `file://` 觸發 CORS 報錯，核心功能可直接使用。
> `file://` 下要呼叫 WebMCP API，請輸入完整 `https://...` endpoint，且 API 端需允許 CORS。

### 方式 2：本地 HTTP（建議）

```bash
npm run serve
```

然後開啟 `http://localhost:5173`。

## GitHub Pages 部署

本專案是純靜態檔，Pages 直接部署 repository root 即可。

已提供工作流：`.github/workflows/deploy-pages.yml`（直接上傳專案根目錄）。

## SEO 檔案

- `robots.txt`
- `robot.txt`
- `sitemap.xml`

請把 `sitemap.xml` 與 `robots.txt` 內的 `YOUR_GITHUB_USERNAME` 替換成你的 GitHub 帳號。

## PWA

- `manifest.webmanifest`
- `sw.js`
- `icon.svg`

在 `http/https` 環境下可安裝並離線使用。

## WebMCP

- 規格描述：`webmcp.json`
- 範例頁面：`webmcp-example.html`
- 主頁面也可直接呼叫 WebMCP API（「WebMCP API 串接」區塊）

支援：

- 一鍵健康檢查（OPTIONS + GET）
- POST 生成呼叫（回傳 metadata + files）
- 主頁可勾選「使用 WebMCP API 進行生成」，讓主要「生成程式碼」按鈕直接走 WebMCP。

範例頁可設定 endpoint，預設呼叫 `POST /api/webmcp/generate`。
若在 `file://` 模式，建議輸入完整 `https://...` endpoint。

## OpenAPI 視覺化編輯

主介面支援：

- 新增 API（resource/path）
- 勾選是否產生 `/{id}` 路由
- 新增/刪除/修改參數
- 一鍵同步到 OpenAPI YAML

## Token 設定規則

- 可在首頁設定 `Token Secret` 或按「產生 Secret」。
- 只有在「啟用驗證」且有 Secret 時，生成專案的 `.env.example` 才會輸出 `JWT_SECRET`。
- 未啟用驗證或未設定 Secret 時，不會把 JWT_SECRET 寫入有效值。

## 生成專案安裝與使用（下載 ZIP 後）

在生成專案目錄執行：

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

若使用 SQLite，通常可直接跑。
若使用 MySQL / PostgreSQL / MSSQL / MongoDB，請先依 `.env.example` 設定 `DATABASE_URL`。

### 品質與檢查建議（生成後）

```bash
npm run dev
# 開啟 http://localhost:3000/docs 檢查 Swagger
```

建議先跑最小 CRUD 路由，再補上測試、Docker、CI 選項。

## 前端本地測試

```bash
npm run serve
```

開啟 `http://localhost:5173`（建議）或直接打開 `index.html`（file:// 模式）。

## 專案結構

- `index.html`：入口頁，載入 CDN React 與本地腳本
- `styles.css`：UI 樣式
- `app.js`：React 前端介面與互動邏輯
- `generator.js`：程式碼生成核心
- `manifest.webmanifest` / `sw.js`：PWA
- `robots.txt` / `robot.txt` / `sitemap.xml`：SEO
- `webmcp.json` / `webmcp-example.html`：WebMCP 整合
