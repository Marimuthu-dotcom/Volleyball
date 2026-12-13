import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { authService } from '../../services/authService.js';
import { Button } from '../../components/common/Button.jsx';
import { VolleyballLogoSvg } from '../../components/common/Illustrations.jsx';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setResult(res);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to initiate password reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-sm animate-fade-in">
        <div className="flex items-center gap-2.5 mb-6">
          <VolleyballLogoSvg className="w-9 h-9" />
          <div>
            <h1 className="text-lg font-bold text-[#1F2937]">Forgot Password</h1>
            <p className="text-xs text-[#64748B]">Request a password reset token</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-start gap-2 text-sm text-[#DC2626]">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#16A34A] flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">{result.message}</p>
                {result.data?.previewResetToken && (
                  <p className="mt-2 text-xs text-[#1F2937]">
                    Preview Reset Token:{' '}
                    <span className="font-mono-data font-semibold">{result.data.previewResetToken}</span>
                  </p>
                )}
              </div>
            </div>
            <Link
              to={`/reset-password${
                result.data?.previewResetToken ? `?token=${encodeURIComponent(result.data.previewResetToken)}` : ''
              }`}
              className="block"
            >
              <Button className="w-full">Proceed to Reset Password</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-sm font-medium text-[#1F2937] mb-1.5">
                Registered Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ravi@courtpulse.in"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#F97316]"
                />
              </div>
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Sending Request...' : 'Request Reset Token'}
            </Button>
          </form>
        )}

        <div className="mt-5 text-center">
          <Link to="/login" className="text-xs font-medium text-[#64748B] hover:text-[#1F2937] inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
