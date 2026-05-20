import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { useUser } from '../contexts/UserContext';

interface SpinWheelModalProps {
  onClose: () => void;
}

const PRIZES = [
  { label: '₹10', color: '#ffb3ba' },
  { label: '₹50', color: '#ffdfba' },
  { label: '₹100', color: '#ffffba' },
  { label: 'Try Again', color: '#baffc9' },
  { label: '₹500', color: '#bae1ff' },
  { label: 'Free Plan', color: '#d3baff' },
  { label: '₹1000', color: '#ffb3e6' },
];

export function SpinWheelModal({ onClose }: SpinWheelModalProps) {
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [wonPrize, setWonPrize] = useState<string | null>(null);
  
  const { setRewardPopupAmount, claimedBonuses, claimBonus, transactions } = useUser();

  const currentStocks = transactions.filter(t => (t.type === 'investment' || (t.type === 'deposit' && (t as any).expectedProfit)) && t.status === 'completed').length;
  const totalSpinsAvailable = Math.floor(currentStocks / 3);

  const spinsUsed = Object.keys(claimedBonuses).filter(k => k.startsWith('spin_wheel_claimed_')).length;

  const isClaimed = spinsUsed >= totalSpinsAvailable;

  const spin = () => {
    if (isSpinning || isClaimed) return;
    setIsSpinning(true);
    setWonPrize(null);

    // Calculate winning index (0 to 6)
    const winIndex = Math.floor(Math.random() * 7);
    
    // Calculate rotation
    const sliceAngle = 360 / 7;
    const extraSpins = 5 * 360; // Spin 5 times
    
    // Find the nearest base multiple of 360
    const baseRotation = rotation - (rotation % 360);
    const winAngle = winIndex * sliceAngle + (sliceAngle / 2);
    
    // Calculate new rotation to align the prize with the top pointer
    const targetRotation = baseRotation + extraSpins + (360 - winAngle);

    setRotation(targetRotation);

    setTimeout(async () => {
      setIsSpinning(false);
      const prizeLabel = PRIZES[winIndex].label;
      setWonPrize(prizeLabel);
      
      const bonusId = `spin_wheel_claimed_${spinsUsed + 1}`;

      if (prizeLabel.startsWith('₹')) {
        const amount = parseInt(prizeLabel.replace('₹', ''), 10);
        if (!isNaN(amount)) {
          await claimBonus(bonusId, amount);
          setRewardPopupAmount(amount);
        }
      } else {
        await claimBonus(bonusId, 0);
      }
    }, 5000);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center p-5"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-sm glass-card bg-brand-bg rounded-[32px] p-6 relative overflow-hidden flex flex-col items-center"
        onClick={e => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-400 active:scale-95 transition-transform"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-2xl font-black text-slate-800 mb-2 mt-4 text-center tracking-tight">Lucky Spin</h3>
        <p className="text-slate-500 text-xs font-bold text-center mb-4">Spin to win amazing rewards!</p>
        
        <div className="flex flex-col items-center gap-2 mb-6">
          <div className="bg-slate-100 rounded-full px-4 py-1.5 flex flex-col items-center">
             <p className="text-sm font-black text-slate-700">
                Spins Available: <span className="text-brand-primary">{Math.max(0, totalSpinsAvailable - spinsUsed)}</span>
             </p>
             <p className="text-xs font-bold text-slate-500">
                Active Stocks: {currentStocks} (<span className="text-brand-primary">{3 - (currentStocks % 3)}</span> more for next spin)
             </p>
          </div>
        </div>

        <div className="relative w-64 h-64 mb-8">
          {/* Pointer */}
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-6 h-8 bg-brand-primary z-10" style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }}></div>
          
          <motion.div 
            className="w-full h-full rounded-full overflow-hidden shadow-[0_10px_30px_rgba(108,93,211,0.3)] border-4 border-white relative"
            animate={{ rotate: rotation }}
            transition={{ duration: 5, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
              {PRIZES.map((prize, i) => {
                const angle = 360 / 7;
                const startAngle = i * angle;
                const endAngle = (i + 1) * angle;

                const x1 = 50 + 50 * Math.cos((Math.PI * startAngle) / 180);
                const y1 = 50 + 50 * Math.sin((Math.PI * startAngle) / 180);
                const x2 = 50 + 50 * Math.cos((Math.PI * endAngle) / 180);
                const y2 = 50 + 50 * Math.sin((Math.PI * endAngle) / 180);

                const d = `M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`;

                // Calculate text position
                const textAngle = startAngle + angle / 2;
                const textX = 50 + 35 * Math.cos((Math.PI * textAngle) / 180);
                const textY = 50 + 35 * Math.sin((Math.PI * textAngle) / 180);

                return (
                  <g key={i}>
                    <path d={d} fill={prize.color} />
                    <text 
                      x={textX} 
                      y={textY} 
                      transform={`rotate(${textAngle}, ${textX}, ${textY})`} 
                      textAnchor="middle" 
                      alignmentBaseline="middle" 
                      fontSize="5" 
                      fontWeight="bold" 
                      fill="#333"
                    >
                      {prize.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </motion.div>
          
          {/* Center piece */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center z-10 border-4 border-brand-primary">
            <div className="w-4 h-4 bg-brand-primary rounded-full"></div>
          </div>
        </div>

        <button 
          onClick={spin}
          disabled={isSpinning || isClaimed}
          className="w-full py-4 bg-gradient-to-tr from-brand-primary to-indigo-500 text-white rounded-2xl font-black uppercase tracking-widest shadow-[0_8px_20px_rgba(108,93,211,0.4)] active:scale-95 transition-transform disabled:opacity-50 disabled:active:scale-100"
        >
          {isClaimed ? (totalSpinsAvailable === 0 ? 'Buy 3 stocks to spin' : 'No Spins Left') : isSpinning ? 'Spinning...' : 'Spin Now'}
        </button>

        <AnimatePresence>
          {wonPrize && (
             <motion.div 
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               className="absolute inset-0 bg-brand-bg/90 backdrop-blur-sm z-20 flex flex-col items-center justify-center p-6 rounded-[32px]"
             >
               <h4 className="text-3xl text-center font-black text-slate-800 mb-2">🎉 Congratulations!</h4>
               <p className="text-slate-500 font-bold mb-6 text-center">You have won</p>
               <div className="text-brand-primary text-4xl font-black mb-8 px-6 py-4 bg-brand-primary/10 rounded-2xl border border-brand-primary/20">
                 {wonPrize}
               </div>
               <button 
                 onClick={() => setWonPrize(null)}
                 className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest active:scale-95 transition-transform"
               >
                 Awesome!
               </button>
             </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
