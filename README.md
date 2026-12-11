# 中俄双语物流网站 / Двуязычный сайт логистики

静态站点，无构建步骤、无后端依赖：中俄双语、运单追踪演示、报价表单、响应式布局。直接打开 `index.html` 或起一个静态服务即可预览。

## 快速预览

```powershell
# 方式一：内置极简服务器（推荐，端口可改）
node serve.mjs 5188
# 打开 http://127.0.0.1:5188/

# 方式二：直接双击 index.html（脚本为普通 script，file:// 也能运行）
```

> 本机没有系统级 Node，DSH 自带运行时在
> `D:\应用安装\DeepSeek\安装\resources\runtime\primary-runtime\dependencies\node\bin\node.exe`。

## 目录结构

```
site/
├── index.html                 全部页面结构（单页 + 锚点导航）
├── serve.mjs                  本地静态服务器
├── assets/
│   ├── css/styles.css         设计变量、栅格、组件、响应式与动效
│   ├── js/i18n.js             中/俄词条词典（唯一文案来源）
│   ├── js/app.js              语言切换、追踪、表单校验、移动导航
│   └── img/favicon.svg
├── tools/check-i18n.mjs       词条完整性检查
└── shots/                     验收截图（桌面/移动、中/俄）
```

## 双语机制

1. HTML 上标注键名：`<h2 data-i18n="services.title">`；属性文案用
   `data-i18n-attr="placeholder:track.placeholder"`（多个用逗号分隔）。
2. 文案集中在 `assets/js/i18n.js` 的 `zh` / `ru` 两个对象里，键名一一对应。
3. `app.js` 启动时按「localStorage → 浏览器语言」决定初始语言，切换后写入
   `localStorage["luqiao.lang"]`，刷新保持。
4. `document.documentElement.lang` 与 `<title>`、`meta description` 同步切换，
   便于搜索引擎与读屏器识别。
5. 动态文案（追踪状态 `st.*`、线路名 `routes.r*`、校验提示）同样走词典，
   切换语言时即时重渲染。

改文案只需编辑 `i18n.js`；改结构时记得两边键名保持一致，然后跑检查：

```powershell
node tools/check-i18n.mjs
```

期望输出：`✓ 词条完整，双语键集合一致`。

## 需要替换的占位内容

| 位置 | 说明 |
|---|---|
| `brand.name` / `brand.sub` | 公司名与英文名 |
| `contact.*` | 深圳与莫斯科地址、电话、邮箱、工作时间 |
| `routes.*` | 线路、口岸、时效、班次 |
| `stat*` | 首页四个数字 |
| `index.html` 中 `tel:` / `mailto:` | 与词典同步修改 |

## 演示数据说明（未接后端）

- **运单追踪**：任意 6 位以上单号都可生成一条时间轴；节点日期按单号哈希推算，
  仅用于展示交互，不校验真实运单。
- **报价表单**：前端校验必填项后展示成功提示，**不会发送任何请求**；接后端时把
  `initQuote()` 里的成功分支换成 `fetch()` 即可。
- 页脚已注明「演示站点」，上线前请替换为真实主体信息与备案/隐私条款。

## 部署

站点是纯静态文件，把 `site/` 目录内容上传即可：

- Nginx / Apache：指向该目录，`index.html` 为默认页
- Vercel / Netlify / Cloudflare Pages：根目录填 `site`
- 对象存储（OSS/COS/S3）：开启静态网站托管

若要按语言分路径（利于 SEO），可复制为 `/zh/`、`/ru/` 两套入口并各写死初始语言，
或用 `?lang=ru` 参数在 `detectLang()` 中优先读取。

## 验收方式

- 桌面 1440×900 与移动 390×844 均无横向溢出（`document.scrollWidth === innerWidth`）
- 控制台 0 报错，所有资源本地加载
- 语言切换、追踪、报价校验、FAQ 展开均已实测
- 截图见 `shots/`

## 与 DSH 插件的关系

- `chrome-devtools-mcp`（`@local/web-browser-mcp`）用于真实浏览器验证：截图、
  读控制台、量取溢出宽度。
- `dsh-experimental-terminal-bundle` 用于常驻终端跑 `serve.mjs`；
  `dsh-experimental-plugin-market-bundle` 提供 Plugins → Discover 页。
