import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/common/Button.jsx';

export function UnauthorizedPage() {
  const { user, activeView } = useAuth();
  const navigate = useNavigate();

  const homePath = !user
    ? '/login'
    : activeView === 'admin' && user.is_admin
    ? '/admin/dashboard'
    : '/player/dashboard';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#1F2937]">Unauthorized Access</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          Your account does not have Administrator permissions to view this page. All permission checks are enforced by the server.
        </p>
        <div className="mt-6 flex justify-center">
          <Button onClick={() => navigate(homePath)}>
            <ArrowLeft className="w-4 h-4" />
            Return to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
