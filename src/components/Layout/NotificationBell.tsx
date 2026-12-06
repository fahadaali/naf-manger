import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { db } from '../../data/database';
import { InAppNotification } from '../../types';
import { formatDateTime, formatNumber } from '@/registry/naf/lib/format';
import { Button } from '@/registry/naf/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/naf/ui/popover';
import { RailItem } from '@/registry/naf/ui/app-shell';

/* يُقرأ كلَّ دقيقة — ويُقرأ عند الفتح، فلا ينتظر من يفتحه الدقيقةَ التالية. */
const POLL_MS = 60_000;

/**
 * ═══ جرسُ الإشعارات ═══
 *
 * كان هنا جرسٌ بلا مُعالِج فأُزيل، لأنّ الإشعاراتِ لم تكن مبنيّة. وصارت تُكتب
 * صفوفاً لكلّ مستلم (`worker/lib/notify.js`) ربط البريدُ أم لم يُربط — فعاد
 * الجرسُ يقول ما وقع. والبندُ يفتح شاشتَه ويُعلَّم مقروءاً.
 */
/* الشاشة الواسعة أم الجوال — بنقطة انكسار الهيكل نفسها (900). */
const MOBILE = '(width < 900px)';
function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE).matches);
  useEffect(() => {
    const query = window.matchMedia(MOBILE);
    const onChange = () => setMobile(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return mobile;
}

/**
 * موضعُ الجرس يتبع العرض (naf-terms §٢، v2.33.0): على الشاشة الواسعة زرٌّ في
 * الترويسة، وعلى الجوال بندٌ في الشريط السفلي قبل «الإعدادات». والإشعارات هنا
 * قائمةٌ لا شاشة، فبند الشريط يفتح القائمة نفسها ورقةً فوقه — ولا يعود الجرس
 * إلى ترويسة الجوال. والنسخة التي لا تُرى لا تُرسم ولا تقرأ.
 */
export default function NotificationBell(props: { onNavigate: (view: string) => void; placement: 'header' | 'rail' }) {
  const mobile = useIsMobile();
  if ((props.placement === 'rail') !== mobile) return null;
  return <Bell_ {...props} />;
}

function Bell_({ onNavigate, placement }: { onNavigate: (view: string) => void; placement: 'header' | 'rail' }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<InAppNotification[]>([]);
  const [unread, setUnread] = useState(0);

  const load = async () => {
    const data = await db.getNotifications();
    setItems(data.items);
    setUnread(data.unread);
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  /* الفتح يعيد القراءة، والإغلاق بنقرةٍ خارجها أو `Escape` من `Popover`
     في السجلّ — والتركيز يعود إلى الزرّ. */
  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) load();
  };

  const choose = async (item: InAppNotification) => {
    setOpen(false);
    if (!item.read) {
      await db.markNotificationsRead([item.id]);
      load();
    }
    if (item.link) onNavigate(item.link);
  };

  const readAll = async () => {
    await db.markNotificationsRead();
    load();
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        {placement === 'rail' ? (
          <RailItem
            href="#"
            label="الإشعارات"
            /* البند رابطٌ في الشريط: يُمنع انتقاله، فيتخطّى `Popover` تبديلَه
               (يقرأ `defaultPrevented`) — فيُبدَّل هنا. */
            onClick={(event) => {
              event.preventDefault();
              onOpenChange(!open);
            }}
            icon={
              <span className="relative">
                <Bell size={24} aria-hidden="true" />
                {unread > 0 && (
                  <span className="absolute -top-1 -end-2 min-w-5 h-5 px-1 rounded-full bg-destructive text-destructive-foreground text-xs font-bold flex items-center justify-center">
                    <bdi>{unread > 99 ? '99+' : formatNumber(unread)}</bdi>
                  </span>
                )}
              </span>
            }
          />
        ) : (
        <Button
          type="button"
          variant="ghost"
          size="icon-md"
          className="relative"
          aria-label={unread ? `الإشعارات — ${unread} غير مقروء` : 'الإشعارات'}
          title="الإشعارات"
        >
          <Bell aria-hidden="true" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -end-0.5 min-w-5 h-5 px-1 rounded-full bg-destructive text-destructive-foreground text-xs font-bold flex items-center justify-center">
              <bdi>{unread > 99 ? '99+' : formatNumber(unread)}</bdi>
            </span>
          )}
        </Button>
        )}
      </PopoverTrigger>

      <PopoverContent
        side={placement === 'rail' ? 'top' : 'bottom'}
        align={placement === 'rail' ? 'center' : 'end'}
        className="w-80 p-0"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <p className="font-semibold text-foreground">الإشعارات</p>
          {unread > 0 && (
            <Button type="button" variant="link" size="sm" onClick={readAll}>
              تعليم الكل مقروءاً
            </Button>
          )}
        </div>
        {items.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground text-center">لا إشعارات جديدة.</p>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => choose(item)}
                  className={`w-full text-start px-4 py-3 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${item.read ? '' : 'bg-primary-soft'}`}
                >
                  <p className={`text-sm ${item.read ? 'text-foreground' : 'font-semibold text-foreground'}`}>{item.title}</p>
                  {item.body && <p className="text-xs text-muted-foreground line-clamp-2">{item.body}</p>}
                  <p className="text-xs text-muted-foreground mt-1"><bdi>{formatDateTime(new Date(item.createdAt))}</bdi></p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
