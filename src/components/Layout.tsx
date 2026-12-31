import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileText,
  History,
  LogOut,
  Menu,
  MessageSquare,
  Play,
  Settings2,
  UserCheck,
  X,
} from 'lucide-react';
import type { AppRoute, UserProfile } from '../types';

interface WorkspaceLayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  userName: string;
  userEmail: string;
  profile: UserProfile | null;
  isDemoMode?: boolean;
  hasActiveSession: boolean;
  hasEvaluation: boolean;
  hasReport: boolean;
  onSignOut: () => void;
  headerAction?: ReactNode;
  children: ReactNode;
}

const ROUTE_LABELS: Record<AppRoute, string> = {
  landing: 'Home',
  onboarding: 'Candidate Profile',
  configure: 'Configure Interview',
  live: 'Live Interview Room',
  evaluation: 'Answer Evaluation',
  dashboard: 'Performance Dashboard',
  report: 'Interview Report',
  learning: 'Learning Centre',
  history: 'Interview History',
  mentor: 'AI Interview Mentor',
};

export function WorkspaceLayout({
  currentRoute,
  onNavigate,
  userName,
  userEmail,
  profile,
  isDemoMode,
  hasActiveSession,
  hasEvaluation,
  hasReport,
  onSignOut,
  headerAction,
  children,
}: WorkspaceLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{
    route: AppRoute;
    label: string;
    icon: typeof BarChart3;
  }> = [
    { route: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { route: 'configure', label: 'New Interview', icon: Settings2 },
    ...(hasActiveSession
      ? [{ route: 'live' as AppRoute, label: 'Live Room', icon: Play }]
      : []),
    ...(hasEvaluation
      ? [{ route: 'evaluation' as AppRoute, label: 'Evaluation', icon: ClipboardCheck }]
      : []),
    ...(hasReport
      ? [{ route: 'report' as AppRoute, label: 'Final Report', icon: FileText }]
      : []),
    { route: 'learning', label: 'Learning Centre', icon: BookOpen },
    { route: 'history', label: 'History', icon: History },
    { route: 'mentor', label: 'AI Mentor', icon: MessageSquare },
    { route: 'onboarding', label: 'Profile', icon: UserCheck },
  ];

  const handleSelect = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F5F0] text-[#111827] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 bg-[#EFEDE6] border-r border-[#DEDAD0] z-30">
        <div className="h-16 px-6 flex items-center border-b border-[#DEDAD0]">
          <button
            onClick={() => handleSelect('dashboard')}
            className="text-xl font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Interview<span className="text-[#0D5C46] italic">IQ</span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                onClick={() => handleSelect(item.route)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0D5C46] border border-[#D4CFC3] shadow-[0_1px_2px_rgba(17,24,39,0.04)]'
                    : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#E7E4DA]/70 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#0D5C46]' : 'text-[#6B7280]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#DEDAD0]">
          <div className="mb-3">
            <p className="text-sm font-semibold text-[#111827] truncate">{profile?.name || userName}</p>
            <p className="text-xs text-[#6B7280] truncate">{profile?.targetRole || userEmail}</p>
            {isDemoMode && (
              <p className="text-[11px] text-[#B45309] mt-1">Demo account · Saved in browser</p>
            )}
          </div>
          <button
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#4B5563] hover:text-[#111827] hover:bg-white border border-[#D4CFC3] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#111827]/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#EFEDE6] border-r border-[#DEDAD0] flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#DEDAD0]">
              <span
                className="text-xl font-semibold tracking-tight text-[#111827]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Interview<span className="text-[#0D5C46] italic">IQ</span>
              </span>
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg text-[#4B5563] hover:text-[#111827]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = currentRoute === item.route;
                return (
                  <button
                    key={item.route}
                    onClick={() => handleSelect(item.route)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-white text-[#0D5C46] border border-[#D4CFC3]'
                        : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#E7E4DA]/70 border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#DEDAD0]">
              <button
                onClick={onSignOut}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#374151] border border-[#D4CFC3] bg-white hover:bg-[#F6F5F0]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        <header className="h-16 sticky top-0 z-20 bg-[#F6F5F0]/90 backdrop-blur-md border-b border-[#E2DFD5] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#4B5563] hover:text-[#111827] hover:bg-[#E7E4DA]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#6B7280] hidden sm:inline">Workspace</span>
              <span className="text-[#C7C3B7] hidden sm:inline">/</span>
              <span className="text-[#111827] font-medium truncate">
                {ROUTE_LABELS[currentRoute]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerAction ? (
              headerAction
            ) : currentRoute !== 'live' && currentRoute !== 'configure' ? (
              <button
                onClick={() => onNavigate('configure')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D5C46] hover:bg-[#0A4837] text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Clock className="w-3.5 h-3.5" />
                Start Interview
              </button>
            ) : null}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-8 py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
