import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import { Alert } from '@/registry/naf/ui/alert';
import { messageTone } from './status-message';

/* ═══ رسالةٌ عابرة ═══
 *
 * naf-terms.md §٤ (naf-ui v2.33.0): خطأُ الحفظ والحذف والنجاح لا يُطرحان في
 * نافذة توقف القارئ، بل رسالةٌ تظهر في الشاشة ثم تذهب. وهو النمط الذي تعرضه
 * شاشاتٌ في المنصة أصلاً (المسوّقون، المستخدمون): `Alert` بأيقونة النبرة
 * ونصّها، ثم يُمسح بعد ثوانٍ. جُمع هنا ليُستعمل بالنصوص نفسها في كل شاشة. */
const NOTICE_MS = 4000;

export function useNotice() {
  const [notice, setNotice] = useState('');
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((text: string) => {
    window.clearTimeout(timer.current);
    setNotice(text);
    timer.current = window.setTimeout(() => setNotice(''), NOTICE_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  /* في طبقةٍ ثابتة أسفل الشاشة لا في موضعها من الصفحة: خطأ الحفظ يقع والنموذج
     مفتوح، ورسالةٌ في الصفحة تحت النافذة لا تُرى. */
  const view = notice
    ? createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4">
          <Alert variant={messageTone(notice)} role="status" className="pointer-events-auto max-w-dialog-narrow shadow-lg">
            {messageTone(notice) === 'success' ? <CircleCheck aria-hidden="true" /> : <TriangleAlert aria-hidden="true" />}
            <span>{notice}</span>
          </Alert>
        </div>,
        document.body,
      )
    : null;

  return { show, view };
}

/** النصوص المسجّلة في naf-terms.md «الأخطاء». */
export const SAVE_FAILED = 'تعذّر الحفظ. تحقّق من الاتصال وأعد المحاولة';
export const DELETE_FAILED = 'تعذّر الحذف. تحقّق من الاتصال وأعد المحاولة';
export const CONVERT_FAILED = 'تعذّر التحويل. تحقّق من الاتصال وأعد المحاولة';
