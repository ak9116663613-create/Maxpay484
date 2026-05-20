import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, User, Mail, Phone, Camera } from 'lucide-react';
import { useUser } from '../contexts/UserContext';

interface EditProfileModalProps {
  onClose: () => void;
  currentName: string;
  onSave: (name: string, email: string, phone: string) => void;
}

export function EditProfileModal({ onClose, currentName, onSave }: EditProfileModalProps) {
  const { user } = useUser();
  const [name, setName] = useState(currentName);
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');

  const handleSave = () => {
    onSave(name, email, phone);
    onClose();
  };

  return (
    <motion.div
      initial={{ x: '10%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '-10%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="flex flex-col min-h-full w-full bg-brand-bg relative z-50 overflow-y-auto"
    >
      <div className="px-5 pt-8 pb-4 flex items-center justify-between border-b border-slate-200/50 mb-2">
        <div className="flex items-center gap-4">
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full glass-card flex items-center justify-center active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-6 h-6 text-slate-600" />
          </button>
          <h2 className="text-xl font-black text-slate-800">Edit Profile</h2>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-6 flex flex-col gap-6">
        <div className="flex flex-col items-center mb-4">
           <div className="relative">
             <div className="w-24 h-24 rounded-full glass-card flex items-center justify-center p-1.5 shadow-[10px_10px_20px_rgba(170,182,209,0.4),-10px_-10px_20px_#FFFFFF]">
                 <div className="w-full h-full rounded-full bg-gradient-to-tr from-brand-primary to-brand-secondary flex items-center justify-center font-black text-3xl text-white shadow-inner">
                    {name.charAt(0) || 'A'}
                 </div>
             </div>
             <button className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-lg border border-slate-100">
               <Camera className="w-4 h-4 text-brand-primary" />
             </button>
           </div>
        </div>

        <div className="glass-card p-5 flex flex-col gap-4">
          <div>
            <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-2">Full Name</label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2">
                <User className="w-4 h-4 text-slate-400" />
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter full name"
                className="w-full bg-brand-bg rounded-xl py-3 pl-10 pr-4 font-black shadow-[inset_2px_2px_5px_rgba(170,182,209,0.3),inset_-2px_-2px_5px_#FFFFFF] focus:outline-none focus:ring-2 focus:ring-brand-primary/50 text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-2">Email Address</label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2">
                <Mail className="w-4 h-4 text-slate-400" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
                className="w-full bg-brand-bg rounded-xl py-3 pl-10 pr-4 font-black shadow-[inset_2px_2px_5px_rgba(170,182,209,0.3),inset_-2px_-2px_5px_#FFFFFF] focus:outline-none focus:ring-2 focus:ring-brand-primary/50 text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-2">Phone Number</label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2">
                <Phone className="w-4 h-4 text-slate-400" />
              </div>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
                className="w-full bg-brand-bg rounded-xl py-3 pl-10 pr-4 font-black shadow-[inset_2px_2px_5px_rgba(170,182,209,0.3),inset_-2px_-2px_5px_#FFFFFF] focus:outline-none focus:ring-2 focus:ring-brand-primary/50 text-slate-800"
              />
            </div>
          </div>
        </div>

        <button 
          onClick={handleSave}
          className="btn-primary w-full py-4 text-base font-black mt-4"
        >
          Save Changes
        </button>
      </div>
    </motion.div>
  );
}
