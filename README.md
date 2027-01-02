# Pot × MiMo TTS

<p align="center">
  <img src="assets/banner.svg" alt="Pot 插件：把小米 MiMo TTS 接进 Pot 的语音合成" width="100%">
</p>

<p align="center">
  <a href="README.md"><img alt="用中文阅读" src="https://img.shields.io/badge/%E4%B8%AD%E6%96%87-30363d?style=for-the-badge&amp;logo=googletranslate&amp;logoColor=white"></a>
  <a href="README.en.md"><img alt="Read in English" src="https://img.shields.io/badge/ENGLISH-2f81f7?style=for-the-badge&amp;logo=googletranslate&amp;logoColor=white"></a>
</p>

<sub>English: [README.en.md](README.en.md) — 用上方按钮或此链接切换。</sub>

<p align="center">
  <img alt="license MIT" src="https://img.shields.io/badge/license-MIT-3fb950?style=flat-square">
  <img alt="zero dependencies" src="https://img.shields.io/badge/dependencies-0-2f81f7?style=flat-square">
  <img alt="platform Windows" src="https://img.shields.io/badge/platform-Windows-8b949e?style=flat-square">
  <img alt="version 0.1.5" src="https://img.shields.io/badge/version-0.1.5-d29922?style=flat-square">
  <img alt="tested on Pot" src="https://img.shields.io/badge/tested-Pot-2f81f7?style=flat-square">
</p>

**一个 Pot TTS 插件，把小米 MiMo TTS 接进 Windows 版 Pot：填上 API Key，翻译完直接朗读。**

不需要 Docker，不需要常驻本地代理，不需要把 API Key 交给任何中间层——插件直连小米官方 `api.xiaomimimo.com`，音频 base64 解成字节数组交给 Pot 播放。

> ⚠️ **API Key 是你自己的。** 插件只在本地 Pot 进程里读 `config.apiKey`，然后发请求到小米官方域名。源码里没有写死任何 Key，也不会把 Key 发到第三方。请从官方控制台申请，并在 Pot 插件设置里填写。

📄 **全量中英双语。** `README.md`（中文）和 `README.en.md`（英文）逐节对译，顶部互相链接。

---

## 📦 它是什么

| 项目 | 说明 |
|---|---|
| 插件类型 | Pot 语音合成（TTS）插件 |
| 接入方式 | 直连小米 MiMo TTS 官方 API |
| 兼容 | Windows 版 Pot（已在 3.x 实测装好并出声） |
| 运行时依赖 | 无，仅用 Pot 注入的 `utils.http` / `utils.CryptoJS` |
| 许可证 | MIT |

仓库里 `plugin/` 是插件源码（`info.json` + `main.js` + `mimo.svg`），`releases/` 是打包好的 `.potext`，下载即可安装。

| 姊妹项目 | 宿主 | 链接 |
|---|---|---|
| bob-mimo-tts | Bob（macOS） | <https://github.com/strange2000/bob-mimo-tts> |
| pot-mimo-tts | Pot（Windows） | 本仓库 |
| koe-tts-panel | 本地纯离线多语种 TTS 服务端（中/英/日，免 Key） | <https://github.com/strange2000/koe-tts-panel> |

---

## 📖 怎么用

### 1. 拿到 API Key

到小米 MiMo 开放平台控制台申请 Key：

- 控制台：<https://platform.xiaomimimo.com>
- 官方语音合成文档：<https://mimo.mi.com/docs/zh-CN/quick-start/usage-guide/audio/speech-synthesis-v2.5>

### 2. 安装插件

二选一：

