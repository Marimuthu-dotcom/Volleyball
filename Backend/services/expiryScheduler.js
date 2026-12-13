import { store } from './store.js';
import { emitEvent } from '../config/socket.js';
import {
  DEFAULT_TIMEZONE,
  getBusinessDate,
  getLocalTimeHHmm,
  buildZonedIsoTimestamp,
} from '../utils/timezone.js';

let schedulerTimer = null;

function hhmmToMinutes(hhmm) {
  const [h, m] = String(hhmm || '21:00').split(':').map(Number);
  return h * 60 + m;
}

export async function runExpiryCheckOnce() {
  try {
    const settings = await store.getSystemSettings();
    const tz = settings.timezone || DEFAULT_TIMEZONE;
    const now = new Date();
    const todayDate = getBusinessDate(now, tz);
    const currentHHmm = getLocalTimeHHmm(now, tz);
    const currentMins = hhmmToMinutes(currentHHmm);
    const expiryMins = hhmmToMinutes(settings.daily_expiry_time || '21:00');
    const reminderMins = Number(settings.reminder_minutes_before ?? 15);

    const activeSessions = await store.listAllActiveSessions();

    for (const session of activeSessions) {
      const sessionDate =
        typeof session.business_date === 'string'
          ? session.business_date.slice(0, 10)
          : getBusinessDate(new Date(session.business_date), tz);

      const isPastDay = sessionDate < todayDate;
      const isTodayPastExpiry = sessionDate === todayDate && currentMins >= expiryMins;

      // Also check if session arrived after today's expiry time when policy is FUTURE_SESSIONS_ONLY?
      // If a session arrived before expiry and current time >= expiry, expire it!
      const arrivalHHmm = getLocalTimeHHmm(new Date(session.arrival_time), tz);
      const arrivalMins = hhmmToMinutes(arrivalHHmm);

      if (isPastDay || (isTodayPastExpiry && arrivalMins < expiryMins)) {
        const systemClosureIso = buildZonedIsoTimestamp(
          sessionDate,
          settings.daily_expiry_time || '21:00',
          tz
        );
        const expired = await store.autoExpireSession(session.id, systemClosureIso);
        const user = await store.getUserById(session.user_id);

        const notif = await store.createNotification({
          user_id: session.user_id,
          type: 'AUTO_EXPIRED',
          title: 'Attendance Session Auto-Expired',
          message: `Your attendance session #${session.session_number} on ${sessionDate} was automatically closed at ${settings.daily_expiry_time} (${tz}). Actual departure remains unrecorded.`,
          metadata_json: {
            session_id: session.id,
            closure_reason: 'AUTO_EXPIRED',
            system_closure_time: systemClosureIso,
          },
        });

        await store.createAuditLog({
          actor_id: null,
          actor_name: 'System Expiry Scheduler',
          action: 'SESSION_AUTO_EXPIRED',
          entity_type: 'attendance_sessions',
          entity_id: String(session.id),
          previous_value_json: { status: 'PRESENT' },
          new_value_json: {
            status: 'AUTO_EXPIRED',
            closure_reason: 'AUTO_EXPIRED',
            actual_departure_time: null,
            system_closure_time: systemClosureIso,
          },
          reason: `Daily auto-expiry triggered at ${settings.daily_expiry_time} (${tz})`,
        });

        emitEvent('attendance:auto_expired', { session: expired, playerName: user?.name });
        emitEvent('dashboard:refresh', { reason: 'AUTO_EXPIRED' });
        emitEvent('notification:new', notif, `user:${session.user_id}`);
        emitEvent('notification:new', notif, 'admins');
      } else if (
        settings.reminders_enabled &&
        settings.notifications_enabled &&
        !session.reminder_sent &&
        sessionDate === todayDate &&
        currentMins >= expiryMins - reminderMins &&
        currentMins < expiryMins
      ) {
        await store.markSessionReminderSent(session.id);
        const notif = await store.createNotification({
          user_id: session.user_id,
          type: 'EXPIRY_REMINDER',
          title: 'Departure Reminder Before Daily Expiry',
          message: `Daily attendance auto-expiry is scheduled for ${settings.daily_expiry_time} (${tz}). Remember to mark OFF when leaving the volleyball ground.`,
          metadata_json: { session_id: session.id },
        });
        emitEvent('notification:new', notif, `user:${session.user_id}`);
      }
    }
  } catch (err) {
    console.error('Expiry scheduler error:', err.message);
  }
}

export function startExpiryScheduler() {
  if (schedulerTimer) return;
  runExpiryCheckOnce();
  schedulerTimer = setInterval(runExpiryCheckOnce, 30000);
}

export function stopExpiryScheduler() {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
}
