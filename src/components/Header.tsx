import { Disc3, IndianRupee, Instagram, Library, Plus, User } from 'lucide-react';
import { InstallAppButton } from './InstallAppButton';

export type NavTab = 'trending' | 'library' | 'studio' | 'earn' | 'mine';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenAdd: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; mobileLabel: string; icon: typeof Disc3 }[] = [
  { id: 'trending', label: 'Trending', mobileLabel: 'Trending', icon: Disc3 },
  { id: 'library', label: 'Library', mobileLabel: 'Library', icon: Library },
  { id: 'studio', label: 'Reel Studio', mobileLabel: 'Studio', icon: Instagram },
  { id: 'earn', label: 'Earn', mobileLabel: 'Earn', icon: IndianRupee },
  { id: 'mine', label: 'My Songs', mobileLabel: 'My Songs', icon: User },
];

export function Header({ activeTab, onSelectTab, onOpenAdd }: HeaderProps) {
  return (
    <>
      {/* Desktop & Mobile Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-[#0E0E10]/[0.97] border-b border-white/[0.07]">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: RM monogram + brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('trending')}
            className="inline-flex items-center gap-2 font-display text-base sm:text-xl font-bold tracking-tight text-[#F4F4F5] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src="/pwa-192x192.png?v=4"
              alt="RM musical logo"
              className="w-9 h-9 rounded-xl shrink-0 ring-1 ring-[#38BDF8]/60 shadow-lg shadow-[#0284C7]/30 object-cover"
            />
            <span className="truncate max-w-[140px] sm:max-w-none">Trinding Song App</span>
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#F4F4F5]' : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#FF4D2D]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Top Install / Import & Add Song actions */}
          <div className="flex items-center gap-2 shrink-0">
            <InstallAppButton variant="header" onImportSong={onOpenAdd} />
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg bg-[#FF4D2D] text-white text-xs sm:text-sm font-semibold hover:bg-[#e54325] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Add Song</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0E0E10]/[0.98] border-t border-white/[0.08] pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-colors ${
                  active ? 'text-[#FF4D2D]' : 'text-[#A1A1AA]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.75} />
                <span className="text-[10px] font-medium whitespace-nowrap">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
