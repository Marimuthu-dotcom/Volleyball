import { useCallback, useEffect, useState } from 'react';
import { Clock, Save, Play, Database, RotateCcw, Trash2 } from 'lucide-react';
import { settingsService } from '../../services/settingsService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Button } from '../../components/common/Button.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { LoadingScreen } from '../../components/common/LoadingScreen.jsx';
import { formatDateTimeInZone } from '../../utils/formatters.js';

export function SystemSettingsPage() {
  const { backendStatus, checkHealth } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(null);
  const [demoSeeded, setDemoSeeded] = useState(false);

  const [form, setForm] = useState({
    daily_expiry_time: '21:00',
    expiry_policy: 'APPLY_IMMEDIATELY',
    reminder_minutes_before: 15,
    reminders_enabled: true,
    notifications_enabled: true,
    timezone: 'Asia/Kolkata',
    reason: '',
  });

  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      const res = await settingsService.getSystemSettings();
      const s = res.data?.settings;
      setSettings(s);
      setDemoSeeded(Boolean(res.data?.demoSeeded));
      if (s) {
        setForm({
          daily_expiry_time: s.daily_expiry_time || '21:00',
          expiry_policy: s.expiry_policy || 'APPLY_IMMEDIATELY',
          reminder_minutes_before: Number(s.reminder_minutes_before ?? 15),
          reminders_enabled: Boolean(s.reminders_enabled),
          notifications_enabled: Boolean(s.notifications_enabled),
          timezone: s.timezone || 'Asia/Kolkata',
          reason: '',
        });
      }
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to load system settings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await settingsService.updateSystemSettings(form);
      setConfirmSaveOpen(false);
      showToast('System settings and expiry policy saved.', 'success');
      await loadSettings();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to save system settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRunExpiry = async () => {
    try {
      await settingsService.runExpiryNow();
      showToast('Auto-expiry scheduler executed across active sessions.', 'success');
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to run expiry check.', 'error');
    }
  };

  const handleClearDemo = async () => {
    try {
      await settingsService.clearDemoData();
      showToast('Sample attendance records cleared. Empty states are now visible.', 'success');
      await checkHealth();
      await loadSettings();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to clear sample data.', 'error');
    }
  };

  const handleRestoreDemo = async () => {
    try {
      await settingsService.restoreDemoData();
      showToast('Sample club attendance dataset restored.', 'success');
      await checkHealth();
      await loadSettings();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to restore sample data.', 'error');
    }
  };

  if (loading) return <LoadingScreen message="Loading system configuration..." />;

  return (
    <div className="max-w-4xl space-y-6 animate-fade-in">
      <Card
        title="Automatic Attendance Expiry & Timezone Policy"
        subtitle={`Currently configured daily expiry: ${settings?.daily_expiry_time || '21:00'} (${
          settings?.timezone || 'Asia/Kolkata'
        }) · Last updated ${formatDateTimeInZone(settings?.updated_at)}`}
        action={
          <Button variant="outline" size="sm" onClick={handleRunExpiry}>
            <Play className="w-3.5 h-3.5" />
            Run Expiry Check Now
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                Daily Auto-Expiry Time (24-Hour)
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="time"
                  value={form.daily_expiry_time}
                  onChange={(e) => setForm((f) => ({ ...f, daily_expiry_time: e.target.value }))}
                  className="w-full pl-10 pr-4 py-2.5 text-sm font-mono-data border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                Application Business-Day Timezone
              </label>
              <select
                value={form.timezone}
                onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST, UTC+05:30)</option>
                <option value="UTC">UTC</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
                <option value="America/New_York">America/New_York</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
              Active Session Policy on Expiry Update
            </label>
            <select
              value={form.expiry_policy}
              onChange={(e) => setForm((f) => ({ ...f, expiry_policy: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
            >
              <option value="APPLY_IMMEDIATELY">
                Apply immediately to current active sessions as well as future sessions
              </option>
              <option value="FUTURE_SESSIONS_ONLY">
                Apply only to future sessions (leave active sessions unaffected until next cycle)
              </option>
            </select>
            <p className="mt-1.5 text-xs text-[#64748B]">
              Note: Auto-expired sessions record a system closure timestamp and keep actual manual departure blank/unknown.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F1F5F9]">
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                Pre-Expiry Reminder Lead Time (Minutes)
              </label>
              <input
                type="number"
                min="5"
                max="120"
                value={form.reminder_minutes_before}
                onChange={(e) =>
                  setForm((f) => ({ ...f, reminder_minutes_before: Number(e.target.value) }))
                }
                className="w-full px-3.5 py-2 text-sm font-mono-data border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <div className="flex flex-col justify-center gap-2.5 pt-2">
              <label className="flex items-center gap-2.5 text-sm text-[#1F2937] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.reminders_enabled}
                  onChange={(e) => setForm((f) => ({ ...f, reminders_enabled: e.target.checked }))}
                />
                Enable pre-expiry missed departure reminders
              </label>
              <label className="flex items-center gap-2.5 text-sm text-[#1F2937] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.notifications_enabled}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, notifications_enabled: e.target.checked }))
                  }
                />
                Enable real-time Socket.IO notifications
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
              Configuration Change Reason (Audit Log)
            </label>
            <input
              type="text"
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              placeholder="Optional note explaining why settings were updated..."
              className="w-full px-3.5 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
            />
          </div>

          <Button onClick={() => setConfirmSaveOpen(true)}>
            <Save className="w-4 h-4" />
            Save System Settings
          </Button>
        </div>
      </Card>

      <Card
        title="Database Connection & Preview Dataset Controls"
        subtitle={`Active backend storage: ${
          backendStatus.storageMode === 'mysql'
            ? 'Connected to MySQL Database'
            : 'Preview Memory Store (MySQL fallback active)'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" />
            <div className="text-xs text-[#64748B] max-w-lg">
              <p className="text-sm font-medium text-[#1F2937]">
                Sample Dataset Status: {demoSeeded ? 'Sample Historical Data Loaded' : 'Empty Attendance State'}
              </p>
              <p className="mt-1">
                Use these controls to test empty database states across dashboards and analytics, or restore the sample historical dataset for demonstration.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="dangerOutline" size="sm" onClick={handleClearDemo}>
              <Trash2 className="w-3.5 h-3.5" />
              Clear Sample Records
            </Button>
            <Button variant="secondary" size="sm" onClick={handleRestoreDemo}>
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Sample Data
            </Button>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmSaveOpen}
        title="Confirm System Settings Update"
        description={`Daily auto-expiry will be set to ${form.daily_expiry_time} (${form.timezone}). Policy: ${
          form.expiry_policy === 'APPLY_IMMEDIATELY'
            ? 'Applies immediately to currently active sessions as well as future sessions.'
            : 'Applies only to future sessions.'
        }`}
        confirmLabel="Confirm & Save"
        loading={saving}
        onConfirm={handleSave}
        onCancel={() => setConfirmSaveOpen(false)}
      />
    </div>
  );
}
