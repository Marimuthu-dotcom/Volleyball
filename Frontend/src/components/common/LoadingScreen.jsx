import { VolleyballLogoSvg } from './Illustrations.jsx';

export function LoadingScreen({ message = 'Loading CourtPulse...' }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 p-6 animate-fade-in">
      <VolleyballLogoSvg className="w-12 h-12" animated />
      <p className="text-sm font-medium text-[#64748B]">{message}</p>
    </div>
  );
}

export function SkeletonRows({ rows = 5 }) {
  return (
    <div className="space-y-3 py-2" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-11 rounded-xl bg-[#F1F5F9] animate-pulse" />
      ))}
    </div>
  );
}
