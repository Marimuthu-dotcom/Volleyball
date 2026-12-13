export function VolleyballLogoSvg({ className = 'w-9 h-9', animated = false }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${animated ? 'animate-volleyball-spin' : ''}`}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="28" fill="#FFF7ED" stroke="#F97316" strokeWidth="3.5" />
      <path
        d="M32 4C36 16 36 28 32 32C28 28 20 18 11 14"
        stroke="#F97316"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M57 20C46 24 38 28 32 32C38 36 46 44 50 53"
        stroke="#F97316"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M7 42C16 38 25 35 32 32C27 42 22 50 18 56"
        stroke="#EA580C"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="3.5" fill="#F97316" />
    </svg>
  );
}

export function VolleyballCourtIllustration({ className = 'w-full max-w-xs h-auto' }) {
  return (
    <svg viewBox="0 0 320 180" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <rect x="12" y="16" width="296" height="148" rx="14" fill="#FFF7ED" stroke="#F97316" strokeWidth="2.5" />
      <rect x="28" y="32" width="264" height="116" rx="6" fill="#FFFFFF" stroke="#F97316" strokeWidth="2" />
      {/* Attack lines */}
      <line x1="116" y1="32" x2="116" y2="148" stroke="#FDBA74" strokeWidth="2" strokeDasharray="5 4" />
      <line x1="204" y1="32" x2="204" y2="148" stroke="#FDBA74" strokeWidth="2" strokeDasharray="5 4" />
      {/* Center net */}
      <line x1="160" y1="22" x2="160" y2="158" stroke="#EA580C" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="160" cy="22" r="4" fill="#F97316" />
      <circle cx="160" cy="158" r="4" fill="#F97316" />
      {/* GPS Geofence Ring */}
      <circle cx="160" cy="90" r="46" stroke="#F97316" strokeWidth="1.5" strokeDasharray="4 4" fill="#F97316" fillOpacity="0.06" />
      <circle cx="160" cy="90" r="6" fill="#F97316" />
    </svg>
  );
}

export function GpsRadarIllustration({ active = false, className = 'w-24 h-24' }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="48" cy="48" r="42" fill="#FFF7ED" stroke="#FED7AA" strokeWidth="2" />
      <circle cx="48" cy="48" r="28" stroke="#F97316" strokeWidth="1.5" strokeDasharray="4 4" />
      <circle cx="48" cy="48" r="14" fill={active ? '#DCFCE7' : '#FFEDD5'} stroke={active ? '#16A34A' : '#F97316'} strokeWidth="2" />
      <path
        d="M48 25C39.7 25 33 31.7 33 40C33 50.8 48 67 48 67C48 67 63 50.8 63 40C63 31.7 56.3 25 48 25Z"
        fill={active ? '#16A34A' : '#F97316'}
        fillOpacity="0.16"
        stroke={active ? '#16A34A' : '#F97316'}
        strokeWidth="2.2"
      />
      <circle cx="48" cy="40" r="4.5" fill={active ? '#16A34A' : '#F97316'} />
    </svg>
  );
}

export function EmptyHistoryIllustration({ className = 'w-32 h-28' }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <rect x="24" y="18" width="112" height="84" rx="12" fill="#FFF7ED" stroke="#FED7AA" strokeWidth="2" />
      <rect x="38" y="34" width="84" height="12" rx="4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <rect x="38" y="54" width="60" height="10" rx="4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <rect x="38" y="72" width="72" height="10" rx="4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="118" cy="84" r="18" fill="#FFFFFF" stroke="#F97316" strokeWidth="2.5" />
      <path d="M118 75V84L124 88" stroke="#F97316" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EmptyPlayersIllustration({ className = 'w-32 h-28' }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="80" cy="44" r="18" fill="#FFF7ED" stroke="#F97316" strokeWidth="2.5" />
      <path
        d="M46 94C46 77.4315 61.2223 66 80 66C98.7777 66 114 77.4315 114 94"
        fill="#FFF7ED"
        stroke="#F97316"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="122" cy="40" r="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <path d="M114 74C126 75 136 82 138 92" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
      <circle cx="38" cy="40" r="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <path d="M46 74C34 75 24 82 22 92" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function AttendanceSuccessIllustration({ className = 'w-20 h-20' }) {
  return (
    <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="40" cy="40" r="34" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2.5" />
      <path
        d="M26 41L35.5 50.5L54 31"
        stroke="#16A34A"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
