import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Layers, Users, Clock, AlertTriangle, Info } from 'lucide-react';
import { analyticsService } from '../../services/analyticsService.js';
import { useSocket } from '../../context/SocketContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { StatCard } from '../../components/common/StatCard.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { LoadingScreen } from '../../components/common/LoadingScreen.jsx';
import { Button } from '../../components/common/Button.jsx';
import { formatDateLabel, formatDurationMinutes } from '../../utils/formatters.js';

const ORANGE = '#F97316';
const LIGHT_ORANGE = '#FDBA74';
const GREEN = '#16A34A';

export function OverallAnalyticsPage() {
  const { refreshTick } = useSocket();
  const [range, setRange] = useState('7d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await analyticsService.getOverall(range);
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load overall analytics.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics, refreshTick]);

  if (loading) return <LoadingScreen message="Aggregating club attendance analytics..." />;
  if (error) {
    return (
      <Card>
        <p className="text-sm text-[#DC2626]">{error}</p>
        <div className="mt-3">
          <Button onClick={loadAnalytics}>Retry</Button>
        </div>
      </Card>
    );
  }

  const summary = data?.summary || {};
  const charts = data?.charts || {};
  const hasRecords = (summary.totalSessions || 0) > 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Range Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1F2937]">Overall Attendance Analytics</h2>
          <p className="text-xs text-[#64748B]">
            Range: {formatDateLabel(data?.startDate)} to {formatDateLabel(data?.endDate)} ({data?.timezone})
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
              onClick={() => setRange(opt.key)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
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

      {data?.containsDemoSeedData && (
        <div className="p-3.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] flex items-start gap-2.5 text-xs text-[#9A3412]">
          <Info className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
          <span>
            Includes historical sample club records seeded for preview evaluation. You can clear sample data anytime from System Settings to inspect empty database states.
          </span>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Attendance Sessions"
          numericValue={summary.totalSessions || 0}
          helper={`${summary.completedSessions || 0} manually completed`}
          icon={Layers}
          tone="orange"
        />
        <StatCard
          label="Unique Players Attended"
          numericValue={summary.uniquePlayersAttended || 0}
          helper="Distinct club players"
          icon={Users}
          tone="green"
        />
        <StatCard
          label="Recorded Ground Duration"
          value={formatDurationMinutes(summary.totalRecordedMinutes || 0)}
          helper="Verified arrival-to-departure"
          icon={Clock}
          tone="orange"
        />
        <StatCard
          label="Auto-Expired Sessions"
          numericValue={summary.autoExpiredSessions || 0}
          helper="Departure time unknown"
          icon={AlertTriangle}
          tone={summary.autoExpiredSessions > 0 ? 'red' : 'neutral'}
        />
      </div>

      {!hasRecords ? (
        <EmptyState
          title="No verified attendance records in this date window"
          description="Select a wider range (Last 7 Days / Last 30 Days) or record GPS-verified arrivals to populate analytics charts."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* A. Daily Arrival Analysis */}
          <Card
            title="A. Daily Arrival Analysis"
            subtitle="Number of player arrivals grouped by 30-minute time windows"
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.dailyArrivalAnalysis || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="timeSlot" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="players" name="Arrivals" fill={ORANGE} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* B. Daily Attendance Trend */}
          <Card
            title="B. Daily Attendance Trend"
            subtitle="Unique players attending per business date"
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.dailyTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="uniquePlayers"
                    name="Unique Players"
                    stroke={ORANGE}
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: ORANGE }}
                  />
                  <Line
                    type="monotone"
                    dataKey="totalSessions"
                    name="Total Sessions"
                    stroke="#64748B"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* C. Attendance Duration Analysis */}
          <Card
            title="C. Recorded Ground Duration Analysis"
            subtitle="Total verified ground attendance hours across dates (excludes auto-expired unknowns)"
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.durationAnalysis || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="totalRecordedHours"
                    name="Ground Hours"
                    stroke={ORANGE}
                    fill="#FFEDD5"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* D. Arrival and Departure Distribution */}
          <Card
            title="D. Arrival & Manual Departure Distribution"
            subtitle="Comparison of common arrival windows vs manual departure windows"
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.arrivalDepartureDistribution || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="timeSlot" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="arrivals" name="Arrivals" fill={ORANGE} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="departures" name="Manual Departures" fill={GREEN} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* E. Attendance Session Analysis */}
          <Card
            title="E. Multi-Session Frequency Analysis"
            subtitle="Player-days grouped by 1, 2, 3, or 4+ sessions per day"
            className="lg:col-span-2"
          >
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.sessionAnalysis || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#1F2937' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="count"
                    name="Player-Days"
                    fill={LIGHT_ORANGE}
                    stroke={ORANGE}
                    strokeWidth={1.5}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
