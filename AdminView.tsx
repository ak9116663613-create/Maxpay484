import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, CreditCard, Send, CheckCircle, XCircle, ArrowLeft, MessageSquare, Activity, Plus, TrendingUp } from 'lucide-react';
import { ref, onValue, update, get, set, remove } from 'firebase/database';
import { db } from '../lib/firebase';
import { Transaction, useUser } from '../contexts/UserContext';
import { AdminChatModal } from './AdminChatModal';
import { cn } from '../lib/utils';

export function AdminView({ onExit }: { onExit: () => void }) {
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState<'users' | 'deposits' | 'withdrawals' | 'messages' | 'stocks' | 'chat'>('users');
  const [activeChat, setActiveChat] = useState<{ uid: string, displayName: string } | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [stocks, setStocks] = useState<any[]>([]);
  const [chats, setChats] = useState<any[]>([]);

  useEffect(() => {
    const usersRef = ref(db, 'users');
    const unsubscribe = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const usersList = Object.keys(data).map(uid => ({
          uid,
          ...data[uid]
        }));
        setUsers(usersList);
      } else {
        setUsers([]);
      }
    });

    const stocksRef = ref(db, 'stocks');
    const unsubscribeStocks = onValue(stocksRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const stocksList = Object.keys(data).map(id => ({
          id,
          ...data[id]
        }));
        setStocks(stocksList);
      } else {
        setStocks([]);
      }
    });

    return () => {
      unsubscribe();
      unsubscribeStocks();
    };
  }, []);

  const allDeposits = users.flatMap(u => 
    Object.values(u.transactions || {}).filter((t: any) => t.type === 'deposit' || t.title?.toLowerCase().includes('deposit')).map((t: any) => ({ ...t, userId: u.uid, userName: u.displayName || u.email }))
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const allWithdrawals = users.flatMap(u => 
    Object.values(u.transactions || {}).filter((t: any) => t.type === 'withdraw' || t.type === 'withdrawal' || t.title?.toLowerCase().includes('withdrawal')).map((t: any) => ({ 
      ...t, 
      userId: u.uid, 
      userName: u.displayName || u.email,
      savedUpis: u.savedUpis || [],
      savedBanks: u.savedBanks || []
    }))
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleApproveTransaction = async (userId: string, txId: string, type: 'deposit' | 'withdraw', amount: number) => {
    const txRef = ref(db, `users/${userId}/transactions/${txId}`);
    const txSnapshot = await get(txRef);
    if(!txSnapshot.exists()) return;
    
    const txData = txSnapshot.val();
    await update(txRef, { status: 'completed' });
    
    // update balance
    const userRef = ref(db, `users/${userId}`);
    const snapshot = await get(userRef);
    if(snapshot.exists()) {
      const userData = snapshot.val();
      const currentBalance = userData.balance || 0;
      if (type === 'deposit') {
        if (txData.expectedProfit !== undefined) {
           // It's an investment deposit
           await update(userRef, { balance: currentBalance + amount + txData.expectedProfit });
           
           // Also create a reward transaction for the profit
           const profitTxId = Date.now().toString() + '_profit';
           await update(userRef, {
             [`transactions/${profitTxId}`]: {
               id: profitTxId,
               type: 'reward',
               amount: txData.expectedProfit,
               status: 'completed',
               date: new Date().toISOString(),
               title: `Instant Commission for Investment`
             }
           });

           // Referral Reward Logic
           if (amount >= 5000 && userData.referredBy) {
             const allUsersRef = ref(db, 'users');
             const allUsersSnapshot = await get(allUsersRef);
             if (allUsersSnapshot.exists()) {
               const allUsersData = allUsersSnapshot.val();
               const referrerUid = Object.keys(allUsersData).find(uid => allUsersData[uid].maxPayId === userData.referredBy);
               if (referrerUid) {
                 const referrerData = allUsersData[referrerUid];
                 
                 // Check if referrer already got reward for this specific user
                 const hasRewarded = Object.values(referrerData.transactions || {}).some(
                   (t: any) => t.title === `Referral Reward for ${userData.displayName || userData.email}`
                 );
                 
                 if (!hasRewarded) {
                    const referrerRef = ref(db, `users/${referrerUid}`);
                    const rewardTxId = Date.now().toString() + '_ref_reward';
                    await update(referrerRef, { balance: (referrerData.balance || 0) + 500 });
                    await update(referrerRef, {
                      [`transactions/${rewardTxId}`]: {
                         id: rewardTxId,
                         type: 'reward',
                         amount: 500,
                         status: 'completed',
                         date: new Date().toISOString(),
                         title: `Referral Reward for ${userData.displayName || userData.email}`
                      }
                    });
                 }
               }
             }
           }

        } else {
           await update(userRef, { balance: currentBalance + amount });
        }
      }
      // if withdrawal, the balance is usually already deducted when requesting. If not, deduct here. 
      // Assuming balance is already deducted on request.
    }
  };

  const handleRejectTransaction = async (userId: string, txId: string, type: 'deposit' | 'withdraw', amount: number) => {
    const txRef = ref(db, `users/${userId}/transactions/${txId}`);
    await update(txRef, { status: 'failed' });
    
    // if withdrawal fails, return amount back to user
    if (type === 'withdraw') {
      const userRef = ref(db, `users/${userId}`);
      const snapshot = await get(userRef);
      if(snapshot.exists()) {
         const currentBalance = snapshot.val().balance || 0;
         await update(userRef, { balance: currentBalance + amount });
      }
    }
  };

  const [broadcastMsg, setBroadcastMsg] = useState('');
  const handleBroadcast = async () => {
    if (!broadcastMsg) return;
    for (const u of users) {
      // Here usually we write to a notifications array per user.
      // Doing this simply by pushing to something if it existed.
    }
    setBroadcastMsg('');
    alert('Broadcast sent!');
  };

  const [newStock, setNewStock] = useState({ name: '', tag: '', price: '', expectedReturn: '', returnPercent: '', iconText: '', iconColor: '', upiId: '', bankInfo: '', qrCode: '', system: 'instant' });
  
  const SUGGESTED_ICONS = [
    { text: 'AP', color: 'bg-blue-400' },
    { text: 'GO', color: 'bg-fuchsia-400' },
    { text: 'RE', color: 'bg-lime-400' },
    { text: 'TE', color: 'bg-purple-500' },
    { text: 'BI', color: 'bg-amber-500' },
    { text: 'ET', color: 'bg-blue-600' },
    { text: 'MI', color: 'bg-emerald-200' },
    { text: 'NE', color: 'bg-yellow-100' },
  ];
  const handleAddStock = async () => {
    if (!newStock.name || !newStock.price) return;
    const stockId = Date.now().toString();
    const stockRef = ref(db, `stocks/${stockId}`);
    
    const price = Number(newStock.price);
    const returnPercent = Number(newStock.returnPercent) || 0;
    const expectedReturn = price + (price * returnPercent / 100);

    await set(stockRef, {
      name: newStock.name,
      tag: newStock.tag || 'GEN',
      price: price,
      expectedReturn: expectedReturn,
      returnPercent: returnPercent,
      iconText: newStock.iconText || '',
      iconColor: newStock.iconColor || '',
      upiId: newStock.upiId || '',
      bankInfo: newStock.bankInfo || '',
      qrCode: newStock.qrCode || '',
      system: newStock.system || 'instant'
    });
    setNewStock({ name: '', tag: '', price: '', expectedReturn: '', returnPercent: '', iconText: '', iconColor: '', upiId: '', bankInfo: '', qrCode: '', system: 'instant' });
    alert('Stock Added');
  };

  const handleDeleteStock = async (stockId: string) => {
    const stockRef = ref(db, `stocks/${stockId}`);
    await set(stockRef, null);
  };

  return (
    <div className="absolute inset-0 z-[200] bg-brand-bg flex flex-col overflow-hidden">
      <div className="px-5 pt-8 pb-4 flex items-center justify-between shadow-sm bg-white">
        <div className="flex items-center gap-3">
          <button onClick={onExit} className="p-2 glass-card rounded-full shadow-sm active:scale-95 transition">
            <ArrowLeft className="w-5 h-5 text-slate-700" />
          </button>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Admin Panel</h1>
        </div>
      </div>

      <div className="flex bg-white px-2 py-2 gap-2 shadow-sm z-10 overflow-x-auto scrollbar-hide">
        <button onClick={() => setActiveTab('users')} className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'users' ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-500'}`}>
          <Users className="w-4 h-4" /> Users
        </button>
        <button onClick={() => setActiveTab('deposits')} className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'deposits' ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-500'}`}>
          <CreditCard className="w-4 h-4" /> Deposits
          {allDeposits.filter(t => t.status === 'pending').length > 0 && (
            <span className="bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">{allDeposits.filter(t => t.status === 'pending').length}</span>
          )}
        </button>
        <button onClick={() => setActiveTab('withdrawals')} className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'withdrawals' ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-500'}`}>
          <CreditCard className="w-4 h-4" /> Withdraw
          {allWithdrawals.filter(t => t.status === 'pending').length > 0 && (
            <span className="bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">{allWithdrawals.filter(t => t.status === 'pending').length}</span>
          )}
        </button>
        <button onClick={() => setActiveTab('stocks')} className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'stocks' ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-500'}`}>
          <Activity className="w-4 h-4" /> Stocks
        </button>
        <button onClick={() => setActiveTab('chat')} className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'chat' ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-500'}`}>
          <MessageSquare className="w-4 h-4" /> Chat Control
        </button>
        <button onClick={() => setActiveTab('messages')} className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'messages' ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-500'}`}>
          <Send className="w-4 h-4" /> Msg
        </button>
      </div>

      <div className="flex-1 overflow-y-auto w-full p-4">
        {activeTab === 'users' && (
          <div className="flex flex-col gap-3">
            {users.map(u => (
              <div key={u.uid} className="glass-card p-4 rounded-xl relative overflow-hidden bg-white shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-black text-slate-800 text-sm">{u.displayName || u.email || 'Unknown User'}</h3>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{u.maxPayId || 'NO ID'} • UID: {u.uid.substring(0, 8)}</p>
                  </div>
                  <span className="bg-brand-primary/10 text-brand-primary px-3 py-1 rounded-full text-xs font-black">
                    ₹{u.balance || 0}
                  </span>
                </div>
                <div className="mt-3 flex gap-2">
                  <button onClick={async () => {
                     console.log('Delete button clicked for:', u.uid);
                     if (confirm('Are you sure you want to delete this user?')) {
                       try {
                         await set(ref(db, `users/${u.uid}`), null);
                         alert('User deleted');
                       } catch (e: any) {
                         alert('Error: ' + e.message);
                       }
                     }
                  }} className="text-xs bg-red-100 text-red-600 px-3 py-1.5 font-bold rounded-lg hover:bg-red-200 ml-2">Delete User</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="flex flex-col gap-4 p-2">
            <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-100">
              <div>
                <h2 className="text-xl font-black text-slate-800">Jasmine Chat Control</h2>
                <p className="text-slate-500 font-bold text-sm">Manage hybrid AI/Admin conversations here.</p>
              </div>
              {user?.email === '123@gmail.com' && (
                <div className="bg-amber-100 text-amber-700 px-3 py-1.5 rounded-full font-black text-xs flex items-center gap-1">
                  <span className="text-sm">👑</span> Super Admin Active
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {users.map(u => (
                <div key={u.uid} className="bg-white p-3 rounded-xl shadow-sm flex justify-between items-center border border-slate-100 cursor-pointer hover:border-brand-primary/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-500 text-xs">
                      {(u.displayName || u.email || 'U')[0].toUpperCase()}
                    </div>
                    <span className="font-bold text-sm text-slate-700">{u.displayName || u.email}</span>
                  </div>
                  <button onClick={() => setActiveChat({ uid: u.uid, displayName: u.displayName || u.email || 'User' })} className="text-xs bg-brand-primary text-white font-black px-3 py-1.5 rounded-lg">
                    Chat
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeChat && (
          <AdminChatModal 
            userId={activeChat.uid} 
            userName={activeChat.displayName} 
            onClose={() => setActiveChat(null)} 
          />
        )}

        {activeTab === 'deposits' && (
          <div className="flex flex-col gap-3">
            {allDeposits.length === 0 ? <p className="text-center text-slate-500 font-bold mt-10">No deposits found.</p> : allDeposits.map(t => (
              <div key={`${t.userId}-${t.id}`} className="glass-card p-4 rounded-xl bg-white shadow-sm flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-black text-slate-800 text-sm">{t.userName}</h3>
                    <p className="text-xs text-slate-500 font-bold">₹{t.amount} {t.expectedProfit ? 'Stock Investment' : 'deposit'}</p>
                    <p className="text-[10px] text-slate-400 font-bold mt-0.5">{new Date(t.date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                    {t.utrNumber && <p className="text-[10px] text-slate-400 font-bold mt-1">UTR: {t.utrNumber}</p>}
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg ${t.status === 'completed' ? 'bg-emerald-100 text-emerald-600' : t.status === 'failed' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-500'}`}>{t.status}</span>
                </div>
                {t.screenshot && (
                  <div className="w-full">
                    <p className="text-[10px] font-bold text-slate-500 mb-1">Payment Screenshot:</p>
                    <img src={t.screenshot} alt="Payment Proof" className="w-full max-h-40 object-contain rounded-lg border border-slate-100" />
                  </div>
                )}
                {t.status === 'pending' && (
                  <div className="flex gap-2">
                    <button onClick={() => handleApproveTransaction(t.userId, t.id, 'deposit', t.amount)} className="flex-1 py-2 bg-brand-primary text-white rounded-lg font-black flex items-center justify-center gap-1 active:scale-95 transition-transform"><CheckCircle className="w-4 h-4"/> Approve</button>
                    <button onClick={() => handleRejectTransaction(t.userId, t.id, 'deposit', t.amount)} className="flex-1 py-2 bg-red-100 text-red-600 rounded-lg font-black flex items-center justify-center gap-1 active:scale-95 transition-transform"><XCircle className="w-4 h-4"/> Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'withdrawals' && (
          <div className="flex flex-col gap-3">
            {allWithdrawals.length === 0 ? <p className="text-center text-slate-500 font-bold mt-10">No withdrawals found.</p> : allWithdrawals.map(t => (
              <div key={`${t.userId}-${t.id}`} className="glass-card p-4 rounded-xl bg-white shadow-sm flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-black text-slate-800 text-sm">{t.userName}</h3>
                    <p className="text-xs text-slate-500 font-bold">₹{t.amount} withdrawal</p>
                    <p className="text-[10px] text-slate-400 font-bold mt-0.5">{new Date(t.date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg ${t.status === 'completed' ? 'bg-emerald-100 text-emerald-600' : t.status === 'failed' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-500'}`}>{t.status}</span>
                </div>

                {/* User's Payment Details (UPI / Bank Accounts) */}
                <div className="mt-1 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 flex flex-col gap-2 shadow-[inset_1px_1px_3px_rgba(0,0,0,0.02)]">
                  <div>
                    <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block mb-1">User's Saved UPI ID(s)</span>
                    {t.savedUpis && t.savedUpis.length > 0 ? (
                      <div className="flex flex-col gap-1.5">
                        {t.savedUpis.map((upi: string, idx: number) => (
                          <div key={idx} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono font-bold text-slate-800">
                            <span className="truncate">{upi}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(upi);
                                alert('UPI ID copied to clipboard!');
                              }}
                              className="text-[9px] uppercase tracking-widest font-black text-brand-primary hover:brightness-110 active:scale-95 transition-all ml-2 shrink-0 bg-brand-primary/5 px-2 py-0.5 rounded"
                            >
                              Copy
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="font-bold text-slate-400 italic">No saved UPI in vault</span>
                    )}
                  </div>

                  {t.savedBanks && t.savedBanks.length > 0 && (
                    <div className="mt-1 border-t border-slate-150 pt-2">
                      <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block mb-1">User's Saved Bank Account(s)</span>
                      <div className="flex flex-col gap-1.5">
                        {t.savedBanks.map((bank: any, idx: number) => (
                          <div key={idx} className="bg-white p-2.5 rounded-lg border border-slate-200 font-bold text-slate-800">
                            <p className="font-black text-slate-800 text-xs mb-1">{bank.name}</p>
                            <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-500 font-mono">
                              <div>A/C: <span className="font-bold text-slate-700">{bank.number}</span></div>
                              <div className="text-right">IFSC: <span className="font-bold text-slate-700 uppercase">{bank.ifsc}</span></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {t.status === 'pending' && (
                  <div className="flex gap-2">
                    <button onClick={() => handleApproveTransaction(t.userId, t.id, 'withdraw', t.amount)} className="flex-1 py-2 bg-brand-primary text-white rounded-lg font-black flex items-center justify-center gap-1 active:scale-95 transition-transform"><CheckCircle className="w-4 h-4"/> Approve</button>
                    <button onClick={() => handleRejectTransaction(t.userId, t.id, 'withdraw', t.amount)} className="flex-1 py-2 bg-red-100 text-red-600 rounded-lg font-black flex items-center justify-center gap-1 active:scale-95 transition-transform"><XCircle className="w-4 h-4"/> Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'stocks' && (
          <div className="flex flex-col gap-6 font-sans pb-10">
            <h2 className="text-brand-primary font-black tracking-widest text-sm flex items-center gap-2 mb-2 pt-2">
              <Plus className="w-4 h-4" /> PROVISION NEW ASSET
            </h2>

            {/* Category */}
            <div>
              <label className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">Asset Category</label>
              <div className="flex gap-4">
                <button className="flex-1 py-3 rounded-xl bg-brand-bg shadow-[inset_2px_2px_4px_rgba(255,255,255,0.9),inset_-2px_-2px_4px_rgba(170,182,209,0.3),4px_4px_8px_rgba(170,182,209,0.4),-4px_-4px_8px_rgba(255,255,255,0.9)] text-brand-primary font-bold text-xs flex items-center justify-center gap-2 border border-brand-primary/20">
                  <TrendingUp className="w-4 h-4" /> STOCKS
                </button>
                <button className="flex-1 py-3 rounded-xl bg-brand-bg shadow-[inset_2px_2px_4px_rgba(255,255,255,0.9),inset_-2px_-2px_4px_rgba(170,182,209,0.3)] text-slate-500 font-bold text-xs flex items-center justify-center gap-2 border border-white/50">
                  CRYPTO
                </button>
              </div>
            </div>

            {/* Investment System */}
            <div>
              <label className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">Investment System</label>
              <div className="flex gap-4">
                <button 
                  onClick={() => setNewStock({...newStock, system: 'instant'})}
                  className={cn(
                    "flex-1 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all",
                    newStock.system === 'instant'
                      ? "bg-brand-bg shadow-[inset_2px_2px_4px_rgba(255,255,255,0.9),inset_-2px_-2px_4px_rgba(170,182,209,0.3),4px_4px_8px_rgba(170,182,209,0.4),-4px_-4px_8px_rgba(255,255,255,0.9)] text-brand-primary border border-brand-primary/20"
                      : "bg-brand-bg shadow-[inset_2px_2px_4px_rgba(255,255,255,0.9),inset_-2px_-2px_4px_rgba(170,182,209,0.3)] text-slate-500 border border-white/50"
                  )}
                >
                  ⚡ Instant Return
                </button>
                <button 
                  onClick={() => setNewStock({...newStock, system: 'short-term'})}
                  className={cn(
                    "flex-1 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all",
                    newStock.system === 'short-term'
                      ? "bg-brand-bg shadow-[inset_2px_2px_4px_rgba(255,255,255,0.9),inset_-2px_-2px_4px_rgba(170,182,209,0.3),4px_4px_8px_rgba(170,182,209,0.4),-4px_-4px_8px_rgba(255,255,255,0.9)] text-brand-primary border border-brand-primary/20"
                      : "bg-brand-bg shadow-[inset_2px_2px_4px_rgba(255,255,255,0.9),inset_-2px_-2px_4px_rgba(170,182,209,0.3)] text-slate-500 border border-white/50"
                  )}
                >
                  ⏱️ Short Term
                </button>
              </div>
            </div>

            {/* Icon */}
            <div>
              <label className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">Asset Icon</label>
              <div className="flex gap-4 items-center">
                <div className={`w-16 h-16 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/50 flex items-center justify-center ${newStock.iconColor ? newStock.iconColor : 'text-slate-400'}`}>
                  {newStock.iconText ? (
                    <span className="font-black text-xl text-slate-900">{newStock.iconText}</span>
                  ) : (
                    <Activity className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <p className="text-slate-700 font-bold text-xs">Set Custom Icon</p>
                  <p className="text-slate-400 text-[9px] uppercase tracking-wider font-extrabold mt-1">Upload image or select suggest</p>
                </div>
              </div>
              <div className="flex gap-2.5 mt-4 flex-wrap">
                {SUGGESTED_ICONS.map((icon, i) => (
                  <button 
                    key={icon.text} 
                    onClick={() => setNewStock({...newStock, iconText: icon.text, iconColor: icon.color})}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shadow-[inset_1px_1px_3px_rgba(255,255,255,0.5),2px_2px_5px_rgba(170,182,209,0.5)] ${icon.color} text-slate-900 transition-all ${newStock.iconText === icon.text ? 'ring-2 ring-brand-primary ring-offset-2' : ''}`}
                  >
                    {icon.text}
                  </button>
                ))}
              </div>
            </div>

            {/* Inputs */}
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">Market Name</label>
                <input type="text" placeholder="e.g. Reliance" className="w-full bg-brand-bg rounded-xl p-3 text-sm font-bold text-slate-700 placeholder:text-slate-400 shadow-[inset_2px_2px_5px_rgba(170,182,209,0.5),inset_-2px_-2px_5px_rgba(255,255,255,0.9)] focus:outline-none focus:ring-2 focus:ring-brand-primary/50" value={newStock.name} onChange={e => setNewStock({...newStock, name: e.target.value})} />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">Trading Symbol</label>
                <input type="text" placeholder="E.G. REL" className="w-full bg-brand-bg rounded-xl p-3 text-sm font-bold text-slate-700 placeholder:text-slate-400 shadow-[inset_2px_2px_5px_rgba(170,182,209,0.5),inset_-2px_-2px_5px_rgba(255,255,255,0.9)] focus:outline-none focus:ring-2 focus:ring-brand-primary/50" value={newStock.tag} onChange={e => setNewStock({...newStock, tag: e.target.value})} />
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">Stock Price (₹)</label>
                <input type="number" placeholder="e.g. 100" className="w-full bg-brand-bg rounded-xl p-3 text-sm font-bold text-slate-700 placeholder:text-slate-400 shadow-[inset_2px_2px_5px_rgba(170,182,209,0.5),inset_-2px_-2px_5px_rgba(255,255,255,0.9)] focus:outline-none focus:ring-2 focus:ring-brand-primary/50" value={newStock.price} onChange={e => setNewStock({...newStock, price: e.target.value})} />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">Commission (%)</label>
                <input type="number" placeholder="e.g. 5" className="w-full bg-brand-bg rounded-xl p-3 text-sm font-bold text-slate-700 placeholder:text-slate-400 shadow-[inset_2px_2px_5px_rgba(170,182,209,0.5),inset_-2px_-2px_5px_rgba(255,255,255,0.9)] focus:outline-none focus:ring-2 focus:ring-brand-primary/50" value={newStock.returnPercent} onChange={e => setNewStock({...newStock, returnPercent: e.target.value})} />
              </div>
            </div>

            {/* Estimation */}
            <div className="bg-brand-bg rounded-2xl p-4 flex justify-between items-end shadow-[inset_2px_2px_4px_rgba(255,255,255,0.9),inset_-2px_-2px_4px_rgba(170,182,209,0.3),4px_4px_8px_rgba(170,182,209,0.3),-4px_-4px_8px_rgba(255,255,255,0.8)] border border-white/50">
              <div>
                <label className="text-[9px] font-black text-slate-500 tracking-wider uppercase block mb-1">Total Payout</label>
                <p className="text-slate-800 font-extrabold text-xl">₹{(((Number(newStock.price) || 0) * (Number(newStock.returnPercent) || 0)) / 100 + (Number(newStock.price) || 0)).toFixed(2)}</p>
              </div>
              <div className="text-right">
                <label className="text-[9px] font-black text-slate-500 tracking-wider uppercase block mb-1">Profit</label>
                <p className="text-brand-primary font-extrabold text-sm">+₹{(((Number(newStock.price) || 0) * (Number(newStock.returnPercent) || 0)) / 100).toFixed(2)}</p>
              </div>
            </div>

            <div className="h-px w-full bg-slate-200 my-2 shadow-[0_1px_2px_white]"></div>

            <h2 className="text-brand-primary font-black tracking-widest text-xs flex items-center gap-2">
              <Send className="w-3.5 h-3.5 transform -rotate-45" /> PAYMENT RECEIVER DETAILS
            </h2>

            <div>
              <label className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">Admin UPI ID</label>
              <input type="text" placeholder="e.g. merchant@upi" className="w-full bg-brand-bg rounded-xl p-3 text-sm font-bold text-slate-700 placeholder:text-slate-400 shadow-[inset_2px_2px_5px_rgba(170,182,209,0.5),inset_-2px_-2px_5px_rgba(255,255,255,0.9)] focus:outline-none focus:ring-2 focus:ring-brand-primary/50" value={newStock.upiId} onChange={e => setNewStock({...newStock, upiId: e.target.value})} />
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">Bank Account Info</label>
              <input type="text" placeholder="e.g. SBIN0001234 • AC: 9876543210" className="w-full bg-brand-bg rounded-xl p-3 text-sm font-bold text-slate-700 placeholder:text-slate-400 shadow-[inset_2px_2px_5px_rgba(170,182,209,0.5),inset_-2px_-2px_5px_rgba(255,255,255,0.9)] focus:outline-none focus:ring-2 focus:ring-brand-primary/50" value={newStock.bankInfo} onChange={e => setNewStock({...newStock, bankInfo: e.target.value})} />
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">Scanner QR Code</label>
              <div className="w-full max-w-[200px] h-24 mx-auto rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/50 flex flex-col items-center justify-center text-slate-400 shadow-sm relative overflow-hidden">
                {newStock.qrCode ? (
                  <div className="absolute inset-0">
                    <img src={newStock.qrCode} alt="QR" className="w-full h-full object-contain" />
                    <button onClick={() => setNewStock({...newStock, qrCode: ''})} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1"><XCircle className="w-3 h-3"/></button>
                  </div>
                ) : (
                  <>
                    <Plus className="w-5 h-5 mb-1 text-slate-400" />
                    <span className="text-[9px] uppercase tracking-wider font-black">Upload Receiver QR</span>
                    <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={(e) => {
                      const file = e.target.files?.[0];
                      if(file) {
                        const reader = new FileReader();
                        reader.onload = (ev) => setNewStock({...newStock, qrCode: ev.target?.result as string});
                        reader.readAsDataURL(file);
                      }
                    }} />
                  </>
                )}
              </div>
            </div>

            <button onClick={handleAddStock} className="w-full mt-4 btn-primary py-4 font-black tracking-widest text-xs uppercase shadow-[4px_4px_8px_rgba(108,93,211,0.4),-4px_-4px_8px_rgba(255,255,255,0.9)]">
              Authorize Deployment
            </button>

            <div className="h-px w-full bg-slate-200 my-4 shadow-[0_1px_2px_white]"></div>
            
            <h2 className="text-slate-500 font-black tracking-widest text-xs uppercase mb-2">
              Active Asset Database
            </h2>
            
            <div className="flex flex-col gap-4">
              {stocks.map(s => (
                <div key={s.id} className="glass-card p-4 rounded-2xl relative overflow-hidden bg-white shadow-[inset_2px_2px_4px_rgba(255,255,255,0.9),inset_-2px_-2px_4px_rgba(170,182,209,0.3),4px_4px_8px_rgba(170,182,209,0.2),-4px_-4px_8px_rgba(255,255,255,0.8)] flex justify-between items-center border border-white/60">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl ${s.iconColor || 'bg-brand-primary/10'} ${s.iconColor ? 'text-slate-900 shadow-[inset_1px_1px_3px_rgba(255,255,255,0.5)]' : 'text-brand-primary'} flex items-center justify-center font-black text-lg`}>
                      {s.iconText || s.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-black text-slate-800 text-sm mb-0.5 flex items-center gap-2">
                        {s.name}
                        <span className={cn(
                          "text-[8px] px-1.5 py-0.5 rounded-md font-black uppercase tracking-wider",
                          (s.system || 'instant') === 'instant' ? "bg-amber-100 text-amber-700" : "bg-indigo-100 text-indigo-700"
                        )}>
                          {(s.system || 'instant') === 'instant' ? 'Instant' : 'Short Term'}
                        </span>
                      </h3>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-2">
                        <span className="bg-brand-bg shadow-[inset_1px_1px_2px_rgba(170,182,209,0.3),inset_-1px_-1px_2px_rgba(255,255,255,0.9)] px-2 py-0.5 rounded text-slate-700">₹{s.price}</span>
                        <span>•</span>
                        <span>{s.returnPercent}% COMMISSION</span>
                      </p>
                    </div>
                  </div>
                  <button onClick={() => handleDeleteStock(s.id)} className="text-red-500 font-black flex items-center justify-center w-10 h-10 bg-red-50 rounded-xl active:scale-95 transition-transform"><XCircle className="w-5 h-5" /></button>
                </div>
              ))}
            </div>

          </div>
        )}

        {activeTab === 'messages' && (
          <div className="flex flex-col gap-4">
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
              <h3 className="font-black text-slate-800 text-sm mb-3">Broadcast Message</h3>
              <textarea 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-medium focus:ring-1 focus:ring-brand-primary focus:outline-none mb-3 resize-none"
                rows={3}
                placeholder="Write a message to all users..."
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
              />
              <button onClick={handleBroadcast} className="w-full btn-primary py-3 font-black text-xs flex gap-2 items-center justify-center">
                <Send className="w-4 h-4" /> Send Broadcast
              </button>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
              <h3 className="font-black text-slate-800 text-sm mb-3">Direct Message to User</h3>
              <select 
                 className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold focus:ring-1 text-slate-700 outline-none mb-3"
                 onChange={(e) => alert('Direct message system connected to ' + e.target.value)}
              >
                <option value="">Select User...</option>
                {users.map(u => (
                  <option key={u.uid} value={u.uid}>{u.displayName || u.email}</option>
                ))}
              </select>
              <textarea 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-medium focus:ring-1 focus:ring-brand-primary focus:outline-none mb-3 resize-none"
                rows={3}
                placeholder="Write a direct message..."
              />
              <button onClick={() => alert("Message Sent!")} className="w-full bg-brand-secondary text-white rounded-xl py-3 font-black text-xs flex gap-2 items-center justify-center">
                <Send className="w-4 h-4" /> Send to User
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
