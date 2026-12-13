import { useCallback, useEffect, useState } from 'react';
import { Compass, Clock, Calendar, TrendingUp, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { analyticsService } from '../../services/analyticsService.js';
import { Card } from '../../components/common/Card.jsx';
import { StatCard } from '../../components/common/StatCard.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { LoadingScreen } from '../../components/common/LoadingScreen.jsx';
import { formatDurationMinutes } from '../../utils/formatters.js';

export function PlayerInsightsPage() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadInsights = useCallback(async () => {
    try {
      const res = await analyticsService.getMyInsights();
      setInsights(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  if (loading) return <LoadingScreen message="Analyzing historical attendance patterns..." />;

  if (!insights?.sufficientData) {
    return (
      <Card
        title="Personal Attendance Pattern Estimates"
        subtitle="More verified history needed"
      >
        <EmptyState
          title={`Insufficient History (${insights?.attendedDaysCount || 0} / ${
            insights?.minimumDaysRequired || 3
          } attended days)`}
          description={
            insights?.disclaimer ||
            'At least 3 distinct attended days are required before estimated arrival windows and consistency patterns can be computed.'
          }
        />
      </Card>
    );
  }

  const est = insights.estimates;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="p-4 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] flex items-start gap-3">
        <Info className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-[#1F2937]">
            Statistical Estimates Only — Not Guaranteed Future Arrivals
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">{insights.disclaimer}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Estimated Usual Arrival Window"
          value={est.estimatedArrivalWindow}
          helper="25th–75th percentile estimate"
          icon={Compass}
          tone="orange"
        />
        <StatCard
          label="Most Common Arrival (Est.)"
          value={est.mostCommonArrivalTime || '—'}
          helper={`Average: ${est.averageArrivalTime || '—'}`}
          icon={Clock}
          tone="orange"
        />
        <StatCard
          label="Est. Avg Ground Time / Day"
          value={formatDurationMinutes(est.averageGroundDurationMinutes)}
          helper="Based on manual departures"
          icon={Calendar}
          tone="green"
        />
        <StatCard
          label="30-Day Consistency (Est.)"
          value={`${est.weeklyConsistencyPercent}%`}
          helper={`${insights.attendedDaysCount} distinct attended day(s)`}
          icon={TrendingUp}
          tone="neutral"
        />
      </div>

      <Card
        title="Historical Attendance & Duration Trend"
        subtitle="Recorded ground attendance sessions over recent attended dates"
      >
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={insights.charts?.dailyTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="durationMinutes"
                name="Ground Duration (mins)"
                stroke="#F97316"
                fill="#FFEDD5"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
