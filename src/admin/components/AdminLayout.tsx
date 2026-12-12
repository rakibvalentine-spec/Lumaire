import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Calendar,
  CalendarCheck,
  Image,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Scissors,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandMark';
import { useAdminAuth } from '../AdminAuthContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/admin/calendar', label: 'Calendar', icon: Calendar },
  { to: '/admin/services', label: 'Services', icon: Scissors },
  { to: '/admin/team', label: 'Team', icon: Users },
  { to: '/admin/gallery', label: 'Gallery', icon: Image },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { to: '/admin/subscribers', label: 'Subscribers', icon: Mail },
  { to: '/admin/settings', label: 'Business Settings', icon: Settings },
  { to: '/admin/account', label: 'Account Security', icon: ShieldCheck },
];

export function AdminLayout() {
  const { user, logout } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const currentItem =
    NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || NAV_ITEMS[0];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E4E4E7]">
      <div className="p-5 border-b border-[#E4E4E7] flex items-center justify-between">
        <div>
          <BrandLogo />
          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#666666] mt-2">
            Studio Portal
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-2 text-[#111111] hover:bg-[#F5F5F6]"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" strokeWidth={1.5} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5" aria-label="Admin Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                  isActive
                    ? 'bg-[#111111] text-white'
                    : 'text-[#525252] hover:bg-[#F5F5F6] hover:text-[#111111]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#E4E4E7] bg-[#F5F5F6]">
        <div
          className="text-xs font-medium text-[#111111] truncate mb-2.5"
          title={user?.email || ''}
        >
          {user?.email || 'Administrator'}
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 border border-[#E4E4E7] bg-white text-[11px] font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F5F6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[270px] h-full">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E4E4E7] px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 border border-[#E4E4E7] text-[#111111] hover:border-[#111111]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.18em] text-[#666666]">
                Admin / {currentItem.label}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold uppercase text-[#111111] truncate mt-0.5">
                {currentItem.label}
              </h1>
            </div>
          </div>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 border border-[#E4E4E7] bg-white text-[11px] font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] transition-colors whitespace-nowrap shrink-0"
          >
            View Public Site
          </a>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
