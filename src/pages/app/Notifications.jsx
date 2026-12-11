import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { supabase } from '@/api/supabaseClient';
import { formatDate } from '@/lib/format';

const TYPE_ICONS = {
  transaction: '💸', wallet: '👛', payment: '💳', marketplace: '🛍️',
  virtual_number: '📱', smm: '📈', security: '🔐', system: '⚙️', promotional: '🎁'
};

export default function Notifications() {
  const [notifications, setNotifications] = useState(null);

  const loadNotifications = async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setNotifications([]);
      return;
    }

    const { data, error } = await supabase
      .from('app_notifications')
      .select('*')
      .eq('user_id', auth.user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    setNotifications(error ? [] : data || []);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (n) => {
    if (n.read_at) return;

    const readAt = new Date().toISOString();
    const { error } = await supabase
      .from('app_notifications')
      .update({ read_at: readAt })
      .eq('id', n.id);

    if (!error) {
      setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, read_at: readAt } : x));
    }
  };

  const markAllRead = async () => {
    const unread = (notifications || []).filter(n => !n.read_at);
    if (!unread.length) return;

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;

    const { error } = await supabase
      .from('app_notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', auth.user.id)
      .is('read_at', null);

    if (!error) {
      const readAt = new Date().toISOString();
      setNotifications(prev => prev.map(n => ({ ...n, read_at: n.read_at || readAt })));
    }
  };

  const unreadCount = (notifications || []).filter(n => !n.read_at).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold flex items-center gap-2.5"><Bell className="w-6 h-6 text-primary" /> Notifications</h1>
          <p className="text-sm text-muted-foreground mt-1">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="text-xs font-semibold text-primary px-4 py-2 rounded-lg hover:bg-primary/5">
            Mark all as read
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {notifications === null && <div className="py-16 text-center text-sm text-muted-foreground">Loading…</div>}
        {notifications && notifications.length === 0 && (
          <div className="py-16 text-center">
            <Bell className="w-10 h-10 text-muted-foreground/40 mx-auto" />
            <p className="mt-3 text-sm text-muted-foreground">No notifications yet.</p>
          </div>
        )}
        {notifications && notifications.map(n => (
          <button key={n.id} onClick={() => markRead(n)} className={'w-full text-left rounded-2xl border p-4 transition-all ' + (n.read_at ? 'border-border bg-card' : 'border-primary/25 bg-primary/5')}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center text-lg shrink-0">{TYPE_ICONS[n.type] || '🔔'}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold">{n.title}</span>
                  {!n.read_at && <span className="w-2 h-2 rounded-full bg-primary" />}
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground leading-relaxed">{n.message}</p>
                <div className="mt-1.5 text-[11px] text-muted-foreground/70">{formatDate(n.created_at)}</div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
      }
