# Pot × MiMo TTS

<p align="center">
  <img src="assets/banner.svg" alt="A Pot plugin that brings Xiaomi MiMo TTS into Pot's speech synthesis" width="100%">
</p>

<p align="center">
  <a href="README.md"><img alt="用中文阅读" src="https://img.shields.io/badge/%E4%B8%AD%E6%96%87-30363d?style=for-the-badge&amp;logo=googletranslate&amp;logoColor=white"></a>
  <a href="README.en.md"><img alt="Read in English" src="https://img.shields.io/badge/ENGLISH-2f81f7?style=for-the-badge&amp;logo=googletranslate&amp;logoColor=white"></a>
</p>

<sub>中文版 (Chinese): [README.md](README.md) — use the button above, or this link.</sub>

<p align="center">
  <img alt="license MIT" src="https://img.shields.io/badge/license-MIT-3fb950?style=flat-square">
  <img alt="zero dependencies" src="https://img.shields.io/badge/dependencies-0-2f81f7?style=flat-square">
  <img alt="platform Windows" src="https://img.shields.io/badge/platform-Windows-8b949e?style=flat-square">
  <img alt="version 0.1.5" src="https://img.shields.io/badge/version-0.1.5-d29922?style=flat-square">
  <img alt="tested on Pot" src="https://img.shields.io/badge/tested-Pot-2f81f7?style=flat-square">
</p>

**A Pot TTS plugin that brings Xiaomi MiMo TTS into Pot on Windows: put in your API Key, then read translations aloud.**

No Docker, no always-on local proxy, no middleman for your API Key — the plugin calls Xiaomi's official `api.xiaomimimo.com` directly and hands the decoded audio bytes to Pot for playback.

> ⚠️ **The API Key is yours.** This plugin only reads `config.apiKey` inside your local Pot process and sends the request to Xiaomi's official domain. No key is hard-coded in the source, and nothing is sent to a third party. Get a key from the official console and enter it in Pot's plugin settings.

📄 **Fully bilingual.** Every document exists twice — `README.md` (中文) and `README.en.md` (English) — with switchers at the top of both and section-by-section translation.

---

## 📦 What it is

| Item | Detail |
|---|---|
| Plugin type | Pot speech synthesis (TTS) plugin |
| Integration | Direct connection to the Xiaomi MiMo TTS official API |
| Compatibility | Pot on Windows (tested and confirmed audible on 3.x) |
| Runtime dependencies | None. Only Pot's injected `utils.http` / `utils.CryptoJS` |
| License | MIT |

The `plugin/` directory holds the plugin source (`info.json` + `main.js` + `mimo.svg`); `releases/` holds the packaged `.potext`, ready to install.

| Sibling | Host | Link |
|---|---|---|
| bob-mimo-tts | Bob (macOS) | <https://github.com/strange2000/bob-mimo-tts> |
| pot-mimo-tts | Pot (Windows) | this repository |
| koe-tts-panel | Local offline multilingual TTS server (ZH/EN/JA, no key) | <https://github.com/strange2000/koe-tts-panel> |

---

## 📖 How to use

### 1. Get an API Key

Apply for a key in the Xiaomi MiMo open-platform console:

- Console: <https://platform.xiaomimimo.com>
- Official speech synthesis docs: <https://mimo.mi.com/docs/zh-CN/quick-start/usage-guide/audio/speech-synthesis-v2.5>

### 2. Install the plugin

Pick one:

