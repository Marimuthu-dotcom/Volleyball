import { useState } from 'react';
import { Save, Shield, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { authService } from '../../services/authService.js';
import { Card } from '../../components/common/Card.jsx';
import { Button } from '../../components/common/Button.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';

export function ProfileSettingsPage() {
  const { user, refreshMe, activeView, switchView } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [position, setPosition] = useState(user?.position || 'All-Rounder');
  const [jerseyNumber, setJerseyNumber] = useState(user?.jersey_number ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Name cannot be empty.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await authService.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        position,
        jersey_number: jerseyNumber === '' ? null : Number(jerseyNumber),
      });
      await refreshMe();
      showToast('Profile information updated.', 'success');
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      <Card
        title="Account & Role Permissions"
        subtitle="One unified account can hold both Administrator and Player permissions"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#1F2937]">{user?.email}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
              <span>Roles:</span>
              {user?.is_admin && (
                <span className="inline-flex items-center gap-1 font-medium text-[#EA580C]">
                  <Shield className="w-3.5 h-3.5" /> Administrator
                </span>
              )}
              {user?.is_player && (
                <span className="inline-flex items-center gap-1 font-medium text-[#1F2937]">
                  <User className="w-3.5 h-3.5" /> Player
                </span>
              )}
              <span>· Membership:</span>
              <StatusBadge status={user?.status || 'ACTIVE'} />
            </div>
          </div>

          {user?.is_admin && user?.is_player && (
            <div className="flex items-center gap-2">
              <Button
                variant={activeView === 'admin' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => switchView('admin')}
              >
                Admin View
              </Button>
              <Button
                variant={activeView === 'player' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => switchView('player')}
              >
                Player View
              </Button>
            </div>
          )}
        </div>
      </Card>

      <Card title="Personal Profile Details" subtitle="Update permitted player information">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-1.5">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-1.5">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 ..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-1.5">Volleyball Position</label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:border-[#F97316]"
              >
                <option>Setter</option>
                <option>Setter / Club Captain</option>
                <option>Outside Hitter</option>
                <option>Opposite Hitter</option>
                <option>Middle Blocker</option>
                <option>Libero</option>
                <option>Defensive Specialist</option>
                <option>All-Rounder</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-1.5">Jersey Number</label>
              <input
                type="number"
                min="0"
                max="99"
                value={jerseyNumber}
                onChange={(e) => setJerseyNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" disabled={saving}>
              <Save className="w-4 h-4" />
              {saving ? 'Saving Changes...' : 'Save Profile'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
