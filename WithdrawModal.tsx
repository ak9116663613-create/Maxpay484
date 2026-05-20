import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { useUser } from '../contexts/UserContext';
import { ref, update, get } from 'firebase/database';
import { db } from '../lib/firebase';

export function WithdrawModal({ onClose }: { onClose: () => void }) {
  const { user, balance } = useUser();
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleWithdraw = async () => {
    const wAmount = Number(amount);
    if (!user || !amount || isNaN(wAmount) || wAmount <= 0) return;
    if (wAmount > balance) {
      alert('Insufficient balance.');
      return;
    }
    
    const userRef = ref(db, `users/${user.uid}`);
    const txId = Date.now().toString();
    
    // Deduct balance
    const snapshot = await get(userRef);
    if (snapshot.exists()) {
      const currentBalance = snapshot.val().balance || 0;
      await update(userRef, {
        balance: currentBalance - wAmount,
        [`transactions/${txId}`]: {
          id: txId,
          type: 'withdrawal',
          amount: wAmount,
          status: 'pending',
          date: new Date().toISOString(),
          title: 'Bank Withdrawal'
        }
      });
      setStatus('success');
      setTimeout(() => {
        onClose();
      }, 2000);
    }
  };

  return (
    <div className="absolute inset-0 z-[100] bg-brand-bg flex flex-col">
      <div className="px-5 pt-8 pb-4 flex items-center gap-4 bg-white shadow-sm font-sans relative z-10">
        <button onClick={onClose} className="p-2 glass-card rounded-full shadow-sm active:scale-95 transition">
          <ArrowLeft className="w-5 h-5 text-slate-700" />
        </button>
        <h1 className="text-xl font-black text-slate-800">Withdraw Funds</h1>
      </div>
      <div className="p-6 flex flex-col gap-6 font-sans bg-slate-50 flex-1">
        {status === 'success' ? (
          <div className="flex flex-col items-center justify-center py-20">
            <CheckCircle className="w-20 h-20 text-emerald-500 mb-4" />
            <h2 className="text-xl font-black text-slate-800 text-center">Withdrawal Requested</h2>
            <p className="text-sm font-bold text-slate-500 text-center">Your withdrawal is pending approval.</p>
          </div>
        ) : (
          <>
            <div>
              <p className="text-xs uppercase font-black text-slate-500 mb-2">Available Balance: ₹{balance}</p>
              <label className="block text-xs uppercase font-black text-slate-500 mb-2">Amount (₹)</label>
              <input 
                type="number" 
                className="w-full text-2xl font-black p-4 rounded-xl border border-slate-200 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <button 
              onClick={handleWithdraw}
              className="bg-brand-secondary text-white rounded-xl py-4 flex items-center justify-center text-base font-black uppercase tracking-wider"
            >
              Request Withdrawal
            </button>
          </>
        )}
      </div>
    </div>
  );
}
