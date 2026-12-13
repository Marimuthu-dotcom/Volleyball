import { useEffect, useState } from 'react';
import {
  Power,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  Clock,
  ShieldAlert,
  Navigation,
} from 'lucide-react';
import { attendanceService } from '../../services/attendanceService.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Button } from '../common/Button.jsx';
import { ConfirmDialog } from '../common/ConfirmDialog.jsx';
import { GpsRadarIllustration } from '../common/Illustrations.jsx';
import {
  calculateHaversineMeters,
  formatElapsedSince,
  formatTimeInZone,
} from '../../utils/formatters.js';

export function AttendanceToggleCard({
  user,
  statusData,
  onStatusUpdated,
  onPlayerCoordsCaptured,
}) {
  const { showToast } = useToast();
  const [nowMs, setNowMs] = useState(Date.now());
  const [verifying, setVerifying] = useState(false);
  const [departing, setDeparting] = useState(false);
  const [confirmDepartOpen, setConfirmDepartOpen] = useState(false);
  const [gpsState, setGpsState] = useState({
    phase: 'idle', // idle | permission_check | locating | success | error
    message: '',
    detail: '',
    coords: null,
    distanceMeters: null,
  });

  const isPresent = Boolean(statusData?.isPresent && statusData?.activeSession);
  const activeSession = statusData?.activeSession;
  const ground = statusData?.ground;
  const isDeactivated = user?.status !== 'ACTIVE';

  useEffect(() => {
    if (!isPresent) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isPresent]);

  const handleTurnOn = async () => {
    if (isDeactivated || isPresent || verifying) return;

    if (!navigator.geolocation) {
      setGpsState({
        phase: 'error',
        message: 'GPS Unavailable',
        detail: 'Your browser or device does not support the Geolocation API.',
        coords: null,
        distanceMeters: null,
      });
      return;
    }

    setVerifying(true);
    setGpsState({
      phase: 'locating',
      message: 'Requesting fresh GPS location...',
      detail: 'Obtaining live coordinates and accuracy from your browser.',
      coords: null,
      distanceMeters: null,
    });

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const captured = { latitude, longitude, accuracy };
        onPlayerCoordsCaptured?.(captured);

        const localDistance = ground
          ? calculateHaversineMeters(
              latitude,
              longitude,
              Number(ground.latitude),
              Number(ground.longitude)
            )
          : null;

        setGpsState({
          phase: 'locating',
          message: 'Location permission granted. Verifying with server...',
          detail: `Measured ${localDistance !== null ? `${Math.round(localDistance)}m` : ''} from ground (±${Math.round(accuracy)}m accuracy).`,
          coords: captured,
          distanceMeters: localDistance,
        });

        try {
          const res = await attendanceService.markArrival(captured);
          setGpsState({
            phase: 'success',
            message: 'Location Verified — Attendance Active',
            detail: res.message,
            coords: captured,
            distanceMeters: res.data?.distanceMeters ?? localDistance,
          });
          showToast(res.message, 'success', 'Attendance Marked ON');
          await onStatusUpdated?.();
        } catch (err) {
          const code = err.code;
          let title = 'Verification Failed';
          if (code === 'OUTSIDE_RADIUS') title = 'Outside Permitted Ground Radius';
          else if (code === 'POOR_GPS_ACCURACY') title = 'Poor Location Accuracy';
          else if (!err.status) title = 'Server / Network Error';

          setGpsState({
            phase: 'error',
            message: title,
            detail: err.friendlyMessage || 'Could not confirm attendance with backend.',
            coords: captured,
            distanceMeters: err.data?.distanceMeters ?? localDistance,
          });
          showToast(err.friendlyMessage || 'Arrival verification failed.', 'error', title);
        } finally {
          setVerifying(false);
        }
      },
      (geoError) => {
        let title = 'GPS Unavailable';
        let detail = 'Unable to retrieve your current GPS location.';
        if (geoError.code === geoError.PERMISSION_DENIED) {
          title = 'Location Permission Denied';
          detail =
            'Enable Location Services for this site in your browser address bar or device settings, then try again.';
        } else if (geoError.code === geoError.POSITION_UNAVAILABLE) {
          title = 'GPS Unavailable';
          detail = 'Location signal is currently unavailable. Move outdoors or enable high-accuracy GPS.';
        } else if (geoError.code === geoError.TIMEOUT) {
          title = 'GPS Timeout';
          detail = 'Location request timed out before acquiring a fix. Please try again.';
        }
        setGpsState({
          phase: 'error',
          message: title,
          detail,
          coords: null,
          distanceMeters: null,
        });
        showToast(detail, 'error', title);
        setVerifying(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  };

  const handleConfirmDepart = async () => {
    setDeparting(true);
    try {
      const res = await attendanceService.markDeparture();
      setConfirmDepartOpen(false);
      setGpsState({
        phase: 'idle',
        message: '',
        detail: '',
        coords: null,
        distanceMeters: null,
      });
      showToast(res.message, 'success', 'Attendance Marked OFF');
      await onStatusUpdated?.();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to mark departure.', 'error');
    } finally {
      setDeparting(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border p-6 transition-colors duration-200 ${
        isPresent
          ? 'bg-white border-[#16A34A]/40 shadow-[0_1px_3px_rgba(22,163,74,0.08)]'
          : 'bg-white border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <GpsRadarIllustration active={isPresent} className="w-20 h-20" />
            {verifying && (
              <span className="absolute inset-0 rounded-full border-2 border-[#F97316] animate-radar-ping pointer-events-none" />
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                  isPresent
                    ? 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]'
                    : 'bg-[#FFF7ED] text-[#F97316] border-[#FED7AA]'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {isPresent ? 'ON — Currently Present' : 'OFF — Not Present'}
              </span>
              {ground && (
                <span className="text-xs text-[#64748B] inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#F97316]" />
                  {ground.ground_name} ({ground.permitted_radius_meters}m radius)
                </span>
              )}
            </div>

            {isPresent ? (
              <div className="mt-3">
                <p className="text-sm text-[#64748B]">
                  Session #{activeSession.session_number} active · Arrived at{' '}
                  <strong className="text-[#1F2937]">
                    {formatTimeInZone(activeSession.arrival_time, statusData?.timezone)}
                  </strong>
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <Clock className="w-4 h-4 text-[#16A34A]" />
                  <span className="font-mono-data text-3xl font-bold text-[#1F2937]">
                    {formatElapsedSince(activeSession.arrival_time, nowMs)}
                  </span>
                  <span className="text-xs text-[#64748B]">current session duration</span>
                </div>
              </div>
            ) : (
              <div className="mt-3">
                <h2 className="text-lg font-bold text-[#1F2937]">
                  Ready to Record Ground Arrival
                </h2>
                <p className="mt-1 text-sm text-[#64748B] max-w-xl">
                  Press Turn ON Attendance when you reach the volleyball ground. A fresh browser GPS reading will verify you are within{' '}
                  <strong className="text-[#1F2937]">{ground?.permitted_radius_meters || 50} meters</strong>.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
          {isDeactivated ? (
            <div className="px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-center gap-2 max-w-xs">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Account deactivated. Attendance check-in is disabled.</span>
            </div>
          ) : isPresent ? (
            <Button
              variant="danger"
              size="lg"
              onClick={() => setConfirmDepartOpen(true)}
              className="w-full sm:w-auto"
            >
              <Power className="w-5 h-5" />
              Turn OFF Attendance
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              disabled={verifying}
              onClick={handleTurnOn}
              className="w-full sm:w-auto"
            >
              {verifying ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Verifying GPS...
                </>
              ) : (
                <>
                  <Navigation className="w-5 h-5" />
                  Turn ON Attendance
                </>
              )}
            </Button>
          )}
          <span className="text-[11px] text-[#64748B] text-right">
            {isPresent
              ? 'Manual OFF is allowed even after leaving the ground radius.'
              : 'Requires fresh user-initiated GPS check (no background tracking).'}
          </span>
        </div>
      </div>

      {/* GPS Verification Feedback Panel */}
      {gpsState.phase !== 'idle' && (
        <div
          className={`mt-5 p-3.5 rounded-xl border flex items-start gap-3 text-sm animate-fade-in ${
            gpsState.phase === 'success'
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
              : gpsState.phase === 'error'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
              : 'bg-[#FFF7ED] border-[#FED7AA] text-[#EA580C]'
          }`}
        >
          {gpsState.phase === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          ) : gpsState.phase === 'error' ? (
            <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <p className="font-semibold">{gpsState.message}</p>
            <p className="text-xs mt-0.5 opacity-90">{gpsState.detail}</p>
            {gpsState.coords && (
              <p className="text-[11px] font-mono-data mt-1 opacity-80">
                Lat {gpsState.coords.latitude.toFixed(5)}, Lng {gpsState.coords.longitude.toFixed(5)} · Accuracy ±
                {Math.round(gpsState.coords.accuracy)}m
                {gpsState.distanceMeters !== null ? ` · Distance ${Math.round(gpsState.distanceMeters)}m` : ''}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Explicit GPS Limitation Disclosure */}
      <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
        <span>
          Note: Closing or suspending your browser will not end an active session. Unclosed sessions expire automatically at{' '}
          <strong className="text-[#1F2937]">{statusData?.settings?.daily_expiry_time || '21:00'}</strong> ({statusData?.timezone || 'Asia/Kolkata'}).
        </span>
        <span>GPS verifies reported device coordinates only.</span>
      </div>

      <ConfirmDialog
        open={confirmDepartOpen}
        title="Confirm Attendance Departure (Turn OFF)"
        description={`Closing Session #${activeSession?.session_number || 1} will record your actual manual departure timestamp. Completed sessions cannot be reopened, though returning to the ground later will start a new session.`}
        confirmLabel="Confirm Departure (OFF)"
        cancelLabel="Stay Active"
        variant="primary"
        loading={departing}
        onConfirm={handleConfirmDepart}
        onCancel={() => setConfirmDepartOpen(false)}
      />
    </div>
  );
}
