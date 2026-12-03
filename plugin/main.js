async function tts(text, lang, options = {}) {
    const { config, utils } = options;
    const { http } = utils;
    const { fetch, Body } = http;

    let { apiKey, voice, style, endpoint } = config;
    if (apiKey === undefined || apiKey.length === 0) {
        throw '请先填写小米 MiMo API Key（sk-...）';
    }
    if (endpoint === undefined || endpoint.length === 0) {
        endpoint = 'https://api.xiaomimimo.com/v1/chat/completions';
    }
    if (!endpoint.startsWith('http')) {
        endpoint = 'https://' + endpoint;
    }
    if (voice === undefined || voice.length === 0) {
        voice = 'mimo_default';
    }

    const messages = [];
    if (style !== undefined && style.length > 0) {
        messages.push({ role: 'user', content: style });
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

    const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'api-key': apiKey
        },
        body: Body.json(payload),
        responseType: 1
    });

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
