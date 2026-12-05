function normalizeEndpoint(raw, defaultEndpoint) {
  let endpoint = String(raw || '').trim();
  if (!endpoint) return defaultEndpoint;
  const m = endpoint.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/(.*)$/);
  if (!m) return 'https://' + endpoint;
  const scheme = m[1].toLowerCase();
  const rest = m[2];
  if (scheme === 'https') return 'https://' + rest;
  if (scheme === 'http') {
    const host = rest.split(/[\/:?#]/)[0].toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') return 'http://' + rest;
    return 'https://' + rest;
  }
  return 'https://' + rest;
}

async function tts(text, lang, options = {}) {
    const { config, utils } = options;
    const { http } = utils;
    const { fetch, Body } = http;

    let { apiKey, voice, style, endpoint } = config;
    const key = (apiKey || '').trim();
    if (!key) throw new Error('请先填写小米 MiMo API Key');
    if (!text || !String(text).trim()) throw new Error('没有可朗读的文本');
    const styleText = String(style || '').trim();
    endpoint = normalizeEndpoint(endpoint, 'https://api.xiaomimimo.com/v1/chat/completions');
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

    let res;
    try {
        res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'api-key': key
            },
            body: Body.json(payload),
            responseType: 1
        });
    } catch (e) {
        throw new Error('网络请求失败：' + (e && e.message ? e.message : String(e)));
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
