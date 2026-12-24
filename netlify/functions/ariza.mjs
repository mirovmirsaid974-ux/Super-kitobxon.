// Saytdagi arizani Supabase'dagi `arizalar` jadvaliga saqlaydi.
// Netlify muhit o'zgaruvchilari: SUPABASE_URL, SUPABASE_SECRET_KEY
export const config = {
  path: '/api/ariza',
  method: 'POST',
  // Spamdan himoya: bitta IP'dan daqiqasiga 5 tagacha ariza
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

const javob = (status, body) => Response.json(body, { status });
const matn = v => (typeof v === 'string' ? v.trim() : '');

function tekshir(b) {
  const a = {
    ism: matn(b?.ism),
    telefon: matn(b?.telefon),
    kim_uchun: b?.kim_uchun,
    dars_tili: b?.dars_tili,
    vaqt: b?.vaqt,
    izoh: matn(b?.izoh) || null,
    sayt_tili: b?.sayt_tili,
  };
  const togri =
    a.ism.length >= 1 && a.ism.length <= 100 &&
    /^\+998\d{9}$/.test(a.telefon) &&
    ['bola', 'katta'].includes(a.kim_uchun) &&
    ['uz', 'ru'].includes(a.dars_tili) &&
    ['3kun', 'dam'].includes(a.vaqt) &&
    (a.izoh === null || a.izoh.length <= 2000) &&
    ['uz', 'ru'].includes(a.sayt_tili);
  return togri ? a : null;
}

export default async req => {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) {
    console.error("SUPABASE_URL yoki SUPABASE_SECRET_KEY o'rnatilmagan");
    return javob(500, { xato: 'sozlama' });
  }

  let body;
  try { body = await req.json(); } catch { return javob(400, { xato: 'format' }); }
  const ariza = tekshir(body);
  if (!ariza) return javob(400, { xato: 'malumot' });

  const headers = { 'Content-Type': 'application/json', apikey: key, Prefer: 'return=minimal' };
  // Eski service_role kaliti (JWT) Authorization ham talab qiladi, yangi sb_secret_ esa yo'q
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;

  try {
    const r = await fetch(`${url}/rest/v1/arizalar`, {
      method: 'POST',
      headers,
      body: JSON.stringify(ariza),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      const { code, message } = await r.json().catch(() => ({}));
      console.error('Supabase xatosi:', r.status, code, message);
      return javob(502, { xato: 'saqlanmadi' });
    }
  } catch (e) {
    console.error("Supabase'ga ulanib bo'lmadi:", e.name);
    return javob(502, { xato: 'saqlanmadi' });
  }
  return javob(201, { ok: true });
};
