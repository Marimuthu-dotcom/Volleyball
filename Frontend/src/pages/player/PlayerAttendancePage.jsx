import { useCallback, useEffect, useState } from 'react';
import { MapPin, Navigation, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { attendanceService } from '../../services/attendanceService.js';
import { AttendanceToggleCard } from '../../components/attendance/AttendanceToggleCard.jsx';
import { GroundMap } from '../../components/maps/GroundMap.jsx';
import { Card } from '../../components/common/Card.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { LoadingScreen } from '../../components/common/LoadingScreen.jsx';
import { formatDurationMinutes, formatTimeInZone } from '../../utils/formatters.js';

export function PlayerAttendancePage() {
  const { user } = useAuth();
  const { refreshTick } = useSocket();
  const [statusData, setStatusData] = useState(null);
  const [playerCoords, setPlayerCoords] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStatus = useCallback(async () => {
    try {
      const res = await attendanceService.getMyStatus();
      setStatusData(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus, refreshTick]);

  if (loading) return <LoadingScreen message="Loading attendance console..." />;

  const ground = statusData?.ground;
  const todaySessions = statusData?.todaySessions || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <AttendanceToggleCard
        user={user}
        statusData={statusData}
        onStatusUpdated={loadStatus}
        onPlayerCoordsCaptured={setPlayerCoords}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Configured Ground Geofence"
          subtitle={ground ? `${ground.ground_name} · Permitted Radius: ${ground.permitted_radius_meters}m` : 'Ground coordinates'}
        >
          {ground ? (
            <>
              <GroundMap
                groundLat={ground.latitude}
                groundLng={ground.longitude}
                radiusMeters={ground.permitted_radius_meters}
                groundName={ground.ground_name}
                playerCoords={playerCoords}
                heightClass="h-80"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#F97316]" />
                  {ground.address || `${ground.latitude}, ${ground.longitude}`}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-[#16A34A]" />
                  Max GPS accuracy threshold: {ground.max_accuracy_meters}m
                </span>
              </div>
            </>
          ) : (
            <EmptyState
              title="No ground configured"
              description="An administrator needs to configure the volleyball court coordinates first."
            />
          )}
        </Card>

        <Card
          title="Multi-Session Activity Today"
          subtitle="Every arrival creates a new session; manual departure closes only the active session"
        >
          <div className="mb-4 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-start gap-2.5 text-xs text-[#64748B]">
            <Info className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
            <span>
              Leaving temporarily and returning later? Mark OFF when leaving and press ON again when you return to the ground. Completed sessions cannot be reopened.
            </span>
          </div>

          {todaySessions.length === 0 ? (
            <EmptyState
              title="No sessions started today"
              description="Press Turn ON Attendance above once you are inside the volleyball court perimeter."
            />
          ) : (
            <div className="space-y-3">
              {todaySessions.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#1F2937]">
                        Session #{s.session_number}
                      </span>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-xs text-[#64748B] mt-1 font-mono-data">
                      Arrived: {formatTimeInZone(s.arrival_time)}
                      {s.status === 'COMPLETED' && s.actual_departure_time
                        ? ` · Departed: ${formatTimeInZone(s.actual_departure_time)}`
                        : s.status === 'AUTO_EXPIRED'
                        ? ` · Auto-expired at ${formatTimeInZone(s.system_closure_time)} (actual departure unknown)`
                        : ' · Active'}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] mt-0.5">
                      Verified {Math.round(s.arrival_distance_meters || 0)}m from {s.ground_name_snapshot}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[#64748B] block">Recorded Duration</span>
                    <span className="font-mono-data text-sm font-semibold text-[#1F2937]">
                      {s.status === 'PRESENT' ? 'Active' : formatDurationMinutes(s.duration_minutes)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
