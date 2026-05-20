import { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, X } from 'lucide-react';
import { useUser } from '../contexts/UserContext';
import { cn } from '../lib/utils';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';

export function AppLockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { appPin } = useUser();
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState(false);

  const handleKeypadPress = (num: string) => {
    if (pinInput.length < 4) {
      const newPin = pinInput + num;
      setPinInput(newPin);
      setError(false);
      
      if (newPin.length === 4) {
        setTimeout(() => {
          if (newPin === appPin) {
            onUnlock();
          } else {
            setError(true);
            setPinInput('');
          }
        }, 200);
      }
    }
  };

  const handleDelete = () => {
    setPinInput(prev => prev.slice(0, -1));
    setError(false);
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[100] bg-white flex flex-col pt-20 px-6"
    >
      <div className="flex flex-col items-center flex-1">
        <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mb-6">
          <Lock className="w-8 h-8 text-brand-primary" />
        </div>
        
        <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-2">App Locked</h2>
        <p className="text-sm font-bold text-slate-500 mb-8">Enter your 4-digit PIN to access</p>

        <div className={cn("flex gap-4 mb-4 transition-transform", error && "animate-shake")}>
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className={cn(
                "w-4 h-4 rounded-full transition-all duration-300",
                i < pinInput.length ? "bg-brand-primary scale-110" : "bg-slate-200",
                error && "bg-red-500"
              )}
            />
          ))}
        </div>
        
        {error && <p className="text-xs font-bold text-red-500 mb-4 tracking-wide uppercase">Incorrect PIN</p>}

        <div className="w-full max-w-sm mx-auto mt-auto mb-10">
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
              <button
                key={num}
                onClick={() => handleKeypadPress(num.toString())}
                className="h-12 rounded-2xl bg-slate-50 active:bg-slate-100 flex items-center justify-center text-xl font-bold text-slate-800 transition-colors"
              >
                {num}
              </button>
            ))}
            <div className="h-12 flex items-center justify-center">
              <button onClick={handleLogout} className="text-xs font-bold text-brand-primary uppercase tracking-wider active:scale-95 transition-transform">Logout</button>
            </div>
            <button
              onClick={() => handleKeypadPress('0')}
              className="h-12 rounded-2xl bg-slate-50 active:bg-slate-100 flex items-center justify-center text-xl font-bold text-slate-800 transition-colors"
            >
              0
            </button>
            <button
              onClick={handleDelete}
              className="h-12 rounded-2xl bg-slate-50 active:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors"
            >
              <span className="sr-only">Delete</span>
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
