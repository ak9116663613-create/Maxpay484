import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Check, TrendingUp, AlertCircle } from 'lucide-react';
import { useUser } from '../contexts/UserContext';

interface PurchaseRewardsModalProps {
  onClose: () => void;
  onTradeClick?: () => void;
}

export function PurchaseRewardsModal({ onClose, onTradeClick }: PurchaseRewardsModalProps) {
  const { addBalance, setRewardPopupAmount, claimedBonuses, claimBonus, transactions } = useUser();

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [rewardsList] = useState([
    { id: 1, target: 10, reward: 20 },
    { id: 2, target: 15, reward: 50 },
    { id: 3, target: 50, reward: 200 },
    { id: 4, target: 100, reward: 500 },
    { id: 5, target: 500, reward: 3000 },
  ]);

  const currentStocks = transactions.filter(t => (t.type === 'investment' || (t.type === 'deposit' && (t as any).expectedProfit)) && t.status === 'completed').length;

  const rewards = rewardsList.map(r => {
    let status = 'pending';
    if (claimedBonuses[`purchase_reward_${r.id}`]) {
      status = 'claimed';
    } else if (currentStocks >= r.target) {
      status = 'claimable';
    }
    return { ...r, status };
  });

  const handleAction = async (id: number, status: string, rewardValue: number, target: number) => {
    if (status === 'claimable') {
      await claimBonus(`purchase_reward_${id}`, rewardValue);
      setRewardPopupAmount(rewardValue);
    } else if (status === 'pending') {
      setToastMessage(`Completed ${currentStocks} of ${target} stocks`);
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  return (
    <motion.div
      initial={{ x: '10%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '-10%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="flex flex-col pb-20 w-full relative"
    >
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-[100]">
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="bg-red-500 text-white px-6 py-4 rounded-2xl shadow-[0_10px_40px_rgba(239,68,68,0.4)] flex items-center gap-3 text-base font-black whitespace-nowrap pointer-events-auto"
            >
              <AlertCircle className="w-5 h-5 text-white shrink-0" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="p-5 flex flex-col min-h-full">
        <div className="flex items-center mb-6">
          <button 
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-[0_4px_10px_rgba(170,182,209,0.2)] text-slate-600 active:scale-95 transition-transform mr-4"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-black text-slate-800 tracking-tight">Purchase Rewards</h2>
        </div>

        <div className="flex flex-col items-center mb-6 mt-2 relative">
          <div className="w-20 h-20 rounded-full bg-brand-secondary/10 flex items-center justify-center mb-4">
             <TrendingUp className="w-10 h-10 text-brand-secondary" />
          </div>
          <p className="text-slate-500 text-sm font-bold text-center">Buy stocks to earn cashback!</p>
        </div>

        {/* Progress Summary */}
        <div className="bg-white rounded-2xl p-4 mb-6 shadow-[0_4px_15px_rgba(170,182,209,0.15)] border border-slate-100">
           <div className="flex justify-between items-end mb-2">
              <div>
                <p className="text-[10px] uppercase font-extrabold text-slate-400 mb-0.5">Current Progress</p>
                <p className="font-black text-lg text-slate-800">{currentStocks} <span className="text-xs text-slate-500 font-bold">Stocks</span></p>
              </div>
              <p className="text-[10px] font-bold text-brand-secondary">Next: {rewardsList.find(r => r.target > currentStocks)?.target || rewardsList[rewardsList.length - 1].target}</p>
           </div>
           {/* Progress bar */}
           <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-brand-secondary rounded-full" style={{ width: `${Math.min(100, (currentStocks / (rewardsList.find(r => r.target > currentStocks)?.target || rewardsList[rewardsList.length - 1].target)) * 100)}%` }}></div>
           </div>
        </div>

        <div className="flex flex-col gap-3">
          {rewards.map((reward) => (
            <div 
              key={reward.id}
              className={`p-4 rounded-2xl border ${
                reward.status === 'claimed' ? 'border-brand-secondary/20 bg-brand-secondary/5' : 
                reward.status === 'claimable' ? 'border-brand-secondary border-2 bg-white shadow-[0_4px_15px_rgba(255,117,143,0.15)]' :
                'border-slate-200 bg-white/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm ${
                      reward.status === 'claimed' ? 'bg-brand-secondary/10 text-brand-secondary' :
                      reward.status === 'claimable' ? 'bg-brand-secondary text-white shadow-[0_4px_10px_rgba(255,117,143,0.3)]' :
                      'bg-slate-100 text-slate-400'
                   }`}>
                     ₹{reward.reward}
                   </div>
                   <div>
                     <h4 className="font-black text-sm text-slate-800">Buy {reward.target} Stocks</h4>
                   </div>
                </div>
                
                <button 
                  onClick={() => reward.status !== 'claimed' ? handleAction(reward.id, reward.status, reward.reward, reward.target) : undefined}
                  disabled={reward.status === 'claimed'}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shrink-0 ${
                    reward.status === 'claimed' 
                      ? 'bg-slate-200 text-slate-500' 
                      : reward.status === 'claimable'
                      ? 'bg-brand-secondary text-white active:scale-95 shadow-[0_4px_10px_rgba(255,117,143,0.3)]'
                      : 'bg-brand-secondary/10 text-brand-secondary active:scale-95'
                  }`}
                >
                  {reward.status === 'claimed' ? <Check className="w-4 h-4 mx-auto" /> : 
                   reward.status === 'claimable' ? 'Claim' : 'Trade'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
