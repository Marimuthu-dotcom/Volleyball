import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Clock } from 'lucide-react';
import { useSocket } from '../../context/SocketContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatTimeInZone } from '../../utils/formatters.js';

export function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const { activeView } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const recent = notifications.slice(0, 6);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative p-2 rounded-xl border border-[#E2E8F0] bg-white text-[#1F2937] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
      >
        <Bell className="w-[18px] h-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F97316] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E2E8F0] rounded-2xl shadow-lg z-40 overflow-hidden animate-fade-in">
          <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[#1F2937]">Notifications</p>
              <p className="text-xs text-[#64748B]">{unreadCount} unread updates</p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#F97316] hover:text-[#EA580C] cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#F1F5F9]">
            {recent.length === 0 ? (
              <div className="p-6 text-center text-sm text-[#64748B]">
                No notifications yet. Live updates appear here while connected.
              </div>
            ) : (
              recent.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markAsRead(n.id)}
                  className={`w-full text-left px-4 py-3 hover:bg-[#F8FAFC] transition-colors cursor-pointer ${
                    !n.is_read ? 'bg-[#FFF7ED]/60' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1F2937]">{n.title}</p>
                    {!n.is_read && (
                      <span className="text-[10px] font-semibold text-[#F97316] shrink-0">NEW</span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5 line-clamp-2">{n.message}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-1 inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3 h-3" />
                    {formatTimeInZone(n.created_at)}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC]">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate(activeView === 'admin' ? '/admin/notifications' : '/player/notifications');
              }}
              className="w-full text-center text-xs font-medium text-[#F97316] hover:text-[#EA580C] py-1 cursor-pointer"
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
