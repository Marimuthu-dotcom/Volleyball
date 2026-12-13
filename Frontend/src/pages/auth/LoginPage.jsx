import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Shield, User, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Button } from '../../components/common/Button.jsx';
import { VolleyballCourtIllustration, VolleyballLogoSvg } from '../../components/common/Illustrations.jsx';

export function LoginPage() {
  const { login, loading, backendStatus } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    try {
      const loggedInUser = await login(email.trim(), password);
      showToast(`Welcome back, ${loggedInUser.name}`, 'success');
      navigate(loggedInUser.is_admin ? '/admin/dashboard' : '/player/dashboard');
    } catch (err) {
      setError(err.friendlyMessage || 'Invalid credentials.');
    }
  };

  const quickSignIn = async (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    try {
      const loggedInUser = await login(demoEmail, demoPassword);
      showToast(`Signed in as ${loggedInUser.name}`, 'success');
      navigate(loggedInUser.is_admin ? '/admin/dashboard' : '/player/dashboard');
    } catch (err) {
      setError(err.friendlyMessage || 'Unable to sign in.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm animate-fade-in">
        {/* Left Informational & Visual Column */}
        <div className="bg-[#FFF7ED] p-8 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#FED7AA]">
          <div>
            <div className="flex items-center gap-3">
              <VolleyballLogoSvg className="w-10 h-10" />
              <div>
                <span className="font-display text-xl font-bold text-[#1F2937] block">CourtPulse</span>
                <span className="text-xs text-[#64748B]">Volleyball Attendance & Monitoring</span>
              </div>
            </div>

            <h1 className="mt-8 font-display text-2xl sm:text-3xl font-bold text-[#1F2937] leading-tight">
              Location-Verified Court Attendance Platform
            </h1>
            <p className="mt-3 text-sm text-[#64748B] leading-relaxed">
              Record verified arrivals within the configured court radius, track multiple sessions per day, and monitor live ground activity with automated daily expiry.
            </p>
          </div>

          <div className="my-8 flex justify-center">
            <VolleyballCourtIllustration className="w-full max-w-sm h-auto" />
          </div>

          <div className="pt-4 border-t border-[#FED7AA] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>Default Zone: Asia/Kolkata (IST)</span>
            <span>
              Storage: {backendStatus.storageMode === 'mysql' ? 'MySQL Connected' : 'Preview Memory Store'}
            </span>
          </div>
        </div>

        {/* Right Form Column */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <h2 className="text-xl font-bold text-[#1F2937]">Sign in to your account</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Admins can switch seamlessly between Admin View and Player View using a single account.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2.5 text-sm text-[#DC2626]">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#1F2937] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="player@courtpulse.in"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:ring-3 focus:ring-[#F97316]/20"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-sm font-medium text-[#1F2937]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#F97316] hover:text-[#EA580C]">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:ring-3 focus:ring-[#F97316]/20"
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          {/* Preview Demo Accounts */}
          <div className="mt-6 pt-5 border-t border-[#E2E8F0]">
            <p className="text-xs font-medium text-[#64748B] mb-2.5">
              Quick Demo Access (Sample Club Accounts)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => quickSignIn('admin@courtpulse.in', 'Admin@123')}
                className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#E2E8F0] hover:border-[#F97316] hover:bg-[#FFF7ED] text-left transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] text-[#F97316] flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-[#1F2937] truncate">Admin + Player</span>
                  <span className="block text-[11px] text-[#64748B] truncate">admin@courtpulse.in</span>
                </div>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => quickSignIn('ravi@courtpulse.in', 'Player@123')}
                className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#E2E8F0] hover:border-[#F97316] hover:bg-[#FFF7ED] text-left transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-[#F8FAFC] text-[#64748B] flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-[#1F2937] truncate">Player Account</span>
                  <span className="block text-[11px] text-[#64748B] truncate">ravi@courtpulse.in</span>
                </div>
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[#64748B]">
            Have an invitation code?{' '}
            <Link to="/register-invite" className="font-medium text-[#F97316] hover:text-[#EA580C]">
              Accept Player Invitation
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
