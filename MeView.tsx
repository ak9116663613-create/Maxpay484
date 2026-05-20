import { Settings, Shield, History, Wallet, Bell, LogOut, ChevronRight, ChevronLeft, MessageSquare, Edit3, Users } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { EditProfileModal } from './EditProfileModal';
import { TransactionHistoryView } from './TransactionHistoryView';
import { WithdrawalSettingsModal } from './WithdrawalSettingsModal';
import { SecuritySettingsModal } from './SecuritySettingsModal';
// Removed SettingsModal
import { useUser } from '../contexts/UserContext';

interface ToggleProps {
  active: boolean;
  onChange: (value: boolean) => void;
}

function Toggle({ active, onChange }: ToggleProps) {
  return (
    <button 
      onClick={() => onChange(!active)}
      className={cn(
        "w-12 h-6 rounded-full relative transition-colors shadow-[inset_2px_2px_4px_rgba(170,182,209,0.4),inset_-2px_-2px_4px_#FFFFFF]",
        active ? "bg-brand-primary" : "bg-slate-300"
      )}
    >
       <div className={cn(
         "absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all",
         active ? "left-7" : "left-1"
       )} />
    </button>
  );
}

interface MeViewProps {
  userName: string;
  onNameChange: (name: string) => void;
  onSupportClick?: () => void;
  onAdminClick?: () => void;
}

