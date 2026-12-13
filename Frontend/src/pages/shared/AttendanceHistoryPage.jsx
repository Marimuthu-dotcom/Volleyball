import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Edit3, ExternalLink } from 'lucide-react';
import { attendanceService } from '../../services/attendanceService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { SkeletonRows } from '../../components/common/LoadingScreen.jsx';
import { Button } from '../../components/common/Button.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { formatDateLabel, formatDurationMinutes, formatTimeInZone } from '../../utils/formatters.js';

export function AttendanceHistoryPage({ adminScope = false }) {
  const { user } = useAuth();
  const { refreshTick } = useSocket();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const isAdminMode = Boolean(adminScope && user?.is_admin);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [editingSession, setEditingSession] = useState(null);
  const [correctionStatus, setCorrectionStatus] = useState('COMPLETED');
  const [correctionDeparture, setCorrectionDeparture] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [savingCorrection, setSavingCorrection] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await attendanceService.getHistory({
        scope: isAdminMode ? 'all' : 'self',
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      });
      setSessions(res.data || []);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to load attendance history.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdminMode, startDate, endDate, statusFilter, showToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, refreshTick]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (!q) return true;
      return (
        (s.player_name || '').toLowerCase().includes(q) ||
        (s.ground_name_snapshot || '').toLowerCase().includes(q) ||
        String(s.business_date).includes(q)
      );
    });
  }, [sessions, search]);

  // Group daily summary for player view
  const dailySummary = useMemo(() => {
    const map = {};
    filtered.forEach((s) => {
      const d = String(s.business_date).slice(0, 10);
      if (!map[d]) map[d] = { date: d, sessions: [], totalMinutes: 0, autoExpired: 0 };
      map[d].sessions.push(s);
      if (s.status === 'COMPLETED') map[d].totalMinutes += Number(s.duration_minutes || 0);
      if (s.status === 'AUTO_EXPIRED') map[d].autoExpired += 1;
    });
    return Object.values(map).sort((a, b) => b.date.localeCompare(a.date));
  }, [filtered]);

  const openCorrection = (s) => {
    setEditingSession(s);
    setCorrectionStatus('COMPLETED');
    const arrDate = String(s.business_date).slice(0, 10);
    setCorrectionDeparture(`${arrDate}T19:30`);
    setCorrectionReason('');
  };

  const submitCorrection = async () => {
    if (correctionReason.trim().length < 5) {
      showToast('Please enter a correction reason (at least 5 characters).', 'warning');
      return;
    }
    setSavingCorrection(true);
    try {
      const depIso =
        correctionStatus === 'COMPLETED' && correctionDeparture
          ? new Date(`${correctionDeparture}:00+05:30`).toISOString()
          : null;
      await attendanceService.correctSession(editingSession.id, {
        newStatus: correctionStatus,
        newDepartureTime: depIso,
        reason: correctionReason.trim(),
      });
      showToast('Attendance session corrected and logged in Audit Logs.', 'success');
      setEditingSession(null);
      await loadHistory();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to save correction.', 'error');
    } finally {
      setSavingCorrection(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Card
        title={isAdminMode ? 'All Players Attendance Records' : 'My Attendance History'}
        subtitle={
          isAdminMode
            ? 'Review sessions, distinguish manual departure vs auto-expiry, and audit corrections'
            : 'Daily summaries and individual arrival/departure sessions'
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAdminMode ? 'Search player, ground, or date...' : 'Filter by ground or date...'}
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PRESENT">Present (Active)</option>
            <option value="COMPLETED">Completed</option>
            <option value="AUTO_EXPIRED">Auto-expired</option>
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
          />
        </div>

        {loading ? (
          <SkeletonRows rows={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No attendance records found"
            description="Attendance records will appear here after verified arrivals and departures."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                  {isAdminMode && <th className="py-2.5 pr-3">Player</th>}
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Session</th>
                  <th className="py-2.5 px-3">Arrival</th>
                  <th className="py-2.5 px-3">Departure / System Closure</th>
                  <th className="py-2.5 px-3 text-right">Duration</th>
                  <th className="py-2.5 px-3">Closure Reason</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                  {isAdminMode && <th className="py-2.5 pl-3 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC]">
                    {isAdminMode && (
                      <td className="py-3 pr-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/player-analytics?playerId=${s.user_id}`)}
                          className="font-medium text-[#1F2937] hover:text-[#F97316] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {s.player_name}
                          <ExternalLink className="w-3 h-3 text-[#94A3B8]" />
                        </button>
                      </td>
                    )}
                    <td className="py-3 px-3 text-xs font-medium text-[#1F2937] whitespace-nowrap">
                      {formatDateLabel(s.business_date)}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#64748B] tabular-nums">
                      #{s.session_number}
                    </td>
                    <td className="py-3 px-3 font-mono-data text-xs text-[#1F2937] whitespace-nowrap">
                      {formatTimeInZone(s.arrival_time)}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#64748B]">
                      {s.status === 'AUTO_EXPIRED' ? (
                        <span>
                          Actual departure unknown · Auto-closed {formatTimeInZone(s.system_closure_time)}
                        </span>
                      ) : s.actual_departure_time ? (
                        <span className="font-mono-data text-[#1F2937]">
                          {formatTimeInZone(s.actual_departure_time)}
                        </span>
                      ) : (
                        <span className="text-[#16A34A] font-medium">Session active</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-data text-xs text-[#1F2937] whitespace-nowrap">
                      {s.status === 'PRESENT' ? 'Active' : formatDurationMinutes(s.duration_minutes)}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#64748B]">
                      {s.closure_reason || '—'}
                      {s.is_corrected ? ' (Corrected)' : ''}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <StatusBadge status={s.status} />
                    </td>
                    {isAdminMode && (
                      <td className="py-3 pl-3 text-right">
                        {s.status !== 'PRESENT' && (
                          <button
                            type="button"
                            onClick={() => openCorrection(s)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#F97316] hover:text-[#EA580C] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Correct
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {!isAdminMode && dailySummary.length > 0 && (
        <Card
          title="Daily Ground Attendance Totals"
          subtitle="Aggregated from individual verified sessions per day"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {dailySummary.slice(0, 9).map((day) => (
              <div
                key={day.date}
                className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-semibold text-[#1F2937]">{formatDateLabel(day.date)}</p>
                  <p className="text-xs text-[#64748B]">
                    {day.sessions.length} session(s)
                    {day.autoExpired > 0 ? ` · ${day.autoExpired} auto-expired` : ''}
                  </p>
                </div>
                <span className="font-mono-data text-sm font-bold text-[#F97316]">
                  {formatDurationMinutes(day.totalMinutes)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Admin Audited Correction Dialog */}
      <ConfirmDialog
        open={Boolean(editingSession)}
        title={`Correct Attendance Session #${editingSession?.session_number || ''}`}
        description={`Original record for ${editingSession?.player_name || ''} on ${formatDateLabel(
          editingSession?.business_date
        )} will remain traceable in the audit log.`}
        confirmLabel="Save Audited Correction"
        loading={savingCorrection}
        onConfirm={submitCorrection}
        onCancel={() => setEditingSession(null)}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#1F2937] mb-1">Updated Status</label>
            <select
              value={correctionStatus}
              onChange={(e) => setCorrectionStatus(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
            >
              <option value="COMPLETED">Completed (Confirmed Manual Departure)</option>
              <option value="AUTO_EXPIRED">Auto-expired (Departure Unknown)</option>
            </select>
          </div>

          {correctionStatus === 'COMPLETED' && (
            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">
                Confirmed Departure Time (IST)
              </label>
              <input
                type="datetime-local"
                value={correctionDeparture}
                onChange={(e) => setCorrectionDeparture(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1F2937] mb-1">
              Mandatory Audit Reason
            </label>
            <textarea
              rows={2}
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Explain why this attendance record is being corrected..."
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}
