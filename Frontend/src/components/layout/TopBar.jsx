import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Shield, User, LogOut, ChevronDown, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { NotificationBell } from './NotificationBell.jsx';
import { getInitials } from '../../utils/formatters.js';

export function TopBar({ title, description, onOpenMobileMenu }) {
  const { user, activeView, switchView, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const canSwitchView = Boolean(user?.is_admin && user?.is_player);

  const handleViewSwitch = (target) => {
    switchView(target);
    navigate(target === 'admin' ? '/admin/dashboard' : '/player/dashboard');
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-xl border border-[#E2E8F0] text-[#1F2937] hover:bg-[#F8FAFC] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#1F2937] truncate">{title}</h1>
            {description && (
              <p className="hidden sm:block text-xs text-[#64748B] truncate">{description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Real Socket.IO live connection indicator */}
          <div
            title={
              connected
                ? 'Live Socket.IO updates connected while browser is open'
                : 'Real-time Socket.IO disconnected'
            }
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${
              connected
                ? 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]'
                : 'bg-[#FFF7ED] text-[#F97316] border-[#FED7AA]'
            }`}
          >
            {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{connected ? 'Live Sync' : 'Reconnecting'}</span>
          </div>

          {/* Dual-role View Switcher */}
          {canSwitchView && (
            <div className="flex items-center p-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <button
                type="button"
                onClick={() => handleViewSwitch('admin')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeView === 'admin'
                    ? 'bg-[#F97316] text-white'
                    : 'text-[#64748B] hover:text-[#1F2937]'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Admin View</span>
              </button>
              <button
                type="button"
                onClick={() => handleViewSwitch('player')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeView === 'player'
                    ? 'bg-[#F97316] text-white'
                    : 'text-[#64748B] hover:text-[#1F2937]'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Player View</span>
              </button>
            </div>
          )}

          <NotificationBell />

          {/* User Profile Menu */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 p-1.5 pr-2.5 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] text-[#EA580C] text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(user?.name)}
              </div>
              <div className="hidden md:block text-left min-w-0 max-w-[130px]">
                <p className="text-xs font-semibold text-[#1F2937] truncate">{user?.name}</p>
                <p className="text-[11px] text-[#64748B] truncate">
                  {user?.is_admin ? 'Admin & Player' : user?.position || 'Player'}
                </p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E2E8F0] rounded-2xl shadow-lg z-40 py-1.5 animate-fade-in">
                <div className="px-4 py-2 border-b border-[#F1F5F9]">
                  <p className="text-sm font-semibold text-[#1F2937] truncate">{user?.name}</p>
                  <p className="text-xs text-[#64748B] truncate">{user?.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate(activeView === 'admin' ? '/admin/profile' : '/player/profile');
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-[#1F2937] hover:bg-[#F8FAFC] flex items-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#64748B]" />
                  Profile & Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-[#DC2626] hover:bg-[#FEF2F2] flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
