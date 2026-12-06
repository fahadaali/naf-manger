import { ContactRound, Files, Gavel, HandCoins, LayoutDashboard, Plus, Settings, TrendingUp, UserPlus, type LucideIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { SectionPanel, type PanelGroupKey, type PanelItem } from '@/registry/naf/ui/section-panel';

/* ═══ لوحة الأقسام ═══
 *
 * تُركَّب من `SectionPanel` ولا تُبنى: الترتيب والمقاسات والمسافات في
 * `naf-app-shell.css` وحده. وما هنا محتوى المنصة فقط، بقرارات المالك
 * المسجّلة في naf-terms.md §٢ وnaf-icons.md «التنقّل» (naf-ui v2.32.0):
 *
 * - الرأس «إدارة العملاء» وسطرُ وصفه، ثابتان لا من إعدادات الشركة، ولا شعار —
 *   الشعار في الشريط.
 * - الإجراء الرئيسي «إضافة عميل» بـ`Plus`. ولا بحث ولا قائمة سجلّات.
 * - لوحة التحكم خارج المجموعات، ثم الأقسام الستّة في المجموعات الأربع.
 *
 * والمظهر وتسجيل الخروج ليسا هنا: موضعهما قائمة الحساب في الترويسة. */

interface SectionDef {
  id: string;
  label: string;
  icon: LucideIcon;
  group: PanelGroupKey;
  permission: [string, string];
}

const SECTIONS: SectionDef[] = [
  { id: 'clients', label: 'العملاء', icon: ContactRound, group: 'content', permission: ['clients', 'read'] },
  { id: 'cases', label: 'القضايا', icon: Gavel, group: 'content', permission: ['cases', 'read'] },
  { id: 'prospects', label: 'العملاء المحتملون', icon: UserPlus, group: 'communication', permission: ['prospects', 'read'] },
  /* وتصريحُها كغيرها: `staff` لا يملك `marketers.read`، فلا يرى القسم
     بدل أن يفتحه فيجده فارغاً. */
  { id: 'marketers', label: 'المسوّقون', icon: HandCoins, group: 'communication', permission: ['marketers', 'read'] },
  { id: 'analytics', label: 'التحليلات', icon: TrendingUp, group: 'measurement', permission: ['analytics', 'read'] },
  { id: 'reports', label: 'التقارير', icon: Files, group: 'measurement', permission: ['analytics', 'read'] },
  { id: 'settings', label: 'الإعدادات', icon: Settings, group: 'system', permission: ['settings', 'read'] },
];

/** اسم القسم كما في اللوحة — للمسار في الترويسة. */
export function sectionLabel(view: string): string {
  if (view === 'dashboard') return 'لوحة التحكم';
  return SECTIONS.find((s) => s.id === view)?.label ?? 'لوحة التحكم';
}

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
  /** «إضافة عميل» — يفتح قسم العملاء ونموذجَ الإضافة فيه. */
  onCreateClient: () => void;
}

export default function Sidebar({ currentView, onViewChange, onCreateClient }: SidebarProps) {
  const { hasPermission } = useAuth();

  const item = (id: string, label: string, icon: LucideIcon): PanelItem => ({
    key: id,
    label,
    icon,
    onSelect: () => onViewChange(id),
    active: currentView === id,
  });

  /* المجموعة الفارغة لا تُمرَّر، فيسقط عنوانها مع آخر قسمٍ تحته. */
  const groups: Partial<Record<PanelGroupKey, PanelItem[]>> = {};
  for (const section of SECTIONS) {
    if (!hasPermission(...section.permission)) continue;
    (groups[section.group] ??= []).push(item(section.id, section.label, section.icon));
  }

  return (
    <SectionPanel
      title="إدارة العملاء"
      subtitle="رحلة العميل الكاملة مع ناف"
      primaryAction={
        hasPermission('clients', 'create')
          ? { label: 'إضافة عميل', icon: Plus, onClick: onCreateClient }
          : undefined
      }
      home={item('dashboard', 'لوحة التحكم', LayoutDashboard)}
      groups={groups}
    />
  );
}