- **安装打包版（推荐）**：从 [Releases](../../releases) 下载最新的 `plugin.com.xiaomi.mimo_tts.potext`；
- **源码打包**：参见下方 [🔨 开发](#-开发)，把 `plugin/` 里的三个文件打成 zip 再改后缀。

Pot → 偏好设置 → 服务设置 → 添加外部插件 → 安装外部插件，选这个 `.potext`。装好后「语音合成」标签下会出现 **MiMo TTS [插件]**。

### 3. 配置

在 Pot → 偏好设置 → 服务设置 → MiMo TTS 里填：

| 选项 | 填什么 |
|---|---|
| 服务源 | 默认 **小米 MiMo 官方云端**；可一键切为 **本地离线兼容服务（如 [Koe TTS Panel](https://github.com/strange2000/koe-tts-panel)，免 Key、自动透传 `X-Koe-Lang` 语种给本地多语种引擎）** 或 **自定义接口地址**，切换时不清空你的 MiMo API Key |
| API Key (MIMO_API_KEY) | 第 1 步申请到的 `sk-...` Key（本地模式可留空或保留原 Key） |
| 音色 | 默认 `mimo_default`；可选 冰糖 / 茉莉 / 苏打 / 白桦 / Mia / Chloe / Milo / Dean |
| 发音风格（可选） | 如 `开心`、`温柔`、`东北话`；留空则让模型自动判断语气 |
| 本地 / 自定义 API 地址 | 本地模式留空默认 `http://localhost:18765`（自动补全 `/v1/chat/completions`）；官方模式默认 `https://api.xiaomimimo.com/v1/chat/completions` |

### 4. 朗读

Pot 里正常触发翻译语音合成即可。插件把待合成文本放进 assistant 消息，风格指令放进 user 消息，POST 到 MiMo TTS API，取回 `choices[0].message.audio.data` 的 base64 解码后交给 Pot 播放。

---

## 🗺️ 生态地图

```
你的 Windows
└── Pot 3.x
    └── MiMo TTS 插件 (plugin/)
        ├── info.json   选项定义：API Key / 音色 / 风格 / API 地址
        ├── main.js     tts() POST 小米，解 base64 返回音频字节
        └── mimo.svg    图标
                  │
                  ▼
      https://api.xiaomimimo.com/v1/chat/completions
                  │
                  ▼
           小米 MiMo TTS 服务
```

`main.js` 没有第三方库、没有 `fetch` 之外的网络调用、没有本地文件读写；一切走 Pot 注入的 `utils.http.fetch` / `Body.json`。

---

## 🎛️ 选项速查

| 选项 | key | 默认值 | 可选值 |
|---|---|---|---|
| API Key | `apiKey` | 空 | 你的 MiMo Key |
| 音色 | `voice` | `mimo_default` | `mimo_default` / 冰糖 / 茉莉 / 苏打 / 白桦 / Mia / Chloe / Milo / Dean |
| 发音风格 | `style` | 空 | 任意自然语言，或写进文本 `(开心)文本` |
| API 地址 | `endpoint` | `https://api.xiaomimimo.com/v1/chat/completions` | 自定义兼容端点 |

---

## 🧭 排障

- 网络超时由 Pot 运行时决定，插件不单独设置超时；网络层失败会给出中文提示并附原始错误信息。

### 🩺 症状：Pot 的「语音合成」里看不到 MiMo TTS

- 🔍 **判据**：`.potext` 装包时 zip 里多套了一层文件夹，或缺少 `info.json`。
- 🛠️ **最小修法**：用 `releases/` 里的现成包，或按 [🔨 开发](#-开发) 重新打包，确保 `main.js` / `info.json` / `mimo.svg` 在 zip 根目录。
- 📄 **案例**： zip 顶层是 `plugin/` 文件夹时 Pot 不识别，必须三个文件直接躺在根。

### 🩺 症状：报「请先填写小米 MiMo API Key」

- 🔍 **判据**：`config.apiKey` 为空或前后带空格。
- 🛠️ **最小修法**：到 Pot 插件设置里把 Key 粘进去，去掉首尾空格。
- 📄 **案例**：Key 形如 `sk-...`，从 <https://platform.xiaomimimo.com> 控制台申请。

### 🩺 症状：报 `Http Request Error`（401 / 403）

- 🔍 **判据**：Key 无效、过期，或当前控制台集群与 TTS 模型不匹配。
- 🛠️ **最小修法**：去控制台确认 Key 状态；模型 ID 默认是 `mimo-v2.5-tts`，若控制台提示换模型，改 `main.js` 里的 `model` 字段后重新打包。
- 📄 **案例**：小米曾公告部分 V2.5 **文本**模型下线（`mimo-v2.5-pro` → `mimo-v2.6-pro`），TTS 模型 `mimo-v2.5-tts` 不受影响。

### 🩺 症状：报 `Http Request Error`（404）

- 🔍 **判据**：API 地址被改坏，或末尾多了 `/audio/speech` 之类路径。
- 🛠️ **最小修法**：把「API 地址」恢复成 `https://api.xiaomimimo.com/v1/chat/completions`。
- 📄 **案例**：Pot 官方 OpenAI TTS 插件会强制拼 `/v1/audio/speech`，MiMo 不是这个接口——这正是本插件存在的原因（直连 chat/completions）。

### 🩺 症状：本地模式报 `Http Request Error`（502），开了 Clash / FlClash 等代理时出现

- 🔍 **判据**：Pot 底层 HTTP 客户端读到了系统代理，却不认 Windows「跳过代理」列表里的 `127.*`，把发往本机的请求交给了代理，代理转发失败返回 502。
- 🛠️ **最小修法**：把 [Koe TTS Panel](https://github.com/strange2000/koe-tts-panel) 升级到 **v0.1.15+**。本插件 v0.1.4 起会优先走 WebView 原生直连（浏览器内核对 `127.0.0.1` / `localhost` 永不走代理），**代理开或关、规则和节点怎么切都不用改任何设置**；旧版服务会自动回退到原通道。
- 📄 **案例**：直连 `127.0.0.1:18765` 正常返回音频，经 `127.0.0.1:7890`（FlClash）转发则返回空内容的 `502 Bad Gateway`。

### 🩺 症状：报「MiMo TTS 返回里没有音频数据」

- 🔍 **判据**：API 返回结构变化，或误用了流式模式。
- 🛠️ **最小修法**：确认 `main.js` 里 `stream: false`；看报错 body 里的 JSON，对照官方文档检查 `choices[0].message.audio.data`。
- 📄 **案例**：非流式返回路径是 `choices[0].message.audio.data`，流式是 `choices[0].delta.audio.data`，本插件不用流式。

---

## ✅ 自查

- [x] Pot 3.x 实测装好并在「语音合成」显示 MiMo TTS [插件]
- [x] 填 Key、选音色后实测朗读出声
- [x] 零第三方依赖，仅用 Pot 注入的 API
- [x] API Key 只在 Pot 进程内读取，不明文写进源码
- [x] 打包 zip 根目录就是三个文件，无嵌套文件夹
- [x] 出错时给出可操作的中文提示

---

## 🤝 收录

- 官方语音合成文档：<https://mimo.mi.com/docs/zh-CN/quick-start/usage-guide/audio/speech-synthesis-v2.5>
- 小米 MiMo 开放平台：<https://platform.xiaomimimo.com>
- Pot 插件系统：<https://pot-app.com/docs/plugin.html>
- TTS 插件模板：<https://github.com/pot-app/pot-app-tts-plugin-template>
- 姊妹仓库 bob-mimo-tts：<https://github.com/strange2000/bob-mimo-tts>

欢迎 Issue 和 PR。提 Issue 时请附上 **Pot 版本、音色、错误文本**（不要贴 API Key）。

---

## 🔨 开发

改完 `plugin/` 下的文件后重新打包：

```bash
./build.sh
```

产物在 `releases/plugin.com.xiaomi.mimo_tts.potext`。`.potext` 本质就是 zip；注意是进到 `plugin/` 目录里选三个文件压缩，不要压缩 `plugin/` 文件夹本身。

---

## 📄 许可证

MIT — 见 [LICENSE](LICENSE)。
