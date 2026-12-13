import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { playersService } from '../../services/playersService.js';
import { analyticsService } from '../../services/analyticsService.js';
import { PlayerAnalyticsView } from '../../components/analytics/PlayerAnalyticsView.jsx';
import { Card } from '../../components/common/Card.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { LoadingScreen } from '../../components/common/LoadingScreen.jsx';

export function IndividualPlayerAnalyticsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [players, setPlayers] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('playerId') || '');
  const [range, setRange] = useState('30d');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loadingPlayers, setLoadingPlayers] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await playersService.list();
        const list = res.data || [];
        setPlayers(list);
        if (!selectedId && list.length > 0) {
          setSelectedId(String(list[0].id));
        }
      } finally {
        setLoadingPlayers(false);
      }
    })();
  }, []);

  const loadPlayerAnalytics = useCallback(async () => {
    if (!selectedId) return;
    setLoadingAnalytics(true);
    try {
      const res = await analyticsService.getPlayerAnalytics(selectedId, range);
      setAnalyticsData(res.data);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [selectedId, range]);

  useEffect(() => {
    loadPlayerAnalytics();
  }, [loadPlayerAnalytics]);

  const handleSelectPlayer = (id) => {
    setSelectedId(id);
    setSearchParams({ playerId: id });
  };

  if (loadingPlayers) return <LoadingScreen message="Loading player roster..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <Card
        title="Select Player to Inspect"
        subtitle="View verified ground attendance statistics, multi-session patterns, and individual history"
      >
        {players.length === 0 ? (
          <EmptyState
            title="No players registered"
            description="Invite players in Player Management to analyze individual attendance."
          />
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="player-select" className="text-sm font-medium text-[#1F2937]">
              Player:
            </label>
            <select
              id="player-select"
              value={selectedId}
              onChange={(e) => handleSelectPlayer(e.target.value)}
              className="min-w-[260px] px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
            >
              {players.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name} ({p.position || 'Player'}) — {p.status}
                </option>
              ))}
            </select>
          </div>
        )}
      </Card>

      {loadingAnalytics ? (
        <LoadingScreen message="Loading individual player analytics..." />
      ) : (
        <PlayerAnalyticsView data={analyticsData} range={range} onChangeRange={setRange} />
      )}
    </div>
  );
}
