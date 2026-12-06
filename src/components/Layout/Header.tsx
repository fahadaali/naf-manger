import { useAuth } from '../../contexts/AuthContext';
import NotificationBell from './NotificationBell';
import { roleLabel } from '../../lib/labels';
import { sectionLabel } from './Sidebar';
import { useAppearance } from '../../lib/use-appearance';
import {
  AccountMenu,
  AppHeader,
  Breadcrumbs,
  HeaderEnd,
  HeaderStart,
  MenuButton,
  PanelToggle,
} from '@/registry/naf/ui/app-shell';

interface HeaderProps {
  currentView: string;
  /** يفتح شاشةً بعينها — يناديه بندُ الإشعار. */
  onNavigate: (view: string) => void;
}

/* ═══ الترويسة ═══
 *
 * `AppHeader` من السجلّ: في البداية زرّ القائمة (الجوال) وطيّ اللوحة (الحاسب)
 * ومسار المنصة ثم القسم؛ وفي النهاية الإشعارات ثم قائمة الحساب.
 *
 * «كل المنصات» ليست هنا: أوّلُ الشريط منذ 2.0. والمظهر وتسجيل الخروج في قائمة
 * الحساب، والمظهر من حساب القارئ في المركز لا من هذه المنصة. */
export default function Header({ currentView, onNavigate }: HeaderProps) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useAppearance(user?.appearanceSnapshot);

  return (
    <AppHeader>
      <HeaderStart>
        <MenuButton />
        <PanelToggle />
        <Breadcrumbs items={[{ label: 'إدارة العملاء' }, { label: sectionLabel(currentView) }]} />
      </HeaderStart>
      <HeaderEnd>
        <NotificationBell placement="header" onNavigate={onNavigate} />
        <AccountMenu
          name={user?.name || null}
          role={roleLabel(user?.role)}
          avatarUrl={user?.centerPicture ?? null}
          theme={theme}
          onThemeChange={setTheme}
          onLogout={logout}
        />
      </HeaderEnd>
    </AppHeader>
  );
}
