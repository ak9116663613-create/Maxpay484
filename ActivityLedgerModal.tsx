import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowDownToLine, ArrowUpFromLine, RefreshCcw, Gift, Search, TrendingUp } from 'lucide-react';
import { useUser } from '../contexts/UserContext';

interface ActivityLedgerModalProps {
  onClose: () => void;
}

export function ActivityLedgerModal({ onClose }: ActivityLedgerModalProps) {
  const { transactions } = useUser();
  const [activeTab, setActiveTab] = useState<'all' | 'deposits' | 'withdrawals' | 'rewards'>('all');

  const filteredTransactions = transactions
    .filter(t => {
      if (activeTab === 'all') return true;
      if (activeTab === 'deposits') return t.type === 'deposit';
      if (activeTab === 'withdrawals') return t.type === 'withdraw' || t.type === 'withdrawal';
      if (activeTab === 'rewards') return t.type === 'reward';
      return true;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const getIcon = (type: string) => {
    switch (type) {
      case 'deposit': return <ArrowDownToLine className="w-5 h-5 text-emerald-500" />;
      case 'withdraw': 
      case 'withdrawal': return <ArrowUpFromLine className="w-5 h-5 text-rose-500" />;
      case 'investment': return <TrendingUp className="w-5 h-5 text-brand-primary" />;
      case 'trade': return <TrendingUp className="w-5 h-5 text-brand-primary" />;
      case 'reward': return <Gift className="w-5 h-5 text-orange-500" />;
      default: return <RefreshCcw className="w-5 h-5 text-slate-500" />;
    }
  };

  const getIconBg = (type: string) => {
    switch (type) {
      case 'deposit': return 'bg-emerald-500/10 border-emerald-500/20';
      case 'withdraw': 
      case 'withdrawal': return 'bg-rose-500/10 border-rose-500/20';
      case 'investment': return 'bg-brand-primary/10 border-brand-primary/20';
      case 'trade': return 'bg-brand-primary/10 border-brand-primary/20';
      case 'reward': return 'bg-orange-500/10 border-orange-500/20';
      default: return 'bg-slate-100 border-slate-200';
    }
  };

  const getAmountColor = (type: string) => {
    if (type === 'deposit' || type === 'reward') return 'text-emerald-500';
    if (type === 'withdraw' || type === 'withdrawal' || type === 'investment' || type === 'trade') return 'text-rose-500';
    return 'text-slate-800';
  };

  return (
    <motion.div
      initial={{ x: '10%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '-10%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="flex flex-col pb-20 w-full min-h-screen bg-brand-bg relative z-50 overflow-y-auto"
    >
      <div className="p-5 flex flex-col min-h-full">
        <div className="flex items-center mb-6 sticky top-0 bg-brand-bg py-2 z-10 pt-4 -mt-4 -mx-5 px-5">
          <button 
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-[0_4px_10px_rgba(170,182,209,0.2)] text-slate-600 active:scale-95 transition-transform mr-4 border border-slate-100"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-black text-slate-800 tracking-tight">Activity Ledger</h2>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6 overflow-x-auto hide-scrollbar pb-1">
          {['all', 'deposits', 'withdrawals', 'rewards'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider whitespace-nowrap transition-all ${
                activeTab === tab 
                  ? 'bg-slate-800 text-white shadow-md' 
                  : 'bg-white text-slate-500 border border-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Summary Card */}
        <div className="bg-gradient-to-br from-brand-primary/10 to-brand-secondary/10 rounded-3xl p-5 mb-6 border border-white/50 backdrop-blur-sm">
           <div className="flex justify-between items-center mb-4">
              <span className="text-xs font-extrabold uppercase text-slate-500 tracking-wider">Net Flow</span>
              <span className="text-[10px] font-bold text-slate-400 bg-white/50 px-2 py-1 rounded-md">This Month</span>
           </div>
           <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-800 tracking-tight">₹0</span>
           </div>
        </div>

        {/* Transactions List */}
        <div className="flex flex-col gap-3">
          <h3 className="font-extrabold text-sm uppercase text-slate-500 tracking-wider mb-2 px-1">Recent Transactions</h3>
          
          {filteredTransactions.map((tx) => (
            <div key={tx.id} className="bg-white p-4 rounded-2xl shadow-[0_4px_10px_rgba(170,182,209,0.1)] border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${getIconBg(tx.type)} shrink-0`}>
                  {getIcon(tx.type)}
                </div>
                <div>
                  <h4 className="font-black text-sm text-slate-800 mb-0.5">{tx.title}</h4>
                  <p className="text-xs font-bold text-slate-500">{tx.date}</p>
                </div>
              </div>
              <div className="flex flex-col items-end">
                <span className={`font-black text-base ${getAmountColor(tx.type)}`}>
                  {tx.type === 'withdraw' || tx.type === 'withdrawal' || tx.type === 'investment' || tx.type === 'trade' ? '-' : '+'}₹{(tx.amount || 0).toLocaleString('en-IN')}
                </span>
                <span className={`text-[10px] font-bold uppercase ${
                  tx.status === 'completed' || tx.status === 'success' ? 'text-emerald-500' : 'text-amber-500'
                }`}>
                  {tx.status}
                </span>
              </div>
            </div>
          ))}

          {filteredTransactions.length === 0 && (
            <div className="text-center py-10">
               <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                 <Search className="w-8 h-8 text-slate-400" />
               </div>
               <h4 className="font-black text-slate-800">No transactions found</h4>
               <p className="text-xs font-bold text-slate-500 mt-1">Try changing the filter</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
