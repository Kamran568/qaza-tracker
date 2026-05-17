import { Home, ClipboardList, Calendar, User, Calculator } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: any[]) {
  return twMerge(clsx(inputs));
}

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isAdmin?: boolean;
}

export function BottomNav({ activeTab, setActiveTab, isAdmin }: BottomNavProps) {
  const tabs = [
    { id: 'today', label: 'Today', icon: Home },
    { id: 'qaza', label: 'Qaza', icon: ClipboardList },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'lifetime', label: 'Calculator', icon: Calculator },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-[72px] bg-white border-t border-stone-200 flex justify-center items-center gap-8 md:gap-16 px-4 z-50">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex flex-col items-center gap-1 cursor-pointer transition-colors duration-200",
              isActive ? "text-emerald-600" : "text-stone-400 hover:text-stone-600"
            )}
          >
            <Icon size={24} />
            <span className="text-[12px] font-semibold">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
