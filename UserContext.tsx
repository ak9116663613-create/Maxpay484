import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { auth, db, appletConfig } from '../lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ref, onValue, set, get, update, remove } from 'firebase/database';

export interface Transaction {
  id: string;
  type: 'deposit' | 'withdraw' | 'reward' | 'investment' | 'trade' | 'withdrawal';
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'success';
  date: string;
  title: string;
}

export interface SavedBank {
  name: string;
  number: string;
  ifsc: string;
}

interface UserContextType {
  user: User | null;
  balance: number;
  transactions: Transaction[];
  addBalance: (amount: number, title?: string, type?: Transaction['type']) => Promise<void>;
  claimedBonuses: Record<string, boolean>;
  claimBonus: (bonusId: string, amount: number) => Promise<void>;
  rewardPopupAmount: number | null;
  setRewardPopupAmount: (amount: number | null) => void;
  actionPopup: { message: string, type: 'success' | 'info' } | null;
  setActionPopup: (popup: { message: string, type: 'success' | 'info' } | null) => void;
  savedUpis: string[];
  addSavedUpi: (upi: string) => Promise<void>;
  removeSavedUpi: (upi: string) => Promise<void>;
  savedBanks: SavedBank[];
  addSavedBank: (bank: SavedBank) => Promise<void>;
  removeSavedBank: (accountNumber: string) => Promise<void>;
  autoWithdraw: boolean;
  setAutoWithdrawal: (enabled: boolean) => Promise<void>;
  maxPayId: string | null;
  appPin: string | null;
  setAppPin: (pin: string | null) => Promise<void>;
}

const UserContext = createContext<UserContextType>({
  user: null,
  balance: 0,
  transactions: [],
  addBalance: async () => {},
  claimedBonuses: {},
  claimBonus: async () => {},
  rewardPopupAmount: null,
  setRewardPopupAmount: () => {},
  actionPopup: null,
  setActionPopup: () => {},
  savedUpis: [],
  addSavedUpi: async () => {},
  removeSavedUpi: async () => {},
  savedBanks: [],
  addSavedBank: async () => {},
  removeSavedBank: async () => {},
  autoWithdraw: false,
  setAutoWithdrawal: async () => {},
  maxPayId: null,
  appPin: null,
  setAppPin: async () => {},
});

