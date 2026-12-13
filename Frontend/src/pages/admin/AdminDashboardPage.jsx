import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserMinus,
  CheckCircle2,
  Clock,
  Layers,
  Timer,
  LogIn,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { attendanceService } from '../../services/attendanceService.js';
import { useSocket } from '../../context/SocketContext.jsx';
import { StatCard } from '../../components/common/StatCard.jsx';
import { Card } from '../../components/common/Card.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { SkeletonRows } from '../../components/common/LoadingScreen.jsx';
import { Button } from '../../components/common/Button.jsx';
import { EmptyPlayersIllustration } from '../../components/common/Illustrations.jsx';
import {
  formatDurationMinutes,
  formatElapsedSince,
  formatTimeInZone,
  getInitials,
} from '../../utils/formatters.js';

export function AdminDashboardPage() {
  const { refreshTick } = useSocket();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('status'); // status | name | sessions
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const loadDashboard = useCallback(async () => {
    try {
      const res = await attendanceService.getAdminLive();
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load live dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, refreshTick]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const filteredPlayers = useMemo(() => {
    const list = data?.livePlayers || [];
    const q = search.trim().toLowerCase();

    const matched = list.filter((p) => {
      if (statusFilter !== 'ALL' && p.current_status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.position || '').toLowerCase().includes(q)
      );
    });

    const statusOrder = { PRESENT: 1, COMPLETED: 2, AUTO_EXPIRED: 3, NOT_ARRIVED: 4, INACTIVE: 5 };
    return [...matched].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortBy === 'sessions') cmp = a.sessions_today - b.sessions_today;
      else cmp = (statusOrder[a.current_status] || 9) - (statusOrder[b.current_status] || 9);
      return sortAsc ? cmp : -cmp;
    });
  }, [data, search, statusFilter, sortBy, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredPlayers.length / pageSize));
  const pagedPlayers = filteredPlayers.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (field) => {
    if (sortBy === field) setSortAsc((s) => !s);
    else {
      setSortBy(field);
      setSortAsc(true);
    }
  };

  if (loading) return <SkeletonRows rows={7} />;

  if (error && !data) {
    return (
      <Card>
        <p className="text-sm text-[#DC2626]">{error}</p>
        <div className="mt-3">
          <Button onClick={loadDashboard}>Retry</Button>
        </div>
      </Card>
    );
  }

  const stats = data?.stats || {};

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 9 Overall Dashboard Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          label="Total Registered Players"
          numericValue={stats.totalRegisteredPlayers || 0}
          helper="Active club members"
          icon={Users}
          tone="neutral"
        />
        <StatCard
          label="Currently Present"
          numericValue={stats.currentlyPresent || 0}
          helper="Live on ground now"
          icon={UserCheck}
          tone="green"
        />
        <StatCard
          label="Not Yet Arrived Today"
          numericValue={stats.notYetArrivedToday || 0}
          helper={`Business date: ${data?.businessDate || ''}`}
          icon={UserMinus}
          tone="neutral"
        />
        <StatCard
          label="Completed Sessions Today"
          numericValue={stats.completedSessionsToday || 0}
          helper={`${stats.totalSessionsToday || 0} total sessions today`}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Auto-Expired Today"
          numericValue={stats.autoExpiredSessionsToday || 0}
          helper={`Daily expiry at ${data?.settings?.daily_expiry_time || '21:00'}`}
          icon={Clock}
          tone={stats.autoExpiredSessionsToday > 0 ? 'orange' : 'neutral'}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Sessions Today"
          numericValue={stats.totalSessionsToday || 0}
          helper="Includes multi-session arrivals"
          icon={Layers}
          tone="orange"
        />
        <StatCard
          label="Recorded Ground Duration"
          value={formatDurationMinutes(stats.totalRecordedDurationMinutes || 0)}
          helper="Verified manual sessions today"
          icon={Timer}
          tone="orange"
        />
        <StatCard
          label="First Arrival Today"
          value={formatTimeInZone(stats.firstArrivalTime, data?.timezone)}
          helper="Earliest verified check-in"
          icon={LogIn}
          tone="neutral"
        />
        <StatCard
          label="Latest Arrival Today"
          value={formatTimeInZone(stats.latestArrivalTime, data?.timezone)}
          helper="Most recent verified check-in"
          icon={LogIn}
          tone="neutral"
        />
      </div>

      {/* Live Attendance Monitoring Table */}
      <Card
        title="Live Ground Attendance Monitoring"
        subtitle="Updates automatically via Socket.IO when players arrive or depart"
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/admin/ground-settings')}>
              Ground: {data?.ground?.permitted_radius_meters || 50}m
            </Button>
            <Button variant="secondary" size="sm" onClick={() => navigate('/admin/players')}>
              Manage Players
            </Button>
          </div>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search player name, email, or court position..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PRESENT">Present (Active)</option>
            <option value="COMPLETED">Completed Today</option>
            <option value="AUTO_EXPIRED">Auto-expired</option>
            <option value="NOT_ARRIVED">Not Arrived</option>
            <option value="INACTIVE">Inactive Account</option>
          </select>
        </div>

        {pagedPlayers.length === 0 ? (
          <EmptyState
            title="No players match your filter"
            description="Adjust your search or invite players to start monitoring ground attendance."
            illustration={<EmptyPlayersIllustration />}
            action={
              <Button onClick={() => navigate('/admin/players')}>Open Player Management</Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                    <th className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer"
                      >
                        Player <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('status')}
                        className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer"
                      >
                        Current Status <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3">Arrival Time</th>
                    <th className="py-2.5 px-3">Session Duration</th>
                    <th className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('sessions')}
                        className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer"
                      >
                        Sessions Today <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-3">Last Activity</th>
                    <th className="py-2.5 pl-3 text-right">Analytics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-sm">
                  {pagedPlayers.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C] text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitials(p.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#1F2937] truncate">{p.name}</p>
                            <p className="text-xs text-[#64748B] truncate">{p.position || 'Player'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={p.current_status} />
                      </td>
                      <td className="py-3 px-3 font-mono-data text-xs text-[#1F2937]">
                        {formatTimeInZone(p.arrival_time, data?.timezone)}
                      </td>
                      <td className="py-3 px-3 font-mono-data text-xs text-[#1F2937]">
                        {p.active_session ? (
                          <span className="text-[#16A34A] font-semibold">
                            {formatElapsedSince(p.active_session.arrival_time, nowMs)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-data text-xs font-semibold text-[#1F2937]">
                        {p.sessions_today}
                      </td>
                      <td className="py-3 px-3 font-mono-data text-xs text-[#64748B]">
                        {formatTimeInZone(p.last_activity, data?.timezone)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/player-analytics?playerId=${p.id}`)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#F97316] hover:text-[#EA580C] cursor-pointer"
                        >
                          Inspect
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
                <span>
                  Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredPlayers.length)} of{' '}
                  {filteredPlayers.length} players
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </Button>
                  <span className="px-2 font-mono-data">
                    {page} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
