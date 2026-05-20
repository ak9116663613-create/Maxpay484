import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Building2, CreditCard, AlertCircle } from 'lucide-react';
import { useUser } from '../contexts/UserContext';

interface WithdrawalSettingsModalProps {
  onClose: () => void;
}

export function WithdrawalSettingsModal({ onClose }: WithdrawalSettingsModalProps) {
  const { savedUpis, addSavedUpi, removeSavedUpi, savedBanks, addSavedBank, removeSavedBank, autoWithdraw, setAutoWithdrawal } = useUser();
  const [activeTab, setActiveTab] = useState<'upi' | 'bank'>('upi');
  const [upiId, setUpiId] = useState('');

  // Bank form state
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSaveUpi = async () => {
    if (!upiId) {
      showToast('Please enter a valid UPI ID');
      return;
    }
    await addSavedUpi(upiId);
    setUpiId('');
    showToast('UPI Details saved successfully');
  };

  const handleSaveBank = async () => {
    if (!accountName || !accountNumber || !ifscCode) {
      showToast('Please fill all bank details');
      return;
    }
    await addSavedBank({ name: accountName, number: accountNumber, ifsc: ifscCode });
    setAccountName('');
    setAccountNumber('');
    setIfscCode('');
    showToast('Bank details saved successfully');
  };

  return (
    <motion.div
      initial={{ x: '10%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '-10%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="flex flex-col min-h-full w-full bg-brand-bg relative z-50 overflow-y-auto"
    >
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-[100]">
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="bg-brand-primary text-white px-6 py-4 rounded-2xl shadow-[0_10px_40px_rgba(30,58,138,0.4)] flex items-center gap-3 text-base font-black whitespace-nowrap pointer-events-auto"
            >
              <AlertCircle className="w-5 h-5 text-white shrink-0" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="px-5 pt-8 flex flex-col min-h-screen pb-24">
        <div className="flex items-center mb-6">
          <button 
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow-[0_4px_10px_rgba(170,182,209,0.2)] text-slate-600 active:scale-95 transition-transform mr-4 border border-slate-100"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-black text-slate-800 tracking-tight">Withdrawal Settings</h2>
        </div>

        {/* Auto Withdrawal Toggle */}
        <div className="glass-card p-5 mb-6 flex items-center justify-between">
          <div>
            <h3 className="font-black text-slate-800">Auto Withdrawal</h3>
            <p className="text-xs font-bold text-slate-500">Automatically withdraw earnings</p>
          </div>
          <button 
            onClick={async () => {
              await setAutoWithdrawal(!autoWithdraw);
              showToast(`Auto withdrawal ${!autoWithdraw ? 'enabled' : 'disabled'}`);
            }}
            className={`w-12 h-6 rounded-full transition-colors relative ${autoWithdraw ? 'bg-brand-primary' : 'bg-slate-300'}`}
          >
            <div className={`w-5 h-5 rounded-full bg-white absolute top-0.5 left-0 transition-transform ${autoWithdraw ? 'translate-x-[26px]' : 'translate-x-0.5'}`} />
          </button>
        </div>

        {/* Tabs for UPI / Bank */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('upi')}
            className={`flex-1 py-3 rounded-2xl flex items-center justify-center gap-2 font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'upi' ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-500 border border-slate-200'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            UPI ID
          </button>
          <button
            onClick={() => setActiveTab('bank')}
            className={`flex-1 py-3 rounded-2xl flex items-center justify-center gap-2 font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'bank' ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-500 border border-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Bank
          </button>
        </div>

        {/* Forms */}
        <AnimatePresence mode="wait">
        {activeTab === 'upi' && (
          <motion.div 
            key="upi"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-card p-5 flex flex-col gap-4"
          >
            {savedUpis.length > 0 && (
              <div className="mb-4">
                <h4 className="text-xs uppercase font-black tracking-wider text-slate-500 mb-2 border-b border-slate-200 pb-2">Saved UPI IDs</h4>
                <div className="flex flex-col gap-2">
                  {savedUpis.map((id, index) => (
                    <div key={index} className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                      <span className="font-bold text-slate-800 text-sm">{id}</span>
                      <button onClick={() => removeSavedUpi(id)} className="text-red-500 text-xs font-black uppercase tracking-wider">Remove</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-2">Add New UPI ID</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="example@upi"
                className="w-full bg-brand-bg rounded-xl py-3 px-4 font-black shadow-[inset_2px_2px_5px_rgba(170,182,209,0.3),inset_-2px_-2px_5px_#FFFFFF] focus:outline-none focus:ring-2 focus:ring-brand-primary/50 text-slate-800"
              />
            </div>
            <button onClick={handleSaveUpi} className="btn-primary w-full py-4 text-base font-black mt-2">
              Save UPI Details
            </button>
          </motion.div>
        )}

        {activeTab === 'bank' && (
          <motion.div 
            key="bank"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-card p-5 flex flex-col gap-4"
          >
            {savedBanks.length > 0 && (
              <div className="mb-4">
                <h4 className="text-xs uppercase font-black tracking-wider text-slate-500 mb-2 border-b border-slate-200 pb-2">Saved Banks</h4>
                <div className="flex flex-col gap-2">
                  {savedBanks.map((bank, index) => (
                    <div key={index} className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                      <div className="flex justify-between items-center">
                        <span className="font-black text-slate-800 text-sm">{bank.name}</span>
                        <button onClick={() => removeSavedBank(bank.number)} className="text-red-500 text-xs font-black uppercase tracking-wider">Remove</button>
                      </div>
                      <span className="font-bold text-slate-500 text-xs">Acc: {bank.number}</span>
                      <span className="font-bold text-slate-500 text-[10px] uppercase">{bank.ifsc}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-2">Account Holder Name</label>
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="John Doe"
                className="w-full bg-brand-bg rounded-xl py-3 px-4 font-black shadow-[inset_2px_2px_5px_rgba(170,182,209,0.3),inset_-2px_-2px_5px_#FFFFFF] focus:outline-none focus:ring-2 focus:ring-brand-primary/50 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-2">Account Number</label>
              <input
                type="number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="123456789012"
                className="w-full bg-brand-bg rounded-xl py-3 px-4 font-black shadow-[inset_2px_2px_5px_rgba(170,182,209,0.3),inset_-2px_-2px_5px_#FFFFFF] focus:outline-none focus:ring-2 focus:ring-brand-primary/50 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-2">IFSC Code</label>
              <input
                type="text"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value)}
                placeholder="SBIN0001234"
                className="w-full bg-brand-bg rounded-xl py-3 px-4 font-black shadow-[inset_2px_2px_5px_rgba(170,182,209,0.3),inset_-2px_-2px_5px_#FFFFFF] focus:outline-none focus:ring-2 focus:ring-brand-primary/50 text-slate-800 uppercase"
              />
            </div>
            <button onClick={handleSaveBank} className="btn-primary w-full py-4 text-base font-black mt-2">
              Save Bank Details
            </button>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
