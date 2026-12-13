import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Calendar, Clock, Layers, Activity, AlertTriangle, Info } from 'lucide-react';
import { StatCard } from '../common/StatCard.jsx';
import { Card } from '../common/Card.jsx';
import { EmptyState } from '../common/EmptyState.jsx';
import { StatusBadge } from '../common/StatusBadge.jsx';
import { formatDateLabel, formatDurationMinutes, formatTimeInZone } from '../../utils/formatters.js';

const CHART_ORANGE = '#F97316';
const CHART_LIGHT_ORANGE = '#FDBA74';
const CHART_GREEN = '#16A34A';
const CHART_GREY = '#94A3B8';

export function PlayerAnalyticsView({ data, range, onChangeRange }) {
  if (!data) return null;
  const { player, summary, charts, history } = data;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Controls & Metric Scope Disclaimer */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1F2937]">
            {player?.name} — Ground Attendance Analytics
          </h2>
          <p className="text-xs text-[#64748B]">
            {player?.position || 'Player'} · Window: {formatDateLabel(data.startDate)} to{' '}
            {formatDateLabel(data.endDate)} ({data.timezone})
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#E2E8F0] rounded-xl">
          {[
            { key: 'today', label: 'Today' },
            { key: '7d', label: 'Last 7 Days' },
            { key: '30d', label: 'Last 30 Days' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => onChangeRange(opt.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                range === opt.key
                  ? 'bg-[#F97316] text-white'
                  : 'text-[#64748B] hover:text-[#1F2937]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] flex items-start gap-2.5 text-xs text-[#9A3412]">
        <Info className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
        <span>
          <strong>Metric Definition:</strong> All duration figures below measure{' '}
          <strong>recorded ground attendance duration</strong> from verified arrival to manual departure. Auto-expired sessions are excluded from manual departure averages and duration totals because actual departure time is unknown.
        </span>
      </div>

      {/* Individual Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Total Days Attended"
          numericValue={summary.totalDaysAttended}
          helper={`Consistency: ${summary.attendanceConsistencyPercent}%`}
          icon={Calendar}
          tone="orange"
        />
        <StatCard
          label="Total Attendance Sessions"
          numericValue={summary.totalSessions}
          helper={`${summary.temporaryDepartures} temporary departure(s)`}
          icon={Layers}
          tone="orange"
        />
        <StatCard
          label="Recorded Ground Duration"
          value={formatDurationMinutes(summary.totalRecordedMinutes)}
          helper={`Avg ${formatDurationMinutes(summary.averageDurationPerAttendedDayMinutes)} / day`}
          icon={Clock}
          tone="green"
        />
        <StatCard
          label="Average Arrival / Departure"
          value={summary.averageArrivalTime || '—'}
          helper={`Avg manual out: ${summary.averageDepartureTime || '—'} · Peak: ${summary.mostCommonArrivalTime || '—'}`}
          icon={Activity}
          tone="neutral"
        />
        <StatCard
          label="Auto-Expired Sessions"
          numericValue={summary.autoExpiredSessions}
          helper="Actual departure unknown"
          icon={AlertTriangle}
          tone={summary.autoExpiredSessions > 0 ? 'red' : 'neutral'}
        />
      </div>

      {/* 6 Individual Charts */}
      {charts.dailyTrend.length === 0 ? (
        <EmptyState
          title="No verified attendance records in selected range"
          description="Charts will render automatically once attendance sessions exist in this date window."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Daily Attendance Trend */}
          <Card title="1. Daily Attendance Trend" subtitle="Sessions recorded per day">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="sessions"
                    name="Sessions"
                    stroke={CHART_ORANGE}
                    fill="#FFEDD5"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* 4. Daily Recorded Ground Duration */}
          <Card title="2. Daily Recorded Ground Duration (Minutes)" subtitle="Verified manual attendance duration">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.dailyDuration}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar
                    dataKey="durationMinutes"
                    name="Ground Duration (mins)"
                    fill={CHART_ORANGE}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* 2. Arrival Time Distribution */}
          <Card title="3. Arrival Time Distribution" subtitle="Frequency by 30-minute arrival window">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.arrivalDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="timeSlot" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Arrivals" fill={CHART_ORANGE} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* 3. Departure Time Distribution */}
          <Card title="4. Manual Departure Time Distribution" subtitle="Excludes auto-expired sessions">
            {charts.departureDistribution.length === 0 ? (
              <EmptyState
                title="No manual departures recorded"
                description="Completed sessions with manual departure timestamps appear here."
              />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.departureDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="timeSlot" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Manual Departures" fill={CHART_GREEN} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* 5. Weekly Comparison */}
          <Card title="5. Weekly Attendance Comparison" subtitle="Current 7 days vs previous 7 days">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.weeklyComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="daysAttended" name="Days Attended" fill={CHART_ORANGE} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="sessions" name="Total Sessions" fill={CHART_LIGHT_ORANGE} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="durationHours" name="Ground Hours" fill={CHART_GREY} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* 6. Attendance Session Count Analysis */}
          <Card title="6. Multi-Session Days Breakdown" subtitle="Days grouped by number of sessions">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.sessionCountAnalysis}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="days" name="Attended Days" fill={CHART_ORANGE} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Individual History Table */}
      <Card title="Recorded Session History" subtitle="Sessions inside selected date window">
        {history.length === 0 ? (
          <EmptyState
            title="No sessions found"
            description="No attendance sessions match this player and date range."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 px-3">Session</th>
                  <th className="py-2.5 px-3">Arrival</th>
                  <th className="py-2.5 px-3">Departure / Closure</th>
                  <th className="py-2.5 px-3 text-right">Recorded Duration</th>
                  <th className="py-2.5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {history.slice(0, 20).map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 pr-3 text-xs font-medium text-[#1F2937]">
                      {formatDateLabel(s.business_date)}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#64748B] tabular-nums">
                      #{s.session_number}
                    </td>
                    <td className="py-2.5 px-3 font-mono-data text-xs text-[#1F2937]">
                      {formatTimeInZone(s.arrival_time)}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#64748B]">
                      {s.status === 'AUTO_EXPIRED' ? (
                        <span>
                          Unknown · Auto-closed {formatTimeInZone(s.system_closure_time)}
                        </span>
                      ) : s.actual_departure_time ? (
                        <span className="font-mono-data text-[#1F2937]">
                          {formatTimeInZone(s.actual_departure_time)}
                        </span>
                      ) : (
                        'Active'
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-data text-xs text-[#1F2937]">
                      {s.status === 'PRESENT' ? 'Active' : formatDurationMinutes(s.duration_minutes)}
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
