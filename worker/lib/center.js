// ما تطلبه المنصة من المركز خادماً لخادم: قائمة المنصات للشريط، ووضع المظهر
// في حساب القارئ. العقدان في docs/naf-rail.md وdocs/naf-appearance.md من
// السجلّ naf-ui، وهذا الملف تطبيقهما لا تفسيرهما.
//
// - المتصفّح يطلب خادم المنصة، وخادم المنصة يطلب المركز. المنصات على أصولٍ
//   مختلفة، وسفاري يحجب الكوكيز بين المواقع، وسرّ المنصة لا يبلغ المتصفّح.
// - التوثيق `Basic base64(platformId:secret)` في الترويسة، لا في الرابط ولا
//   في الجسم — السرّ نفسه الذي تستعمله `naf-auth` مع المركز، لا سرٌّ ثانٍ.
// - فشلُ المركز لا يُسقط الهيكل: الشريط يُرسم بأوّله وآخره، والمظهر يبقى على
//   ما طُبّق. لا تحفظ المنصة نسخةً تعوّض بها.

const CENTER_TIMEOUT_MS = 5000;
const THEMES = new Set(['system', 'light', 'dark']);

function authHeader(env, config) {
  const secret = env[config.secretBinding];
  if (!secret) return null;
  return `Basic ${btoa(`${config.platformId}:${secret}`)}`;
}

async function callCenter(env, config, path, init = {}) {
  const auth = authHeader(env, config);
  if (!auth) return { ok: false, status: 500, body: { ok: false, error: 'missing_secret' } };
  try {
    const response = await fetch(`${config.issuer}${path}`, {
      ...init,
      headers: { ...(init.headers ?? {}), authorization: auth, accept: 'application/json' },
      signal: AbortSignal.timeout(CENTER_TIMEOUT_MS),
    });
    const body = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, body };
  } catch {
    return { ok: false, status: 502, body: { ok: false, error: 'center_unreachable' } };
  }
}

/** `GET /api/rail` — المنصات التي يدخلها القارئ، بشكل `RailPlatform`. */
export async function readRail(env, config, user) {
  const result = await callCenter(env, config, `/api/rail?sub=${encodeURIComponent(user.id)}`);
  const platforms = Array.isArray(result.body?.platforms) ? result.body.platforms : [];
  /* الفشل ليس خطأً في الواجهة: الشريط يُرسم بلا منصات، والردّ ينجح. */
  return Response.json({ ok: true, platforms: result.ok ? platforms : [], currentId: config.platformId });
}

/** `GET /api/appearance` — سجلّ المظهر كما في الحساب، يمرّ في المتصفّح عبر `parseAppearance`. */
export async function readAppearance(env, config, user) {
  const result = await callCenter(env, config, `/api/appearance?sub=${encodeURIComponent(user.id)}`);
  if (!result.ok) return Response.json({ ok: false, error: 'center_unavailable' }, { status: 502 });
  return Response.json({ ok: true, appearance: result.body?.appearance ?? result.body });
}

/** `PUT /api/appearance` — الوضع وحده؛ المركز يرفض من منصةٍ أي حقل غيره. */
export async function writeTheme(request, env, config, user) {
  const body = await request.json().catch(() => null);
  const theme = body?.theme;
  if (!THEMES.has(theme)) {
    return Response.json({ ok: false, error: 'invalid_body' }, { status: 400 });
  }
  const result = await callCenter(env, config, '/api/appearance', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sub: user.id, theme }),
  });
  if (!result.ok) return Response.json({ ok: false, error: 'center_unavailable' }, { status: 502 });
  return Response.json({ ok: true });
}
