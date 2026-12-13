export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns YYYY-MM-DD in the configured timezone.
 */
export function getBusinessDate(date = new Date(), timeZone = DEFAULT_TIMEZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

/**
 * Returns HH:mm (24-hour) in the configured timezone.
 */
export function getLocalTimeHHmm(date = new Date(), timeZone = DEFAULT_TIMEZONE) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.hour}:${map.minute}`;
}

/**
 * Returns an ISO timestamp for a given businessDate (YYYY-MM-DD) and HH:mm in Asia/Kolkata (+05:30) or UTC offset.
 */
export function buildZonedIsoTimestamp(businessDate, hhmm, timeZone = DEFAULT_TIMEZONE) {
  if (timeZone === 'Asia/Kolkata') {
    return new Date(`${businessDate}T${hhmm}:00+05:30`).toISOString();
  }
  return new Date(`${businessDate}T${hhmm}:00`).toISOString();
}

export function diffMinutes(startIso, endIso) {
  if (!startIso || !endIso) return 0;
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  return Math.max(0, Math.round((end - start) / 60000));
}

export function getMinutesOfDayInZone(isoString, timeZone = DEFAULT_TIMEZONE) {
  const date = new Date(isoString);
  const hhmm = getLocalTimeHHmm(date, timeZone);
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}
