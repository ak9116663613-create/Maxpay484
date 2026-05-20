import { motion } from 'motion/react';
import { ChevronLeft, ArrowUpRight, ArrowDownRight, Clock, CheckCircle2 } from 'lucide-react';
import { useUser } from '../contexts/UserContext';
import { cn } from '../lib/utils';
import { useState } from 'react';

interface TransactionHistoryViewProps {
  onClose: () => void;
}

export function TransactionHistoryView({ onClose }: TransactionHistoryViewProps) {
  const { user, transactions } = useUser();
  const [filter, setFilter] = useState<'all' | 'deposit' | 'withdraw' | 'withdrawal' | 'reward' | 'investment'>('all');

  // Sort transactions by date descending
  const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const filteredTransactions = sortedTransactions.filter(t => filter === 'all' || t.type === filter || (filter === 'withdraw' && t.type === 'withdrawal') || (filter === 'withdrawal' && t.type === 'withdraw'));

  return (
    <motion.div 
      key="transaction_history"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2 }}
      className="flex flex-col w-full h-full relative"
    >
      <div className="px-5 pt-8 pb-4 relative flex items-center gap-4 mb-2">
        <button 
          onClick={onClose} 
          className="w-12 h-12 rounded-full glass-card flex items-center justify-center active:scale-95 transition-transform"
        >
          <ChevronLeft className="w-6 h-6 text-slate-600" />
        </button>
        <h1 className="text-2xl font-black tracking-tight text-slate-800">History</h1>
      </div>

      <div className="px-5 mb-6 overflow-x-auto no-scrollbar">
        <div className="flex gap-2 p-1.5 glass-card rounded-2xl min-w-max">
          {['all', 'deposit', 'withdraw', 'reward', 'investment'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as any)}
              className={cn(
                "px-4 py-2 text-[11px] font-black uppercase tracking-wider rounded-xl transition-all",
                filter === f 
                  ? "bg-brand-primary text-white shadow-md" 
                  : "text-slate-500 hover:bg-white/50"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 flex-1 overflow-y-auto pb-24 space-y-4">
        {filteredTransactions.length === 0 ? (
          <div className="text-center text-slate-400 py-10 font-bold">
            No transactions found
          </div>
        ) : (
          filteredTransactions.map((tx) => (
            <div key={tx.id} className="glass-card p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={cn(
                  "w-12 h-12 rounded-xl flex items-center justify-center shadow-inner",
                  tx.type === 'deposit' || tx.type === 'reward' ? "bg-green-100 text-green-600" : 
                  tx.type === 'withdraw' || tx.type === 'withdrawal' || tx.type === 'investment' ? "bg-red-100 text-red-600" :
                  "bg-slate-100 text-slate-600"
                )}>
                  {tx.type === 'deposit' || tx.type === 'reward' ? <ArrowDownRight className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
                </div>
                <div>
                  <h4 className="font-black text-sm text-slate-800 mb-0.5">{tx.title}</h4>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    {new Date(tx.date).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className={cn(
                  "font-black text-base mb-1",
                  tx.type === 'deposit' || tx.type === 'reward' ? "text-green-600" : "text-slate-800"
                )}>
                  {tx.type === 'deposit' || tx.type === 'reward' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                </p>
                <div className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider",
                  tx.status === 'completed' ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"
                )}>
                  {tx.status === 'completed' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                  {tx.status}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </motion.div>
  );
}
