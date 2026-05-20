import { Copy, Share2, Award, Users, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useUser } from '../contexts/UserContext';
import { db } from '../lib/firebase';
import { ref as dbRef, onValue } from 'firebase/database';

export function TeamView() {
  const [activeTab, setActiveTab] = useState<'levels' | 'team'>('team');
  const { maxPayId } = useUser();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);

  useEffect(() => {
    if (!maxPayId) return;
    const usersRef = dbRef(db, 'users');
    const unsubscribe = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const users = snapshot.val();
        const members: any[] = [];
        Object.keys(users).forEach(uid => {
          const u = users[uid];
          // Simple level 1 referral matching
          if (u.referredBy === maxPayId) {
            members.push({
              uid,
              name: u.displayName || 'User',
              phone: u.email || '',
              level: 'Level 1',
              date: 'Recently joined' // could parse from joinedDate if we tracked it
            });
          }
        });
        setTeamMembers(members);
      }
    });

    return () => unsubscribe();
  }, [maxPayId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCopy = () => {
    if (maxPayId) {
      navigator.clipboard.writeText(maxPayId);
      showToast('Referral Code Copied!');
    }
  };

  return (
    <div className="flex flex-col min-h-full relative">
      <div className="absolute top-10 left-0 right-0 pointer-events-none flex items-center justify-center z-[100]">
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.8 }}
              className="bg-brand-primary text-white px-6 py-4 rounded-2xl shadow-[0_10px_40px_rgba(30,58,138,0.4)] flex items-center gap-3 text-base font-black whitespace-nowrap pointer-events-auto"
            >
              <AlertCircle className="w-5 h-5 text-white shrink-0" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="px-5 pt-8 pb-4">
        <h1 className="text-2xl font-black tracking-tight text-slate-800 mb-6">Team & Rewards</h1>
        
        {/* Referral Card */}
        <div className="glass-card p-6 text-center relative overflow-hidden mb-6">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/10 rounded-full blur-[40px] pointer-events-none" />
          <h2 className="text-slate-500 text-[10px] uppercase font-black mb-3 tracking-widest relative z-10">Referral Code</h2>
          <div className="text-4xl font-black tracking-widest text-brand-primary mb-6 relative z-10">{maxPayId || '...'}</div>
          <div className="flex gap-4 relative z-10">
            <button onClick={handleCopy} className="flex-1 bg-brand-bg py-3.5 rounded-[16px] flex items-center justify-center gap-2 text-xs font-black shadow-[inset_2px_2px_4px_rgba(170,182,209,0.3),inset_-1px_-1px_3px_#FFFFFF] text-slate-600 active:scale-95 transition">
              <Copy className="w-4 h-4" /> Copy
            </button>
            <button className="flex-1 btn-primary py-3.5 flex items-center justify-center gap-2 text-xs">
              <Share2 className="w-4 h-4" /> Invite
            </button>
          </div>
        </div>

        {/* How to Refer */}
        <div className="glass-card p-5 mb-8 border border-brand-primary/20 bg-brand-primary/5">
          <h3 className="font-black text-sm text-slate-800 mb-4 flex items-center gap-2">
            <Award className="w-4 h-4 text-brand-primary" />
            How to Earn ₹500
          </h3>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-brand-primary text-white flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">1</div>
              <p className="text-xs font-bold text-slate-600">Share your <span className="text-brand-primary">Referral Code</span> with a friend.</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-brand-primary text-white flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">2</div>
              <p className="text-xs font-bold text-slate-600">Friend signs up using your code.</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-brand-primary text-white flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">3</div>
              <p className="text-xs font-bold text-slate-600">Friend invests <span className="text-slate-800 font-black">₹5,000</span> or more.</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-brand-secondary text-white flex items-center justify-center font-black text-[10px] shrink-0 mt-0.5">4</div>
              <p className="text-xs font-bold text-slate-600">You instantly receive <span className="text-brand-secondary font-black">₹500</span> bonus!</p>
            </div>
          </div>
        </div>

        {/* Commission Dashboard */}
        <div className="grid grid-cols-2 gap-5 mb-8">
          <div className="glass-card p-5">
            <p className="text-slate-400 text-[9px] uppercase font-black tracking-widest mb-1.5">Total Team</p>
            <p className="text-2xl font-black text-slate-800">{teamMembers.length} <span className="text-[10px] text-slate-500 font-bold ml-1">users</span></p>
          </div>
          <div className="glass-card p-5 border-b-[6px] border-b-brand-secondary">
            <p className="text-slate-400 text-[9px] uppercase font-black tracking-widest mb-1.5">Total Income</p>
            <p className="text-2xl font-black text-brand-secondary">₹{teamMembers.length * 50}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('team')}
            className={`flex-1 py-3 rounded-2xl flex items-center justify-center gap-2 font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'team' ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-500 border border-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            My Team
          </button>
          <button
            onClick={() => setActiveTab('levels')}
            className={`flex-1 py-3 rounded-2xl flex items-center justify-center gap-2 font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'levels' ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-500 border border-slate-200'
            }`}
          >
            <Award className="w-4 h-4" />
            Levels
          </button>
        </div>

        <AnimatePresence mode="wait">
        {activeTab === 'team' && (
          <motion.div
            key="team"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col gap-3"
          >
            {teamMembers.length === 0 ? (
              <div className="text-center py-10 text-slate-500 font-bold text-sm">
                No team members yet.
              </div>
            ) : (
              teamMembers.map((member, i) => (
                <div key={i} className="glass-card p-4 flex items-center justify-between">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-white font-black text-sm shadow-md">
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-black text-sm text-slate-800 mb-0.5">{member.name}</h4>
                        <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                          {member.phone.substring(0, 15)}{member.phone.length > 15 ? '...' : ''}
                        </p>
                      </div>
                   </div>
                   <div className="text-right">
                      <span className="bg-brand-primary/10 text-brand-primary border border-brand-primary/20 text-[9px] font-black uppercase px-2 py-0.5 rounded">
                        {member.level}
                      </span>
                      <p className="text-[9px] text-slate-400 font-bold mt-1.5">{member.date}</p>
                   </div>
                </div>
              ))
            )}
          </motion.div>
        )}

        {activeTab === 'levels' && (
          <motion.div
            key="levels"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col gap-4"
          >
            {[
              { level: 1, percent: '10%', active: teamMembers.length, income: `₹${teamMembers.length * 50}` },
              { level: 2, percent: '5%', active: 0, income: '₹0' },
              { level: 3, percent: '2%', active: 0, income: '₹0' },
            ].map((tier, i) => (
              <div key={i} className="glass-card p-4 flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-brand-bg shadow-[inset_2px_2px_4px_rgba(170,182,209,0.4),inset_-2px_-2px_4px_#FFFFFF] flex items-center justify-center shrink-0 border border-white/50">
                  <Award className={`w-6 h-6 ${i === 0 ? 'text-amber-500' : i === 1 ? 'text-slate-400' : 'text-amber-700'}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-black text-base text-slate-800">Level {tier.level}</h4>
                    <span className="bg-brand-primary/10 text-brand-primary text-[10px] font-black px-2.5 py-1 rounded-md">{tier.percent}</span>
                  </div>
                  <p className="text-slate-500 text-[11px] font-bold">{tier.active} Active Users</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-lg text-slate-700">{tier.income}</p>
                  <p className="text-brand-accent text-[9px] font-black uppercase tracking-widest mt-0.5">Earned</p>
                </div>
              </div>
            ))}
          </motion.div>
        )}
        </AnimatePresence>
      </div>
      <div className="h-20"></div>
    </div>
  );
}
