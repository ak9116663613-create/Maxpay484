import { ArrowUpRight, ArrowDownRight, RefreshCcw, ChevronRight, MessageSquare, Gift, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { SpinWheelModal } from './SpinWheelModal';
import { WelcomeRewardsModal } from './WelcomeRewardsModal';
import { PurchaseRewardsModal } from './PurchaseRewardsModal';
import { ActivityLedgerModal } from './ActivityLedgerModal';
import { DepositModal } from './DepositModal';
import { WithdrawModal } from './WithdrawModal';
import { useUser } from '../contexts/UserContext';

interface HomeViewProps {
  onSupportClick?: () => void;
  onTradeClick?: () => void;
  onWelcomeRewardsClick?: () => void;
}

export function HomeView({ onSupportClick, onTradeClick, onWelcomeRewardsClick }: HomeViewProps) {
  const [showSpinWheel, setShowSpinWheel] = useState(false);
  const [showPurchaseRewards, setShowPurchaseRewards] = useState(false);
  const [showActivityLedger, setShowActivityLedger] = useState(false);
  const [showDeposit, setShowDeposit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  
  const { balance, transactions } = useUser();

  // Real-time Countdown to 12:00 AM (Midnight)
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      // Calculate next midnight in local timezone
      const midnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1, // tomorrow
        0, 0, 0, 0 // 12:00 AM
      );
      const diffMs = midnight.getTime() - now.getTime();
      
      if (diffMs <= 0) {
        return '00:00:00';
      }

      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

      const hStr = hours.toString().padStart(2, '0');
      const mStr = minutes.toString().padStart(2, '0');
      const sStr = seconds.toString().padStart(2, '0');

      return `${hStr}:${mStr}:${sStr}`;
    };

    setTimeLeft(calculateTimeLeft());
    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const totalWithdrawal = transactions
    .filter(t => t.type === 'withdrawal' || t.type === 'withdraw')
    .filter(t => t.status === 'completed')
    .reduce((sum, t) => sum + t.amount, 0);

  const buyiedStock = transactions.filter(t => (t.type === 'investment' || (t.type === 'deposit' && (t as any).expectedProfit)) && t.status === 'completed').length;

  const totalInvestment = transactions
    .filter(t => (t.type === 'investment' || (t.type === 'deposit' && (t as any).expectedProfit)) && t.status === 'completed')
    .reduce((sum, t) => sum + t.amount, 0);

  const today = new Date().toISOString().split('T')[0];
  const todaysProfit = transactions
    .filter(t => t.type === 'reward' && t.status === 'completed' && t.date.startsWith(today))
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <AnimatePresence mode="wait">
      {showDeposit ? (
        <DepositModal key="deposit" onClose={() => setShowDeposit(false)} />
      ) : showWithdraw ? (
        <WithdrawModal key="withdraw" onClose={() => setShowWithdraw(false)} />
      ) : showPurchaseRewards ? (
        <PurchaseRewardsModal key="purchase" onClose={() => setShowPurchaseRewards(false)} onTradeClick={onTradeClick} />
      ) : showActivityLedger ? (
        <ActivityLedgerModal key="ledger" onClose={() => setShowActivityLedger(false)} />
      ) : (
        <motion.div 
          key="home"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 10 }}
          className="flex flex-col gap-5 p-5"
        >
      {/* Main Wallet Card */}
      <div className="glass-card p-6 border-l-[6px] border-l-brand-primary">
        <p className="text-slate-500 text-[10px] uppercase tracking-widest font-extrabold mb-2">Total Balance</p>
        <h2 className="text-4xl font-black mb-5 tracking-tight text-slate-800">₹{balance.toLocaleString('en-IN')}.<span className="text-xl text-slate-400">00</span></h2>
        
        <div className="flex gap-4">
          <div className="flex-1 bg-brand-primary/5 p-3.5 rounded-[16px] border border-brand-primary/10 shadow-[inset_1px_1px_3px_rgba(108,93,211,0.1)] flex flex-col justify-between">
            <div>
              <p className="text-[10px] text-brand-primary uppercase font-extrabold mb-1">Today's Profit</p>
              <p className="text-brand-primary font-black text-base">+₹{todaysProfit.toLocaleString('en-IN')}</p>
            </div>
            <div className="flex items-center gap-1.5 mt-2 bg-brand-primary/10 px-2 py-1 rounded-lg text-[9px] text-brand-primary font-bold w-fit border border-brand-primary/15">
              <Clock className="w-3 h-3 text-brand-primary animate-pulse" />
              <span>Resets in: <span className="font-mono text-xs">{timeLeft}</span></span>
            </div>
          </div>
          <div className="flex-1 bg-brand-secondary/5 p-3.5 rounded-[16px] border border-brand-secondary/10 shadow-[inset_1px_1px_3px_rgba(255,117,143,0.1)]">
            <p className="text-[10px] text-brand-secondary uppercase font-extrabold mb-1">Total Inv.</p>
            <p className="font-black text-base text-brand-secondary">₹{totalInvestment.toLocaleString('en-IN')}</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4">
         <div className="glass-card p-5 flex flex-col justify-center">
            <p className="text-[11px] text-slate-400 uppercase font-extrabold mb-1.5">Total Withdrawal</p>
            <p className="text-xl font-black text-brand-primary">₹{totalWithdrawal.toLocaleString('en-IN')}</p>
         </div>
         <div className="glass-card p-5 flex flex-col justify-center relative overflow-hidden">
            <p className="text-[11px] text-slate-400 uppercase font-extrabold mb-1.5">Buyied Stock</p>
            <p className="text-xl font-black text-brand-secondary">{buyiedStock} Stocks</p>
         </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-4 mt-2">
        <button 
          onClick={onTradeClick}
          className="glass-card p-4 flex flex-col items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          <div className="w-12 h-12 rounded-xl bg-brand-primary/10 flex items-center justify-center border border-brand-primary/20">
            <ArrowUpRight className="w-6 h-6 text-brand-primary" />
          </div>
          <span className="text-[10px] uppercase font-black tracking-wider text-slate-600">Trade</span>
        </button>
        <button 
          onClick={onWelcomeRewardsClick}
          className="glass-card p-4 flex flex-col items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          <div className="w-12 h-12 rounded-xl bg-brand-secondary/10 flex items-center justify-center border border-brand-secondary/20">
            <Gift className="w-6 h-6 text-brand-secondary" />
          </div>
          <span className="text-[10px] uppercase font-black tracking-wider text-slate-600">Rewards</span>
        </button>
        <button 
          onClick={onSupportClick}
          className="glass-card p-4 flex flex-col items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          <div className="w-12 h-12 rounded-xl bg-brand-accent/10 flex items-center justify-center border border-brand-accent/20">
            <MessageSquare className="w-6 h-6 text-brand-accent" />
          </div>
          <span className="text-[10px] uppercase font-black tracking-wider text-slate-600">Support</span>
        </button>
      </div>

      {/* Lucky Spin Banner */}
      <div className="glass-card p-4 flex items-center justify-between shadow-[0_8px_20px_rgba(108,93,211,0.15)] mt-2 bg-gradient-to-r from-brand-bg to-brand-primary/5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
             <span className="text-xl">🏆</span>
          </div>
          <div>
            <h4 className="font-black text-sm text-slate-800">Lucky Spin</h4>
            <p className="text-slate-500 text-[10px] font-bold">Buy 3 stocks to earn 1 spin</p>
          </div>
        </div>
        <button 
          onClick={() => setShowSpinWheel(true)}
          className="bg-white text-indigo-500 font-extrabold text-[10px] uppercase px-4 py-2 rounded-full shadow-[inset_1px_1px_3px_rgba(255,255,255,0.8),inset_-1px_-1px_3px_rgba(170,182,209,0.3),2px_2px_5px_rgba(170,182,209,0.5)] active:scale-95 transition-transform tracking-wider"
        >
          Spin
        </button>
      </div>

      {/* Explore MAX PAY */}
      <div className="mt-4">
        <h3 className="font-extrabold text-sm uppercase text-slate-600 tracking-wider mb-4 px-1 italic">Explore Max Pay</h3>
        <div className="flex flex-col gap-3">
          <div 
            onClick={onWelcomeRewardsClick}
            className="glass-card p-4 flex justify-between items-center active:scale-95 transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20">
                <RefreshCcw className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <h4 className="font-black text-sm text-slate-800">Welcome Rewards</h4>
                <p className="text-slate-500 text-[10px] font-bold">Claim your first-time bonus</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400" />
          </div>

          <div 
            onClick={() => setShowPurchaseRewards(true)}
            className="glass-card p-4 flex justify-between items-center active:scale-95 transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-brand-secondary/10 flex items-center justify-center border border-brand-secondary/20">
                <ArrowDownRight className="w-5 h-5 text-brand-secondary" />
              </div>
              <div>
                <h4 className="font-black text-sm text-slate-800">Purchase Rewards</h4>
                <p className="text-slate-500 text-[10px] font-bold">Earn cash by buying stocks</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400" />
          </div>

          <div className="glass-card p-4 flex justify-between items-center active:scale-95 transition-transform cursor-pointer">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-brand-accent/10 flex items-center justify-center border border-brand-accent/20">
                <ArrowUpRight className="w-5 h-5 text-brand-accent" />
              </div>
              <div>
                <h4 className="font-black text-sm text-slate-800">Referral Earning</h4>
                <p className="text-slate-500 text-[10px] font-bold">Earn up to ₹5,000 per invite</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400" />
          </div>

          <div 
            onClick={() => setShowActivityLedger(true)}
            className="glass-card p-4 flex justify-between items-center active:scale-95 transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center border border-brand-primary/20">
                <RefreshCcw className="w-5 h-5 text-brand-primary" />
              </div>
              <div>
                <h4 className="font-black text-sm text-slate-800">Activity Ledger</h4>
                <p className="text-slate-500 text-[10px] font-bold">View all your transactions</p>
              </div>
            </div>
             <ChevronRight className="w-5 h-5 text-slate-400" />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showSpinWheel && <SpinWheelModal onClose={() => setShowSpinWheel(false)} />}
      </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
