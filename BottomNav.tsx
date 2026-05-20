import { Home, Wallet, Vault, Users, User } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export type TabType = 'home' | 'invest' | 'vault' | 'team' | 'me';

interface BottomNavProps {
  activeTab: TabType;
  onChange: (tab: TabType) => void;
}

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  const tabs = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'invest', label: 'Invest', icon: Wallet },
    { id: 'vault', label: 'Vault', icon: Vault },
    { id: 'team', label: 'Team', icon: Users },
    { id: 'me', label: 'Me', icon: User },
  ] as const;

  return (
    <div className="absolute bottom-0 w-full left-0 right-0 z-40">
      {/* Clay navbar */}
      <div className="bg-brand-card rounded-t-[20px] flex justify-between items-center px-4 pt-2 pb-4"
        style={{
          boxShadow: '0 -10px 20px rgba(170, 182, 209, 0.2), inset 2px 2px 6px rgba(255, 255, 255, 0.8), inset -2px -2px 6px rgba(170, 182, 209, 0.15)'
        }}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const isVault = tab.id === 'vault';
          
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={cn(
                "relative flex flex-col items-center justify-center p-2 min-w-[56px] transition-all duration-300",
                isVault && "scale-110 -translate-y-1"
              )}
              id={`nav-btn-${tab.id}`}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-bg"
                  className={cn(
                    "absolute inset-0 bg-brand-primary/10 rounded-[14px]",
                    isVault && "bg-brand-primary/20 shadow-md border border-brand-primary/30 rounded-2xl"
                  )}
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                />
              )}
              {isVault && !isActive && (
                <div className="absolute inset-0 bg-slate-50 border border-slate-200/50 rounded-2xl opacity-60" />
              )}
              <Icon 
                className={cn(
                  isVault ? "w-7 h-7 text-brand-primary mb-0.5" : "w-[22px] h-[22px] mb-0.5",
                  "transition-all duration-300 relative z-10",
                  isActive ? "text-brand-primary" : isVault ? "text-brand-primary/80" : "text-slate-400 hover:text-slate-500"
                )} 
                strokeWidth={isActive || isVault ? 2.5 : 2}
              />
              <span 
                className={cn(
                  "text-[10px] font-extrabold tracking-wide relative z-10 transition-colors duration-300",
                  isActive ? "text-brand-primary" : isVault ? "text-brand-primary font-black" : "text-slate-400"
                )}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
