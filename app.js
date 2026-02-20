const { useMemo, useState } = React
const html = htm.bind(React.createElement)

const uiDefaultSpec = `openapi: 3.0.3
info:
  title: User CRUD API
  version: 1.0.0
paths:
  /users:
    get:
      summary: List users
      responses:
        '200':
          description: ok
    post:
      summary: Create user
      responses:
        '201':
          description: created
  /users/{id}:
    get:
      summary: Get user
      responses:
        '200':
          description: ok
    put:
      summary: Update user
      responses:
        '200':
          description: updated
    delete:
      summary: Delete user
      responses:
        '204':
          description: deleted
components:
  schemas:
    User:
      type: object
      properties:
        id:
          type: integer
        name:
          type: string
        email:
          type: string
`

const defaultOptions = {
  projectName: 'generated-crud-server',
  databaseType: 'postgresql',
  framework: 'express',
  apiStyle: 'rest',
  authEnabled: false,
  tokenSecret: '',
  tokenExpiry: '1h',
  generateTests: false,
  testFramework: 'jest',
  generateDocker: false,
  generateApiDocs: true,
  docsTool: 'swagger',
  generateCi: false,
  ciProvider: 'github-actions'
}

const i18n = {
  zh: {
    title: 'OpenAPI CRUD Generator（純前端）',
    subtitle: '使用 CDN React + 原生 HTML/CSS/JS，支援 GitHub Pages、file:// 與 WebMCP API 串接。',
    language: '語言',
    settings: '專案設定',
    projectName: '專案名稱',
    db: '資料庫',
    framework: '框架',
    apiStyle: 'API 風格',
    auth: '啟用 Token 驗證',
    tokenSecret: 'Token Secret',
    tokenExpiry: 'Token 有效期',
    generateSecret: '產生 Secret',
    tests: '產生測試',
    testFramework: '測試框架',
    docker: '產生 Docker',
    apiDocs: '產生 API 文件',
    docsTool: '文件工具',
    ci: '產生 CI/CD',
    ciProvider: 'CI Provider',
    builderTitle: 'OpenAPI 規格編輯（按鈕 + 輸入框）',
    addApi: '新增 API',
    resourceName: '資源名稱',
    routePath: '路徑',
    includeById: '包含 /{id} 路由',
    params: '參數設定',
    addParam: '新增參數',
    deleteParam: '刪參數',
    deleteApi: '刪除 API',
    applySpec: '同步到 OpenAPI 規格',
    generateCode: '生成程式碼',
    generating: '產生中...',
    copyEntry: '複製主程式碼',
    downloadZip: '下載 ZIP',
    specEditor: 'OpenAPI 規格（YAML/JSON）',
    preview: '生成檔案預覽',
    languageLabel: '語言',
    webmcpTitle: 'WebMCP API 串接',
    webmcpEndpoint: 'WebMCP Endpoint',
    callApi: '呼叫 API',
    healthCheck: '健康檢查',
    healthTip: 'file:// 模式請輸入完整 https:// API 位址，且 API 需允許 CORS。',
    webmcpResult: 'WebMCP 回應',
    useWebmcpMode: '使用 WebMCP API 進行生成',
    placeholderSpec: '按下「生成程式碼」後會顯示檔案內容',
    metaResource: '資源',
    metaFramework: '框架',
    metaDb: 'DB',
    generatedFiles: '已產生',
    filesUnit: '個檔案',
    copyDone: '已複製主程式碼',
    noEntry: '尚未有可複製的主程式碼',
    needGenerate: '請先產生程式碼',
    downloaded: '已下載 ZIP',
    applyDone: '已同步 UI 設定到 OpenAPI 規格',
    endpointRequired: '請先輸入 WebMCP API endpoint',
    checking: '檢查中...',
    calling: '呼叫中...',
    tokenHint: '只有在啟用驗證且有設定 Secret 時，生成專案才會寫入 JWT_SECRET 到 .env.example。'
    ,
    githubRepo: '專案 GitHub'
  },
  en: {
    title: 'OpenAPI CRUD Generator (Frontend-only)',
    subtitle: 'Built with CDN React + plain HTML/CSS/JS, supports GitHub Pages, file:// and WebMCP API integration.',
    language: 'Language',
    settings: 'Project Settings',
    projectName: 'Project Name',
    db: 'Database',
    framework: 'Framework',
    apiStyle: 'API Style',
    auth: 'Enable token auth',
    tokenSecret: 'Token Secret',
    tokenExpiry: 'Token Expiry',
    generateSecret: 'Generate Secret',
    tests: 'Generate Tests',
    testFramework: 'Test Framework',
    docker: 'Generate Docker',
    apiDocs: 'Generate API Docs',
    docsTool: 'Docs Tool',
    ci: 'Generate CI/CD',
    ciProvider: 'CI Provider',
    builderTitle: 'OpenAPI Builder (buttons + inputs)',
    addApi: 'Add API',
    resourceName: 'Resource Name',
    routePath: 'Route Path',
    includeById: 'Include /{id} routes',
    params: 'Parameters',
    addParam: 'Add Param',
    deleteParam: 'Delete Param',
    deleteApi: 'Delete API',
    applySpec: 'Sync to OpenAPI Spec',
    generateCode: 'Generate Code',
    generating: 'Generating...',
    copyEntry: 'Copy Entry Code',
    downloadZip: 'Download ZIP',
    specEditor: 'OpenAPI Spec (YAML/JSON)',
    preview: 'Generated File Preview',
    languageLabel: 'Language',
    webmcpTitle: 'WebMCP API Integration',
    webmcpEndpoint: 'WebMCP Endpoint',
    callApi: 'Call API',
    healthCheck: 'Health Check',
    healthTip: 'In file:// mode use a full https:// endpoint and make sure CORS is enabled.',
    webmcpResult: 'WebMCP Response',
    useWebmcpMode: 'Use WebMCP API for generation',
    placeholderSpec: 'Generated files will appear here after clicking Generate Code',
    metaResource: 'Resources',
    metaFramework: 'Framework',
    metaDb: 'DB',
    generatedFiles: 'Generated',
    filesUnit: 'files',
    copyDone: 'Entry code copied',
    noEntry: 'No entry file available yet',
    needGenerate: 'Please generate code first',
    downloaded: 'ZIP downloaded',
    applyDone: 'OpenAPI spec synced from UI settings',
    endpointRequired: 'Please provide a WebMCP endpoint',
    checking: 'Checking...',
    calling: 'Calling...',
    tokenHint: 'JWT_SECRET is written to generated .env.example only if auth is enabled and a secret is set.',
    githubRepo: 'Project GitHub'
  },
  ja: {
    title: 'OpenAPI CRUD Generator（フロントエンドのみ）',
    subtitle: 'CDN React + 素の HTML/CSS/JS で構築。GitHub Pages、file://、WebMCP API 連携に対応。',
    language: '言語',
    settings: 'プロジェクト設定',
    projectName: 'プロジェクト名',
    db: 'データベース',
    framework: 'フレームワーク',
    apiStyle: 'API スタイル',
    auth: 'トークン認証を有効化',
    tokenSecret: 'Token Secret',
    tokenExpiry: 'トークン有効期限',
    generateSecret: 'Secret を生成',
    tests: 'テストを生成',
    testFramework: 'テストフレームワーク',
    docker: 'Docker を生成',
    apiDocs: 'API ドキュメントを生成',
    docsTool: 'ドキュメントツール',
    ci: 'CI/CD を生成',
    ciProvider: 'CI Provider',
    builderTitle: 'OpenAPI 設定（ボタン + 入力）',
    addApi: 'API 追加',
    resourceName: 'リソース名',
    routePath: 'パス',
    includeById: '/{id} ルートを含む',
    params: 'パラメータ',
    addParam: 'パラメータ追加',
    deleteParam: '削除',
    deleteApi: 'API 削除',
    applySpec: 'OpenAPI に反映',
    generateCode: 'コード生成',
    generating: '生成中...',
    copyEntry: 'エントリコードをコピー',
    downloadZip: 'ZIP ダウンロード',
    specEditor: 'OpenAPI 仕様（YAML/JSON）',
    preview: '生成ファイルプレビュー',
    languageLabel: '言語',
    webmcpTitle: 'WebMCP API 連携',
    webmcpEndpoint: 'WebMCP Endpoint',
    callApi: 'API 呼び出し',
    healthCheck: 'ヘルスチェック',
    healthTip: 'file:// モードでは https:// の完全な API URL を入力し、CORS を許可してください。',
    webmcpResult: 'WebMCP 応答',
    useWebmcpMode: '生成に WebMCP API を使用',
    placeholderSpec: '「コード生成」を押すと生成結果が表示されます',
    metaResource: 'リソース',
    metaFramework: 'フレームワーク',
    metaDb: 'DB',
    generatedFiles: '生成',
    filesUnit: 'ファイル',
    copyDone: 'エントリコードをコピーしました',
    noEntry: 'コピーできるエントリがありません',
    needGenerate: '先にコードを生成してください',
    downloaded: 'ZIP をダウンロードしました',
    applyDone: 'UI 設定を OpenAPI に反映しました',
    endpointRequired: 'WebMCP endpoint を入力してください',
    checking: 'チェック中...',
    calling: '呼び出し中...',
    tokenHint: '認証ONかつSecret設定時のみ、生成プロジェクトの .env.example に JWT_SECRET を出力します。',
    githubRepo: 'プロジェクト GitHub'
  }
}

