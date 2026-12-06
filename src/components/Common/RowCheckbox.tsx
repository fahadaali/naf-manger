import { Checkbox } from '@/registry/naf/ui/checkbox';

/* مربّعُ اختيارٍ واحد — `Checkbox` من السجلّ، وهو يضبط `indeterminate` على
   العنصر بنفسه، وإلا بدا «حدّد الكلّ» فارغاً وبعضُ الصفوف محدَّد. */
export default function RowCheckbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <Checkbox
      checked={checked}
      indeterminate={Boolean(indeterminate) && !checked}
      onChange={onChange}
      onClick={(event) => event.stopPropagation()}
      aria-label={label}
      className="flex-none"
    />
  );
}