- **Packaged build (recommended)**: download the latest `plugin.com.xiaomi.mimo_tts.potext` from [Releases](../../releases);
- **Build from source**: see [🔨 Development](#-development) below — zip the three files inside `plugin/` and rename the extension.

Pot → Preferences → Service Settings → Add External Plugin → Install External Plugin, then pick the `.potext`. Once installed, **MiMo TTS [Plugin]** appears under the Speech Synthesis tab.

### 3. Configure it

In Pot → Preferences → Service Settings → MiMo TTS, fill in:

| Option | What to enter |
|---|---|
| Provider (`provider`) | Default **Xiaomi MiMo Cloud**; switch in one click to **Local Compatible Server** (e.g. [Koe TTS Panel](https://github.com/strange2000/koe-tts-panel), no key needed, auto-forwards `X-Koe-Lang` for multilingual routing) or **Custom Endpoint** while keeping your saved MiMo API Key intact |
| API Key (MIMO_API_KEY) | The `sk-...` key from step 1 (optional in local mode) |
| Voice | Default `mimo_default`; also 冰糖 / 茉莉 / 苏打 / 白桦 / Mia / Chloe / Milo / Dean |
| Style instruction (optional) | E.g. `happy`, `gentle`, a dialect name; leave blank to let the model infer the tone |
| Local / Custom API endpoint | Defaults to `http://localhost:18765` in local mode (auto-appends `/v1/chat/completions`) |

### 4. Speak

Trigger speech synthesis in Pot as usual. The plugin puts the text in an assistant message, the style instruction in a user message, POSTs to the MiMo TTS API, decodes the base64 at `choices[0].message.audio.data`, and hands the bytes to Pot for playback.

---

## 🗺️ Ecosystem map

```
Your Windows
└── Pot 3.x
    └── MiMo TTS plugin (plugin/)
        ├── info.json   option definitions: API Key / voice / style / endpoint
        ├── main.js     tts() POSTs Xiaomi, decodes base64 to audio bytes
        └── mimo.svg    icon
                  │
                  ▼
      https://api.xiaomimimo.com/v1/chat/completions
                  │
                  ▼
           Xiaomi MiMo TTS service
```

`main.js` has no third-party libraries, no network calls beyond `fetch`, and no local file reads/writes; everything goes through Pot's injected `utils.http.fetch` / `Body.json`.

---

## 🎛️ Options at a glance

| Option | key | Default | Values |
|---|---|---|---|
| API Key | `apiKey` | empty | your MiMo key |
| Voice | `voice` | `mimo_default` | `mimo_default` / 冰糖 / 茉莉 / 苏打 / 白桦 / Mia / Chloe / Milo / Dean |
| Style | `style` | empty | any natural-language instruction, or `(happy)text` in the text |
| API endpoint | `endpoint` | `https://api.xiaomimimo.com/v1/chat/completions` | custom compatible endpoint |

---

## 🧭 Troubleshooting

- Network timeouts are governed by the Pot runtime; the plugin does not set its own timeout. Network-level failures surface a friendly message with the original error.

### 🩺 Symptom: MiMo TTS does not appear under Pot's Speech Synthesis tab

- 🔍 **Check**: the `.potext` zip has an extra folder level, or `info.json` is missing.
- 🛠️ **Minimal fix**: use the ready-made package in `releases/`, or rebuild as in [🔨 Development](#-development) so `main.js` / `info.json` / `mimo.svg` sit at the zip root.
- 📄 **Case**: when the zip's top level is a `plugin/` folder, Pot does not recognize it — the three files must live directly at the root.

### 🩺 Symptom: "Please enter your MiMo API Key first"

- 🔍 **Check**: `config.apiKey` is empty or has leading/trailing spaces.
- 🛠️ **Minimal fix**: paste the key into Pot's plugin settings and trim the spaces.
- 📄 **Case**: the key looks like `sk-...`; apply for one at <https://platform.xiaomimimo.com>.

### 🩺 Symptom: `Http Request Error` (401 / 403)

- 🔍 **Check**: the key is invalid/expired, or the current console cluster does not match the TTS model.
- 🛠️ **Minimal fix**: verify the key status in the console. The model ID defaults to `mimo-v2.5-tts`; if the console tells you to switch, edit `model` in `main.js` and rebuild.
- 📄 **Case**: Xiaomi previously announced the retirement of some V2.5 **text** models (`mimo-v2.5-pro` → `mimo-v2.6-pro`); the TTS model `mimo-v2.5-tts` is unaffected.

### 🩺 Symptom: `Http Request Error` (404)

- 🔍 **Check**: the endpoint was altered, or has a path like `/audio/speech` appended.
- 🛠️ **Minimal fix**: restore the endpoint to `https://api.xiaomimimo.com/v1/chat/completions`.
- 📄 **Case**: Pot's official OpenAI TTS plugin force-appends `/v1/audio/speech`; MiMo uses a different interface — that is exactly why this direct-connect plugin exists.

### 🩺 Symptom: `Http Request Error` (502) in local mode while Clash / FlClash is on

- 🔍 **Check**: Pot's HTTP client picks up the system proxy but ignores wildcard bypass entries like `127.*`, so loopback requests are sent to the proxy, which fails with 502.
- 🛠️ **Minimal fix**: upgrade [Koe TTS Panel](https://github.com/strange2000/koe-tts-panel) to **v0.1.15+**. Since v0.1.4 this plugin first uses the WebView's native fetch (browser engines never proxy `127.0.0.1` / `localhost`), so it **works with the proxy on or off, whatever rules or nodes you use — no settings needed**; older servers fall back to the original channel automatically.
- 📄 **Case**: direct `127.0.0.1:18765` returns audio, while routing via `127.0.0.1:7890` (FlClash) returns an empty `502 Bad Gateway`.

### 🩺 Symptom: "MiMo TTS returned no audio data"

- 🔍 **Check**: the API response shape changed, or streaming was accidentally enabled.
- 🛠️ **Minimal fix**: confirm `stream: false` in `main.js`; inspect the JSON in the error body and compare with the official docs at `choices[0].message.audio.data`.
- 📄 **Case**: the non-streaming path is `choices[0].message.audio.data`; streaming uses `choices[0].delta.audio.data`, which this plugin does not use.

---

## ✅ Self-check

- [x] Tested on Pot 3.x: installs and shows MiMo TTS [Plugin] under Speech Synthesis
- [x] Tested end-to-end: key filled, voice selected, audio plays
- [x] Zero third-party dependencies; only Pot's injected APIs
- [x] API Key is read only inside Pot's process, never written in cleartext in the source
- [x] Package zip has exactly three files at the root, no nested folder
- [x] Actionable Chinese error messages

---

## 🤝 Links

- Official speech synthesis docs: <https://mimo.mi.com/docs/zh-CN/quick-start/usage-guide/audio/speech-synthesis-v2.5>
- Xiaomi MiMo open platform: <https://platform.xiaomimimo.com>
- Pot plugin system: <https://pot-app.com/docs/plugin.html>
- TTS plugin template: <https://github.com/pot-app/pot-app-tts-plugin-template>
- Sibling repo bob-mimo-tts: <https://github.com/strange2000/bob-mimo-tts>

Issues and PRs are welcome. When filing an Issue, include **your Pot version, voice, and the error text** (never your API Key).

---

## 🔨 Development

Rebuild after editing files under `plugin/`:

```bash
./build.sh
```

The output is `releases/plugin.com.xiaomi.mimo_tts.potext`. A `.potext` is just a zip; compress the three files from *inside* `plugin/`, not the `plugin/` folder itself.

---

## 📄 License

MIT — see [LICENSE](LICENSE).