const createId = () => {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const createApiDraft = () => ({
  id: createId(),
  resourceName: 'Item',
  routePath: '/items',
  includeById: true,
  params: [{ id: createId(), name: 'name', type: 'string' }]
})

const createDefaultBuilderApis = () => ([
  {
    id: createId(),
    resourceName: 'User',
    routePath: '/users',
    includeById: true,
    params: [
      { id: createId(), name: 'name', type: 'string' },
      { id: createId(), name: 'email', type: 'string' }
    ]
  }
])

function sanitizeRoutePath(path) {
  const normalized = path.trim() || '/items'
  return normalized.startsWith('/') ? normalized : `/${normalized}`
}

function detectLanguage(path) {
  if (path.endsWith('.js')) return 'javascript'
  if (path.endsWith('.json')) return 'json'
  if (path.endsWith('.yaml') || path.endsWith('.yml')) return 'yaml'
  if (path.endsWith('.sql')) return 'sql'
  if (path.endsWith('.md')) return 'markdown'
  if (path.endsWith('.sh')) return 'bash'
  return 'text'
}

function generateTokenSecret() {
  const random = Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('-')
  return `sec-${Date.now().toString(36)}-${random}`
}

function App() {
  const [locale, setLocale] = useState('zh')
  const [openApiSpec, setOpenApiSpec] = useState(uiDefaultSpec)
  const [options, setOptions] = useState(defaultOptions)
  const [apis, setApis] = useState(createDefaultBuilderApis())
  const [files, setFiles] = useState({})
  const [activeFile, setActiveFile] = useState('')
  const [metadata, setMetadata] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')

  const t = (key) => i18n[locale]?.[key] || i18n.zh[key] || key
  const fileList = useMemo(() => Object.keys(files), [files])

  const updateOption = (key, value) => {
    setOptions((prev) => ({ ...prev, [key]: value }))
  }

  const updateApi = (apiId, key, value) => {
    setApis((prev) => prev.map((api) => (api.id === apiId ? { ...api, [key]: value } : api)))
  }

  const removeApi = (apiId) => {
    setApis((prev) => prev.filter((api) => api.id !== apiId))
  }

  const addApi = () => setApis((prev) => [...prev, createApiDraft()])

  const addParam = (apiId) => {
    setApis((prev) => prev.map((api) => {
      if (api.id !== apiId) return api
      return { ...api, params: [...api.params, { id: createId(), name: 'field', type: 'string' }] }
    }))
  }

  const updateParam = (apiId, paramId, key, value) => {
    setApis((prev) => prev.map((api) => {
      if (api.id !== apiId) return api
      return { ...api, params: api.params.map((param) => (param.id === paramId ? { ...param, [key]: value } : param)) }
    }))
  }

  const removeParam = (apiId, paramId) => {
    setApis((prev) => prev.map((api) => {
      if (api.id !== apiId) return api
      return { ...api, params: api.params.filter((param) => param.id !== paramId) }
    }))
  }

  const applyBuilderToSpec = () => {
    const schemas = {}
    const paths = {}

    apis.forEach((apiItem) => {
      const resourceName = (apiItem.resourceName || 'Item').trim()
      const routePath = sanitizeRoutePath(apiItem.routePath)
      const routeWithId = `${routePath}/{id}`

      schemas[resourceName] = {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          ...apiItem.params.reduce((accumulator, param) => {
            const nextName = (param.name || '').trim()
            if (!nextName) return accumulator
            return { ...accumulator, [nextName]: { type: param.type || 'string' } }
          }, {})
        }
      }

      paths[routePath] = {
        get: { summary: `List ${resourceName}`, responses: { '200': { description: 'ok' } } },
        post: { summary: `Create ${resourceName}`, responses: { '201': { description: 'created' } } }
      }

      if (apiItem.includeById) {
        paths[routeWithId] = {
          get: {
            summary: `Get ${resourceName}`,
            parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
            responses: { '200': { description: 'ok' } }
          },
          put: { summary: `Update ${resourceName}`, responses: { '200': { description: 'updated' } } },
          delete: { summary: `Delete ${resourceName}`, responses: { '204': { description: 'deleted' } } }
        }
      }
    })

    const doc = {
      openapi: '3.0.3',
      info: { title: 'Generated CRUD API', version: '1.0.0' },
      paths,
      components: { schemas }
    }

    setOpenApiSpec(window.jsyaml.dump(doc))
    setMessage(t('applyDone'))
  }

  const generate = () => {
    setMessage('')
    setIsLoading(true)

    Promise.resolve()
      .then(() => {
        const result = window.generateProject(openApiSpec, options)
        setFiles(result.files)
        setMetadata(result.metadata)
        setActiveFile(Object.keys(result.files)[0] || '')
        setMessage(`${t('generatedFiles')} ${Object.keys(result.files).length} ${t('filesUnit')}`)
      })
      .catch((error) => {
        setMessage(error?.message || 'Generate failed')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  const updateActiveFileCode = (value) => {
    if (!activeFile) return
    setFiles((prev) => ({ ...prev, [activeFile]: value }))
  }

  const copyEntryFile = async () => {
    const entry = files['src/server.js'] || files['src/main.ts']
    if (!entry) {
      setMessage(t('noEntry'))
      return
    }
    await navigator.clipboard.writeText(entry)
    setMessage(t('copyDone'))
  }

  const downloadZip = async () => {
    if (!fileList.length) {
      setMessage(t('needGenerate'))
      return
    }

    const zip = new JSZip()
    Object.entries(files).forEach(([path, content]) => zip.file(path, content))

    const blob = await zip.generateAsync({ type: 'blob' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${options.projectName || 'generated-crud-server'}.zip`
    anchor.click()
    URL.revokeObjectURL(url)
    setMessage(t('downloaded'))
  }

  const onGenerateSecret = () => {
    updateOption('tokenSecret', generateTokenSecret())
  }

  return html`
    <div className="page fade-in">
      <header className="hero">
        <div className="hero-top">
          <h1>${t('title')}</h1>
          <label className="locale-selector">
            ${t('language')}
            <select value=${locale} onChange=${(event) => setLocale(event.target.value)}>
              <option value="zh">繁中</option>
              <option value="en">English</option>
              <option value="ja">日本語</option>
            </select>
          </label>
        </div>
        <p>${t('subtitle')}</p>
      </header>

      <main className="layout">
        <section className="panel left-panel slide-up">
          <h2>${t('settings')}</h2>
          <label>
            ${t('projectName')}
            <input value=${options.projectName} onChange=${(event) => updateOption('projectName', event.target.value)} />
          </label>

          <div className="grid-2">
            <label>
              ${t('db')}
              <select value=${options.databaseType} onChange=${(event) => updateOption('databaseType', event.target.value)}>
                <option value="mysql">MySQL</option>
                <option value="postgresql">PostgreSQL</option>
                <option value="sqlite">SQLite</option>
                <option value="mssql">MSSQL</option>
                <option value="mongodb">MongoDB</option>
              </select>
            </label>
            <label>
              ${t('framework')}
              <select value=${options.framework} onChange=${(event) => updateOption('framework', event.target.value)}>
                <option value="express">Express</option>
                <option value="koa">Koa</option>
                <option value="fastify">Fastify</option>
                <option value="nestjs">NestJS</option>
              </select>
            </label>
          </div>

          <label>
            ${t('apiStyle')}
            <select value=${options.apiStyle} onChange=${(event) => updateOption('apiStyle', event.target.value)}>
              <option value="rest">RESTful API</option>
              <option value="graphql">GraphQL API</option>
            </select>
          </label>

          <label className="checkbox">
            <input type="checkbox" checked=${options.authEnabled} onChange=${(event) => updateOption('authEnabled', event.target.checked)} />
            ${t('auth')}
          </label>

          <div className="grid-2">
            <label>
              ${t('tokenSecret')}
              <input value=${options.tokenSecret} onChange=${(event) => updateOption('tokenSecret', event.target.value)} placeholder="sec-..." />
            </label>
            <label>
              ${t('tokenExpiry')}
              <input value=${options.tokenExpiry} onChange=${(event) => updateOption('tokenExpiry', event.target.value)} />
            </label>
          </div>
          <div className="inline-actions">
            <button type="button" className="secondary" onClick=${onGenerateSecret}>${t('generateSecret')}</button>
          </div>
          <p className="meta">${t('tokenHint')}</p>

          <div className="grid-2">
            <label className="checkbox">
              <input type="checkbox" checked=${options.generateTests} onChange=${(event) => updateOption('generateTests', event.target.checked)} />
              ${t('tests')}
            </label>
            <label>
              ${t('testFramework')}
              <select value=${options.testFramework} onChange=${(event) => updateOption('testFramework', event.target.value)}>
                <option value="jest">Jest</option>
                <option value="mocha">Mocha</option>
              </select>
            </label>
          </div>

          <div className="grid-2">
            <label className="checkbox">
              <input type="checkbox" checked=${options.generateDocker} onChange=${(event) => updateOption('generateDocker', event.target.checked)} />
              ${t('docker')}
            </label>
            <label className="checkbox">
              <input type="checkbox" checked=${options.generateApiDocs} onChange=${(event) => updateOption('generateApiDocs', event.target.checked)} />
              ${t('apiDocs')}
            </label>
          </div>

          <div className="grid-2">
            <label>
              ${t('docsTool')}
              <select value=${options.docsTool} onChange=${(event) => updateOption('docsTool', event.target.value)}>
                <option value="swagger">Swagger UI</option>
                <option value="redoc">Redoc</option>
              </select>
            </label>
            <label className="checkbox">
              <input type="checkbox" checked=${options.generateCi} onChange=${(event) => updateOption('generateCi', event.target.checked)} />
              ${t('ci')}
            </label>
          </div>

          <label>
            ${t('ciProvider')}
            <select value=${options.ciProvider} onChange=${(event) => updateOption('ciProvider', event.target.value)}>
              <option value="github-actions">GitHub Actions</option>
              <option value="gitlab-ci">GitLab CI</option>
            </select>
          </label>

          <section className="builder">
            <div className="builder-header">
              <h3>${t('builderTitle')}</h3>
              <button type="button" onClick=${addApi}>${t('addApi')}</button>
            </div>

            ${apis.map((api) => html`
              <article className="api-card" key=${api.id}>
                <div className="grid-2">
                  <label>
                    ${t('resourceName')}
                    <input value=${api.resourceName} onChange=${(event) => updateApi(api.id, 'resourceName', event.target.value)} />
                  </label>
                  <label>
                    ${t('routePath')}
                    <input value=${api.routePath} onChange=${(event) => updateApi(api.id, 'routePath', event.target.value)} />
                  </label>
                </div>

                <label className="checkbox">
                  <input type="checkbox" checked=${api.includeById} onChange=${(event) => updateApi(api.id, 'includeById', event.target.checked)} />
                  ${t('includeById')}
                </label>

                <p className="meta">${t('params')}</p>
                ${api.params.map((param) => html`
                  <div className="param-row" key=${param.id}>
                    <input placeholder="name" value=${param.name} onChange=${(event) => updateParam(api.id, param.id, 'name', event.target.value)} />
                    <select value=${param.type} onChange=${(event) => updateParam(api.id, param.id, 'type', event.target.value)}>
                      <option value="string">string</option>
                      <option value="integer">integer</option>
                      <option value="boolean">boolean</option>
                      <option value="number">number</option>
                    </select>
                    <button type="button" className="secondary" onClick=${() => removeParam(api.id, param.id)}>${t('deleteParam')}</button>
                  </div>
                `)}

                <div className="inline-actions">
                  <button type="button" className="secondary" onClick=${() => addParam(api.id)}>${t('addParam')}</button>
                  <button type="button" className="danger" onClick=${() => removeApi(api.id)}>${t('deleteApi')}</button>
                </div>
              </article>
            `)}

            <div className="inline-actions">
              <button type="button" onClick=${applyBuilderToSpec}>${t('applySpec')}</button>
            </div>
          </section>

          <div className="inline-actions actions">
            <button type="button" onClick=${generate} disabled=${isLoading}>${isLoading ? t('generating') : t('generateCode')}</button>
            <button type="button" className="secondary" onClick=${copyEntryFile}>${t('copyEntry')}</button>
            <button type="button" className="secondary" onClick=${downloadZip}>${t('downloadZip')}</button>
          </div>

          ${message && html`<p className="message">${message}</p>`}
          ${metadata && html`<p className="meta">${t('metaResource')}：${metadata.resources.join(', ')}｜${t('metaFramework')}：${metadata.framework}｜${t('metaDb')}：${metadata.databaseType}</p>`}
        </section>

        <section className="panel right-panel slide-up">
          <h2>${t('specEditor')}</h2>
          <textarea className="spec-input" value=${openApiSpec} onChange=${(event) => setOpenApiSpec(event.target.value)} />

          <h2>${t('preview')}</h2>
          <div className="tabs">
            ${fileList.map((path) => html`
              <button
                key=${path}
                type="button"
                className=${`tab ${activeFile === path ? 'active' : ''}`}
                onClick=${() => setActiveFile(path)}
                title=${path}
              >
                ${path}
              </button>
            `)}
          </div>

          <div className="language-label">${t('languageLabel')}：${activeFile ? detectLanguage(activeFile) : '-'}</div>
          <textarea
            className="code-input"
            value=${activeFile ? files[activeFile] || '' : ''}
            onChange=${(event) => updateActiveFileCode(event.target.value)}
            placeholder=${t('placeholderSpec')}
          />
        </section>
      </main>
      <footer className="app-footer">
        <a href="https://github.com/Lian0123/mini-server-db-generator" target="_blank" rel="noreferrer">${t('githubRepo')}</a>
      </footer>
    </div>
  `
}

ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`)
