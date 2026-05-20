import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, Send, Mic, Sparkles, Paperclip, Camera, X } from 'lucide-react';
import { useUser } from '../contexts/UserContext';
import { ChatMessage } from './ChatMessage';
import ReactMarkdown from 'react-markdown';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { firestore, storage } from '../lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export function SupportChat({ onClose }: { onClose: () => void }) {
  const { user, balance, transactions } = useUser();
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(firestore, 'chats', user.uid, 'messages'), orderBy('timestamp', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs.length > 0 ? msgs : [{ id: '1', role: 'assistant', text: 'Hi! I’m Jasmine 👋 Your smart AI assistant for MAX PAY. How can I help you today?', timestamp: new Date() }]);
    });
    return () => unsubscribe();
  }, [user]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      // Under 1.5MB: skip canvas compression entirely to preserve 100% vector / pixel accuracy
      if (!file.type.startsWith('image/') || file.size < 1500000) {
        const r = new FileReader();
        r.onload = (e) => resolve(e.target?.result as string || '');
        r.readAsDataURL(file);
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxDim = 1200;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            // Fill background with white to avoid black backgrounds for transparent PNGs converted to JPEG
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
          } else {
            resolve(e.target?.result as string || '');
          }
        };
        img.onerror = () => {
          resolve(e.target?.result as string || '');
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const dataURLtoBlob = (dataurl: string): Blob => {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileUpload = async (file: File) => {
    console.log('Uploading file:', file);
    if (!user) {
      console.error('No user found');
      return;
    }
    setUploading(true);
    setIsTyping(true);
    try {
      // 1. Locally compress the image
      const compressedDataUrl = await compressImage(file);
      let downloadURL = compressedDataUrl;

      // 2. Upload to our local Express backend endpoint (bulletproof, no Firebase Storage limits/permissions issues)
      try {
        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dataUrl: compressedDataUrl,
            filename: file.name || 'screenshot.png'
          })
        });
        if (uploadResponse.ok) {
          const uploadResult = await uploadResponse.json();
          if (uploadResult.url) {
            downloadURL = uploadResult.url;
          }
        } else {
          throw new Error(`Server returned HTTP ${uploadResponse.status}`);
        }
      } catch (uploadErr) {
        console.warn('Backend file upload failed, falling back to local base64.', uploadErr);
      }
      
      // Add message with image metadata
      const userMsgText = `Sent screenshot/file: ${file.name || 'screenshot.png'}`;
      await addDoc(collection(firestore, 'chats', user.uid, 'messages'), {
        chatId: user.uid,
        role: 'user',
        text: userMsgText,
        imageUrl: downloadURL,
        timestamp: serverTimestamp(),
      });

      // Prepare history to send to server
      const messageHistory = messages.slice(-6).map(m => ({ 
        role: m.role === 'assistant' ? 'model' : 'user', 
        text: m.text 
      }));

      // Fetch AI response with the image
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: [...messageHistory, { role: 'user', text: `Sent screenshot/file: ${file.name || 'screenshot.png'}. Please analyze this uploaded screenshot/image and reply to user.` }],
          imageUrl: downloadURL,
          userContext: {
            name: user?.displayName,
            uid: user?.uid,
            email: user?.email,
            balance: balance,
            transactions: transactions.slice(0, 5)
          }
        })
      });

      const data = await response.json();
      
      // Add AI response to Firestore
      if (data.text) {
        await addDoc(collection(firestore, 'chats', user.uid, 'messages'), {
          role: 'assistant',
          text: data.text,
          timestamp: serverTimestamp(),
        });
      } else {
        throw new Error("No response text");
      }
    } catch (error) {
      console.error('Upload or analysis failed:', error);
      alert('Upload failed: ' + error);
    } finally {
      setUploading(false);
      setIsTyping(false);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim()) return;
    const userMsg = {
      chatId: user.uid,
      role: 'user',
      text: inputText,
      timestamp: new Date(),
    };
    
    setInputText('');
    setIsTyping(true);

    try {
      // Add user message to Firestore
      await addDoc(collection(firestore, 'chats', user.uid, 'messages'), {
        ...userMsg,
        timestamp: serverTimestamp(),
      });

      // Fetch AI response
      const messageHistory = messages.slice(-6).map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', text: m.text }));
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: [...messageHistory, { role: 'user', text: inputText }],
          userContext: {
            name: user?.displayName,
            uid: user?.uid,
            email: user?.email,
            balance: balance,
            transactions: transactions.slice(0, 5)
          }
        })
      });

      const data = await response.json();
      
      // Add AI response to Firestore
      if (data.text) {
        await addDoc(collection(firestore, 'chats', user.uid, 'messages'), {
          role: 'assistant',
          text: data.text,
          timestamp: serverTimestamp(),
        });
      } else {
        throw new Error("No response text");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsTyping(false);
    }
  };

  const handleMicClick = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Speech recognition isn't supported in this browser.");
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputText(transcript);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    
    recognition.start();
  };

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="absolute inset-0 z-[60] bg-brand-bg flex flex-col overflow-hidden pt-4"
      onClick={e => e.stopPropagation()}
    >
      <div className="px-5 pt-6 pb-4 flex items-center justify-between border-b border-slate-200/50 bg-brand-bg relative z-10">
        <div className="flex items-center gap-4">
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full glass-card flex items-center justify-center active:scale-95 transition-transform"
          >
            <ChevronLeft className="w-6 h-6 text-slate-600" />
          </button>
          <div className="flex items-center gap-3">
             <div className="relative">
                <div className="w-10 h-10 rounded-full border-2 border-white shadow-xl overflow-hidden flex items-center justify-center bg-indigo-50">
                  <img 
                    src="https://api.dicebear.com/7.x/adventurer/svg?seed=Jasmine&backgroundColor=c0aede,6c5dd3&radius=50" 
                    alt="Jasmine Mascot" 
                    className="w-full h-full object-cover scale-110"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full animate-pulse"></span>
             </div>
             <div>
               <h2 className="text-sm font-black text-slate-800">Jasmine</h2>
               <p className="text-[10px] font-bold text-emerald-500">Always Online</p>
             </div>
          </div>
        </div>
      </div>
      
      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="flex-1 overflow-y-auto scrollbar-hide p-5 flex flex-col gap-4 pb-4 relative"
      >
        {isDragging && (
          <div className="absolute inset-2 bg-brand-primary/10 border-4 border-dashed border-brand-primary rounded-[28px] flex items-center justify-center backdrop-blur-sm z-50">
            <div className="text-center bg-white p-6 rounded-3xl shadow-xl border border-slate-100 max-w-xs">
              <span className="text-3xl mb-2 block animate-bounce">📸</span>
              <h4 className="font-black text-slate-800 text-sm">Drop Screenshot Here</h4>
              <p className="text-slate-400 text-[10px] font-bold mt-1 uppercase tracking-wider">Release to upload instantly</p>
            </div>
          </div>
        )}

        {/* Dynamic Support Attachment Center & Helper Banner */}
        <div className="bg-gradient-to-r from-violet-600/10 via-brand-primary/10 to-indigo-600/10 border border-brand-primary/15 rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_4px_20px_rgba(108,93,211,0.06)] mb-2 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-primary/15 flex items-center justify-center text-lg shadow-inner shrink-0">
              📸
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-800">Need to upload a receipt or screenshot?</h4>
              <p className="text-[10px] font-bold text-slate-400 mt-0.5 leading-relaxed">
                Click one of the buttons to upload a photo/file, or simply drag and drop images or paste from clipboard!
              </p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 sm:flex-none px-4 py-2 bg-brand-primary hover:bg-brand-primary/95 active:scale-95 text-white rounded-full font-black text-[10px] tracking-wide uppercase transition-all shadow-[0_4px_10px_rgba(108,93,211,0.25)] flex items-center justify-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" />
              Screenshot
            </button>
            <button 
              onClick={() => cameraInputRef.current?.click()}
              className="flex-1 sm:flex-none px-4 py-2 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 rounded-full font-black text-[10px] tracking-wide uppercase transition-all flex items-center justify-center gap-1.5"
            >
              <Paperclip className="w-3.5 h-3.5" />
              Upload File
            </button>
          </div>
        </div>
        {messages.map(msg => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <ChatMessage msg={msg} isUser={msg.role === 'user'} />
              <span className="text-[9px] font-bold text-slate-400 mt-1 mx-1">{msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : msg.time}</span>
           </div>
        ))}
        {isTyping && (
           <div className={`flex flex-col items-start`}>
             <div className={`p-4 rounded-[20px] max-w-[80%] glass-card text-slate-700 rounded-bl-sm font-bold text-[13px] leading-relaxed flex items-center justify-center gap-1 min-w-[60px]`}>
                 <motion.div
                   animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                   transition={{ duration: 1, repeat: Infinity, delay: 0 }}
                   className="w-1.5 h-1.5 bg-brand-primary rounded-full"
                 />
                 <motion.div
                   animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                   transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                   className="w-1.5 h-1.5 bg-brand-primary rounded-full"
                 />
                 <motion.div
                   animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                   transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                   className="w-1.5 h-1.5 bg-brand-primary rounded-full"
                 />
             </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 pb-8 bg-brand-bg relative z-10">
         <div className="flex items-center gap-3">
           <input 
             type="file" 
             accept="image/*"
             ref={fileInputRef} 
             className="hidden" 
             onChange={(e) => {
               if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
               e.target.value = '';
             }} 
           />
           <input 
             type="file" 
             accept="image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
             ref={cameraInputRef} 
             className="hidden" 
             onChange={(e) => {
               if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
               e.target.value = '';
             }} 
           />
           <button 
             type="button"
             onClick={() => cameraInputRef.current?.click()} 
             className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-brand-primary active:scale-95 hover:bg-slate-100/80 transition-all shrink-0"
             title="Upload file or document"
           >
             <Paperclip className="w-5 h-5" />
           </button>
           <button 
             type="button"
             onClick={() => fileInputRef.current?.click()} 
             className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-brand-primary active:scale-95 hover:bg-slate-100/80 transition-all shrink-0"
             title="Upload image or screenshot"
           >
             <Camera className="w-5 h-5" />
           </button>
           <div className="relative flex-1">
             <textarea 
               rows={1}
               value={inputText}
               onChange={e => setInputText(e.target.value)}
               placeholder="Type a message... (You can also drag/paste screenshots here)"
                onPaste={(e) => {
                  const items = e.clipboardData?.items;
                  if (items) {
                    for (let i = 0; i < items.length; i++) {
                      if (items[i].type.indexOf("image") !== -1) {
                        const file = items[i].getAsFile();
                        if (file) {
                          e.preventDefault();
                          handleFileUpload(file);
                        }
                      }
                    }
                  }
                }}
               className="w-full bg-white rounded-full py-3 pl-5 pr-12 text-[13px] font-bold text-slate-700 shadow-[inset_2px_2px_4px_rgba(170,182,209,0.2),inset_-1px_-1px_3px_#FFFFFF] focus:outline-none focus:ring-2 focus:ring-brand-primary/30 transition-all border-none"
               onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
               }}
             />
             <button 
               onClick={handleMicClick}
               className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${isListening ? 'bg-red-100 text-red-500 animate-pulse' : 'bg-transparent text-slate-400 hover:text-brand-primary'}`}
             >
               <Mic className="w-4 h-4" />
             </button>
           </div>
           <button 
             onClick={handleSend}
             disabled={isTyping || uploading}
             className="w-12 h-12 rounded-full bg-brand-primary flex items-center justify-center text-white shadow-[4px_4px_10px_rgba(108,93,211,0.4)] active:scale-95 transition-transform shrink-0 disabled:opacity-50"
           >
             {uploading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Send className="w-5 h-5 ml-1" />}
           </button>
         </div>
      </div>
    </motion.div>
  );
}
