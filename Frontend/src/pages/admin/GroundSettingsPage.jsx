import { useCallback, useEffect, useState } from 'react';
import { MapPin, Crosshair, Save, Search, History, Info } from 'lucide-react';
import axios from 'axios';
import { groundService } from '../../services/groundService.js';
import { useToast } from '../../context/ToastContext.jsx';
import { GroundMap } from '../../components/maps/GroundMap.jsx';
import { Card } from '../../components/common/Card.jsx';
import { Button } from '../../components/common/Button.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';
import { LoadingScreen } from '../../components/common/LoadingScreen.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { formatDateTimeInZone } from '../../utils/formatters.js';

export function GroundSettingsPage() {
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [form, setForm] = useState({
    ground_name: 'Main Volleyball Court',
    address: '',
    latitude: 13.0827,
    longitude: 80.2707,
    permitted_radius_meters: 50,
    max_accuracy_meters: 100,
    reason: '',
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadGround = useCallback(async () => {
    try {
      const res = await groundService.getSettings();
      const active = res.data?.active;
      if (active) {
        setForm({
          ground_name: active.ground_name,
          address: active.address || '',
          latitude: Number(active.latitude),
          longitude: Number(active.longitude),
          permitted_radius_meters: Number(active.permitted_radius_meters || 50),
          max_accuracy_meters: Number(active.max_accuracy_meters || 100),
          reason: '',
        });
      }
      setHistory(res.data?.history || []);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to load ground settings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadGround();
  }, [loadGround]);

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation is unavailable on this device.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }));
        showToast('Updated map pin to your current GPS coordinates.', 'success');
      },
      () => {
        showToast('Unable to access your GPS location. Please allow location permission.', 'error');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearchPlace = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: { q: searchQuery.trim(), format: 'json', limit: 1 },
      });
      if (res.data && res.data.length > 0) {
        const hit = res.data[0];
        setForm((f) => ({
          ...f,
          latitude: Number(Number(hit.lat).toFixed(6)),
          longitude: Number(Number(hit.lon).toFixed(6)),
          address: hit.display_name || f.address,
        }));
        showToast('Location centered on map. Drag the orange marker to fine-tune.', 'success');
      } else {
        showToast('No matching place found. Try clicking directly on the map.', 'warning');
      }
    } catch {
      showToast('Location search service unavailable. You can click directly on the map.', 'warning');
    } finally {
      setSearching(false);
    }
  };

  const handleConfirmSave = async () => {
    setSaving(true);
    try {
      await groundService.updateSettings(form);
      setConfirmOpen(false);
      showToast('Ground location and verification radius updated.', 'success');
      await loadGround();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to save ground configuration.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingScreen message="Loading ground map configuration..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="p-3.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] flex items-start gap-2.5 text-xs text-[#9A3412]">
        <Info className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
        <span>
          <strong>Historical Integrity:</strong> Updating the volleyball ground coordinates or permitted radius applies strictly to <strong>future arrivals</strong>. Existing attendance sessions retain the ground configuration snapshot recorded at check-in.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          title="Interactive Court Location Map"
          subtitle="Click on the map or drag the orange pin to position the volleyball ground center"
          className="lg:col-span-2"
        >
          <form onSubmit={handleSearchPlace} className="flex flex-wrap gap-2 mb-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stadium, street, or city (OpenStreetMap)..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <Button type="submit" variant="outline" disabled={searching}>
              {searching ? 'Searching...' : 'Search'}
            </Button>
            <Button type="button" variant="secondary" onClick={handleUseCurrentGps}>
              <Crosshair className="w-4 h-4" />
              Use My GPS
            </Button>
          </form>

          <GroundMap
            groundLat={form.latitude}
            groundLng={form.longitude}
            radiusMeters={form.permitted_radius_meters}
            groundName={form.ground_name}
            editable={true}
            heightClass="h-[380px]"
            onSelectLocation={({ latitude, longitude }) =>
              setForm((f) => ({ ...f, latitude, longitude }))
            }
          />
        </Card>

        <Card title="Ground Geofence Parameters" subtitle="Default permitted radius is 50 meters">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">Ground Name</label>
              <input
                type="text"
                value={form.ground_name}
                onChange={(e) => setForm((f) => ({ ...f, ground_name: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">Address / Landmark</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">Latitude</label>
                <input
                  type="number"
                  step="0.000001"
                  value={form.latitude}
                  onChange={(e) => setForm((f) => ({ ...f, latitude: Number(e.target.value) }))}
                  className="w-full px-3 py-2 font-mono-data text-xs border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">Longitude</label>
                <input
                  type="number"
                  step="0.000001"
                  value={form.longitude}
                  onChange={(e) => setForm((f) => ({ ...f, longitude: Number(e.target.value) }))}
                  className="w-full px-3 py-2 font-mono-data text-xs border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[#1F2937]">Permitted GPS Radius</label>
                <span className="font-mono-data text-xs font-bold text-[#F97316]">
                  {form.permitted_radius_meters} meters
                </span>
              </div>
              <input
                type="range"
                min="20"
                max="300"
                step="5"
                value={form.permitted_radius_meters}
                onChange={(e) =>
                  setForm((f) => ({ ...f, permitted_radius_meters: Number(e.target.value) }))
                }
                className="w-full accent-[#F97316]"
              />
              <div className="flex justify-between text-[11px] text-[#94A3B8]">
                <span>20m</span>
                <span>50m (Default)</span>
                <span>300m</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">
                Max Allowed GPS Accuracy (meters)
              </label>
              <input
                type="number"
                min="15"
                max="500"
                value={form.max_accuracy_meters}
                onChange={(e) =>
                  setForm((f) => ({ ...f, max_accuracy_meters: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 font-mono-data text-xs border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">
                Change Reason (Audit Log)
              </label>
              <input
                type="text"
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="e.g. Moved practice to Main Court"
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <Button className="w-full" onClick={() => setConfirmOpen(true)}>
              <Save className="w-4 h-4" />
              Save Ground Configuration
            </Button>
          </div>
        </Card>
      </div>

      <Card
        title="Previous Ground Configurations"
        subtitle="Audit history of court coordinates and verification radii"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                <th className="py-2.5 pr-3">Ground Name</th>
                <th className="py-2.5 px-3">Coordinates</th>
                <th className="py-2.5 px-3 text-right">Radius</th>
                <th className="py-2.5 px-3">Configured At</th>
                <th className="py-2.5 pl-3 text-right">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-sm">
              {history.map((g) => (
                <tr key={g.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 pr-3 font-medium text-[#1F2937]">
                    <span className="inline-flex items-center gap-1.5">
                      {g.is_active ? (
                        <MapPin className="w-3.5 h-3.5 text-[#F97316]" />
                      ) : (
                        <History className="w-3.5 h-3.5 text-[#94A3B8]" />
                      )}
                      {g.ground_name}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono-data text-xs text-[#64748B]">
                    {Number(g.latitude).toFixed(5)}, {Number(g.longitude).toFixed(5)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-data text-xs text-[#1F2937]">
                    {g.permitted_radius_meters}m
                  </td>
                  <td className="py-2.5 px-3 font-mono-data text-xs text-[#64748B]">
                    {formatDateTimeInZone(g.created_at)}
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <StatusBadge
                      status={g.is_active ? 'ACTIVE' : 'INACTIVE'}
                      customLabel={g.is_active ? 'Active Ground' : 'Archived'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Ground Location Update"
        description={`Future GPS arrivals will verify against "${form.ground_name}" (${form.latitude}, ${form.longitude}) within ${form.permitted_radius_meters}m. Past attendance records remain unchanged.`}
        confirmLabel="Save Ground Settings"
        loading={saving}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
