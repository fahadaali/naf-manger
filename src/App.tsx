import { useEffect, useState } from 'react';
import { Settings as SettingsIcon } from 'lucide-react';
import type { ViewFilter } from './types';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';
import NotificationBell from './components/Layout/NotificationBell';
import Dashboard from './components/Dashboard/Dashboard';
import ClientsView from './components/Clients/ClientsView';
import ProspectsView from './components/Prospects/ProspectsView';
import CasesView from './components/Cases/CasesView';
import Analytics from './components/Analytics/Analytics';
import Settings from './components/Settings/Settings';
import ReportsView from './components/Reports/ReportsView';
import MarketersView from './components/Marketers/MarketersView';
import Denied from './components/Auth/Denied';
import DisplayBoard from './components/Display/DisplayBoard';
import ErrorBoundary from './components/Common/ErrorBoundary';
import { DialogHost } from '@/registry/naf/ui/dialogs';
import '@/registry/naf/ui/naf-app-shell.css';
import '@/registry/naf/ui/naf-platform-switch.css';
import { NafLogo } from '@/registry/naf/brand/naf-logo';
import { Spinner } from '@/registry/naf/ui/spinner';
import {
  AppContent as ShellContent,
  AppMain,
  AppShell,
  Page,
  Rail,
  RailItem,
  ShellBackdrop,
  type RailPlatform,
} from '@/registry/naf/ui/app-shell';

/* كان هنا `LoginModal` يعرض `LoginPage` فوق `LandingPage`. وسقط الثلاثة
   حين صار البابُ مركزياً: الوسيط يحرس الجذر، فلا يبلغ هذه الحزمةَ متصفّحٌ
   بلا جلسة أصلاً. ولا أثرَ لها في المستودع اليوم. */

