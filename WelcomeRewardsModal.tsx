import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Check, Gift, AlertCircle } from 'lucide-react';
import { useUser } from '../contexts/UserContext';

interface WelcomeRewardsModalProps {
  onClose: () => void;
  onTradeClick?: () => void;
}

export function WelcomeRewardsModal({ onClose, onTradeClick }: WelcomeRewardsModalProps) {
  const { addBalance, setRewardPopupAmount, claimedBonuses, claimBonus } = useUser();

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [task2LocalStatus, setTask2LocalStatus] = useState<'pending' | 'inputting'>('pending');
  const [mobileNumber, setMobileNumber] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const task1Status = claimedBonuses['welcome_task1'] ? 'claimed' : 'pending';
  const task2Status = claimedBonuses['welcome_task2'] ? 'claimed' : task2LocalStatus;
  const task3Status = claimedBonuses['welcome_task3'] ? 'claimed' : 'pending';
  const task4Status = claimedBonuses['welcome_task4'] ? 'claimed' : 'pending';
  const mainClaimed = !!claimedBonuses['welcome_main'];

  const handleClaimTask1 = async () => {
    if (task1Status !== 'claimed') {
      await claimBonus('welcome_task1', 20);
      setRewardPopupAmount(20);
    }
  };

  const handleTask2Action = async () => {
    if (task2Status === 'pending') {
      setTask2LocalStatus('inputting');
    } else if (task2Status === 'inputting' && mobileNumber.length >= 10) {
      await claimBonus('welcome_task2', 0);
    }
  };

  const handleTask3Action = async () => {
    if (task3Status === 'pending') {
      showToast('Please complete task');
    }
  };

  const handleTask4Action = async () => {
    if (task4Status === 'pending') {
      showToast('Please complete task');
    }
  };

  const isMainUnlocked = task1Status === 'claimed' && task2Status === 'claimed' && task3Status === 'claimed' && task4Status === 'claimed';

  const handleClaimMain = async () => {
    if (!mainClaimed && isMainUnlocked) {
      await claimBonus('welcome_main', 1000);
      setRewardPopupAmount(1000);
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
          <h2 className="text-xl font-black text-slate-800 tracking-tight">Welcome Rewards</h2>
        </div>

        <div className="flex flex-col items-center mb-6 mt-2 relative">
          <div className="w-20 h-20 rounded-full bg-orange-500/10 flex items-center justify-center mb-4 relative">
             <div className="absolute inset-0 bg-orange-400 opacity-20 blur-xl rounded-full"></div>
             <Gift className="w-10 h-10 text-orange-500 relative z-10" />
          </div>
          <p className="text-slate-500 text-sm font-bold text-center">Complete all tasks to unlock the grand prize!</p>
        </div>

        <div className="flex flex-col gap-4">
          
          {/* Task 1 */}
          <div className={`p-4 rounded-3xl border-2 transition-colors ${task1Status === 'claimed' ? 'border-brand-primary/30 bg-brand-primary/5' : 'border-white bg-white shadow-[0_4px_15px_rgba(170,182,209,0.15)]'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-black text-base text-slate-800 mb-0.5">Claim ₹20 Bonus</h4>
                <p className="text-xs text-slate-500 font-bold">Free signup reward</p>
              </div>
              <button 
                onClick={handleClaimTask1}
                disabled={task1Status === 'claimed'}
                className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors ${
                  task1Status === 'claimed' 
                    ? 'bg-slate-200 text-slate-500' 
                    : 'bg-brand-primary text-white active:scale-95 shadow-[0_4px_10px_rgba(108,93,211,0.3)]'
                }`}
              >
                {task1Status === 'claimed' ? <Check className="w-4 h-4 mx-auto" /> : 'Claim'}
              </button>
            </div>
          </div>

          {/* Task 2 */}
          <div className={`p-4 rounded-3xl border-2 transition-colors ${task2Status === 'claimed' ? 'border-brand-primary/30 bg-brand-primary/5' : 'border-white bg-white shadow-[0_4px_15px_rgba(170,182,209,0.15)]'}`}>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-black text-base text-slate-800 mb-0.5">Link Mobile Number</h4>
                  <p className="text-xs text-slate-500 font-bold">Secure your account</p>
                </div>
                <button 
                  onClick={handleTask2Action}
                  disabled={task2Status === 'claimed'}
                  className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors shrink-0 ${
                    task2Status === 'claimed' 
                      ? 'bg-slate-200 text-slate-500' 
                      : 'bg-brand-primary text-white active:scale-95 shadow-[0_4px_10px_rgba(108,93,211,0.3)]'
                  }`}
                >
                  {task2Status === 'claimed' ? <Check className="w-4 h-4 mx-auto" /> : task2Status === 'inputting' ? 'Verify' : 'Add'}
                </button>
              </div>
              
              <AnimatePresence>
                {task2Status === 'inputting' && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-2">
                       <input 
                         type="tel"
                         placeholder="Enter mobile number"
                         value={mobileNumber}
                         onChange={(e) => setMobileNumber(e.target.value)}
                         className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-primary focus:border-brand-primary outline-none transition-all"
                       />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Task 3 */}
          <div className={`p-4 rounded-3xl border-2 transition-colors ${task3Status === 'claimed' ? 'border-brand-primary/30 bg-brand-primary/5' : 'border-white bg-white shadow-[0_4px_15px_rgba(170,182,209,0.15)]'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-black text-base text-slate-800 mb-0.5">Join Telegram Channel</h4>
                <p className="text-xs text-slate-500 font-bold">Get latest updates</p>
              </div>
              <button 
                onClick={handleTask3Action}
                disabled={task3Status === 'claimed'}
                className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors ${
                  task3Status === 'claimed' 
                    ? 'bg-slate-200 text-slate-500' 
                    : 'bg-[#0088cc] text-white active:scale-95 shadow-[0_4px_10px_rgba(0,136,204,0.3)]'
                }`}
              >
                {task3Status === 'claimed' ? <Check className="w-4 h-4 mx-auto" /> : 'Join'}
              </button>
            </div>
          </div>

          {/* Task 4 */}
          <div className={`p-4 rounded-3xl border-2 transition-colors ${task4Status === 'claimed' ? 'border-brand-primary/30 bg-brand-primary/5' : 'border-white bg-white shadow-[0_4px_15px_rgba(170,182,209,0.15)]'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-black text-base text-slate-800 mb-0.5">First Trade Reward</h4>
                <p className="text-xs text-slate-500 font-bold">Buy 25 stocks or &gt; ₹5,000</p>
              </div>
              <button 
                onClick={handleTask4Action}
                disabled={task4Status === 'claimed'}
                className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors ${
                  task4Status === 'claimed' 
                    ? 'bg-slate-200 text-slate-500' 
                    : 'bg-brand-primary text-white active:scale-95 shadow-[0_4px_10px_rgba(108,93,211,0.3)]'
                }`}
              >
                {task4Status === 'claimed' ? <Check className="w-4 h-4 mx-auto" /> : 'Trade'}
              </button>
            </div>
          </div>

          {/* Main Reward */}
          <div className="mt-6 p-6 rounded-3xl border-2 border-brand-accent/30 relative overflow-hidden flex flex-col items-center bg-gradient-to-b from-brand-accent/5 to-transparent">
            {isMainUnlocked ? null : (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-[2px] z-10 flex items-center justify-center">
                <span className="bg-slate-800 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-full shadow-lg">
                  Locked
                </span>
              </div>
            )}
            
            <div className="w-20 h-20 rounded-full bg-brand-accent/20 flex items-center justify-center mb-4 relative">
              <div className="absolute inset-0 bg-brand-accent opacity-20 blur-xl rounded-full"></div>
              <span className="text-4xl relative z-10">🎁</span>
            </div>
            <h4 className="font-black text-3xl text-brand-accent mb-1 drop-shadow-sm">₹1,000 Cash</h4>
            <p className="text-slate-500 text-sm font-bold text-center mb-6">Main Welcome Reward</p>
            
            <button 
              onClick={handleClaimMain}
              disabled={mainClaimed || !isMainUnlocked}
              className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest transition-transform ${
                mainClaimed 
                  ? 'bg-slate-200 text-slate-400' 
                  : 'bg-brand-accent text-white active:scale-95 shadow-[0_8px_20px_rgba(63,223,144,0.4)]'
              }`}
            >
              {mainClaimed ? 'Claimed' : 'Claim Reward'}
            </button>
          </div>

        </div>
      </div>
    </motion.div>
  );
}
