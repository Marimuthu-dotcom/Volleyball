import { EmptyHistoryIllustration } from './Illustrations.jsx';

export function EmptyState({
  title = 'No records available',
  description = 'Data will appear here once recorded.',
  illustration,
  action,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4 border border-dashed border-[#E2E8F0] rounded-2xl bg-[#F8FAFC]/60">
      <div className="mb-3">{illustration || <EmptyHistoryIllustration />}</div>
      <h3 className="text-sm font-semibold text-[#1F2937]">{title}</h3>
      <p className="mt-1 text-sm text-[#64748B] max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
