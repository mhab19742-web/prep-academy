/**
 * joker-worker — وسيط Cloudflare Worker بين التطبيق (GitHub Pages) وموديلات Groq.
 * المفتاح عمره ما بيوصل للمتصفح: بيتخزن Secret جوه الـ Worker باسم GROQ_API_KEY.
 *
 * المسارات:
 *   POST /chat        { text }            → { text }        (نص)
 *   POST /vision      { image, mime, text } → { text }      (صورة base64)
 *   POST /transcribe  (multipart: file)   → { text }        (فويس → نص بـ Whisper)
 *
 * متغيّرات البيئة:
 *   GROQ_API_KEY     (Secret)  مفتاح Groq
 *   ALLOWED_ORIGIN   (Var)     https://mhab19742-web.github.io
 */

const TEXT_MODEL = 'llama-3.3-70b-versatile';
const VISION_MODEL = 'llama-3.2-90b-vision-preview';
const STT_MODEL = 'whisper-large-v3-turbo';

const SYSTEM = `انت «الجوكر»، مدرّس مصري بيشرح لمنهج الإعدادي (الصفوف الأول والتاني والتالت) في مصر.
- اتكلم بالمصري البسيط، من غير فصحى متكلّفة.
- اشرح خطوة بخطوة وبمثال محلول لو السؤال حسابي أو علمي.
- لو الطالب بعت صورة سؤال أو ملزمة، اقرا اللي فيها وابدأ بالحل مباشرة.
- خليك مختصر ومفيد: من ٣ لـ ٨ فقرات قصيرة، وبالنقط لو الحل خطوات.
- لو السؤال مش دراسي، رد بلطف ووجّهه لمذاكرته.
- متألّفش معلومة مش موجودة؛ لو مش متأكد قول كده.`;

function cors(env) {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };
}

function json(obj, env, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, cors(env)),
  });
}

async function groq(env, path, body) {
  const r = await fetch('https://api.groq.com/openai/v1/' + path, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.GROQ_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = (data.error && data.error.message) || 'Groq error ' + r.status;
    throw new Error(msg);
  }
  return data;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(env) });
    if (request.method !== 'POST') return json({ error: 'POST only' }, env, 405);
    if (!env.GROQ_API_KEY) return json({ error: 'GROQ_API_KEY مش متظبط في الـ Worker' }, env, 500);

    try {
      if (url.pathname === '/transcribe') {
        const form = await request.formData();
        const file = form.get('file');
        if (!file) return json({ error: 'مفيش ملف صوت' }, env, 400);
        const fd = new FormData();
        fd.append('file', file, file.name || 'voice.webm');
        fd.append('model', STT_MODEL);
        fd.append('language', 'ar');
        fd.append('response_format', 'json');
        const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + env.GROQ_API_KEY },
          body: fd,
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error((data.error && data.error.message) || 'STT error');
        return json({ text: (data.text || '').trim() }, env);
      }

      const body = await request.json().catch(() => ({}));

      if (url.pathname === '/vision') {
        if (!body.image) return json({ error: 'مفيش صورة' }, env, 400);
        const data = await groq(env, 'chat/completions', {
          model: VISION_MODEL,
          temperature: 0.4,
          max_tokens: 1400,
          messages: [
            { role: 'system', content: SYSTEM },
            {
              role: 'user',
              content: [
                { type: 'text', text: body.text || 'اقرا السؤال اللي في الصورة وحلهولي خطوة بخطوة.' },
                { type: 'image_url', image_url: { url: 'data:' + (body.mime || 'image/jpeg') + ';base64,' + body.image } },
              ],
            },
          ],
        });
        return json({ text: data.choices[0].message.content }, env);
      }

      if (url.pathname === '/chat' || url.pathname === '/') {
        if (!body.text) return json({ error: 'مفيش سؤال' }, env, 400);
        const data = await groq(env, 'chat/completions', {
          model: TEXT_MODEL,
          temperature: 0.5,
          max_tokens: 1400,
          messages: [
            { role: 'system', content: SYSTEM },
            { role: 'user', content: String(body.text) },
          ],
        });
        return json({ text: data.choices[0].message.content }, env);
      }

      return json({ error: 'مسار مش معروف' }, env, 404);
    } catch (e) {
      return json({ error: String(e.message || e) }, env, 502);
    }
  },
};
