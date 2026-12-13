import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Layers,
  Timer,
  Megaphone,
  Bell,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { attendanceService } from '../../services/attendanceService.js';
import { announcementsService } from '../../services/announcementsService.js';
import { AttendanceToggleCard } from '../../components/attendance/AttendanceToggleCard.jsx';
import { StatCard } from '../../components/common/StatCard.jsx';
import { Card } from '../../components/common/Card.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { SkeletonRows } from '../../components/common/LoadingScreen.jsx';
import { Button } from '../../components/common/Button.jsx';
import {
  formatDateLabel,
  formatDurationMinutes,
  formatTimeInZone,
} from '../../utils/formatters.js';

export function PlayerDashboardPage() {
  const { user } = useAuth();
  const { notifications, refreshTick } = useSocket();
  const navigate = useNavigate();

  const [statusData, setStatusData] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [statusRes, annRes] = await Promise.all([
        attendanceService.getMyStatus(),
        announcementsService.list(true),
      ]);
      setStatusData(statusRes.data);
      setAnnouncements(annRes.data || []);
      setError('');
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-44 rounded-2xl bg-white border border-[#E2E8F0] animate-pulse" />
        <SkeletonRows rows={4} />
      </div>
    );
  }

  if (error && !statusData) {
    return (
      <Card>
        <div className="flex items-center gap-3 text-[#DC2626] text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
        <div className="mt-4">
          <Button onClick={loadData}>Retry</Button>
        </div>
      </Card>
    );
  }

  const todaySessions = statusData?.todaySessions || [];
  const recentSessions = statusData?.recentSessions || [];
  const recentNotifications = notifications.slice(0, 4);

  return (
    <div className="space-y-6 animate-fade-in">
      <AttendanceToggleCard user={user} statusData={statusData} onStatusUpdated={loadData} />

      {/* Primary Player KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Today's Status"
          value={statusData?.isPresent ? 'Present' : 'Not Present'}
          helper={
            statusData?.isPresent
              ? `Session #${statusData.activeSession?.session_number} active`
              : `${todaySessions.length} session(s) today`
          }
          icon={CheckCircle2}
          tone={statusData?.isPresent ? 'green' : 'neutral'}
        />
        <StatCard
          label="Completed Sessions Today"
          numericValue={statusData?.completedSessionsToday || 0}
          helper={
            statusData?.autoExpiredSessionsToday
              ? `${statusData.autoExpiredSessionsToday} auto-expired today`
              : 'Manual check-outs today'
          }
          icon={Layers}
          tone="orange"
        />
        <StatCard
          label="Recorded Ground Time Today"
          value={formatDurationMinutes(statusData?.totalCompletedMinutesToday || 0)}
          helper="Sum of completed sessions today"
          icon={Timer}
          tone="orange"
        />
        <StatCard
          label="Daily Auto-Expiry Time"
          value={statusData?.settings?.daily_expiry_time || '21:00'}
          helper={`Timezone: ${statusData?.timezone || 'Asia/Kolkata'}`}
          icon={Clock}
          tone="neutral"
        />
      </div>

      {/* Today's Multi-Session Breakdown + Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          title="Today's Attendance Sessions"
          subtitle={`Multiple arrivals & departures on ${formatDateLabel(statusData?.businessDate)}`}
          className="lg:col-span-2"
          action={
            <Button variant="outline" size="sm" onClick={() => navigate('/player/history')}>
              Full History
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          }
        >
          {todaySessions.length === 0 ? (
            <EmptyState
              title="No sessions recorded today"
              description="Your arrival and departure sessions for today will appear here once you verify GPS arrival."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                    <th className="py-2.5 pr-3">Session</th>
                    <th className="py-2.5 px-3">Arrival</th>
                    <th className="py-2.5 px-3">Departure / Closure</th>
                    <th className="py-2.5 px-3 text-right">Duration</th>
                    <th className="py-2.5 pl-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-sm">
                  {todaySessions.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 pr-3 font-medium text-[#1F2937] tabular-nums">
                        Session #{s.session_number}
                      </td>
                      <td className="py-3 px-3 font-mono-data text-xs text-[#1F2937]">
                        {formatTimeInZone(s.arrival_time, statusData?.timezone)}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#64748B]">
                        {s.status === 'PRESENT' ? (
                          <span className="text-[#16A34A] font-medium">Active now</span>
                        ) : s.status === 'AUTO_EXPIRED' ? (
                          <span>
                            Actual departure unknown · System closed at{' '}
                            {formatTimeInZone(s.system_closure_time, statusData?.timezone)}
                          </span>
                        ) : (
                          <span className="font-mono-data text-[#1F2937]">
                            {formatTimeInZone(s.actual_departure_time, statusData?.timezone)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-data text-xs text-[#1F2937]">
                        {s.status === 'PRESENT'
                          ? 'In progress'
                          : formatDurationMinutes(s.duration_minutes)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <StatusBadge status={s.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card
          title="Group Announcements"
          subtitle="Active volleyball club updates"
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate('/player/announcements')}>
              View All
            </Button>
          }
        >
          {announcements.length === 0 ? (
            <EmptyState
              title="No active announcements"
              description="Practice schedules and ground updates from admins will appear here."
            />
          ) : (
            <div className="space-y-3">
              {announcements.slice(0, 3).map((a) => (
                <div
                  key={a.id}
                  className="p-3.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA]"
                >
                  <div className="flex items-start gap-2">
                    <Megaphone className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1F2937]">{a.title}</p>
                      <p className="text-xs text-[#64748B] mt-1">{a.message}</p>
                      {a.scheduled_for && (
                        <p className="text-[11px] font-medium text-[#EA580C] mt-1.5">
                          {a.scheduled_for}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Attendance History & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Recent Attendance Activity"
          subtitle="Latest recorded sessions across recent days"
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate('/player/analytics')}>
              My Analytics
            </Button>
          }
        >
          {recentSessions.length === 0 ? (
            <EmptyState
              title="No attendance history yet"
              description="Your attendance records will appear here after your first successful arrival."
            />
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {recentSessions.slice(0, 5).map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1F2937]">
                      {formatDateLabel(s.business_date)} · Session #{s.session_number}
                    </p>
                    <p className="text-xs text-[#64748B] font-mono-data">
                      In {formatTimeInZone(s.arrival_time)}
                      {s.actual_departure_time
                        ? ` · Out ${formatTimeInZone(s.actual_departure_time)}`
                        : s.system_closure_time
                        ? ` · Expired ${formatTimeInZone(s.system_closure_time)}`
                        : ' · Active'}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card
          title="Recent Notifications"
          subtitle="Live alerts while connected"
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate('/player/notifications')}>
              Open Center
            </Button>
          }
        >
          {recentNotifications.length === 0 ? (
            <EmptyState
              title="No notifications"
              description="Arrival confirmations, reminders, and announcements appear here."
            />
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {recentNotifications.map((n) => (
                <div key={n.id} className="py-2.5 flex items-start gap-2.5">
                  <Bell className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#1F2937]">{n.title}</p>
                    <p className="text-xs text-[#64748B] line-clamp-2">{n.message}</p>
                  </div>
                  <span className="text-[11px] text-[#94A3B8] shrink-0 font-mono-data">
                    {formatTimeInZone(n.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
