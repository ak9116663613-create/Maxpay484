import { Activity, TrendingUp, CheckCircle, Plus, XCircle, Copy, Check, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { cn } from '../lib/utils';
import { useUser } from '../contexts/UserContext';
import { ref, update, get, onValue } from 'firebase/database';
import { db } from '../lib/firebase';
import confetti from 'canvas-confetti';

export function InvestView() {
  const [selectedStock, setSelectedStock] = useState<string | null>(null);
  const [activeSystem, setActiveSystem] = useState<'instant' | 'short-term'>('instant');
  const [isQrFullScreen, setIsQrFullScreen] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const { user, balance } = useUser();
  const [stocks, setStocks] = useState<any[]>([]);
  const [successData, setSuccessData] = useState<{ amount: number, profit: number, finalBalance: number, txId: string, name: string } | null>(null);

  useEffect(() => {
    const stocksRef = ref(db, 'stocks');
    const unsubscribe = onValue(stocksRef, (snapshot) => {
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

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Notify window system that QR modal fullscreen state has changed
    const event = new CustomEvent('qr-fullscreen-change', { detail: { active: isQrFullScreen } });
    window.dispatchEvent(event);
  }, [isQrFullScreen]);

  const triggerConfetti = () => {
    const duration = 2 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#6c5dd3', '#10b981', '#3b82f6']
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#6c5dd3', '#10b981', '#3b82f6']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  };

  const [utrNumber, setUtrNumber] = useState('');
  const [screenshot, setScreenshot] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleBuy = async () => {
    if (!selectedStock || !user) return;
    const stock = stocks.find(s => s.id === selectedStock);
    if (!stock) return;
    if (!utrNumber || !screenshot) {
      alert("Please enter UTR number and upload a screenshot.");
      return;
    }
    
    setIsProcessing(true);
    const txId = Date.now().toString();
    const userRef = ref(db, `users/${user.uid}`);
    
    const investment = stock.price;
    const commissionPercent = stock.returnPercent || 0;
    const profit = (investment * commissionPercent) / 100;
    
    await update(userRef, {
      [`transactions/${txId}_invest`]: {
        id: `${txId}_invest`,
        type: 'deposit',
        amount: investment,
        status: 'pending',
        date: new Date().toISOString(),
        title: `Investment Deposit: ${stock.name}`,
        utrNumber: utrNumber,
        screenshot: screenshot,
        stockId: stock.id,
        expectedProfit: profit
      }
    });

    setIsProcessing(false);
    setSelectedStock(null);
    setUtrNumber('');
    setScreenshot('');
    
    alert("Payment submitted! Processing...");
  };

  return (
    <div className="flex flex-col min-h-full">
      {/* Header */}
      <div className="px-5 pt-8 pb-4 z-20 sticky top-0 bg-brand-bg/80 backdrop-blur-md">
        <h1 className="text-2xl font-black tracking-tight text-slate-800">Investments</h1>
        <p className="text-slate-500 text-sm font-bold">Choose smart investment system</p>

        {/* Systems segment tabs */}
        <div className="mt-4 p-1 bg-slate-100 rounded-2xl flex shadow-[inset_1.5px_1.5px_3px_rgba(170,182,209,0.35),inset_-1.5px_-1.5px_3px_white]">
          <button 
            type="button"
            onClick={() => setActiveSystem('instant')}
            className={cn(
              "flex-1 py-3 text-xs font-black rounded-xl flex items-center justify-center gap-1.5 transition-all duration-300",
              activeSystem === 'instant' 
                ? "bg-white text-brand-primary shadow-[1.5px_1.5px_4px_rgba(170,182,209,0.25)] scale-[1.01]" 
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            ⚡ Instant System
          </button>
          <button 
            type="button"
            onClick={() => setActiveSystem('short-term')}
            className={cn(
              "flex-1 py-3 text-xs font-black rounded-xl flex items-center justify-center gap-1.5 transition-all duration-300",
              activeSystem === 'short-term' 
                ? "bg-white text-brand-primary shadow-[1.5px_1.5px_4px_rgba(170,182,209,0.25)] scale-[1.01]" 
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            ⏱️ Short Term
          </button>
        </div>
      </div>

      {/* Stock List */}
      <div className="px-5 flex flex-col gap-5">
        {stocks.filter(s => (s.system || 'instant') === activeSystem).length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl p-6 border border-slate-100 shadow-[2px_2px_5px_rgba(170,182,209,0.05)] mt-4">
            <span className="text-2xl mb-2 block">📭</span>
            <h4 className="font-black text-slate-800 text-sm">No Active Plans</h4>
            <p className="text-slate-400 text-[10px] font-bold mt-1 uppercase tracking-wider">Please check back later or contact support</p>
          </div>
        ) : stocks.filter(s => (s.system || 'instant') === activeSystem).map((stock, i) => {
          return (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              key={stock.id}
              className="bg-brand-bg rounded-3xl p-4 relative overflow-hidden flex flex-col gap-3 cursor-pointer shadow-[6px_6px_12px_rgba(170,182,209,0.4),-6px_-6px_12px_rgba(255,255,255,0.9),inset_3px_3px_6px_rgba(255,255,255,0.8),inset_-3px_-3px_6px_rgba(170,182,209,0.3)] transition-all active:scale-95"
              onClick={() => setSelectedStock(stock.id)}
            >
              {/* Left accent bar */}
              <div className="absolute left-0 top-5 bottom-5 w-1.5 bg-brand-primary rounded-r-lg shadow-[inset_1px_1px_2px_rgba(255,255,255,0.5)]" />
              
              {/* Top Section */}
              <div className="flex justify-between items-start pl-2">
                <div className="flex gap-3 items-center">
                   {/* Icon */}
                   {stock.iconColor ? (
                     <div className={`w-12 h-12 rounded-[14px] ${stock.iconColor} shadow-[3px_3px_6px_rgba(170,182,209,0.4),-3px_-3px_6px_rgba(255,255,255,0.9),inset_1px_1px_2px_rgba(255,255,255,0.2)] flex items-center justify-center shrink-0`}>
                       <span className="font-black text-lg text-slate-900">{stock.iconText}</span>
                     </div>
                   ) : (
                     <div className="w-12 h-12 rounded-[14px] bg-brand-bg shadow-[3px_3px_6px_rgba(170,182,209,0.4),-3px_-3px_6px_rgba(255,255,255,0.9),inset_1px_1px_2px_rgba(255,255,255,0.8),inset_-1px_-1px_2px_rgba(170,182,209,0.3)] flex items-center justify-center shrink-0">
                       <Activity className="w-6 h-6 text-brand-primary" />
                     </div>
                   )}
                   <div className="flex flex-col gap-1">
                     <h3 className="text-lg font-black text-slate-800 leading-none">{stock.name}</h3>
                     <div className="bg-brand-bg shadow-[inset_1.5px_1.5px_3px_rgba(170,182,209,0.4),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.9)] px-2 py-0.5 rounded-full w-fit">
                       <span className="text-[9px] font-black text-brand-primary uppercase tracking-widest">{stock.tag}</span>
                     </div>
                   </div>
                </div>
                
                <div className="flex flex-col items-end gap-1">
                   <span className="font-black text-lg text-slate-800 leading-none">₹{stock.price.toLocaleString()}</span>
                   <span className="text-xs font-bold text-emerald-500 leading-none pb-0.5">₹{(stock.expectedReturn || (stock.price + (stock.price * (stock.returnPercent || 0) / 100))).toLocaleString()}</span>
                   <button className="bg-brand-primary text-white font-black text-[10px] uppercase px-4 py-2 mt-1 rounded-xl shadow-[3px_3px_6px_rgba(108,93,211,0.4),-3px_-3px_6px_rgba(255,255,255,0.9),inset_1.5px_1.5px_3px_rgba(255,255,255,0.2),inset_-1.5px_-1.5px_3px_rgba(0,0,0,0.2)] min-w-[60px]">
                     BUY
                   </button>
                </div>
              </div>

              <div className="h-[2px] bg-white/60 shadow-[inset_0_1px_2px_rgba(170,182,209,0.2)] w-full mt-1.5 rounded-full" />

              {/* Bottom Section */}
              <div className="flex justify-between items-center pl-2 pr-1">
                <div className="flex gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-bold uppercase text-slate-500 tracking-wider">PRICE:</span>
                    <span className="text-xs font-black text-slate-700">₹{stock.price}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-bold uppercase text-emerald-500 tracking-wider">RETURN:</span>
                    <span className="text-xs font-black text-emerald-500">+{stock.returnPercent}%</span>
                  </div>
                </div>
                <div className="bg-brand-bg shadow-[inset_1.5px_1.5px_4px_rgba(170,182,209,0.4),inset_-1.5px_-1.5px_4px_rgba(255,255,255,0.9)] px-3 py-1.5 rounded-lg">
                   <span className="text-[9px] font-black text-slate-500 tracking-widest uppercase">
                     {(stock.system || 'instant') === 'instant' ? '⚡ Instant' : '⏱️ Short Term'}
                   </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
      
      
      {/* Popup Modal */}
      <AnimatePresence>
        {selectedStock && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-5"
            onClick={() => setSelectedStock(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="bg-brand-bg w-full max-w-[340px] rounded-[32px] p-6 shadow-2xl flex flex-col items-center relative"
              onClick={e => e.stopPropagation()}
            >
              <button 
                onClick={() => setSelectedStock(null)}
                className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
              >
                <XCircle className="w-5 h-5" />
              </button>
              
              <h2 className="text-xl font-black text-slate-800 mb-2 text-center mt-2">Complete Payment</h2>
              <p className="text-slate-500 text-[10px] font-bold text-center mb-6 uppercase tracking-widest">
                Pay to provision {stocks.find(s => s.id === selectedStock)?.name}
              </p>
              
              <div className="mb-4 w-full space-y-3 max-h-[40vh] overflow-y-auto px-1 pb-1">
                 <div className="bg-brand-card rounded-2xl py-3 px-4 shadow-[inset_2px_2px_4px_rgba(170,182,209,0.4),inset_-2px_-2px_4px_#FFFFFF] flex flex-col items-center justify-center">
                    <span className="text-[10px] font-black text-brand-primary uppercase tracking-wider mb-1">Amount to Pay</span>
                    <span className="text-2xl font-black text-slate-800 tracking-tight">
                      ₹{stocks.find(s => s.id === selectedStock)?.price.toLocaleString()}
                    </span>
                 </div>

                 {/* Payment Details */}
                 <div className="space-y-2">
                   {stocks.find(s => s.id === selectedStock)?.upiId && (
                     <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-sm flex flex-col">
                       <span className="text-[9px] uppercase font-black tracking-wider text-slate-400 mb-0.5">UPI ID</span>
                       <span className="text-sm font-bold text-slate-700">{stocks.find(s => s.id === selectedStock)?.upiId}</span>
                     </div>
                   )}
                   {stocks.find(s => s.id === selectedStock)?.bankInfo && (
                     <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-sm flex flex-col">
                       <span className="text-[9px] uppercase font-black tracking-wider text-slate-400 mb-0.5">Bank Account</span>
                       <span className="text-sm font-bold text-slate-700">{stocks.find(s => s.id === selectedStock)?.bankInfo}</span>
                     </div>
                   )}
                   {stocks.find(s => s.id === selectedStock)?.qrCode && (
                     <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center">
                       <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 mb-3">Scan to Pay</span>
                       <button
                         type="button"
                         onClick={() => setIsQrFullScreen(true)}
                         className="relative p-2.5 bg-slate-50 rounded-xl border border-slate-200/60 hover:border-brand-primary/40 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all group duration-300 transform active:scale-[98%]"
                         title="Click to view full screen"
                       >
                         {/* Scanning Corner Ornaments */}
                         <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-brand-primary rounded-tl-lg transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                         <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-brand-primary rounded-tr-lg transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                         <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-brand-primary rounded-bl-lg transition-transform group-hover:-translate-x-0.5 group-hover:translate-y-0.5" />
                         <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-brand-primary rounded-br-lg transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                         
                         <img 
                           src={stocks.find(s => s.id === selectedStock)?.qrCode} 
                           alt="Scanner QR" 
                           className="w-52 h-52 object-contain rounded-lg shadow-inner bg-white duration-300" 
                           referrerPolicy="no-referrer"
                         />
                         
                         {/* Hover Zoom Prompt inside QR Container */}
                         <div className="absolute inset-2 bg-brand-primary/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 duration-300 backdrop-blur-[1px]">
                           <div className="bg-white/95 text-brand-primary p-2 rounded-full shadow-lg border border-brand-primary/10">
                             <Maximize2 className="w-5 h-5 animate-pulse" />
                           </div>
                           <span className="text-[10px] font-black text-brand-primary uppercase tracking-wider bg-white/90 px-2 py-0.5 rounded shadow-sm">
                             Click to Zoom
                           </span>
                         </div>
                       </button>
                       <p className="text-[9px] text-slate-400 font-bold mt-2 text-center flex items-center gap-1 justify-center">
                         <span>🔍</span> Click or tap the QR above to open full screen
                       </p>
                     </div>
                   )}
                 </div>

                 <div className="h-px bg-slate-200 shadow-[0_1px_1px_white] w-full my-3"></div>

                 {/* User Inputs */}
                 <div className="space-y-3">
                   <div>
                     <label className="text-[9px] font-black text-slate-500 tracking-wider uppercase block mb-1">UTR / Ref Number</label>
                     <input type="text" placeholder="Enter 12-digit UTR" className="w-full bg-brand-bg rounded-xl p-2.5 text-sm font-bold text-slate-700 placeholder:text-slate-400 shadow-[inset_2px_2px_5px_rgba(170,182,209,0.5),inset_-2px_-2px_5px_rgba(255,255,255,0.9)] focus:outline-none focus:ring-2 focus:ring-brand-primary/50" value={utrNumber} onChange={e => setUtrNumber(e.target.value)} />
                   </div>

                   <div>
                     <label className="text-[9px] font-black text-slate-500 tracking-wider uppercase block mb-1">Payment Screenshot</label>
                     <div className="w-full h-20 mx-auto rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/50 flex flex-col items-center justify-center text-slate-400 shadow-sm relative overflow-hidden">
                       {screenshot ? (
                         <div className="absolute inset-0">
                           <img src={screenshot} alt="Payment" className="w-full h-full object-contain" />
                           <button onClick={(e) => {e.stopPropagation(); setScreenshot('');}} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 shadow-sm"><XCircle className="w-3 h-3"/></button>
                         </div>
                       ) : (
                         <>
                           <Plus className="w-4 h-4 mb-0.5 text-slate-400" />
                           <span className="text-[9px] uppercase tracking-wider font-black">Upload Proof</span>
                           <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={(e) => {
                             const file = e.target.files?.[0];
                             if(file) {
                               const reader = new FileReader();
                               reader.onload = (ev) => setScreenshot(ev.target?.result as string);
                               reader.readAsDataURL(file);
                             }
                           }} />
                         </>
                       )}
                     </div>
                   </div>
                 </div>
              </div>

              <button className="w-full btn-primary py-3.5 text-sm font-black flex items-center justify-center gap-2" onClick={handleBuy} disabled={isProcessing}>
                {isProcessing ? "Processing..." : "Submit Payment"}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {successData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-5"
            onClick={() => setSuccessData(null)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: -20 }}
              transition={{ type: "spring", damping: 20, stiffness: 300 }}
              className="bg-white w-full max-w-[340px] rounded-[32px] p-6 shadow-2xl flex flex-col items-center relative overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
               {/* Success Icon */}
               <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mb-4 relative">
                 <motion.div 
                   initial={{ scale: 0 }} 
                   animate={{ scale: 1 }} 
                   transition={{ type: "spring", delay: 0.2 }}
                   className="absolute inset-0 rounded-full bg-emerald-100 flex items-center justify-center m-2"
                 >
                   <CheckCircle className="w-10 h-10 text-emerald-500" />
                 </motion.div>
               </div>

               <h2 className="text-2xl font-black text-slate-800 mb-1 text-center">Investment Successful!</h2>
               <p className="text-slate-500 text-sm font-bold text-center mb-6">
                 {successData.name} completed successfully.
               </p>
               
               <div className="w-full bg-slate-50 rounded-2xl p-4 mb-6 border border-slate-100 flex flex-col gap-3">
                  <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                     <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Invested</span>
                     <span className="font-black text-slate-800">₹{successData.amount.toLocaleString('en-IN')}</span>
                  </div>
                  
                  <motion.div 
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="flex justify-between items-center bg-emerald-50 p-3 rounded-xl border border-emerald-100 shadow-sm relative overflow-hidden"
                  >
                     <div className="absolute top-0 right-0 h-full w-12 bg-gradient-to-l from-emerald-100/50 to-transparent skew-x-12 animate-[shimmer_2s_infinite]" />
                     <span className="text-xs font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1.5">
                       <TrendingUp className="w-3.5 h-3.5" /> Instant Profit
                     </span>
                     <span className="font-black text-emerald-600">₹{successData.profit.toLocaleString('en-IN')}</span>
                  </motion.div>

                  <div className="flex justify-between items-center px-1 mt-1">
                     <span className="text-[10px] font-bold text-slate-400 tracking-wider">NEW WALLET BALANCE</span>
                     <span className="font-black text-brand-primary">₹{successData.finalBalance.toLocaleString('en-IN')}</span>
                  </div>
               </div>

               <div className="flex flex-col gap-2 w-full mb-6">
                 <div className="flex justify-between w-full px-2">
                    <span className="text-[10px] font-bold text-slate-400">TXN ID</span>
                    <span className="text-[10px] font-bold text-slate-600">TX-{successData.txId.slice(-8)}</span>
                 </div>
                 <div className="flex justify-between w-full px-2">
                    <span className="text-[10px] font-bold text-slate-400">TIME</span>
                    <span className="text-[10px] font-bold text-slate-600">{new Date().toLocaleString()}</span>
                 </div>
               </div>

               <button 
                 className="w-full bg-slate-900 text-white rounded-2xl py-4 text-sm font-black active:scale-95 transition-transform" 
                 onClick={() => setSuccessData(null)}
               >
                 Awesome!
               </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isQrFullScreen && stocks.find(s => s.id === selectedStock) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[120] flex flex-col items-center justify-center p-4"
            onClick={() => setIsQrFullScreen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="bg-white w-full max-w-[420px] rounded-[32px] p-6 shadow-2xl flex flex-col items-center relative overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {/* Close Button top-right */}
              <button 
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2 rounded-full bg-slate-50 hover:bg-slate-100 transition-colors"
                onClick={() => setIsQrFullScreen(false)}
              >
                <XCircle className="w-6 h-6 border-none" />
              </button>

              <div className="text-center mt-3 mb-6">
                <span className="text-[10px] text-brand-primary font-black uppercase tracking-widest bg-brand-primary/10 px-2.5 py-1 rounded-full border border-brand-primary/20">
                  Interactive Scanner
                </span>
                <h3 className="text-xl font-black text-slate-800 mt-2">
                  {stocks.find(s => s.id === selectedStock)?.name}
                </h3>
                <p className="text-xs text-slate-400 font-bold mt-1">
                  Pay exactly: <span className="text-brand-primary font-black">₹{stocks.find(s => s.id === selectedStock)?.price.toLocaleString('en-IN')}</span>
                </p>
              </div>

              {/* Large QR Container */}
              <div className="relative p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-md">
                {/* Corner Accents */}
                <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-brand-primary rounded-tl-xl" />
                <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-brand-primary rounded-tr-xl" />
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-brand-primary rounded-bl-xl" />
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-brand-primary rounded-br-xl" />

                <img 
                  src={stocks.find(s => s.id === selectedStock)?.qrCode} 
                  alt="Full Screen QR" 
                  className="w-72 h-72 sm:w-80 sm:h-80 object-contain rounded-lg shadow-sm bg-white"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Action area (UPI copy option or info helper) */}
              {stocks.find(s => s.id === selectedStock)?.upiId && (
                <div className="w-full mt-6 bg-slate-50 rounded-2xl p-3 border border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex flex-col min-w-0">
                    <span className="text-[8px] uppercase font-black tracking-wider text-slate-400">Merchant UPI ID</span>
                    <span className="text-xs font-black text-slate-700 truncate">{stocks.find(s => s.id === selectedStock)?.upiId}</span>
                  </div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(stocks.find(s => s.id === selectedStock)?.upiId || '');
                      setCopiedUpi(true);
                      setTimeout(() => setCopiedUpi(false), 2000);
                    }}
                    className={cn(
                      "flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-black transition-all shadow-sm active:scale-95 shrink-0 select-none border border-transparent",
                      copiedUpi 
                        ? "bg-emerald-500 text-white shadow-emerald-200" 
                        : "bg-brand-primary text-white hover:bg-brand-primary/90 shadow-brand-primary/20"
                    )}
                  >
                    {copiedUpi ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy UPI</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <p className="text-[10px] text-slate-400 font-bold text-center mt-6 uppercase tracking-wider">
                Scan with PhonePe, GPay, Paytm, or any UPI App
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
