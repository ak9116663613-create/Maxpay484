import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Send, Sparkles, Trash2, Edit, Check } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { firestore } from '../lib/firebase';
import ReactMarkdown from 'react-markdown';

export function AdminChatModal({ userId, userName, onClose }: { userId: string, userName: string, onClose: () => void }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Long-press and message interaction state
  const longPressTimer = useRef<any>(null);
  const [activeMenuMsg, setActiveMenuMsg] = useState<any | null>(null);
  const [editingMsg, setEditingMsg] = useState<any | null>(null);
  const [editText, setEditText] = useState('');

  useEffect(() => {
    const q = query(collection(firestore, 'chats', userId, 'messages'), orderBy('timestamp', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs.length > 0 ? msgs : [{ id: '1', role: 'assistant', text: 'Started conversation with ' + userName, timestamp: new Date() }]);
    });
    return () => unsubscribe();
  }, [userId, userName]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim()) return;
    
    const textToSend = inputText;
    setInputText('');

    await addDoc(collection(firestore, 'chats', userId, 'messages'), {
      role: 'assistant', // Admin writes as assistant/support
      text: textToSend,
      timestamp: serverTimestamp(),
    });
  };

  const deleteMessage = async (messageId: string) => {
    if (messageId === '1') return;
    await deleteDoc(doc(firestore, 'chats', userId, 'messages', messageId));
  };

  const editMessage = async (messageId: string, newText: string) => {
    if (messageId === '1') return;
    await updateDoc(doc(firestore, 'chats', userId, 'messages', messageId), {
      text: newText
    });
  };

  const handleStartLongPress = (msg: any) => {
    if (msg.id === '1') return; // Do not manipulate conversation starter placeholder
    longPressTimer.current = setTimeout(() => {
      setActiveMenuMsg(msg);
    }, 600);
  };

  const handleEndLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[250] bg-brand-bg flex flex-col pt-4"
    >
      <div className="px-5 pt-6 pb-4 flex items-center justify-between border-b border-slate-200/50 bg-brand-bg">
        <div className="flex items-center gap-4">
          <button onClick={onClose} className="w-10 h-10 rounded-full glass-card flex items-center justify-center active:scale-95 transition-transform">
            <ChevronLeft className="w-6 h-6 text-slate-600" />
          </button>
          <h2 className="text-sm font-black text-slate-800">Chatting with {userName}</h2>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
        {messages.map(msg => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'assistant' ? 'items-end' : 'items-start'}`}>
             <div 
               onMouseDown={() => handleStartLongPress(msg)}
               onMouseUp={handleEndLongPress}
               onMouseLeave={handleEndLongPress}
               onTouchStart={() => handleStartLongPress(msg)}
               onTouchEnd={handleEndLongPress}
               onTouchMove={handleEndLongPress}
               className={`p-3.5 rounded-[22px] max-w-[80%] cursor-pointer select-none transition-all active:scale-[0.98] ${
                 msg.role === 'assistant' 
                   ? 'bg-gradient-to-tr from-brand-primary to-indigo-500 text-white rounded-br-sm shadow-md hover:brightness-105' 
                   : 'glass-card text-slate-700 rounded-bl-sm shadow-sm hover:bg-slate-50/50'
               } font-semibold text-[13px] leading-relaxed`}
             >
               {msg.imageUrl && (
                  <div className="mb-2">
                    <img src={msg.imageUrl} alt="Uploaded attachment" className="rounded-lg max-w-full max-h-60 object-contain" referrerPolicy="no-referrer" />
                  </div>
                )}
                {msg.role === 'assistant' ? msg.text : <ReactMarkdown>{msg.text}</ReactMarkdown>}
             </div>
             <span className="text-[9px] font-bold text-slate-400 mt-1 mx-1">
               {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Just now'}
             </span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white border-t border-slate-200">
         <div className="flex items-center gap-3">
           <input 
             type="text" 
             value={inputText}
             onChange={e => setInputText(e.target.value)}
             placeholder="Reply to user..."
             className="flex-1 bg-slate-50 rounded-full py-3 px-5 text-[13px] font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
             onKeyDown={e => e.key === 'Enter' && handleSend()}
           />
           <button onClick={handleSend} className="w-12 h-12 rounded-full bg-brand-primary flex items-center justify-center text-white">
             <Send className="w-5 h-5 ml-1" />
           </button>
         </div>
      </div>

      {/* Message action context menu (Long press trigger) */}
      <AnimatePresence>
        {activeMenuMsg && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[300] flex items-end justify-center p-4"
            onClick={() => setActiveMenuMsg(null)}
          >
            <motion.div 
              initial={{ y: 150 }}
              animate={{ y: 0 }}
              exit={{ y: 150 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="bg-white rounded-[28px] w-full max-w-sm overflow-hidden shadow-2xl p-6 animate-slide-up"
              onClick={e => e.stopPropagation()}
            >
              <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto mb-5" />
              <h3 className="text-sm font-black text-slate-800 text-center mb-1">Message Options</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-center mb-6">Manage this message</p>
              
              <div className="bg-slate-50 rounded-2xl p-3 mb-5 max-h-24 overflow-y-auto border border-slate-100">
                <p className="text-[11px] font-medium text-slate-500 leading-relaxed italic">
                  "{activeMenuMsg.text}"
                </p>
              </div>

              <div className="space-y-3">
                <button 
                  onClick={() => {
                    setEditingMsg(activeMenuMsg);
                    setEditText(activeMenuMsg.text);
                    setActiveMenuMsg(null);
                  }}
                  className="w-full bg-slate-100 hover:bg-slate-200/80 text-slate-800 font-bold text-xs py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2.5 transition-all active:scale-95"
                >
                  <Edit className="w-4 h-4 text-brand-primary" />
                  Edit Message
                </button>
                
                <button 
                  onClick={async () => {
                    await deleteMessage(activeMenuMsg.id);
                    setActiveMenuMsg(null);
                  }}
                  className="w-full bg-red-50 hover:bg-red-100/80 text-red-600 font-bold text-xs py-3.5 px-6 rounded-2xl flex items-center justify-center gap-2.5 transition-all active:scale-95"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Message
                </button>

                <button 
                  onClick={() => setActiveMenuMsg(null)}
                  className="w-full bg-slate-50 text-slate-400 font-bold text-xs py-3 rounded-2xl flex items-center justify-center transition-all hover:text-slate-500 active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit message dialog */}
      <AnimatePresence>
        {editingMsg && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[300] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[32px] w-full max-w-sm overflow-hidden shadow-2xl p-6"
            >
              <h3 className="text-sm font-black text-slate-800 mb-1">Edit Message</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-4">Modify message text</p>
              
              <textarea 
                value={editText}
                onChange={e => setEditText(e.target.value)}
                className="w-full min-h-[100px] bg-slate-50 text-[13px] font-bold text-slate-700 p-4 border border-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand-primary/30 mb-5 resize-none leading-relaxed"
                placeholder="Type new message..."
              />

              <div className="flex gap-3">
                <button 
                  onClick={() => setEditingMsg(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-bold text-xs py-3.5 rounded-2xl transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button 
                  onClick={async () => {
                    if (editText.trim() && editText !== editingMsg.text) {
                      await editMessage(editingMsg.id, editText);
                    }
                    setEditingMsg(null);
                  }}
                  className="flex-1 bg-gradient-to-tr from-brand-primary to-indigo-500 text-white font-bold text-xs py-3.5 rounded-2xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Save Changes
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