export function MeView({ userName, onNameChange, onSupportClick, onAdminClick }: MeViewProps) {
  const { user, maxPayId } = useUser();
  const [currentView, setCurrentView] = useState<'main' | 'notifications' | 'edit_profile' | 'transaction_history' | 'payment_methods' | 'security_options'>('main');
  const [notifs, setNotifs] = useState({
    investment: true,
    market: false,
    promo: true,
    security: true
  });

  return (
    <div className="flex flex-col min-h-full overflow-x-hidden relative">
      <AnimatePresence mode="wait">
        {currentView === 'main' ? (
          <motion.div 
            key="main"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col w-full h-full"
          >
            <div className="px-5 pt-8 pb-4 relative">
              <div className="flex items-center gap-5 mb-8">
                <div className="w-20 h-20 rounded-full glass-card flex items-center justify-center p-1.5 shadow-[10px_10px_20px_rgba(170,182,209,0.4),-10px_-10px_20px_#FFFFFF]">
                   <div className="w-full h-full rounded-full bg-gradient-to-tr from-brand-primary to-brand-secondary flex items-center justify-center font-black text-3xl text-white shadow-inner">
                      {userName.charAt(0) || 'A'}
                   </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h1 className="text-3xl font-black tracking-tight text-slate-800">{userName}</h1>
                    <button 
                      onClick={() => setCurrentView('edit_profile')}
                      className="p-2 rounded-full hover:bg-slate-200 transition-colors"
                    >
                      <Edit3 className="w-4 h-4 text-slate-500" />
                    </button>
                  </div>
                  <p className="text-slate-500 text-[10px] uppercase tracking-widest font-black mb-1">ID: {maxPayId || '...'}</p>
                  {user?.email && (
                    <p className="text-slate-500 text-xs font-bold mb-3">{user.email}</p>
                  )}
                  {!user?.email && <div className="mb-3"></div>}
                  <span className="bg-brand-primary/10 text-brand-primary text-[10px] font-black px-3.5 py-1.5 rounded-full uppercase tracking-wider">
                    VIP Level 2
                  </span>
                </div>
              </div>

              <div className="flex gap-5 mb-8 pt-4">
                <div className="flex-1 glass-card p-4 text-center">
                   <p className="text-slate-400 text-[10px] uppercase font-black mb-1.5 tracking-widest">Security Score</p>
                   <p className="text-brand-primary font-black text-3xl">95<span className="text-sm font-bold text-slate-400">/100</span></p>
                </div>
                <div className="flex-1 glass-card p-4 text-center">
                   <p className="text-slate-400 text-[10px] uppercase font-black mb-1.5 tracking-widest">Status</p>
                   <p className="text-brand-accent font-black text-3xl mt-1">✓</p>
                </div>
              </div>

              <h3 className="font-extrabold text-[11px] uppercase tracking-widest text-slate-400 mb-3 pl-2">Wallet</h3>
              <div className="glass-card mb-8">
                {[
                  { icon: Wallet, label: 'Payment Methods', id: 'payment_methods' },
                  { icon: History, label: 'Transaction History', id: 'transaction_history' },
                  { icon: Shield, label: 'Security Options', id: 'security_options' },
                ].map((item, i) => (
                  <button 
                    key={i} 
                    className={`w-full flex items-center justify-between p-4 px-5 cursor-pointer hover:bg-brand-bg transition ${i !== 2 ? 'border-b border-slate-200/50' : ''}`}
                    onClick={() => {
                      if (item.id === 'transaction_history') setCurrentView('transaction_history');
                      if (item.id === 'payment_methods') setCurrentView('payment_methods');
                      if (item.id === 'security_options') setCurrentView('security_options');
                    }}
                  >
                     <div className="flex items-center gap-4">
                       <div className="w-10 h-10 rounded-xl bg-brand-bg flex items-center justify-center shadow-[inset_2px_2px_4px_rgba(170,182,209,0.3),inset_-2px_-2px_4px_#FFFFFF]">
                         <item.icon className="w-5 h-5 text-brand-primary" />
                       </div>
                       <span className="font-black text-[15px] text-slate-700">{item.label}</span>
                     </div>
                     <ChevronRight className="w-5 h-5 text-slate-300" />
                  </button>
                ))}
              </div>

              <h3 className="font-extrabold text-[11px] uppercase tracking-widest text-slate-400 mb-3 pl-2">App Options</h3>
              <div className="glass-card mb-8">
                {[
                  { icon: Bell, label: 'Notifications', id: 'notifications' },
                  { icon: MessageSquare, label: 'Customer Support', id: 'support' },
                  ...(user?.email === '123@gmail.com' ? [{ icon: Users, label: 'Admin Panel', id: 'admin' }] : []),
                ].map((item, i, arr) => (
                  <button 
                    key={i} 
                    className={`w-full flex items-center justify-between p-4 px-5 cursor-pointer hover:bg-brand-bg transition ${i !== arr.length - 1 ? 'border-b border-slate-200/50' : ''}`}
                    onClick={() => {
                      console.log("Clicked item:", item.id);
                      if (item.id === 'notifications') setCurrentView('notifications');
                      if (item.id === 'support' && onSupportClick) onSupportClick();
                      if (item.id === 'admin' && onAdminClick) onAdminClick();
                    }}
                  >
                     <div className="flex items-center gap-4">
                       <div className="w-10 h-10 rounded-xl bg-brand-bg flex items-center justify-center shadow-[inset_2px_2px_4px_rgba(170,182,209,0.3),inset_-2px_-2px_4px_#FFFFFF]">
                         <item.icon className="w-5 h-5 text-slate-400" />
                       </div>
                       <span className="font-black text-[15px] text-slate-700">{item.label}</span>
                     </div>
                     <ChevronRight className="w-5 h-5 text-slate-300" />
                  </button>
                ))}
              </div>

              <button 
                onClick={() => {
                  import('../lib/firebase').then(({ auth }) => {
                    import('firebase/auth').then(({ signOut }) => {
                      signOut(auth);
                    });
                  });
                }}
                className="w-full glass-card py-4.5 flex items-center justify-center gap-2 text-brand-secondary active:scale-95 transition-all mb-6"
              >
                <LogOut className="w-5 h-5" />
                <span className="font-black text-sm uppercase tracking-wider">Log Out</span>
              </button>
              
              <p className="text-center text-slate-400 text-[10px] font-black uppercase tracking-widest pb-4">Max Pay 1.0.0</p>
            </div>
            <div className="h-20"></div>
          </motion.div>
        ) : currentView === 'notifications' ? (
          <motion.div 
            key="notifications"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col w-full h-full"
          >
            <div className="px-5 pt-8 pb-4 relative flex items-center gap-4 mb-2">
               <button 
                 onClick={() => setCurrentView('main')} 
                 className="w-12 h-12 rounded-full glass-card flex items-center justify-center active:scale-95 transition-transform"
               >
                 <ChevronLeft className="w-6 h-6 text-slate-600" />
               </button>
               <h1 className="text-2xl font-black tracking-tight text-slate-800">Notifications</h1>
            </div>

            <div className="px-5">
               <div className="glass-card mb-8">
                 {[
                   { label: 'Investment Alerts', desc: 'Updates on your plan returns', key: 'investment' as const },
                   { label: 'Market News', desc: 'Daily market insights & trends', key: 'market' as const },
                   { label: 'Promotional Offers', desc: 'Special bonuses and rewards', key: 'promo' as const },
                   { label: 'Security Alerts', desc: 'Login attempts and security updates', key: 'security' as const },
                 ].map((item, i, arr) => (
                   <div key={item.key} className={`flex items-center justify-between p-5 ${i !== arr.length - 1 ? 'border-b border-slate-200/50' : ''}`}>
                      <div className="pr-4">
                        <h4 className="font-black text-[15px] text-slate-800 mb-1">{item.label}</h4>
                        <p className="text-slate-500 text-[11px] font-bold leading-tight">{item.desc}</p>
                      </div>
                      <Toggle 
                        active={notifs[item.key]} 
                        onChange={(val) => setNotifs(prev => ({ ...prev, [item.key]: val }))} 
                      />
                   </div>
                 ))}
               </div>
            </div>
            <div className="h-20"></div>
          </motion.div>
        ) : currentView === 'edit_profile' ? (
          <EditProfileModal 
            key="edit"
            onClose={() => setCurrentView('main')} 
            currentName={userName} 
            onSave={(name) => {
              onNameChange(name);
            }} 
          />
        ) : currentView === 'transaction_history' ? (
          <TransactionHistoryView 
            key="transaction_history"
            onClose={() => setCurrentView('main')}
          />
        ) : currentView === 'payment_methods' ? (
          <WithdrawalSettingsModal 
            key="payment_methods"
            onClose={() => setCurrentView('main')}
          />
        ) : currentView === 'security_options' ? (
          <SecuritySettingsModal 
            key="security_options"
            onClose={() => setCurrentView('main')}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
