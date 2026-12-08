import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applySnapshotAppearance,
  commitTheme,
  flushPendingTheme,
  readCachedAppearance,
  syncAccountAppearance,
  type AppearancePrefs,
  type ThemeChoice,
} from '@/registry/naf/lib/appearance';

/* ═══ المظهر من الحساب في المركز ═══
 *
 * العقد في docs/naf-appearance.md من السجلّ. والمنصة تطبّق ولا تقرّر:
 *
 * - لقطةُ المظهر في الرمز (`/api/me`) قيمةٌ وقت الدخول لا مصدر: تُطبَّق لمتصفّحٍ
 *   لا نسخة فيه فقط (`applySnapshotAppearance`). وإلا أعادت اختياراً قديماً عند
 *   كل مرّةٍ يصل فيها `/api/me` من جديد.
 * - الحساب يُقرأ عند التركيب وعند العودة إلى الصفحة، ويمرّ على
 *   `syncAccountAppearance`: ردٌّ ناقص يُهمل، واختيارٌ لم يقرّه الحساب بعد يبقى.
 * - تغيير الوضع من قائمة الحساب: `commitTheme` يطبّقه فوراً ويعلّقه ثم يكتبه.
 *   و`fetch` لا يرفض عند ردّ 502، فنجاح الكتابة يُفحص بـ`response.ok`.
 *
 * والزجاج والخلفية وحركتها يكتبها المركز وحده؛ هنا تُطبَّق كما جاءت.
 */

/** يكتب الوضع إلى الحساب عبر الخادم؛ true فقط إن أقرّ المركز. */
const writeTheme = async (theme: ThemeChoice): Promise<boolean> => {
  try {
    const response = await fetch('/api/appearance', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ theme }),
    });
    return response.ok;
  } catch {
    return false;
  }
};

export function useAppearance(snapshot: unknown) {
  const [prefs, setPrefs] = useState<AppearancePrefs>(() => readCachedAppearance());
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  useEffect(() => {
    const applied = applySnapshotAppearance(snapshot);
    if (applied) setPrefs(applied);
  }, [snapshot]);

  useEffect(() => {
    let cancelled = false;
    const read = async () => {
      try {
        const response = await fetch('/api/appearance', { credentials: 'same-origin', cache: 'no-store' });
        const body = response.ok ? await response.json() : null;
        const next = body?.ok ? syncAccountAppearance(body.appearance, writeTheme) : null;
        if (next) {
          if (!cancelled) setPrefs(next);
        } else {
          void flushPendingTheme(writeTheme);
        }
      } catch {
        /* المركز لا يجيب — يبقى ما طُبّق، ويُعاد إرسال المعلّق. */
        void flushPendingTheme(writeTheme);
      }
    };
    read();
    const onVisible = () => {
      if (document.visibilityState === 'visible') read();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const setTheme = useCallback((theme: ThemeChoice) => {
    setPrefs(commitTheme(prefsRef.current, theme, writeTheme));
  }, []);

  return { theme: prefs.theme, setTheme };
}
