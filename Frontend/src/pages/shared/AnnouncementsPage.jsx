import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Plus, Edit3, Power } from 'lucide-react';
import { announcementsService } from '../../services/announcementsService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Button } from '../../components/common/Button.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { formatDateTimeInZone } from '../../utils/formatters.js';

export function AnnouncementsPage({ adminMode = false }) {
  const { user } = useAuth();
  const { refreshTick } = useSocket();
  const { showToast } = useToast();

  const canManage = Boolean(adminMode && user?.is_admin);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('SESSION');
  const [scheduledFor, setScheduledFor] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    try {
      const res = await announcementsService.list(!canManage);
      setItems(res.data || []);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to load announcements.', 'error');
    } finally {
      setLoading(false);
    }
  }, [canManage, showToast]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements, refreshTick]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setMessage('');
    setCategory('SESSION');
    setScheduledFor('');
    setModalOpen(true);
  };

  const openEdit = (a) => {
    setEditing(a);
    setTitle(a.title);
    setMessage(a.message);
    setCategory(a.category || 'GENERAL');
    setScheduledFor(a.scheduled_for || '');
    setModalOpen(true);
  };

  const saveAnnouncement = async () => {
    if (!title.trim() || !message.trim()) {
      showToast('Title and message are required.', 'warning');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await announcementsService.update(editing.id, {
          title: title.trim(),
          message: message.trim(),
          category,
          scheduled_for: scheduledFor.trim() || null,
        });
        showToast('Announcement updated.', 'success');
      } else {
        await announcementsService.create({
          title: title.trim(),
          message: message.trim(),
          category,
          scheduled_for: scheduledFor.trim() || null,
        });
        showToast('Announcement published to all players.', 'success');
      }
      setModalOpen(false);
      await loadAnnouncements();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to save announcement.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (a) => {
    try {
      await announcementsService.update(a.id, { is_active: !a.is_active });
      showToast(a.is_active ? 'Announcement deactivated.' : 'Announcement reactivated.', 'success');
      await loadAnnouncements();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to update status.', 'error');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Card
        title="Group Announcements"
        subtitle={
          canManage
            ? 'Broadcast practice timings, cancellations, ground changes, and tournament notices'
            : 'Official volleyball club schedules and notices'
        }
        action={
          canManage && (
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" />
              New Announcement
            </Button>
          )
        }
      >
        {loading ? (
          <p className="text-sm text-[#64748B]">Loading announcements...</p>
        ) : items.length === 0 ? (
          <EmptyState
            title="No announcements yet"
            description="Volleyball schedule updates and ground announcements will appear here."
          />
        ) : (
          <div className="space-y-3">
            {items.map((a) => (
              <div
                key={a.id}
                className={`p-4 rounded-xl border ${
                  a.is_active
                    ? 'bg-[#FFF7ED]/50 border-[#FED7AA]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] opacity-75'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[#FED7AA] text-[#F97316] flex items-center justify-center shrink-0">
                      <Megaphone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#1F2937]">{a.title}</h3>
                        <span className="text-xs text-[#64748B]">· {a.category}</span>
                        {canManage && (
                          <StatusBadge status={a.is_active ? 'ACTIVE' : 'INACTIVE'} />
                        )}
                      </div>
                      <p className="text-sm text-[#1F2937] mt-1 leading-relaxed">{a.message}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                        {a.scheduled_for && (
                          <span className="font-medium text-[#EA580C]">
                            Schedule: {a.scheduled_for}
                          </span>
                        )}
                        <span className="font-mono-data">
                          Posted {formatDateTimeInZone(a.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="outline" size="sm" onClick={() => openEdit(a)}>
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant={a.is_active ? 'dangerOutline' : 'secondary'}
                        size="sm"
                        onClick={() => toggleActive(a)}
                      >
                        <Power className="w-3.5 h-3.5" />
                        {a.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={modalOpen}
        title={editing ? 'Edit Announcement' : 'Publish Group Announcement'}
        description="Announcements are visible on all active players' dashboards and trigger a real-time notification."
        confirmLabel={editing ? 'Save Changes' : 'Publish Announcement'}
        loading={saving}
        onConfirm={saveAnnouncement}
        onCancel={() => setModalOpen(false)}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#1F2937] mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Today's practice starts at 5:30 PM"
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
              >
                <option value="SESSION">Session Schedule</option>
                <option value="CANCELLATION">Session Cancellation</option>
                <option value="GROUND_CHANGE">Ground Change</option>
                <option value="TOURNAMENT">Tournament Practice</option>
                <option value="GENERAL">General</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">
                Scheduled Time (Optional)
              </label>
              <input
                type="text"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                placeholder="e.g. Today · 5:30 PM IST"
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#1F2937] mb-1">Message</label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write clear instructions for the team..."
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}
