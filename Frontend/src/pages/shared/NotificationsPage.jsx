import { useState } from 'react';
import { Bell, CheckCheck, Check, Info } from 'lucide-react';
import { useSocket } from '../../context/SocketContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Button } from '../../components/common/Button.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { formatDateTimeInZone } from '../../utils/formatters.js';

export function NotificationsPage() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, connected } = useSocket();
  const [filter, setFilter] = useState('ALL');

  const filtered = notifications.filter((n) => {
    if (filter === 'UNREAD') return !n.is_read;
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-start gap-2.5 text-xs text-[#64748B]">
        <Info className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
        <span>
          Real-time Socket.IO notifications deliver instantaneously while the browser tab is open (Status:{' '}
          <strong className="text-[#1F2937]">{connected ? 'Connected' : 'Disconnected'}</strong>). Background push when the browser is closed requires Web Push service worker subscription, which is not active in this deployment.
        </span>
      </div>

      <Card
        title="Notification History"
        subtitle={`${unreadCount} unread notification(s)`}
        action={
          <div className="flex items-center gap-2">
            <div className="flex items-center p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                  filter === 'ALL' ? 'bg-[#F97316] text-white' : 'text-[#64748B]'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setFilter('UNREAD')}
                className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                  filter === 'UNREAD' ? 'bg-[#F97316] text-white' : 'text-[#64748B]'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>
            {unreadCount > 0 && (
              <Button variant="secondary" size="sm" onClick={markAllAsRead}>
                <CheckCheck className="w-4 h-4" />
                Mark All Read
              </Button>
            )}
          </div>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No notifications in this view"
            description="Arrival confirmations, GPS warnings, expiry reminders, and announcements appear here."
          />
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={`py-3.5 px-3 rounded-xl flex items-start justify-between gap-4 transition-colors ${
                  !n.is_read ? 'bg-[#FFF7ED]/60' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      n.type === 'LOCATION_MISMATCH' || n.type === 'GPS_FAILURE'
                        ? 'bg-[#FEF2F2] text-[#DC2626]'
                        : n.type === 'ARRIVAL' || n.type === 'DEPARTURE'
                        ? 'bg-[#F0FDF4] text-[#16A34A]'
                        : 'bg-[#FFF7ED] text-[#F97316]'
                    }`}
                  >
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#1F2937]">{n.title}</p>
                      <span className="text-[11px] text-[#64748B] font-mono-data">
                        {n.type}
                      </span>
                    </div>
                    <p className="text-sm text-[#64748B] mt-0.5">{n.message}</p>
                    <p className="text-xs text-[#94A3B8] mt-1 font-mono-data">
                      {formatDateTimeInZone(n.created_at)}
                    </p>
                  </div>
                </div>

                {!n.is_read && (
                  <Button variant="outline" size="sm" onClick={() => markAsRead(n.id)}>
                    <Check className="w-3.5 h-3.5" />
                    Read
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
