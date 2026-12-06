import { useCallback, useEffect, useState } from 'react';
import {
  applyAppearance,
  parseAppearance,
  readCachedAppearance,
  type AppearancePrefs,
  type ThemeChoice,
} from '@/registry/naf/lib/appearance';

/* ═══ المظهر من الحساب في المركز ═══
 *
 * العقد في docs/naf-appearance.md من السجلّ. والمنصة تطبّق ولا تقرّر:
 *
 * - عند الدخول: لقطةُ المظهر في الرمز (`/api/me`) تُطبَّق قبل أن تصل القراءة
 *   الحيّة. و`APPEARANCE_BOOT_SCRIPT` في `index.html` يطبّق آخر نسخةٍ في
 *   المتصفّح قبل ذلك كلّه، فلا وميض.
 * - عند العودة إلى الصفحة (`visibilitychange`): تُقرأ من الحساب ثانيةً، فقارئٌ
 *   غيّر الوضع في منصةٍ أخرى يجد هذه على اختياره.
 * - عند تغيير الوضع من قائمة الحساب: يُطبَّق فوراً ثم يُكتب. وإن فشلت الكتابة
 *   يبقى مطبّقاً في هذه الصفحة، والقراءة التالية تعيد ما في الحساب. لا نسخة
 *   خاصّة بالمنصة تعوّض.
 *
 * والزجاج والخلفية وحركتها يكتبها المركز وحده؛ هنا تُطبَّق كما جاءت.
 */
export function useAppearance(snapshot: unknown) {
  const [prefs, setPrefs] = useState<AppearancePrefs>(() => readCachedAppearance());

  const apply = useCallback((next: AppearancePrefs) => {
    setPrefs(next);
    applyAppearance(next);
  }, []);

  useEffect(() => {
    if (snapshot) apply(parseAppearance(snapshot));
  }, [snapshot, apply]);

  useEffect(() => {
    let cancelled = false;
    const read = async () => {
      try {
        const response = await fetch('/api/appearance', { credentials: 'same-origin' });
        if (!response.ok) return;
        const body = await response.json();
        if (!cancelled && body?.ok) apply(parseAppearance(body.appearance));
      } catch {
        /* المركز لا يجيب — يبقى ما طُبّق. */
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
  }, [apply]);

  const setTheme = useCallback(
    (theme: ThemeChoice) => {
      apply({ ...prefs, theme });
      fetch('/api/appearance', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ theme }),
      }).catch(() => {
        /* الكتابة فشلت — الوضع مطبّقٌ هنا، والحساب يعيد ما فيه في القراءة التالية. */
      });
    },
    [apply, prefs],
  );

  return { theme: prefs.theme, setTheme };
}
