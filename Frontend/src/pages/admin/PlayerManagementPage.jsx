import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  Search,
  Edit3,
  UserX,
  UserCheck,
  Trash2,
  BarChart2,
  Copy,
  Eye,
} from 'lucide-react';
import { playersService } from '../../services/playersService.js';
import { useSocket } from '../../context/SocketContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Button } from '../../components/common/Button.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { SkeletonRows } from '../../components/common/LoadingScreen.jsx';
import { EmptyPlayersIllustration } from '../../components/common/Illustrations.jsx';
import {
  formatDateLabel,
  formatDurationMinutes,
  getInitials,
} from '../../utils/formatters.js';

export function PlayerManagementPage() {
  const { refreshTick } = useSocket();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [players, setPlayers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Invite Modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    name: '',
    email: '',
    phone: '',
    position: 'Outside Hitter',
    is_admin: false,
  });
  const [inviting, setInviting] = useState(false);

  // Edit Modal
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    position: '',
    jersey_number: '',
    is_admin: false,
    is_player: true,
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Status Change Confirmation
  const [statusAction, setStatusAction] = useState(null); // { player, targetStatus }
  const [statusReason, setStatusReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // View Details Modal
  const [detailData, setDetailData] = useState(null);

  const loadPlayers = useCallback(async () => {
    try {
      const [pRes, iRes] = await Promise.all([
        playersService.list(),
        playersService.listInvitations(),
      ]);
      setPlayers(pRes.data || []);
      setInvitations(iRes.data || []);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to load players.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadPlayers();
  }, [loadPlayers, refreshTick]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q) ||
        (p.position || '').toLowerCase().includes(q)
      );
    });
  }, [players, search, statusFilter]);

  const handleInviteSubmit = async () => {
    if (!inviteForm.name.trim() || !inviteForm.email.trim()) {
      showToast('Player name and email are required.', 'warning');
      return;
    }
    setInviting(true);
    try {
      const res = await playersService.invite(inviteForm);
      showToast(`Invitation created! Token: ${res.data.token}`, 'success');
      setInviteOpen(false);
      setInviteForm({ name: '', email: '', phone: '', position: 'Outside Hitter', is_admin: false });
      await loadPlayers();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to invite player.', 'error');
    } finally {
      setInviting(false);
    }
  };

  const openEdit = (p) => {
    setEditingPlayer(p);
    setEditForm({
      name: p.name,
      phone: p.phone || '',
      position: p.position || 'All-Rounder',
      jersey_number: p.jersey_number ?? '',
      is_admin: Boolean(p.is_admin),
      is_player: Boolean(p.is_player),
    });
  };

  const handleSaveEdit = async () => {
    if (!editForm.name.trim()) {
      showToast('Name is required.', 'warning');
      return;
    }
    setSavingEdit(true);
    try {
      await playersService.update(editingPlayer.id, editForm);
      showToast('Player profile updated.', 'success');
      setEditingPlayer(null);
      await loadPlayers();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to update player.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!statusAction) return;
    setUpdatingStatus(true);
    try {
      await playersService.updateStatus(
        statusAction.player.id,
        statusAction.targetStatus,
        statusReason.trim()
      );
      showToast(
        `${statusAction.player.name} updated to ${statusAction.targetStatus}. Historical attendance preserved.`,
        'success'
      );
      setStatusAction(null);
      setStatusReason('');
      await loadPlayers();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to change player status.', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const openDetails = async (p) => {
    try {
      const res = await playersService.getById(p.id);
      setDetailData(res.data);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to load player details.', 'error');
    }
  };

  const copyInviteLink = (token) => {
    const url = `${window.location.origin}/register-invite?token=${encodeURIComponent(token)}`;
    navigator.clipboard?.writeText(url);
    showToast(`Copied invite link (${token}) to clipboard.`, 'success');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Card
        title="Volleyball Roster & Membership Management"
        subtitle="Soft deactivation preserves all historical attendance records; deactivated players cannot start new sessions"
        action={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="w-4 h-4" />
            Add / Invite Player
          </Button>
        }
      >
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, phone, or position..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
          >
            <option value="ALL">All Membership Statuses</option>
            <option value="ACTIVE">Active Members</option>
            <option value="DEACTIVATED">Deactivated Members</option>
          </select>
        </div>

        {loading ? (
          <SkeletonRows rows={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No players available"
            description="Invite volleyball players to join the club and begin GPS-verified attendance."
            illustration={<EmptyPlayersIllustration />}
            action={
              <Button onClick={() => setInviteOpen(true)}>
                <UserPlus className="w-4 h-4" />
                Invite First Player
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                  <th className="py-2.5 pr-3">Player</th>
                  <th className="py-2.5 px-3">Contact</th>
                  <th className="py-2.5 px-3">Registered</th>
                  <th className="py-2.5 px-3">Membership</th>
                  <th className="py-2.5 px-3">Court Status</th>
                  <th className="py-2.5 px-3 text-right">Days</th>
                  <th className="py-2.5 px-3 text-right">Recorded Time</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C] text-xs font-bold flex items-center justify-center shrink-0">
                          {getInitials(p.name)}
                        </div>
                        <div>
                          <p className="font-medium text-[#1F2937]">
                            {p.name} {p.jersey_number ? `#${p.jersey_number}` : ''}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {p.position || 'Player'}
                            {p.is_admin ? ' · Admin' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#64748B]">
                      <p className="text-[#1F2937]">{p.email}</p>
                      <p>{p.phone || 'No phone'}</p>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#64748B] whitespace-nowrap">
                      {formatDateLabel(p.created_at)}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={p.current_attendance_status} />
                    </td>
                    <td className="py-3 px-3 text-right font-mono-data text-xs font-semibold text-[#1F2937]">
                      {p.total_attendance_days}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-data text-xs text-[#1F2937] whitespace-nowrap">
                      {formatDurationMinutes(p.total_recorded_minutes)}
                    </td>
                    <td className="py-3 pl-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          title="View Details & History"
                          onClick={() => openDetails(p)}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#1F2937] hover:bg-[#F1F5F9] cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="Individual Analytics"
                          onClick={() => navigate(`/admin/player-analytics?playerId=${p.id}`)}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#F97316] hover:bg-[#FFF7ED] cursor-pointer"
                        >
                          <BarChart2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="Edit Player"
                          onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#1F2937] hover:bg-[#F1F5F9] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {p.status === 'ACTIVE' ? (
                          <button
                            type="button"
                            title="Deactivate Player"
                            onClick={() => setStatusAction({ player: p, targetStatus: 'DEACTIVATED' })}
                            className="p-1.5 rounded-lg text-[#F97316] hover:bg-[#FFF7ED] cursor-pointer"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            title="Reactivate Player"
                            onClick={() => setStatusAction({ player: p, targetStatus: 'ACTIVE' })}
                            className="p-1.5 rounded-lg text-[#16A34A] hover:bg-[#F0FDF4] cursor-pointer"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Remove from Active Membership"
                          onClick={() => setStatusAction({ player: p, targetStatus: 'REMOVED' })}
                          className="p-1.5 rounded-lg text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Pending Invitations List */}
      <Card title="Player Invitations" subtitle="Pending and accepted registration invites">
        {invitations.length === 0 ? (
          <p className="text-sm text-[#64748B]">No invitations sent yet.</p>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {invitations.map((inv) => (
              <div key={inv.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#1F2937]">
                    {inv.name} · <span className="text-[#64748B]">{inv.email}</span>
                  </p>
                  <p className="text-xs text-[#64748B] font-mono-data mt-0.5">
                    Token: {inv.token} · Position: {inv.position}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={inv.status} />
                  {inv.status === 'PENDING' && (
                    <Button variant="outline" size="sm" onClick={() => copyInviteLink(inv.token)}>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Invite Link
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Invite Player Dialog */}
      <ConfirmDialog
        open={inviteOpen}
        title="Add / Invite Volleyball Player"
        description="Generates a registration invitation token. The player can set their password via the invitation registration link."
        confirmLabel="Create Invitation"
        loading={inviting}
        onConfirm={handleInviteSubmit}
        onCancel={() => setInviteOpen(false)}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#1F2937] mb-1">Full Name</label>
            <input
              type="text"
              value={inviteForm.name}
              onChange={(e) => setInviteForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Karthik Raja"
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#1F2937] mb-1">Email Address</label>
            <input
              type="email"
              value={inviteForm.email}
              onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="player@courtpulse.in"
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">Phone</label>
              <input
                type="text"
                value={inviteForm.phone}
                onChange={(e) => setInviteForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">Position</label>
              <select
                value={inviteForm.position}
                onChange={(e) => setInviteForm((f) => ({ ...f, position: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
              >
                <option>Setter</option>
                <option>Outside Hitter</option>
                <option>Opposite Hitter</option>
                <option>Middle Blocker</option>
                <option>Libero</option>
                <option>All-Rounder</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#1F2937] pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={inviteForm.is_admin}
              onChange={(e) => setInviteForm((f) => ({ ...f, is_admin: e.target.checked }))}
              className="rounded border-[#CBD5E1] text-[#F97316] focus:ring-[#F97316]"
            />
            Grant Administrator + Player dual permissions
          </label>
        </div>
      </ConfirmDialog>

      {/* Edit Player Dialog */}
      <ConfirmDialog
        open={Boolean(editingPlayer)}
        title={`Edit Player — ${editingPlayer?.name || ''}`}
        description="Updates profile metadata and role permissions."
        confirmLabel="Save Player"
        loading={savingEdit}
        onConfirm={handleSaveEdit}
        onCancel={() => setEditingPlayer(null)}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#1F2937] mb-1">Full Name</label>
            <input
              type="text"
              value={editForm.name}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">Phone</label>
              <input
                type="text"
                value={editForm.phone}
                onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">Jersey #</label>
              <input
                type="number"
                value={editForm.jersey_number}
                onChange={(e) => setEditForm((f) => ({ ...f, jersey_number: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#1F2937] mb-1">Position</label>
            <input
              type="text"
              value={editForm.position}
              onChange={(e) => setEditForm((f) => ({ ...f, position: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>
          <div className="flex items-center gap-4 pt-1">
            <label className="flex items-center gap-2 text-xs text-[#1F2937] cursor-pointer">
              <input
                type="checkbox"
                checked={editForm.is_admin}
                onChange={(e) => setEditForm((f) => ({ ...f, is_admin: e.target.checked }))}
              />
              Admin Permission
            </label>
            <label className="flex items-center gap-2 text-xs text-[#1F2937] cursor-pointer">
              <input
                type="checkbox"
                checked={editForm.is_player}
                onChange={(e) => setEditForm((f) => ({ ...f, is_player: e.target.checked }))}
              />
              Player Permission
            </label>
          </div>
        </div>
      </ConfirmDialog>

      {/* Status Change Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(statusAction)}
        title={`${
          statusAction?.targetStatus === 'ACTIVE'
            ? 'Reactivate Player'
            : statusAction?.targetStatus === 'DEACTIVATED'
            ? 'Deactivate Player'
            : 'Remove Player Membership'
        }`}
        description={`Changing ${statusAction?.player?.name || ''}'s status to ${
          statusAction?.targetStatus || ''
        } uses soft membership control. Historical attendance records will NOT be deleted.`}
        variant={statusAction?.targetStatus === 'ACTIVE' ? 'primary' : 'danger'}
        confirmLabel="Confirm Status Change"
        loading={updatingStatus}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => {
          setStatusAction(null);
          setStatusReason('');
        }}
      >
        <div>
          <label className="block text-xs font-medium text-[#1F2937] mb-1">
            Reason (Recorded in Audit Logs)
          </label>
          <input
            type="text"
            value={statusReason}
            onChange={(e) => setStatusReason(e.target.value)}
            placeholder="Optional reason for audit trail..."
            className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
          />
        </div>
      </ConfirmDialog>

      {/* Player Quick Details Modal */}
      <ConfirmDialog
        open={Boolean(detailData)}
        title={detailData?.player?.name || 'Player Details'}
        description={`${detailData?.player?.email || ''} · ${detailData?.player?.position || 'Player'}`}
        confirmLabel="Open Full Analytics"
        cancelLabel="Close"
        onConfirm={() => {
          const id = detailData?.player?.id;
          setDetailData(null);
          navigate(`/admin/player-analytics?playerId=${id}`);
        }}
        onCancel={() => setDetailData(null)}
      >
        {detailData && (
          <div className="space-y-2 text-xs text-[#64748B]">
            <p>
              Total Recorded Sessions:{' '}
              <strong className="text-[#1F2937]">{detailData.sessions?.length || 0}</strong>
            </p>
            <p>
              Membership Status: <strong className="text-[#1F2937]">{detailData.player.status}</strong>
            </p>
            <p>
              Phone: <strong className="text-[#1F2937]">{detailData.player.phone || 'Not provided'}</strong>
            </p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
