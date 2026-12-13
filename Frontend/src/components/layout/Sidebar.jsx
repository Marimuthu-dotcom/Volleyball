import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  BarChart3,
  UserCheck,
  MapPin,
  Settings,
  FileSpreadsheet,
  Bell,
  Megaphone,
  ShieldCheck,
  UserCog,
  MapPinned,
  History,
  Compass,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { VolleyballLogoSvg } from '../common/Illustrations.jsx';
import { ADMIN_NAV_ITEMS, PLAYER_NAV_ITEMS } from '../../constants/navigation.js';

const ICON_MAP = {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  BarChart3,
  UserCheck,
  MapPin,
  Settings,
  FileSpreadsheet,
  Bell,
  Megaphone,
  ShieldCheck,
  UserCog,
  MapPinned,
  History,
  Compass,
};

export function Sidebar({
  activeView,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const navItems = activeView === 'admin' ? ADMIN_NAV_ITEMS : PLAYER_NAV_ITEMS;

  const renderLinks = (isCollapsed) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary Sidebar Navigation">
      {navItems.map((item) => {
        const Icon = ICON_MAP[item.icon] || LayoutDashboard;
        return (
          <NavLink
            key={item.key}
            to={item.path}
            onClick={onCloseMobile}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? 'bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA]'
                  : 'text-[#1F2937] hover:bg-[#F8FAFC] border border-transparent'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-[#F97316]' : 'text-[#64748B]'
                  }`}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-[#E2E8F0] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2.5 min-w-0">
            <VolleyballLogoSvg className="w-8 h-8 shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <span className="block font-display text-base font-bold text-[#1F2937] truncate">
                  CourtPulse
                </span>
                <span className="block text-[11px] text-[#64748B] truncate">
                  {activeView === 'admin' ? 'Admin Console' : 'Player Portal'}
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#1F2937] hover:bg-[#F8FAFC] cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {renderLinks(collapsed)}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 animate-fade-in"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-[#E2E8F0] shadow-xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5">
                <VolleyballLogoSvg className="w-8 h-8" />
                <div>
                  <span className="block font-display text-base font-bold text-[#1F2937]">CourtPulse</span>
                  <span className="block text-[11px] text-[#64748B]">
                    {activeView === 'admin' ? 'Admin Console' : 'Player Portal'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-[#64748B] hover:text-[#1F2937] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderLinks(false)}
          </aside>
        </div>
      )}
    </>
  );
}
