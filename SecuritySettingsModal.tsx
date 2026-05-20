import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Shield, Lock, Unlock, CheckCircle } from 'lucide-react';
import { useUser } from '../contexts/UserContext';
import { cn } from '../lib/utils';

export function SecuritySettingsModal({ onClose }: { onClose: () => void }) {
  const { appPin, setAppPin } = useUser();
  const [step, setStep] = useState<'main' | 'set_pin' | 'confirm_pin'>('main');
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');

  const handleKeypadPress = (num: string) => {
    if (step === 'set_pin') {
      if (pinInput.length < 4) {
        setPinInput(prev => prev + num);
        if (pinInput.length + 1 === 4) {
          setTimeout(() => setStep('confirm_pin'), 200);
        }
      }
    } else if (step === 'confirm_pin') {
      if (confirmPinInput.length < 4) {
        setConfirmPinInput(prev => prev + num);
      }
    }
  };

  const handleDelete = () => {
    if (step === 'set_pin') {
      setPinInput(prev => prev.slice(0, -1));
    } else if (step === 'confirm_pin') {
      setConfirmPinInput(prev => prev.slice(0, -1));
    }
  };

  const handleConfirmSetPin = async () => {
    if (confirmPinInput === pinInput) {
      await setAppPin(pinInput);
      setStep('main');
      setPinInput('');
      setConfirmPinInput('');
    } else {
      alert("PINs do not match. Try again.");
      setConfirmPinInput('');
      setStep('set_pin');
      setPinInput('');
    }
  };

  const handleRemovePin = async () => {
    if (confirm("Are you sure you want to remove your PIN?")) {
      console.log('Removing PIN...');
      await setAppPin(null);
    }
  };

  const renderKeypad = () => (
    <div className="grid grid-cols-3 gap-3 mt-4 px-2">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
        <button
          key={num}
          onClick={() => handleKeypadPress(num.toString())}
          className="h-12 rounded-2xl bg-slate-50 active:bg-slate-100 flex items-center justify-center text-xl font-bold text-slate-800 transition-colors"
        >
          {num}
        </button>
      ))}
      <div className="h-12"></div>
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
  );

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed inset-0 z-[100] bg-white"
    >
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center">
            <Shield className="w-5 h-5 text-brand-primary" />
          </div>
          <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">
            Security
          </h2>
          <button
            onClick={step === 'main' ? onClose : () => setStep('main')}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-100 active:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {step === 'main' && (
            <div className="space-y-6">
              <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0">
                  {appPin ? <Lock className="w-6 h-6 text-brand-primary" /> : <Unlock className="w-6 h-6 text-slate-400" />}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-slate-800">App Lock</h3>
                  <p className="text-sm font-bold text-slate-500">
                    {appPin ? 'Your app is protected by a PIN' : 'Secure your app with a 4-digit PIN'}
                  </p>
                </div>
              </div>

              {appPin ? (
                <button
                  onClick={handleRemovePin}
                  className="w-full py-4 bg-red-50 text-red-600 rounded-2xl font-black uppercase tracking-widest active:scale-95 transition-transform"
                >
                  Remove PIN
                </button>
              ) : (
                <button
                  onClick={() => {
                    setPinInput('');
                    setConfirmPinInput('');
                    setStep('set_pin');
                  }}
                  className="w-full py-4 bg-brand-primary text-white rounded-2xl font-black uppercase tracking-widest shadow-[0_8px_20px_rgba(108,93,211,0.4)] active:scale-95 transition-transform"
                >
                  Set 4-Digit PIN
                </button>
              )}
            </div>
          )}

          {step === 'set_pin' && (
            <div className="flex flex-col items-center pb-20">
              <h3 className="text-xl font-black text-slate-800 mb-2">Create PIN</h3>
              <p className="text-sm font-bold text-slate-500 mb-4">Enter your new 4-digit PIN</p>
              
              <div className="flex gap-4 mb-4">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      "w-4 h-4 rounded-full transition-all duration-300",
                      i < pinInput.length ? "bg-brand-primary scale-110" : "bg-slate-200"
                    )}
                  />
                ))}
              </div>
              
              <div className="w-full max-w-sm mx-auto">
                {renderKeypad()}
              </div>
            </div>
          )}

          {step === 'confirm_pin' && (
            <div className="flex flex-col items-center pb-20">
              <h3 className="text-xl font-black text-slate-800 mb-2">Confirm PIN</h3>
              <p className="text-sm font-bold text-slate-500 mb-4">Re-enter your 4-digit PIN</p>
              
              <div className="flex gap-4 mb-4">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      "w-4 h-4 rounded-full transition-all duration-300",
                      i < confirmPinInput.length ? "bg-brand-primary scale-110" : "bg-slate-200"
                    )}
                  />
                ))}
              </div>
              
              <div className="w-full max-w-sm mx-auto">
                {renderKeypad()}
              </div>
              
              {confirmPinInput.length === 4 && (
                <button
                  onClick={handleConfirmSetPin}
                  className="w-full mt-4 py-3 bg-brand-primary text-white rounded-2xl font-black uppercase tracking-widest shadow-[0_8px_20px_rgba(108,93,211,0.4)] active:scale-95 transition-transform flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" /> Confirm & Set
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
