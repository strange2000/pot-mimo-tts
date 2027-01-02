const DEFAULT_MIMO_ENDPOINT = 'https://api.xiaomimimo.com/v1/chat/completions';
// 默认用 localhost 而非 127.0.0.1：Windows 代理软件常往系统 ProxyOverride 写 `localhost;127.*`，
// Pot 底层 Rust reqwest 能匹配精确的 `localhost`，但无法识别通配符 `127.*`，用 127.0.0.1 容易被代理拦截报 502。
const DEFAULT_LOCAL_ENDPOINT = 'http://localhost:18765/v1/chat/completions';

function isLocalHostUrl(url) {
  const m = String(url || '').match(/^https?:\/\/([^\/:?#]+)/i);
  const host = m ? m[1].toLowerCase() : '';
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

function swapLoopbackHost(url) {
  const str = String(url || '');
  if (/^http:\/\/127\.0\.0\.1(?=[:\/]|$)/i.test(str)) {
    return str.replace(/^http:\/\/127\.0\.0\.1/i, 'http://localhost');
  }
  if (/^http:\/\/localhost(?=[:\/]|$)/i.test(str)) {
    return str.replace(/^http:\/\/localhost/i, 'http://127.0.0.1');
  }
  return null;
}

function appendChatCompletionsPath(url) {
  const trimmed = String(url || '').replace(/\/+$/, '');
  if (/\/v1\/chat\/completions$/i.test(trimmed)) return trimmed;
  if (/\/v1$/i.test(trimmed)) return trimmed + '/chat/completions';
  const m = trimmed.match(/^(https?:\/\/[^\/]+)(\/.*)?$/i);
  if (m && (!m[2] || m[2] === '/')) {
    return m[1] + '/v1/chat/completions';
  }
  return trimmed;
}

function normalizeEndpoint(raw, defaultEndpoint) {
  let endpoint = String(raw || '').trim();
  if (!endpoint) return defaultEndpoint;
  const m = endpoint.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/(.*)$/);
  let resolved;
  if (!m) {
    const bareHost = endpoint.split(/[\/:?#]/)[0].toLowerCase();
    const scheme = (bareHost === 'localhost' || bareHost === '127.0.0.1') ? 'http' : 'https';
    resolved = scheme + '://' + endpoint;
  } else {
    const scheme = m[1].toLowerCase();
    const rest = m[2];
    if (scheme === 'https') {
      resolved = 'https://' + rest;
    } else if (scheme === 'http') {
      const host = rest.split(/[\/:?#]/)[0].toLowerCase();
      resolved = (host === 'localhost' || host === '127.0.0.1')
        ? 'http://' + rest
        : 'https://' + rest;
    } else {
      resolved = 'https://' + rest;
    }
  }
  return appendChatCompletionsPath(resolved);
}

async function tts(text, lang, options = {}) {
    const { config, utils } = options;
    const { http } = utils;
    const { fetch, Body } = http;

    let { provider, apiKey, voice, style, endpoint } = config;
    const mode = String(provider || '').trim().toLowerCase();
    const key = (apiKey || '').trim();
    if (!text || !String(text).trim()) throw new Error('没有可朗读的文本');
    const styleText = String(style || '').trim();

    const rawEndpoint = String(endpoint || '').trim();
    if (mode === 'local') {
        // 本地模式：若未填写或仍留着官方域名，自动走 Koe TTS Panel 默认本地地址
        const useRaw = rawEndpoint && !/api\.xiaomimimo\.com/i.test(rawEndpoint) ? rawEndpoint : '';
        endpoint = normalizeEndpoint(useRaw, DEFAULT_LOCAL_ENDPOINT);
    } else if (mode === 'mimo') {
        // 官方云端模式：始终直连官方，保留 endpoint 里的本地地址方便随时切回
        endpoint = DEFAULT_MIMO_ENDPOINT;
    } else if (mode === 'custom') {
        endpoint = normalizeEndpoint(rawEndpoint, DEFAULT_MIMO_ENDPOINT);
    } else {
        // 兼容旧配置（未显式选择服务源时保持原有行为）
        endpoint = normalizeEndpoint(rawEndpoint, DEFAULT_MIMO_ENDPOINT);
    }

    const isLocal = isLocalHostUrl(endpoint);
    if (!key && !isLocal) throw new Error('请先填写小米 MiMo API Key');

    if (voice === undefined || voice.length === 0) {
        voice = 'mimo_default';
    }

    const messages = [];
    if (styleText) {
        messages.push({ role: 'user', content: styleText });
    }
    messages.push({ role: 'assistant', content: text });

    const payload = {
        model: 'mimo-v2.5-tts',
        messages: messages,
        audio: {
            format: 'wav',
            voice: voice
        },
        stream: false
    };

    const headers = {
        'Content-Type': 'application/json'
    };
    if (key) {
        headers['api-key'] = key;
    }

    // 本地模式自动透传 Pot 检测/选中的语种，便于 Koe TTS Panel v0.3.5+ 精准路由多语种（法/西/葡/韩/日等）
    const rawLang = String(lang || '').trim();
    if (isLocal && rawLang && rawLang.toLowerCase() !== 'auto') {
        const koeLang = rawLang.toLowerCase() === 'jp' ? 'ja' : rawLang;
        headers['X-Koe-Lang'] = koeLang;
        payload.language = koeLang;
    }

    const reqInit = {
        method: 'POST',
        headers: headers,
        body: Body.json(payload),
        responseType: 1
    };

    const altEndpoint = isLocal ? swapLoopbackHost(endpoint) : null;

    // 本地服务优先走 WebView 原生 fetch：Chromium / WebKit 对 127.0.0.1 / localhost 永远直连、
    // 不经过任何系统代理，因此无论 Clash / FlClash 开关、规则或节点怎么变都能正常朗读。
    // 需要 Koe TTS Panel v0.1.15+（放行 Pot 的 tauri 来源）；旧版或其它服务不支持时自动回退到 Pot 的 HTTP 通道。
    if (isLocal) {
        const nativeAudio = await tryNativeLocalFetch(endpoint, headers, payload);
        if (nativeAudio) return nativeAudio;
    }

    let res;
    let lastErr = null;
    try {
        res = await fetch(endpoint, reqInit);
    } catch (e) {
        lastErr = e;
    }

    // 本地回环地址遇到 502/503/504（常见于 Windows 代理拦截 127.0.0.1）或连接失败时，自动切换 localhost ↔ 127.0.0.1 重试一次
    if (altEndpoint && (!res || (!res.ok && (res.status === 502 || res.status === 503 || res.status === 504)))) {
        try {
            const retryRes = await fetch(altEndpoint, reqInit);
            if (retryRes && (retryRes.ok || !res)) {
                res = retryRes;
                lastErr = null;
            }
        } catch (e2) {
            if (!res) lastErr = e2;
        }
    }

    if (!res) {
        const hint = isLocal
            ? '（请确认本地兼容 TTS 服务如 Koe TTS Panel 已启动）'
            : '';
        throw new Error('网络请求失败' + hint + '：' + (lastErr && lastErr.message ? lastErr.message : String(lastErr)));
    }

    if (!res.ok) {
        if (isLocal && res.status === 502) {
            throw '本地 TTS 返回 HTTP 502：系统代理（如 Clash / FlClash）拦截了本机地址。请把 Koe TTS Panel 升级到 v0.1.15 及以上（插件会自动改走不受代理影响的直连通道，无需改任何代理设置）；若使用其它本地服务，请在代理软件中让 127.0.0.1 / localhost 直连。';
        }
        throw `Http Request Error\nHttp Status: ${res.status}\n${JSON.stringify(res.data)}`;
    }

    return decodeAudioFromResponse(res.data, utils);
}

function getNativeFetch() {
    if (typeof window !== 'undefined' && typeof window.fetch === 'function') return window.fetch.bind(window);
    if (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function') return globalThis.fetch.bind(globalThis);
    return null;
}

async function tryNativeLocalFetch(endpoint, headers, payload) {
    const nativeFetch = getNativeFetch();
    if (!nativeFetch) return null;
    const targets = [endpoint];
    const alt = swapLoopbackHost(endpoint);
    if (alt) targets.push(alt);
    for (const url of targets) {
        try {
            const resp = await nativeFetch(url, {
                method: 'POST',
                mode: 'cors',
                referrerPolicy: 'origin',
                headers: headers,
                body: JSON.stringify(payload),
                cache: 'no-store'
            });
            if (!resp.ok) continue;
            const data = await resp.json();
            return decodeAudioFromResponse(data, null);
        } catch (e) {
            // CORS 未放行 / 服务未启动等：静默尝试下一个地址，最后回退到 Pot HTTP 通道
        }
    }
    return null;
}

function decodeAudioFromResponse(data, utils) {
    const b64 = data && data.choices && data.choices[0] && data.choices[0].message &&
        data.choices[0].message.audio && data.choices[0].message.audio.data;
    if (!b64) {
        throw 'MiMo TTS 返回里没有音频数据：' + JSON.stringify(data);
    }

    // Pot 的 tts 约定返回音频字节数组（播放侧 new Uint8Array(data) → AudioContext.decodeAudioData）
    // 优先用 Pot 注入的 CryptoJS 解 base64，兜底用 atob
    const CryptoJS = utils && utils.CryptoJS;
    if (CryptoJS && CryptoJS.enc && CryptoJS.enc.Base64) {
        const wa = CryptoJS.enc.Base64.parse(b64);
        const audio = new Uint8Array(wa.sigBytes);
        for (let i = 0; i < wa.sigBytes; i++) {
            audio[i] = (wa.words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
        }
        return audio;
    }
    if (typeof atob === 'function') {
        const bin = atob(b64);
        const audio = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
            audio[i] = bin.charCodeAt(i);
        }
        return audio;
    }
    throw '当前 Pot 插件运行环境无法解码 base64 音频';
}
