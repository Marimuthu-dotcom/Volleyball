import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar.jsx';
import { TopBar } from '../components/layout/TopBar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ADMIN_NAV_ITEMS, PLAYER_NAV_ITEMS } from '../constants/navigation.js';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export function AppLayout() {
  const { activeView, backendStatus, checkHealth } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navList = activeView === 'admin' ? ADMIN_NAV_ITEMS : PLAYER_NAV_ITEMS;
  const currentMeta =
    navList.find((item) => location.pathname.startsWith(item.path)) ||
    navList[0];

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#1F2937]">
      <Sidebar
        activeView={activeView}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          title={currentMeta?.label || 'Dashboard'}
          description={currentMeta?.description || ''}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        {backendStatus.checked && !backendStatus.online && (
          <div className="mx-4 sm:mx-6 mt-4 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-[#DC2626]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Unable to reach the backend API server. Verify the server is running and refresh.
              </span>
            </div>
            <button
              type="button"
              onClick={checkHealth}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] border border-[#FECACA] bg-white px-3 py-1.5 rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Connection
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