export const useUser = () => useContext(UserContext);

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [claimedBonuses, setClaimedBonuses] = useState<Record<string, boolean>>({});
  const [rewardPopupAmount, setRewardPopupAmount] = useState<number | null>(null);
  const [actionPopup, setActionPopup] = useState<{ message: string, type: 'success' | 'info' } | null>(null);
  const [savedUpis, setSavedUpis] = useState<string[]>([]);
  const [savedBanks, setSavedBanks] = useState<SavedBank[]>([]);
  const [autoWithdraw, setAutoWithdraw] = useState(false);
  const [maxPayId, setMaxPayId] = useState<string | null>(null);
  const [appPin, setAppPinState] = useState<string | null>(null);
  const [dbError, setDbError] = useState<any>(null);
  
  const balanceRef = useRef(0);
  const prevTransactionsRef = useRef<Record<string, Transaction>>({});
  const isFirstLoad = useRef(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userRef = ref(db, `users/${currentUser.uid}`);
        const unsubsribeDB = onValue(userRef, (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const newBalance = data.balance || 0;
            const newAutoWithdraw = data.autoWithdraw || false;
            const newSavedUpis = data.savedUpis || [];
            const newSavedBanks = data.savedBanks || [];
            const newTransactions = data.transactions || {};

            // Check for status changes
            if (!isFirstLoad.current) {
                Object.keys(newTransactions).forEach(txId => {
                    const oldTx = prevTransactionsRef.current[txId];
                    const newTx = newTransactions[txId];
                    if (oldTx && oldTx.status === 'pending' && (newTx.status === 'approved' || newTx.status === 'completed')) {
                        setActionPopup({
                            message: `${newTx.title} of ₹${newTx.amount} has been ${newTx.status}.`,
                            type: 'success'
                        });
                    }
                });
            }
            prevTransactionsRef.current = newTransactions;

            // Auto Withdrawal Logic
            const canAutoWithdraw = newAutoWithdraw && (newSavedUpis.length > 0 || newSavedBanks.length > 0);
            const balanceIncreased = newBalance > balanceRef.current;
            const toggleEnabled = newAutoWithdraw && !autoWithdraw;
            
            console.log('--- AUTO WITHDRAWAL CHECK ---');
            console.log('Balance:', newBalance, 'Old Balance:', balanceRef.current);
            console.log('AutoEnabled:', newAutoWithdraw, 'OldEnabled:', autoWithdraw);
            console.log('CanProceed:', canAutoWithdraw);
            console.log('BalanceIncreased:', balanceIncreased);
            console.log('ToggleEnabled:', toggleEnabled);

            if (!isFirstLoad.current && (balanceIncreased || toggleEnabled) && canAutoWithdraw) {
               const activeWithdrawals = Object.values(newTransactions).filter((t: any) => t.type === 'withdraw' && t.status === 'pending');
               
               console.log('Active Withdrawals:', activeWithdrawals.length);

               if (activeWithdrawals.length >= 2) {
                 console.log('Max active withdrawals reached, skipping auto-withdrawal.');
               } else {
                 let tempBalance = newBalance;
                 let transactionsToCreate: any = {};
                 let totalWithdrawn = 0;
                 let txIndex = 0;

                 // Only create if we have room for at least 1 more
                 while (tempBalance >= 100 && activeWithdrawals.length + txIndex < 2) {
                   let withdrawAmount = 0;
                   if (tempBalance >= 500) withdrawAmount = 500;
                   else if (tempBalance >= 200) withdrawAmount = 200;
                   else if (tempBalance >= 100) withdrawAmount = 100;

                   if (withdrawAmount > 0) {
                     tempBalance -= withdrawAmount;
                     totalWithdrawn += withdrawAmount;
                     const txId = Date.now().toString() + '_' + txIndex + '_' + Math.random().toString(36).substring(2, 7) + '_auto';
                     transactionsToCreate[`transactions/${txId}`] = {
                       id: txId,
                       type: 'withdraw',
                       amount: withdrawAmount,
                       status: 'pending',
                       date: new Date().toISOString(),
                       title: 'Auto Bank Withdrawal'
                     };
                     txIndex++;
                   } else {
                     break;
                   }
                 }

                 if (totalWithdrawn > 0) {
                   console.log('Creating withdrawals:', totalWithdrawn);
                   update(userRef, {
                     balance: tempBalance,
                     ...transactionsToCreate
                   }).catch(setDbError);
                   // Skip updating local state, let the next DB update trigger it
                   return; 
                 } else {
                   console.log('No withdrawals created based on slabs.');
                 }
               }
            }

            isFirstLoad.current = false;
            balanceRef.current = newBalance;
            setBalance(newBalance);
            setClaimedBonuses(data.claimedBonuses || {});
            setSavedUpis(newSavedUpis);
            setSavedBanks(newSavedBanks);
            setAutoWithdraw(newAutoWithdraw);
            setAppPinState(data.appPin || null);
            console.log('AppPin state updated to:', data.appPin || null);
            
            if (data.maxPayId) {
              setMaxPayId(data.maxPayId);
            } else {
              const newMaxPayId = `MAX${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
              update(userRef, { maxPayId: newMaxPayId, email: currentUser.email, displayName: currentUser.displayName }).catch(setDbError);
              setMaxPayId(newMaxPayId);
            }
            // Always ensure email and display name are current
            update(userRef, { email: currentUser.email, displayName: currentUser.displayName }).catch(setDbError);

            if (newTransactions) {
              setTransactions(Object.values(newTransactions));
            } else {
              setTransactions([]);
            }
          } else {
            const newMaxPayId = `MAX${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
            const pendingReferral = localStorage.getItem('pendingReferral');
            set(userRef, { 
              balance: 0, 
              claimedBonuses: {}, 
              transactions: [], 
              savedUpis: [], 
              savedBanks: [], 
              autoWithdraw: false, 
              appPin: null, 
              maxPayId: newMaxPayId, 
              email: currentUser.email, 
              displayName: currentUser.displayName,
              referredBy: pendingReferral || null
            }).catch(setDbError);
            if (pendingReferral) localStorage.removeItem('pendingReferral');
            setBalance(0);
            setClaimedBonuses({});
            setTransactions([]);
            setSavedUpis([]);
            setSavedBanks([]);
            setAutoWithdraw(false);
            setAppPinState(null);
            setMaxPayId(newMaxPayId);
          }
        }, (error) => {
          console.error("Firebase RTDB Error:", error);
          setDbError(error);
        });
        return () => unsubsribeDB();
      } else {
        setBalance(0);
        setClaimedBonuses({});
        setTransactions([]);
        setSavedUpis([]);
        setSavedBanks([]);
        setAutoWithdraw(false);
        setAppPinState(null);
        setMaxPayId(null);
      }
    });

    return () => unsubscribe();
  }, []);

  const addBalance = async (amount: number, title: string = 'Deposit', type: Transaction['type'] = 'deposit') => {
    if (user) {
      const userRef = ref(db, `users/${user.uid}`);
      const snapshot = await get(userRef);
      if (snapshot.exists()) {
        const data = snapshot.val();
        const currentBalance = data.balance || 0;
        const newTransaction: Transaction = {
          id: Date.now().toString(),
          type,
          amount,
          status: 'completed',
          date: new Date().toISOString(),
          title
        };
        
        await update(userRef, {
          balance: currentBalance + amount,
          [`transactions/${newTransaction.id}`]: newTransaction
        });
      }
    }
  };

  const claimBonus = async (bonusId: string, amount: number) => {
    if (user) {
      const userRef = ref(db, `users/${user.uid}`);
      const snapshot = await get(userRef);
      if (snapshot.exists()) {
        const data = snapshot.val();
        const currentBalance = data.balance || 0;
        const currentBonuses = data.claimedBonuses || {};
        
        if (!currentBonuses[bonusId]) {
          const newTransaction: Transaction = {
            id: Date.now().toString(),
            type: 'reward',
            amount,
            status: 'completed',
            date: new Date().toISOString(),
            title: `Claimed Reward: ${bonusId.replace(/_/g, ' ')}`
          };

          await update(userRef, {
            balance: currentBalance + amount,
            [`claimedBonuses/${bonusId}`]: true,
            ...(amount > 0 && { [`transactions/${newTransaction.id}`]: newTransaction })
          });
        }
      }
    }
  };

  const addSavedUpi = async (upi: string) => {
    if (user) {
      const userRef = ref(db, `users/${user.uid}`);
      const newUpis = [...savedUpis, upi];
      await update(userRef, { savedUpis: newUpis });
    }
  };

  const removeSavedUpi = async (upi: string) => {
    if (user) {
      const userRef = ref(db, `users/${user.uid}`);
      const newUpis = savedUpis.filter(u => u !== upi);
      await update(userRef, { savedUpis: newUpis });
    }
  };

  const addSavedBank = async (bank: SavedBank) => {
    if (user) {
      const userRef = ref(db, `users/${user.uid}`);
      const newBanks = [...savedBanks, bank];
      await update(userRef, { savedBanks: newBanks });
    }
  };

  const removeSavedBank = async (accountNumber: string) => {
    if (user) {
      const userRef = ref(db, `users/${user.uid}`);
      const newBanks = savedBanks.filter(b => b.number !== accountNumber);
      await update(userRef, { savedBanks: newBanks });
    }
  };

  const setAutoWithdrawal = async (enabled: boolean) => {
    if (user) {
      const userRef = ref(db, `users/${user.uid}`);
      await update(userRef, { autoWithdraw: enabled });
    }
  };

  const setAppPin = async (pin: string | null) => {
    if (user) {
      console.log('setAppPin called with:', pin);
      // Explicitly update local state for immediate feedback
      setAppPinState(pin);
      
      if (pin === null) {
        console.log('Setting appPin to null via update at:', `users/${user.uid}`);
        await update(ref(db, `users/${user.uid}`), { appPin: null });
      } else {
        const userRef = ref(db, `users/${user.uid}`);
        console.log('Updating appPin to:', pin);
        await update(userRef, { appPin: pin });
      }
    }
  };

  return (
    <UserContext.Provider value={{ 
      user, balance, transactions, addBalance, claimedBonuses, claimBonus, rewardPopupAmount, setRewardPopupAmount, actionPopup, setActionPopup,
      savedUpis, addSavedUpi, removeSavedUpi,
      savedBanks, addSavedBank, removeSavedBank,
      autoWithdraw, setAutoWithdrawal, maxPayId,
      appPin, setAppPin
    }}>
      {children}
      {dbError && (
        <div className="fixed inset-0 z-[9999] bg-slate-900/95 backdrop-blur-sm flex flex-col justify-center items-center p-6 text-slate-100">
          <div className="w-full max-w-[400px] bg-white rounded-3xl p-6 text-slate-800 shadow-2xl border border-red-100 flex flex-col gap-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center text-red-500 shrink-0">
              <svg className="w-6 h-6 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-800">Firebase Database Error</h3>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Realtime Connection Issue</p>
            </div>
            <div className="p-3 bg-red-50/50 rounded-2xl border border-red-100 text-slate-700 text-xs font-semibold max-h-[100px] overflow-y-auto font-mono">
              {dbError.message || String(dbError)}
            </div>
            <div className="text-xs font-medium text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <p className="font-extrabold text-slate-700 mb-1.5">👉 Quick Setup Checklist:</p>
              <ol className="list-decimal pl-4 space-y-1 font-bold text-[11px]">
                <li>Open the Firebase Console for your project.</li>
                <li>Go to <strong className="text-brand-primary">Realtime Database</strong> (under Build/Database).</li>
                <li>Click <strong>"Create Database"</strong> if you haven't yet. (Choose default location).</li>
                <li>Go to the <strong>"Rules"</strong> tab and paste this secure setup:</li>
              </ol>
              <pre className="bg-slate-900 text-yellow-300 text-[9px] font-mono p-2 rounded-xl mt-2 overflow-x-auto select-all max-h-[80px]">
{`{
  "rules": {
    "users": {
      "$uid": {
        ".read": "auth != null && auth.uid == $uid",
        ".write": "auth != null && auth.uid == $uid"
      }
    }
  }
}`}
              </pre>
            </div>
            <div className="flex flex-col gap-2 mt-2">
              <a
                href={`https://console.firebase.google.com/project/${appletConfig.projectId}/database`}
                target="_blank"
                rel="noreferrer"
                className="w-full bg-gradient-to-r from-red-500 to-rose-600 hover:brightness-105 active:scale-95 text-white font-black py-3 rounded-xl text-center text-xs uppercase tracking-wider shadow-lg shadow-rose-500/20 text-decoration-none"
              >
                Go configure Database Rules
              </a>
              <button
                onClick={() => { setDbError(null); window.location.reload(); }}
                className="w-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-black py-2.5 rounded-xl text-center text-[10px] uppercase tracking-wider"
              >
                Retry Connection
              </button>
            </div>
          </div>
        </div>
      )}
    </UserContext.Provider>
  );
};
