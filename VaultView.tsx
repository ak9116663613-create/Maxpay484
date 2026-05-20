import { Lock, ShieldCheck, ChevronRight, Settings, CheckCircle2, Clock, XCircle, Vault } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { WithdrawalSettingsModal } from './WithdrawalSettingsModal';
import { useUser } from '../contexts/UserContext';

export function VaultView() {
  const [showSettings, setShowSettings] = useState(false);
  const { balance, transactions } = useUser();
  
  const withdrawalHistory = [...transactions]
    .filter(t => t.type === 'withdraw' || t.type === 'withdrawal')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <AnimatePresence mode="wait">
      {showSettings ? (
        <WithdrawalSettingsModal key="settings" onClose={() => setShowSettings(false)} />
      ) : (
        <motion.div 
          key="vault"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 10 }}
          className="flex flex-col min-h-full"
        >
          <div className="px-5 pt-8 pb-6 relative overflow-hidden">
        {/* Background elements */}
        <div className="absolute inset-0 bg-brand-primary/5 flex items-center justify-center">
            <div className="w-[200px] h-[200px] rounded-full border-[10px] border-brand-primary/10 opacity-50" />
            <div className="w-[140px] h-[140px] rounded-full border-[10px] border-brand-secondary/10 absolute opacity-50" />
        </div>
        
        <div className="relative z-10 flex flex-col items-center">
          <div className="w-40 h-40 rounded-full glass-card flex items-center justify-center mb-6 shadow-[16px_16px_32px_rgba(170,182,209,0.45),-16px_-16px_32px_#FFFFFF] relative hover:scale-105 transition-transform duration-300 bg-linear-to-tr from-brand-primary/5 to-white/90 border border-white/60">
            <div className="absolute inset-2 rounded-full bg-brand-primary/5 animate-pulse" />
            <div className="absolute inset-4 rounded-full border border-dashed border-brand-primary/20 animate-[spin_60s_linear_infinite]" />
            <Vault className="w-20 h-20 text-brand-primary relative z-10 drop-shadow-[0_4px_12px_rgba(108,93,211,0.25)] animate-bounce duration-1000" />
          </div>
          <h1 className="text-slate-500 text-[10px] uppercase font-black mb-2 tracking-widest">Available Balance</h1>
          <h2 className="text-4xl font-black tracking-tight mb-4 text-slate-800">₹{balance.toLocaleString('en-IN')}.<span className="text-slate-400 text-xl">00</span></h2>
          <div className="bg-brand-accent/20 text-emerald-600 rounded-full px-5 py-2 flex items-center gap-2 shadow-[inset_1px_1px_3px_rgba(63,223,144,0.3)] border border-brand-accent/30">
            <Lock className="w-3.5 h-3.5" />
            <span className="text-[10px] font-black uppercase tracking-wider">Bank-grade Security</span>
          </div>
        </div>
      </div>

      <div className="px-5 mb-6 relative z-10">
        <button 
          onClick={() => setShowSettings(true)}
          className="w-full glass-card p-4 flex justify-between items-center active:scale-95 transition-transform"
        >
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
               <Settings className="w-5 h-5 text-white" />
             </div>
             <div className="text-left">
               <h3 className="font-black text-sm text-slate-800">Auto Withdrawal Setup</h3>
               <p className="text-slate-500 text-[10px] font-bold">Add UPI or Bank Details</p>
             </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      <div className="px-5 flex flex-col gap-4 relative z-10">
        <h3 className="font-extrabold text-sm uppercase text-slate-500 mt-2 tracking-wider">Withdrawal History</h3>
        
        {withdrawalHistory.length === 0 ? (
          <div className="text-center text-slate-400 py-6 font-bold">
            No partial or full withdrawals yet.
          </div>
        ) : (
          withdrawalHistory.map((item, i) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={item.id}
            className="glass-card p-4 flex justify-between items-center relative overflow-hidden"
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-[inset_2px_2px_4px_rgba(255,255,255,0.7),inset_-2px_-2px_4px_rgba(170,182,209,0.3)]
                ${item.status === 'completed' ? 'bg-emerald-100 text-emerald-500' : 
                  item.status === 'pending' ? 'bg-amber-100 text-amber-500' : 
                  'bg-red-100 text-red-500'}`}
              >
                {item.status === 'completed' && <CheckCircle2 className="w-6 h-6 z-10" />}
                {item.status === 'pending' && <Clock className="w-6 h-6 z-10" />}
                {item.status === 'failed' && <XCircle className="w-6 h-6 z-10" />}
              </div>
              <div className="flex flex-col gap-0.5">
                <h4 className="font-black text-sm text-slate-800 tracking-tight">{item.title}</h4>
                <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">{new Date(item.date).toLocaleDateString()}</p>
                <p className="text-slate-400 text-[9px] font-black">REF: {item.id.slice(-6)}</p>
              </div>
            </div>
            
            <div className="flex flex-col items-end gap-1.5">
              <p className="text-sm font-black text-slate-800">
                -₹{item.amount.toLocaleString()}
              </p>
              <div className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest
                ${item.status === 'completed' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 
                  item.status === 'pending' ? 'bg-amber-50 text-amber-600 border border-amber-200' : 
                  'bg-red-50 text-red-600 border border-red-200'}`}
              >
                {item.status === 'pending' ? 'Processing' : item.status === 'failed' ? 'Rejected' : item.status}
              </div>
            </div>
          </motion.div>
          ))
        )}
      </div>
      <div className="h-20"></div>
    </motion.div>
    )}
    </AnimatePresence>
  );
}
