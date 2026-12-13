import { useCallback, useEffect, useState } from 'react';
import { analyticsService } from '../../services/analyticsService.js';
import { PlayerAnalyticsView } from '../../components/analytics/PlayerAnalyticsView.jsx';
import { LoadingScreen } from '../../components/common/LoadingScreen.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Button } from '../../components/common/Button.jsx';

export function PlayerAnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await analyticsService.getMyAnalytics(range);
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load personal analytics.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <LoadingScreen message="Calculating your attendance analytics..." />;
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

  return <PlayerAnalyticsView data={data} range={range} onChangeRange={setRange} />;
}
