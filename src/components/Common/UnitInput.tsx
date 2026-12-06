import { useId } from 'react';
import { Input, type InputProps } from '@/registry/naf/ui/input';
import { RiyalSymbol } from '@/registry/naf/currency/money';

/* ═══ حقلُ مبلغٍ أو نسبة — الوحدة داخل الحقل لا في اسمه ═══
 *
 * naf-terms.md §٥ (naf-ui v2.32.0): اسم الحقل «المبلغ» أو «النسبة» بلا
 * «بالريال» ولا «(%)»، والوحدة على طرف الحقل: رمز الريال بـ`RiyalSymbol`،
 * وعلامة `%` خافتةً معزولة. وهو المثال المكتوب فوق `RiyalSymbol` في السجلّ
 * نفسه — `Input` بـ`pe-10` ثم الرمز في موضعه — لا مكوّنٌ جديد. */
export default function UnitInput({
  unit,
  className,
  ...props
}: InputProps & { unit: 'riyal' | 'percent' }) {
  const id = useId();
  const unitId = `${id}-unit`;
  const unitClass = 'pointer-events-none absolute inset-y-0 end-3 flex items-center text-muted-foreground';
  return (
    <div className="relative">
      <Input
        inputMode="decimal"
        aria-describedby={unitId}
        className={['pe-10', className].filter(Boolean).join(' ')}
        {...props}
      />
      {unit === 'riyal' ? (
        <RiyalSymbol id={unitId} className={unitClass} />
      ) : (
        <span id={unitId} className={unitClass}>
          <bdi>%</bdi>
        </span>
      )}
    </div>
  );
}
