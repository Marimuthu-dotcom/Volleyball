import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, KeyRound, ArrowLeft } from 'lucide-react';
import { authService } from '../../services/authService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Button } from '../../components/common/Button.jsx';
import { VolleyballLogoSvg } from '../../components/common/Illustrations.jsx';

export function RegisterInvitePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { applySession } = useAuth();
  const { showToast } = useToast();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [inviteInfo, setInviteInfo] = useState(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState('Outside Hitter');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const verifyToken = async (tok) => {
    if (!tok.trim()) return;
    setChecking(true);
    setError('');
    try {
      const res = await authService.validateInvitation(tok.trim());
      setInviteInfo(res.data);
      setName(res.data.name || '');
      setPhone(res.data.phone || '');
      setPosition(res.data.position || 'Outside Hitter');
    } catch (err) {
      setInviteInfo(null);
      setError(err.friendlyMessage || 'Invalid invitation token.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    const initial = searchParams.get('token');
    if (initial) verifyToken(initial);
  }, [searchParams]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authService.registerViaInvite({
        token: token.trim(),
        name: name.trim(),
        phone: phone.trim(),
        position,
        jersey_number: jerseyNumber ? Number(jerseyNumber) : null,
        password,
      });
      applySession(res.data.token, res.data.user);
      showToast('Registration complete! Welcome to the team.', 'success');
      navigate('/player/dashboard');
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to complete registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-sm animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <VolleyballLogoSvg className="w-9 h-9" />
            <div>
              <h1 className="text-lg font-bold text-[#1F2937]">Player Invitation Registration</h1>
              <p className="text-xs text-[#64748B]">Join your volleyball club roster</p>
            </div>
          </div>
          <Link to="/login" className="text-xs font-medium text-[#64748B] hover:text-[#1F2937] inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            Sign In
          </Link>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2 text-sm text-[#DC2626]">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mb-5">
          <label htmlFor="invite-token" className="block text-sm font-medium text-[#1F2937] mb-1.5">
            Invitation Token
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="invite-token"
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="e.g. INV-KAVYA-2026"
                className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <Button variant="secondary" onClick={() => verifyToken(token)} disabled={checking || !token.trim()}>
              {checking ? 'Checking...' : 'Verify'}
            </Button>
          </div>
          <p className="mt-1.5 text-xs text-[#64748B]">
            Sample pending invite token for testing: <span className="font-mono-data text-[#1F2937]">INV-KAVYA-2026</span>
          </p>
        </div>

        {inviteInfo && (
          <form onSubmit={handleRegister} className="space-y-4 pt-4 border-t border-[#E2E8F0]">
            <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center gap-2 text-xs text-[#16A34A]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Verified invitation for <strong>{inviteInfo.email}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">Court Position</label>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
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
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">Jersey Number</label>
                <input
                  type="number"
                  min="0"
                  max="99"
                  value={jerseyNumber}
                  onChange={(e) => setJerseyNumber(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">Create Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">Confirm Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Completing Registration...' : 'Complete Registration & Sign In'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
