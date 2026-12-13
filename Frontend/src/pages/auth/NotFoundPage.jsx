import { useNavigate } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../../components/common/Button.jsx';

export function NotFoundPage() {
  const { isAuthenticated, user, activeView } = useAuth();
  const navigate = useNavigate();

  const target = !isAuthenticated
    ? '/login'
    : activeView === 'admin' && user?.is_admin
    ? '/admin/dashboard'
    : '/player/dashboard';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-[#FFF7ED] text-[#F97316] flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#1F2937]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          The requested route does not exist or has been moved.
        </p>
        <div className="mt-6 flex justify-center">
          <Button onClick={() => navigate(target)}>
            <ArrowLeft className="w-4 h-4" />
            Go Back Home
          </Button>
        </div>
      </div>
    </div>
  );
}
