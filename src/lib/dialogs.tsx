import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/registry/naf/ui/button';
import { Input } from '@/registry/naf/ui/input';
import { RiyalSymbol } from '@/registry/naf/currency/money';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/registry/naf/ui/dialog';

/* ═══ السؤال يُطرح في نافذة المنصة لا في مربّع المتصفّح ═══
 *
 * naf-terms.md §٤: `confirm` و`prompt` و`alert` تفتح مربّعاً بخطّ النظام
 * وأزرارٍ بلغة المتصفّح، لا يقبل عنواناً ولا زرّاً باسم الفعل، ولا يتبع
 * الاتجاه ولا الوضع. فهذه بدائلها بالشكل نفسه — وعدٌ يُنتظر — لكن في `Dialog`
 * من السجلّ: عنوانٌ هو الفعل، ووصفٌ يقول الأثر الحقيقي، و[إلغاء] [الفعل].
 *
 * ليست مكوّناً مشتركاً جديداً: تركيبٌ من `Dialog` و`Button` و`Input` كما هي،
 * يُركَّب مرّةً في `App` (`DialogHost`) وتناديه الشاشات. */

interface BaseRequest {
  title: string;
  description?: ReactNode;
}
interface ConfirmRequest extends BaseRequest {
  kind: 'confirm';
  /** اسم الفعل على الزرّ — «حذف»، «أرشفة»… لا «نعم». */
  confirmLabel: string;
  destructive?: boolean;
  resolve: (value: boolean) => void;
}
interface AlertRequest extends BaseRequest {
  kind: 'alert';
  resolve: () => void;
}
interface PromptRequest extends BaseRequest {
  kind: 'prompt';
  confirmLabel: string;
  fieldLabel: string;
  defaultValue?: string;
  /** حقل مبلغ: رمز الريال داخل الحقل على طرفه (naf-terms §٥). */
  amount?: boolean;
  resolve: (value: string | null) => void;
}
type Request = ConfirmRequest | AlertRequest | PromptRequest;

let enqueue: ((request: Request) => void) | null = null;

type Opts<T extends Request> = Omit<T, 'kind' | 'resolve'>;

export function confirmDialog(options: Opts<ConfirmRequest>): Promise<boolean> {
  return new Promise((resolve) => {
    if (!enqueue) return resolve(false);
    enqueue({ ...options, kind: 'confirm', resolve });
  });
}

export function alertDialog(options: Opts<AlertRequest>): Promise<void> {
  return new Promise((resolve) => {
    if (!enqueue) return resolve();
    enqueue({ ...options, kind: 'alert', resolve });
  });
}

export function promptDialog(options: Opts<PromptRequest>): Promise<string | null> {
  return new Promise((resolve) => {
    if (!enqueue) return resolve(null);
    enqueue({ ...options, kind: 'prompt', resolve });
  });
}

export function DialogHost() {
  const [queue, setQueue] = useState<Request[]>([]);
  const [value, setValue] = useState('');
  const current = queue[0] ?? null;
  const settled = useRef(false);

  useEffect(() => {
    enqueue = (request) => setQueue((q) => [...q, request]);
    return () => {
      enqueue = null;
    };
  }, []);

  useEffect(() => {
    settled.current = false;
    setValue(current?.kind === 'prompt' ? current.defaultValue ?? '' : '');
  }, [current]);

  const finish = (answer: boolean) => {
    if (!current || settled.current) return;
    settled.current = true;
    if (current.kind === 'confirm') current.resolve(answer);
    else if (current.kind === 'alert') current.resolve();
    else current.resolve(answer ? value : null);
    setQueue((q) => q.slice(1));
  };

  return (
    <Dialog open={!!current} onOpenChange={(open) => !open && finish(false)}>
      {current && (
        <DialogContent>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              finish(true);
            }}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>{current.title}</DialogTitle>
              {current.description && <DialogDescription>{current.description}</DialogDescription>}
            </DialogHeader>

            {current.kind === 'prompt' && (
              <label className="block space-y-2">
                <span className="block text-sm font-medium text-foreground">{current.fieldLabel}</span>
                <span className="relative block">
                  <Input
                    autoFocus
                    inputMode={current.amount ? 'decimal' : undefined}
                    dir={current.amount ? 'ltr' : undefined}
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    className={current.amount ? 'pe-10' : undefined}
                  />
                  {current.amount && (
                    <RiyalSymbol className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-muted-foreground" />
                  )}
                </span>
              </label>
            )}

            <DialogFooter>
              {current.kind === 'alert' ? (
                <Button type="submit">إغلاق</Button>
              ) : (
                <>
                  <Button type="button" variant="outline" onClick={() => finish(false)}>
                    إلغاء
                  </Button>
                  <Button type="submit" variant={current.kind === 'confirm' && current.destructive ? 'destructive' : 'default'}>
                    {current.confirmLabel}
                  </Button>
                </>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );
}