function AppContent() {
  const [currentView, setCurrentView] = useState('dashboard');
  /* تصفيةٌ تحملها نقرةٌ في لوحة التحكم إلى شاشتها — وتُمسح بالتنقّل من الشريط. */
  const [viewFilter, setViewFilter] = useState<ViewFilter | null>(null);
  const navigate = (view: string, filter?: ViewFilter) => {
    setViewFilter(filter ? { ...filter, stamp: Date.now() } : null);
    setCurrentView(view);
  };
  const { isAuthenticated, loading, center, hasPermission } = useAuth();

  /* المنصات للشريط من المركز (docs/naf-rail.md)، مرّةً بعد الدخول. وإن فشل
     الطلب يُرسم الشريط بأوّله وآخره وحدهما — لا قائمة تُخترع هنا. */
  const [rail, setRail] = useState<{ platforms: RailPlatform[]; currentId?: string }>({ platforms: [] });
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    fetch('/api/rail', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (!cancelled && body?.ok) setRail({ platforms: body.platforms ?? [], currentId: body.currentId });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  /* ═══ ما كان هنا ═══
   *
   * كان هذا التأثير يقرأ ثلاثة ألوان من قاعدة البيانات ويحقنها على عنصر
   * الجذر عند كل إقلاع — ‎--color-primary‎ و‎--color-secondary‎
   * و‎--color-accent‎. وهو الذراع التشغيليّ للثيم الموازي: لوحةٌ تعيش في
   * صفٍّ في قاعدة بيانات، تختلف بين نسخةٍ وأخرى، ولا يعرفها السجلّ.
   *
   * اللوحة الآن من ‎naf-theme.css‎ وحده، تصل مع الحزمة قبل أوّل رسم ولا
   * تنتظر شبكةً ولا استعلاماً. ولا شيء يُحقن على الجذر إلا صنف ‎.dark‎
   * من مُبدِّل المظهر.
   */

  if (loading) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="size-8 text-primary" />
          <p className="text-muted-foreground">جارٍ التحميل</p>
        </div>
      </div>
    );
  }

  /* غير المصادَق لا يبلغ هنا في السويّ: الوسيط يحوّله إلى المركز قبل أن
     تصل هذه الحزمة إلى متصفّحه. وبلوغُه يعني تعذّر `‎/api/me` — فيُعرض
     نصٌّ مسجَّل ولا تُعرض شاشة دخول محلية: الباب هو المركز.

     وصفحتا `LandingPage` و`LoginPage` باقيتان في المستودع ولا يقود إليهما
     مسار. حذفُهما قرارٌ مستقل عن ربط الدخول، فلا يُخلط به. */
  if (!isAuthenticated) {
    return (
      <div dir="rtl" className="min-h-screen bg-muted flex items-center justify-center p-4">
        <p className="text-foreground">حدث خطأ في النظام. أعد المحاولة بعد قليل</p>
      </div>
    );
  }

  /* اختيارُ الشاشة وحده. والأخطاء يمسكها `ErrorBoundary` أدناه لا
     `try/catch` هنا: الدالة تبني عنصراً، والتصيير يقع بعدها في React
     فلا تبلغه كتلةٌ من هنا. وكان هنا عشرة `console.log` تُطبع عند كل
     تصيير — سطورٌ لا تُقرأ وتُثقل المتصفّح بلا فائدة. */
  const renderCurrentView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard onNavigate={navigate} />;
      case 'clients':
        return <ClientsView initialFilter={viewFilter} />;
      case 'prospects':
        return <ProspectsView />;
      case 'cases':
        return <CasesView initialFilter={viewFilter} />;
      case 'analytics':
        return <Analytics />;
      case 'reports':
        return <ReportsView />;
      case 'settings':
        return <Settings />;
      case 'marketers':
        return <MarketersView />;
      default:
        return <Dashboard onNavigate={navigate} />;
    }
  };

  /* «الإعدادات» آخرَ الشريط وفي «النظام» من اللوحة — رابطان إلى الشاشة نفسها
     (naf-terms.md §٢)، وبالتصريح نفسه. */
  const hasSettings = hasPermission('settings', 'read');

  /* ═══ الهيكل ═══ — يُركَّب من السجلّ ولا يُبنى: الشريط ثم لوحة الأقسام ثم
     مساحة العمل (الترويسة والمحتوى). والترتيب والمقاسات كلها في
     `naf-app-shell.css`؛ ولا يُكتب هنا مقاسٌ ولا حشوٌ لعناصره. */
  return (
    <AppShell>
      <Rail
        homeHref={center}
        platforms={rail.platforms}
        currentId={rail.currentId}
        mark={<NafLogo variant="mark" onSurface="deep" className="h-8" />}
      >
        {/* الإشعارات على الجوال بندٌ في الشريط قبل «الإعدادات»؛ وعلى الشاشة الواسعة في الترويسة. */}
        <NotificationBell placement="rail" onNavigate={(view) => navigate(view)} />
        {hasSettings && (
          <RailItem
            href="#"
            label="الإعدادات"
            icon={<SettingsIcon size={24} aria-hidden="true" />}
            current={currentView === 'settings'}
            onClick={(event) => {
              event.preventDefault();
              navigate('settings');
            }}
          />
        )}
      </Rail>

      <Sidebar
        currentView={currentView}
        onViewChange={(view) => navigate(view)}
        onCreateClient={() => navigate('clients', { create: true })}
      />

      <AppMain>
        <Header currentView={currentView} onNavigate={(view) => navigate(view)} />
        <ShellContent>
          <Page width="full">
            {/* الحاجز حول الشاشة وحدها: شاشةٌ تسقط لا تُسقط الشريط والترويسة
                معها، فيُنتقل منها إلى غيرها بلا إعادة تحميل. */}
            <ErrorBoundary resetKey={currentView}>
              {renderCurrentView()}
            </ErrorBoundary>
          </Page>
        </ShellContent>
      </AppMain>

      <ShellBackdrop />
      <DialogHost />
    </AppShell>
  );
}

function App() {
  /* `‎/denied` مسارٌ عام: يبلغه من لا جلسةَ له ومن مُنع، فلا يمرّ بـ
     `AuthProvider` — وإلّا استدعى `‎/api/me` فرُدّ بـ٤٠١ ومعه عنوان الباب،
     فيُحوَّل الممنوعُ إلى المركز الذي ردّه توّاً، ويعود منه ممنوعاً. لفّةٌ
     لا تنتهي، وصاحبُها لا يقرأ سببه أبداً.

     والمطابقة بالمساواة التامة لا بالبادئة: `‎/denied-something` مسارٌ آخر. */
  if (window.location.pathname === '/denied') {
    return <Denied />;
  }

  /* `‎/display/<token>` شاشةُ عرضٍ عامّة: مسارُها يسبق الحارس في الـWorker،
     وحراستُها رمزٌ في العنوان لا جلسة. فلا تمرّ بـ`AuthProvider` — وإلّا
     استدعت `‎/api/me` فرُدّت بـ٤٠١ فحُوِّلت الشاشةُ المعلَّقة إلى المركز
     تطلب دخولاً من لا أحد. */
  if (window.location.pathname.startsWith('/display/')) {
    const token = window.location.pathname.slice('/display/'.length);
    if (token) return <DisplayBoard token={token} />;
  }

  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;