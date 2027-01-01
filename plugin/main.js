const DEFAULT_MIMO_ENDPOINT = 'https://api.xiaomimimo.com/v1/chat/completions';
const DEFAULT_LOCAL_ENDPOINT = 'http://127.0.0.1:18765/v1/chat/completions';

function isLocalHostUrl(url) {
  const m = String(url || '').match(/^https?:\/\/([^\/:?#]+)/i);
  const host = m ? m[1].toLowerCase() : '';
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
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

    let res;
    try {
        res = await fetch(endpoint, {
            method: 'POST',
            headers: headers,
            body: Body.json(payload),
            responseType: 1
        });
    } catch (e) {
        const hint = isLocal
            ? '（请确认本地兼容 TTS 服务如 Koe TTS Panel 已启动）'
            : '';
        throw new Error('网络请求失败' + hint + '：' + (e && e.message ? e.message : String(e)));
    }

    if (!res.ok) {
        throw `Http Request Error\nHttp Status: ${res.status}\n${JSON.stringify(res.data)}`;
    }

    const data = res.data;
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
