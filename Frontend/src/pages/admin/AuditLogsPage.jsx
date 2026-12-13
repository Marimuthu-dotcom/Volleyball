import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, Search } from 'lucide-react';
import { auditService } from '../../services/auditService.js';
import { useSocket } from '../../context/SocketContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { SkeletonRows } from '../../components/common/LoadingScreen.jsx';
import { formatDateTimeInZone } from '../../utils/formatters.js';

export function AuditLogsPage() {
  const { refreshTick } = useSocket();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadLogs = useCallback(async () => {
    try {
      const res = await auditService.list();
      setLogs(res.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs, refreshTick]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        (l.actor_name || '').toLowerCase().includes(q) ||
        (l.action || '').toLowerCase().includes(q) ||
        (l.entity_type || '').toLowerCase().includes(q) ||
        (l.reason || '').toLowerCase().includes(q)
    );
  }, [logs, search]);

  return (
    <div className="space-y-6 animate-fade-in">
      <Card
        title="Administrative Audit Logs"
        subtitle="Traceable record of player updates, status changes, ground changes, expiry rules, and attendance corrections"
      >
        <div className="relative mb-5 max-w-md">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor, action, entity, or reason..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
          />
        </div>

        {loading ? (
          <SkeletonRows rows={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No audit entries found"
            description="Administrative modifications and system corrections are logged here automatically."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                  <th className="py-2.5 pr-3">Timestamp (IST)</th>
                  <th className="py-2.5 px-3">Actor</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Record</th>
                  <th className="py-2.5 px-3">Previous → New Value</th>
                  <th className="py-2.5 pl-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC] align-top">
                    <td className="py-3 pr-3 font-mono-data text-xs text-[#64748B] whitespace-nowrap">
                      {formatDateTimeInZone(log.created_at)}
                    </td>
                    <td className="py-3 px-3 text-xs font-medium text-[#1F2937] whitespace-nowrap">
                      {log.actor_name}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 font-mono-data text-xs font-semibold text-[#EA580C]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono-data text-xs text-[#64748B]">
                      {log.entity_type} #{log.entity_id || '—'}
                    </td>
                    <td className="py-3 px-3 font-mono-data text-[11px] text-[#64748B] max-w-xs break-words">
                      {log.previous_value_json ? JSON.stringify(log.previous_value_json) : '—'}
                      {' → '}
                      <span className="text-[#1F2937]">
                        {log.new_value_json ? JSON.stringify(log.new_value_json) : '—'}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-xs text-[#1F2937] max-w-xs">
                      {log.reason || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
