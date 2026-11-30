import React from 'react';
import {
  Activity,
  Award,
  Flame,
  MessageSquare,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';

export type AppView = 'studio' | 'assessment' | 'progress' | 'coaches';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenSettings: () => void;
  streakDays: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  hasGeminiKey: boolean;
  latestScore: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  onOpenSettings,
  streakDays,
  todayMinutes,
  dailyGoalMinutes,
  hasGeminiKey,
  latestScore,
}) => {
  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'studio', label: 'Practice Studio', icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'assessment', label: 'Assessment', icon: <Award className="h-4 w-4" /> },
    { id: 'progress', label: 'Progress', icon: <Activity className="h-4 w-4" /> },
    { id: 'coaches', label: 'Coaches & Languages', icon: <Users className="h-4 w-4" /> },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E8E4DC] bg-[#FAF8F5]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:flex-nowrap">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="flex shrink-0 items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#14171F] text-white shadow-sm">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E85D3F] ring-4 ring-[#E85D3F]/25" />
          </div>
          <div className="whitespace-nowrap">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-[#14171F] sm:text-lg">
                SpeakCraft
              </span>
              <span className="rounded-full bg-[#E85D3F]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#C84429]">
                Studio
              </span>
            </div>
            <p className="hidden text-[11px] text-[#616775] xl:block">
              AI Animated Communication Coach
            </p>
          </div>
        </button>

        {/* Primary Nav */}
        <nav className="flex items-center gap-1 rounded-2xl border border-[#E8E4DC] bg-white p-1 shadow-xs">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:px-3.5 sm:text-sm ${
                  active
                    ? 'bg-[#14171F] text-white shadow-xs'
                    : 'text-[#525866] hover:bg-[#F3F0EA] hover:text-[#14171F]'
                }`}
              >
                {item.icon}
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.label.split(' ')[0]}</span>
                {item.id === 'assessment' && latestScore > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono-code text-[10px] ${
                      active ? 'bg-white/20 text-white' : 'bg-[#F3F0EA] text-[#14171F]'
                    }`}
                  >
                    {latestScore}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Status & Settings */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E8E4DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#14171F] transition hover:border-[#E85D3F]/45 hover:bg-[#FAF8F5] lg:flex"
            title={`Today's activity: ${todayMinutes}/${dailyGoalMinutes} min · Current streak: ${streakDays} day(s)`}
          >
            <Flame className={`h-3.5 w-3.5 ${todayMinutes > 0 || streakDays > 0 ? 'text-[#E85D3F]' : 'text-[#8C92A0]'}`} />
            <span>
              {todayMinutes > 0
                ? `${todayMinutes}m today · ${streakDays}d`
                : streakDays > 0
                  ? `${streakDays}d streak`
                  : '0m today'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E8E4DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#14171F] transition hover:border-[#14171F]/30 hover:bg-[#F3F0EA]"
            title="Configure AI engine, voices, and data"
          >
            <Sparkles className={`h-3.5 w-3.5 ${hasGeminiKey ? 'text-[#4F46E5]' : 'text-[#0D9488]'}`} />
            <span className="hidden sm:inline">
              {hasGeminiKey ? 'Gemini 4 Hydrogen' : 'Built-in Coach'}
            </span>
            <Settings className="h-3.5 w-3.5 text-[#616775]" />
          </button>
        </div>
      </div>
    </header>
  );
};
