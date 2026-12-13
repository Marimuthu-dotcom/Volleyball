import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Download, Filter } from 'lucide-react';
import { attendanceService } from '../../services/attendanceService.js';
import { playersService } from '../../services/playersService.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Button } from '../../components/common/Button.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import {
  exportRowsToCsv,
  exportRowsToExcel,
  formatDateLabel,
  formatDateTimeInZone,
  formatDurationMinutes,
} from '../../utils/formatters.js';

export function ReportsPage() {
  const { showToast } = useToast();
  const [players, setPlayers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [periodPreset, setPeriodPreset] = useState('month'); // today | week | month | custom
  const [selectedPlayerId, setSelectedPlayerId] = useState('ALL');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const computeDates = useCallback(() => {
    const now = new Date();
    const toYmd = (d) =>
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
    const today = toYmd(now);
    if (periodPreset === 'today') return { startDate: today, endDate: today };
    if (periodPreset === 'week') {
      return { startDate: toYmd(new Date(now.getTime() - 6 * 86400000)), endDate: today };
    }
    if (periodPreset === 'month') {
      return { startDate: toYmd(new Date(now.getTime() - 29 * 86400000)), endDate: today };
    }
    return { startDate: customStart || undefined, endDate: customEnd || undefined };
  }, [periodPreset, customStart, customEnd]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { startDate, endDate } = computeDates();
      const [pRes, hRes] = await Promise.all([
        playersService.list(),
        attendanceService.getHistory({
          scope: 'all',
          userId: selectedPlayerId !== 'ALL' ? selectedPlayerId : undefined,
          startDate,
          endDate,
        }),
      ]);
      setPlayers(pRes.data || []);
      setSessions(hRes.data || []);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to generate report preview.', 'error');
    } finally {
      setLoading(false);
    }
  }, [computeDates, selectedPlayerId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const summary = useMemo(() => {
    const completed = sessions.filter((s) => s.status === 'COMPLETED');
    const autoExpired = sessions.filter((s) => s.status === 'AUTO_EXPIRED');
    const active = sessions.filter((s) => s.status === 'PRESENT');
    const totalMinutes = completed.reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0);
    return {
      total: sessions.length,
      completed: completed.length,
      autoExpired: autoExpired.length,
      active: active.length,
      totalMinutes,
    };
  }, [sessions]);

  const exportableRows = useMemo(
    () =>
      sessions.map((s) => ({
        Date: String(s.business_date).slice(0, 10),
        Player_Name: s.player_name,
        Player_Email: s.player_email,
        Session_Number: s.session_number,
        Arrival_Time_IST: formatDateTimeInZone(s.arrival_time),
        Actual_Manual_Departure_IST: s.actual_departure_time
          ? formatDateTimeInZone(s.actual_departure_time)
          : 'UNKNOWN / NOT RECORDED',
        System_Closure_Time_IST: s.system_closure_time
          ? formatDateTimeInZone(s.system_closure_time)
          : 'N/A',
        Completion_Type:
          s.status === 'AUTO_EXPIRED'
            ? 'Auto-Expired by System'
            : s.status === 'COMPLETED'
            ? 'Manually Completed'
            : 'Active Session',
        Closure_Reason: s.closure_reason || 'OPEN',
        Recorded_Ground_Duration_Minutes:
          s.status === 'COMPLETED' ? Number(s.duration_minutes || 0) : '',
        Ground_Snapshot: s.ground_name_snapshot || '',
        Distance_Meters: s.arrival_distance_meters ?? '',
      })),
    [sessions]
  );

  const handleExportCsv = () => {
    if (exportableRows.length === 0) return;
    exportRowsToCsv(`volleyball-attendance-report-${periodPreset}.csv`, exportableRows);
    showToast('CSV attendance report exported.', 'success');
  };

  const handleExportExcel = () => {
    if (exportableRows.length === 0) return;
    exportRowsToExcel(
      `volleyball-attendance-report-${periodPreset}.xlsx`,
      'AttendanceReport',
      exportableRows
    );
    showToast('Excel (.xlsx) attendance report exported.', 'success');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Card
        title="Attendance Reports & Data Export"
        subtitle="Reports clearly distinguish manual departures from system auto-expiry closures"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" disabled={exportableRows.length === 0} onClick={handleExportCsv}>
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Button disabled={exportableRows.length === 0} onClick={handleExportExcel}>
              <FileSpreadsheet className="w-4 h-4" />
              Export Excel (.xlsx)
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">Report Period</label>
            <select
              value={periodPreset}
              onChange={(e) => setPeriodPreset(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
            >
              <option value="today">Particular Date (Today)</option>
              <option value="week">Last 7 Days (Weekly)</option>
              <option value="month">Last 30 Days (Monthly)</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#64748B] mb-1">Player Scope</label>
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
            >
              <option value="ALL">All Registered Players</option>
              {players.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {periodPreset === 'custom' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Start Date</label>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">End Date</label>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
            </>
          )}
        </div>

        {/* Summary Strip Before Export */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
          <div>
            <span className="text-xs text-[#64748B] block">Total Matching Sessions</span>
            <span className="font-mono-data text-lg font-bold text-[#1F2937]">{summary.total}</span>
          </div>
          <div>
            <span className="text-xs text-[#64748B] block">Manually Completed</span>
            <span className="font-mono-data text-lg font-bold text-[#16A34A]">{summary.completed}</span>
          </div>
          <div>
            <span className="text-xs text-[#64748B] block">Auto-Expired (Unknown Out)</span>
            <span className="font-mono-data text-lg font-bold text-[#F97316]">{summary.autoExpired}</span>
          </div>
          <div>
            <span className="text-xs text-[#64748B] block">Verified Ground Duration</span>
            <span className="font-mono-data text-lg font-bold text-[#1F2937]">
              {formatDurationMinutes(summary.totalMinutes)}
            </span>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-[#64748B] py-4">Preparing report summary...</p>
        ) : sessions.length === 0 ? (
          <EmptyState
            title="No attendance records match this report filter"
            description="Adjust the date range or player scope to include recorded sessions."
            action={
              <Button variant="outline" onClick={() => { setPeriodPreset('month'); setSelectedPlayerId('ALL'); }}>
                <Filter className="w-4 h-4" />
                Reset Filters
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 px-3">Player</th>
                  <th className="py-2.5 px-3">Arrival</th>
                  <th className="py-2.5 px-3">Actual Departure</th>
                  <th className="py-2.5 px-3">System Closure</th>
                  <th className="py-2.5 px-3 text-right">Duration</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {sessions.slice(0, 30).map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 pr-3 text-xs font-medium text-[#1F2937]">
                      {formatDateLabel(s.business_date)}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#1F2937]">
                      {s.player_name} (#{s.session_number})
                    </td>
                    <td className="py-2.5 px-3 font-mono-data text-xs text-[#1F2937]">
                      {formatDateTimeInZone(s.arrival_time)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-data text-xs text-[#1F2937]">
                      {s.actual_departure_time ? formatDateTimeInZone(s.actual_departure_time) : 'Unknown'}
                    </td>
                    <td className="py-2.5 px-3 font-mono-data text-xs text-[#64748B]">
                      {s.system_closure_time ? formatDateTimeInZone(s.system_closure_time) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-data text-xs text-[#1F2937]">
                      {s.status === 'COMPLETED' ? formatDurationMinutes(s.duration_minutes) : '—'}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      <StatusBadge status={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
