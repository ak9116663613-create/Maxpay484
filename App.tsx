/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { BottomNav, type TabType } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { InvestView } from './components/InvestView';
import { VaultView } from './components/VaultView';
import { TeamView } from './components/TeamView';
import { MeView } from './components/MeView';
import { SupportChat } from './components/SupportChat';
import { WelcomeRewardsModal } from './components/WelcomeRewardsModal';
import { AuthView } from './components/AuthView';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, Bell, ChevronLeft, Sparkles, Gift, MessageSquare } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './lib/firebase';
import { useUser } from './contexts/UserContext';

import { AdminView } from './components/AdminView';
import { AppLockScreen } from './components/AppLockScreen';

export default function App() {
  const { user, appPin, rewardPopupAmount, setRewardPopupAmount, actionPopup, setActionPopup } = useUser();
  useEffect(() => {
    console.log('App: appPin changed to:', appPin);
  }, [appPin]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const [userName, setUserName] = useState('User');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  useEffect(() => {
    if (rewardPopupAmount !== null) {
      const timer = setTimeout(() => {
        setRewardPopupAmount(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [rewardPopupAmount, setRewardPopupAmount]);

  useEffect(() => {
    if (actionPopup !== null) {
      const timer = setTimeout(() => {
        setActionPopup(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [actionPopup, setActionPopup]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsAuthenticated(true);
        setUserName(user.displayName || 'User');
      } else {
        setIsAuthenticated(false);
        setIsUnlocked(false);
      }
      setIsLoadingAuth(false);
    });

    return () => unsubscribe();
  }, []);
  
  const scrollContainerRef = useRef<HTMLElement>(null);
  const startY = useRef<number | null>(null);
  const [pullProgress, setPullProgress] = useState(0);
  const [isPulling, setIsPulling] = useState(false);

  const [showSupport, setShowSupport] = useState(false);
  const [showWelcomeRewards, setShowWelcomeRewards] = useState(false);
  const [isQrFullScreenActive, setIsQrFullScreenActive] = useState(false);

  useEffect(() => {
    const handleQrChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ active: boolean }>;
      if (customEvent.detail) {
        setIsQrFullScreenActive(customEvent.detail.active);
      }
    };
    window.addEventListener('qr-fullscreen-change', handleQrChange);
    return () => window.removeEventListener('qr-fullscreen-change', handleQrChange);
  }, []);
  
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Return Credited', desc: 'Your Silver Plan daily return +₹45.00 has been credited to your wallet.', time: '2m ago', type: 'success', isRead: false },
    { id: 2, title: 'New VIP Level', desc: 'Congratulations! You have been upgraded to VIP Level 2.', time: '1h ago', type: 'info', isRead: false },
    { id: 3, title: 'Security Alert', desc: 'New login detected from a new device in Mumbai, India.', time: '5h ago', type: 'warning', isRead: false },
    { id: 4, title: 'Hot Plan Available', desc: 'The new Fixed 30 Vault plan is offering 15% APY for a limited time.', time: '1d ago', type: 'promo', isRead: true },
  ]);

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, isRead: true })));
  };

  const markAsRead = (id: number) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleRefresh = useCallback(() => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    // Simulate refresh delay
    setTimeout(() => {
      setIsRefreshing(false);
      setRefreshCount(c => c + 1);
    }, 1200);
  }, [isRefreshing]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (scrollContainerRef.current && scrollContainerRef.current.scrollTop <= 0) {
      startY.current = e.touches[0].clientY;
      setIsPulling(true);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPulling || isRefreshing || startY.current === null) return;
    
    const currentY = e.touches[0].clientY;
    const diff = currentY - startY.current;
    
    if (diff > 0 && scrollContainerRef.current && scrollContainerRef.current.scrollTop <= 0) {
      const progress = Math.min(diff / 120, 1); // 120px is max pull distance
      setPullProgress(progress);
    } else if (diff < 0) {
      setIsPulling(false);
      setPullProgress(0);
    }
  };

  const handleTouchEnd = () => {
    if (isPulling && pullProgress >= 0.8 && !isRefreshing) {
      handleRefresh();
    }
    setIsPulling(false);
    setPullProgress(0);
    startY.current = null;
  };

  const renderView = () => {
    if (showWelcomeRewards) {
      return (
        <WelcomeRewardsModal 
          key="welcome" 
          onClose={() => setShowWelcomeRewards(false)} 
          onTradeClick={() => { setShowWelcomeRewards(false); setActiveTab('invest'); }} 
        />
      );
    }
    switch (activeTab) {
      case 'home':
        return <HomeView key={`home-${refreshCount}`} onSupportClick={() => setShowSupport(true)} onTradeClick={() => setActiveTab('invest')} onWelcomeRewardsClick={() => setShowWelcomeRewards(true)} />;
      case 'invest':
        return <InvestView key={`invest-${refreshCount}`} />;
      case 'vault':
        return <VaultView key={`vault-${refreshCount}`} />;
      case 'team':
        return <TeamView key={`team-${refreshCount}`} />;
      case 'me':
        return <MeView key={`me-${refreshCount}`} userName={userName} onNameChange={setUserName} onSupportClick={() => setShowSupport(true)} onAdminClick={() => setShowAdminPanel(true)} />;
      default:
        return <HomeView key={`home-${refreshCount}`} onSupportClick={() => setShowSupport(true)} onTradeClick={() => setActiveTab('invest')} onWelcomeRewardsClick={() => setShowWelcomeRewards(true)} />;
    }
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setShowWelcomeRewards(false);
  };

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-slate-100 font-sans flex justify-center items-center">
        <div className="relative w-full max-w-[430px] h-[100dvh] bg-brand-bg sm:shadow-2xl overflow-hidden flex flex-col justify-center items-center">
          <RefreshCw className="w-8 h-8 text-brand-primary animate-spin" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-100 font-sans flex justify-center items-center">
        <div className="relative w-full max-w-[430px] h-[100dvh] bg-brand-bg sm:shadow-2xl overflow-hidden flex flex-col">
          <AuthView onLogin={(name) => {
            setUserName(name || 'Alexander');
            setIsAuthenticated(true);
          }} />
        </div>
      </div>
    );
  }

  if (showAdminPanel) {
    return (
      <div className="min-h-screen bg-slate-100 font-sans flex justify-center items-center">
        <div className="relative w-full max-w-[430px] h-[100dvh] bg-brand-bg sm:shadow-2xl overflow-hidden flex flex-col">
          <AdminView onExit={() => setShowAdminPanel(false)} />
        </div>
      </div>
    );
  }

  const requiresPin = appPin !== null && appPin !== undefined && !isUnlocked;

  return (
    <div className="min-h-screen bg-slate-100 font-sans flex justify-center items-center">
      {/* Mobile Device Frame */}
      <div className="relative w-full max-w-[430px] h-[100dvh] bg-brand-bg sm:shadow-2xl overflow-hidden flex flex-col">
        {requiresPin && <AppLockScreen onUnlock={() => setIsUnlocked(true)} />}
        
        {/* Global Background Elements */}
        <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
          <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[40%] bg-brand-primary/10 rounded-full blur-[80px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[40%] bg-brand-secondary/10 rounded-full blur-[80px]" />
        </div>

        {/* Top Header / App Logo (Only on Home to avoid double headers) */}
        {activeTab === 'home' && (
          <div className="relative z-20 flex justify-between items-center px-5 pt-6 pb-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-primary to-brand-secondary p-[3px] flex items-center justify-center shadow-[4px_4px_10px_rgba(108,93,211,0.3)]">
                <div className="w-full h-full bg-slate-50 rounded-[9px] overflow-hidden flex items-center justify-center">
                  <img 
                    src="https://api.dicebear.com/7.x/avataaars/svg?seed=MaxPayLogo&backgroundColor=transparent&eyebrows=default&eyes=happy&mouth=smile" 
                    alt="Human Cartoon Logo" 
                    className="w-10 h-10 object-contain scale-110"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-black text-slate-800 tracking-tight">Max Pay</h1>
                <p className="text-brand-primary text-[10px] font-black uppercase tracking-widest">Fintech App</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                className="p-3 glass-card !rounded-[16px] relative shadow-sm active:scale-95 transition-all bg-orange-50"
                onClick={() => setShowWelcomeRewards(true)}
              >
                <Gift className="w-5 h-5 text-orange-500" />
                <span className="absolute top-3 right-3 flex h-2.5 w-2.5 items-center justify-center bg-orange-500 rounded-full border-2 border-white text-[6px] font-black text-white"></span>
              </button>
              <button 
                className="p-3 glass-card !rounded-[16px] relative shadow-sm active:scale-95 transition-all"
                onClick={() => setShowNotifications(true)}
              >
                <Bell className="w-5 h-5 text-slate-500" />
                {unreadCount > 0 && <span className="absolute top-3 right-3 flex h-2.5 w-2.5 items-center justify-center bg-brand-secondary rounded-full border-2 border-white text-[6px] font-black text-white">{unreadCount}</span>}
              </button>
            </div>
          </div>
        )}

        {/* Global Notifications Panel */}
        <AnimatePresence>
          {showNotifications && (
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute inset-0 z-[60] bg-brand-bg flex flex-col pt-4 overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="px-6 pt-6 pb-4 flex items-center justify-between gap-4 border-b border-slate-200/50 mb-2">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setShowNotifications(false)}
                    className="w-10 h-10 rounded-full glass-card flex items-center justify-center active:scale-95 transition-transform"
                  >
                    <ChevronLeft className="w-6 h-6 text-slate-600" />
                  </button>
                  <h2 className="text-xl font-black text-slate-800">Notifications</h2>
                </div>
                {unreadCount > 0 && (
                  <button 
                    onClick={markAllAsRead}
                    className="text-[10px] font-black uppercase text-brand-primary bg-brand-primary/10 px-3 py-1.5 rounded-full active:scale-95 transition-all"
                  >
                    Mark All Read
                  </button>
                )}
              </div>
              
              <div className="flex-1 overflow-y-auto scrollbar-hide flex flex-col gap-4 px-5 pb-[100px]">
                {notifications.map((notif) => (
                  <div key={notif.id} className={`glass-card p-4 relative overflow-hidden transition-all ${!notif.isRead ? 'border border-brand-primary/20' : 'opacity-70'}`}>
                    {notif.type === 'success' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-accent"></div>}
                    {notif.type === 'warning' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500"></div>}
                    {notif.type === 'info' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-primary"></div>}
                    {notif.type === 'promo' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-secondary"></div>}
                    
                    <div className="flex justify-between items-start mb-1">
                      <div className="flex items-center gap-2 pl-2">
                        {!notif.isRead && <span className="w-2 h-2 rounded-full bg-brand-primary shadow-[0_0_5px_rgba(108,93,211,0.5)]"></span>}
                        <h4 className={`font-black text-[15px] ${!notif.isRead ? 'text-slate-800' : 'text-slate-600'}`}>{notif.title}</h4>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400">{notif.time}</span>
                    </div>
                    <p className={`text-[12px] pl-2 leading-relaxed mb-3 ${!notif.isRead ? 'font-bold text-slate-500' : 'font-medium text-slate-400'}`}>{notif.desc}</p>
                    
                    {!notif.isRead && (
                      <div className="flex justify-end pr-1">
                        <button 
                          onClick={() => markAsRead(notif.id)}
                          className="text-[10px] font-black uppercase text-slate-400 hover:text-brand-primary transition-colors"
                        >
                          Mark as read
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <main 
          ref={scrollContainerRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="relative z-10 w-full flex-1 overflow-y-auto overflow-x-hidden pb-[120px] scrollbar-hide"
          style={{ overscrollBehaviorY: 'contain' }}
        >
          {/* Pull to refresh indicator */}
          <div 
            className="w-full flex justify-center items-center overflow-hidden transition-all"
            style={{ 
              height: isRefreshing ? 60 : isPulling ? pullProgress * 60 : 0,
              opacity: isRefreshing ? 1 : pullProgress,
              transition: isPulling ? 'none' : 'height 0.3s ease, opacity 0.3s ease'
            }}
          >
             <motion.div
               animate={{ rotate: isRefreshing ? 360 : pullProgress * 180 }}
               transition={{ duration: isRefreshing ? 1 : 0, ease: 'linear', repeat: isRefreshing ? Infinity : 0 }}
               className="bg-brand-card rounded-full p-2 shadow-md mb-2 mt-2"
             >
               <RefreshCw className="w-5 h-5 text-brand-primary" />
             </motion.div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </main>

        <AnimatePresence>
          {rewardPopupAmount !== null && (
            <motion.div
              initial={{ opacity: 0, y: -50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              className="absolute top-24 left-4 right-4 z-[100] bg-white rounded-2xl shadow-[0_10px_40px_rgba(63,223,144,0.3)] border-2 border-brand-accent p-4 flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-full bg-brand-accent/20 flex items-center justify-center shrink-0">
                <Gift className="w-6 h-6 text-brand-accent" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-black text-slate-800">Reward Claimed!</h4>
                <p className="text-xs font-bold text-slate-500">₹{rewardPopupAmount} has been added to your balance.</p>
              </div>
              <button 
                onClick={() => setRewardPopupAmount(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 active:scale-95 transition-transform"
              >
                <ChevronLeft className="w-4 h-4 rotate-180" />
              </button>
            </motion.div>
          )}
          {actionPopup !== null && (
            <motion.div
              initial={{ opacity: 0, y: -50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              className={`absolute top-24 left-4 right-4 z-[100] bg-white rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.1)] border-2 ${actionPopup.type === 'success' ? 'border-emerald-500' : 'border-blue-500'} p-4 flex items-center gap-4`}
            >
              <div className={`w-12 h-12 rounded-full ${actionPopup.type === 'success' ? 'bg-emerald-100' : 'bg-blue-100'} flex items-center justify-center shrink-0`}>
                <Sparkles className={`w-6 h-6 ${actionPopup.type === 'success' ? 'text-emerald-600' : 'text-blue-600'}`} />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-black text-slate-800">Update!</h4>
                <p className="text-xs font-bold text-slate-500">{actionPopup.message}</p>
              </div>
              <button 
                onClick={() => setActionPopup(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 active:scale-95 transition-transform"
              >
                <ChevronLeft className="w-4 h-4 rotate-180" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Support Chat Panel */}
        <AnimatePresence>
          {showSupport && <SupportChat onClose={() => setShowSupport(false)} />}
        </AnimatePresence>

        {/* Support FAB (Hidden when QR code scan is full-screen to prevent layout overlaps) */}
        {!isQrFullScreenActive && (
          <button 
            onClick={() => setShowSupport(true)}
            className="absolute bottom-20 right-5 w-14 h-14 bg-gradient-to-tr from-brand-primary to-indigo-500 rounded-full flex items-center justify-center text-white shadow-[0_8px_20px_rgba(108,93,211,0.4)] z-40 active:scale-95 transition-transform"
          >
             <MessageSquare className="w-6 h-6" />
          </button>
        )}

        <BottomNav activeTab={activeTab} onChange={handleTabChange} />
      </div>
    </div>
  );
}
