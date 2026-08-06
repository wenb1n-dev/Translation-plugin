# LLM Web Translator

一个基于 Chrome Manifest V3 的浏览器插件，通过 LLM API 翻译网页内容。支持整页翻译和选中文本翻译，兼容任何 OpenAI 兼容的 LLM 接口。

## 功能特性

- **整页翻译**：一键翻译当前网页的所有文本内容
- **划词翻译**：选中文本后右键翻译，在选中区域旁弹出翻译结果
- **多语言支持**：支持英语、中文、日语、韩语、法语、德语、西班牙语、俄语互译
- **自定义 LLM 配置**：支持任意 OpenAI 兼容的 API（API Key、API URL、Model 均可配置）
- **批量翻译优化**：整页翻译时按 20 条文本分批发送，减少 API 调用次数

## 技术栈

| 技术 | 说明 |
|------|------|
| TypeScript | 全量类型安全 |
| Vite 6 | 构建工具 |
| @crxjs/vite-plugin | Chrome 插件 Vite 集成插件 |
| Chrome Manifest V3 | 最新版浏览器扩展规范 |
| Vitest 3 | 单元测试 |

## 目录结构

```
tran_plugin/
├── src/
│   ├── manifest.json          # Chrome 插件清单文件 (Manifest V3)
│   ├── config.ts              # 配置管理（读取/保存到 chrome.storage）
│   ├── translator.ts          # LLM 翻译核心逻辑（单条 & 批量）
│   ├── types.ts               # 消息类型定义（popup ↔ background ↔ content）
│   ├── background/
│   │   └── index.ts           # Service Worker：右键菜单、消息调度、翻译执行
│   ├── content/
│   │   ├── index.ts           # Content Script：页面翻译、划词弹窗、消息监听
│   │   ├── dom-utils.ts       # DOM 工具：遍历文本节点、替换文本
│   │   └── popup-styles.ts    # 翻译弹窗的共享样式与 UI 组件
│   ├── popup/
│   │   ├── index.html         # 插件弹出页 UI
│   │   └── index.ts           # 弹出页逻辑：配置加载/保存、触发整页翻译
│   └── icons/
│       ├── icon.svg           # 源图标
│       ├── icon16.png         # 16x16 图标
│       ├── icon48.png         # 48x48 图标
│       └── icon128.png        # 128x128 图标
├── tests/                     # 测试目录
├── package.json
├── tsconfig.json
├── vite.config.ts
└── CLAUDE.md
```

## 编译与构建

### 环境要求

- Node.js >= 18
- npm / pnpm / yarn（任选其一）

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

开发模式下 Vite 会监听文件变化并实时重新构建到 `dist/` 目录。

### 生产构建

```bash
npm run build
```

构建产物输出到 `dist/` 目录，可直接作为未打包的 Chrome 扩展加载。

### 运行测试

```bash
npm test          # 单次运行
npm run test:watch # 监听模式
```

## 在 Chrome 中加载插件

1. 打开 Chrome，地址栏输入 `chrome://extensions/`
2. 右上角开启 **开发者模式**
3. 点击 **加载已解压的扩展程序**
4. 选择项目的 `dist/` 目录
5. 插件安装完成，工具栏会出现 LLM Translator 图标

> 构建后如果修改了代码，需在 `chrome://extensions/` 页面点击插件的刷新按钮重新加载。

## 使用指南

### 1. 配置 LLM API

点击工具栏中的插件图标，在弹出页的 **Settings** 区域填写：

| 字段 | 说明 | 默认值 |
|------|------|--------|
| API Key | LLM 服务的 API 密钥 | 空 |
| API URL | OpenAI 兼容的 Chat Completions 接口地址 | `https://api.openai.com/v1/chat/completions` |
| Model | 使用的模型名称 | `gpt-4o-mini` |
| Source Language | 源语言 | English |
| Target Language | 目标语言 | Chinese |

填写完成后点击 **Save Settings** 保存配置。

### 2. 整页翻译

- 点击工具栏中的插件图标
- 点击 **Translate This Page** 按钮
- 页面顶部会显示翻译进度条，翻译完成后页面文本将被替换为目标语言

### 3. 划词翻译

- 在网页中用鼠标选中要翻译的文本
- 右键点击，选择 **翻译选中文本**
- 选中区域下方会弹出翻译结果卡片，包含原文和译文
- 点击弹窗外区域或关闭按钮可关闭弹窗

### 支持的语言

英语 (en)、中文 (zh)、日语 (ja)、韩语 (ko)、法语 (fr)、德语 (de)、西班牙语 (es)、俄语 (ru)

## 架构说明

插件基于 Chrome Manifest V3，由三个核心部分协作：

```
Popup (弹出页)          Background (Service Worker)       Content Script
     │                          │                              │
     │── TRANSLATE_PAGE ──────→ │                              │
     │                          │── TRANSLATE_PAGE ──────────→ │
     │                          │    (携带 config)              │
     │                          │                          遍历 DOM 文本节点
     │                          │                          批量调用 LLM API
     │                          │                          替换页面文本
     │                          │                              │
     │                     右键菜单 translate-selection         │
     │                          │── TRANSLATING ─────────────→ │ (显示加载弹窗)
     │                          │    调用 LLM API              │
     │                          │── TRANSLATE_RESULT ────────→ │ (显示翻译结果)
```

- **Popup**：提供 UI 界面，负责配置管理和触发整页翻译
- **Background (Service Worker)**：管理右键菜单，接收消息并调用 LLM API，将结果转发给 Content Script。当 Content Script 未加载时，通过 `chrome.scripting.executeScript` 作为后备方案直接注入弹窗
- **Content Script**：在网页上下文中运行，负责 DOM 文本节点的遍历与替换，以及翻译弹窗的展示

## 许可证

私有项目，未发布。
