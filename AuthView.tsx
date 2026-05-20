import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, User, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth, appletConfig } from '../lib/firebase';

interface AuthViewProps {
  onLogin: (name: string) => void;
}

export function AuthView({ onLogin }: AuthViewProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Signup State
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [signupReferral, setSignupReferral] = useState('');
  
  const [showPassword, setShowPassword] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginEmail && loginPassword) {
      setIsLoading(true);
      setErrorMsg('');
      try {
        const userCredential = await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
        onLogin(userCredential.user.displayName || "User");
      } catch (error: any) {
        setErrorMsg(error.message);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupName && signupEmail && signupPassword && signupPassword === signupConfirmPassword) {
      setIsLoading(true);
      setErrorMsg('');
      try {
        if (signupReferral) {
          localStorage.setItem('pendingReferral', signupReferral.toUpperCase());
        }
        const userCredential = await createUserWithEmailAndPassword(auth, signupEmail, signupPassword);
        await updateProfile(userCredential.user, { displayName: signupName });
        onLogin(signupName);
      } catch (error: any) {
        setErrorMsg(error.message);
      } finally {
        setIsLoading(false);
      }
    } else if (signupPassword !== signupConfirmPassword) {
      setErrorMsg("Passwords do not match");
    }
  };


  return (
    <div className="min-h-full flex flex-col bg-brand-bg overflow-y-auto relative z-10">
      <div className="flex-1 flex flex-col justify-start px-6 pt-2 pb-4">
        {/* Cartoon Character */}
        <div className="w-full h-[130px] shrink-0 relative mt-2 flex items-center justify-center pointer-events-none">
          <img 
            src="https://api.dicebear.com/7.x/avataaars/svg?seed=MaxPayPartner&backgroundColor=transparent&style=transparent&accessories=round&topType=shortHair&hairColor=black&facialHairType=blank&mouthType=smile&clotheType=hoodie&clotheColor=blue" 
            alt="Cartoon Mascot" 
            className="h-full object-contain drop-shadow-2xl translate-y-2 animate-bounce duration-500"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="flex items-center gap-3 mb-4 justify-center -mt-2 relative z-20 pointer-events-none">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-primary to-brand-secondary p-[3px] flex items-center justify-center shadow-[4px_4px_10px_rgba(108,93,211,0.3)]">
            <div className="w-full h-full bg-slate-50 rounded-[9px] overflow-hidden flex items-center justify-center">
              <img 
                src="https://api.dicebear.com/7.x/avataaars/svg?seed=MaxPayLogo&backgroundColor=transparent&eyebrows=default&eyes=happy&mouth=smile" 
                alt="Human Cartoon Logo" 
                className="w-10 h-10 object-contain scale-110"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Max Pay</h1>
            <p className="text-brand-primary text-[10px] font-black uppercase tracking-widest">Fintech App</p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 shadow-xl border border-slate-100 relative z-20">
          <div className="flex gap-4 mb-4">
            <button
              onClick={() => { setIsLogin(true); setErrorMsg(''); }}
              className={`flex-1 pb-2 text-sm font-black transition-colors border-b-2 ${
                isLogin ? 'border-brand-primary text-slate-800' : 'border-transparent text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsLogin(false); setErrorMsg(''); }}
              className={`flex-1 pb-2 text-sm font-black transition-colors border-b-2 ${
                !isLogin ? 'border-brand-primary text-slate-800' : 'border-transparent text-slate-400'
              }`}
            >
              Sign Up
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3.5 bg-red-50 text-red-600 text-[11px] font-bold rounded-xl border border-red-100/80 flex flex-col gap-2">
              <span>{errorMsg}</span>
              {errorMsg.includes('auth/operation-not-allowed') && (
                <div className="mt-1 p-3 bg-white rounded-xl border border-red-200 text-[#4c1d95] text-[10px] font-semibold space-y-1.5 shadow-sm">
                  <p className="font-extrabold text-red-700 text-[11px]">⚠️ Action Required: Enable Email Sign-In</p>
                  <p className="text-slate-600 font-medium">Your Firebase project doesn't have the <strong>Email/Password</strong> sign-in method enabled yet. To enable it:</p>
                  <ol className="list-decimal pl-4 text-slate-600 font-medium space-y-1">
                    <li>Click the link below to open the Firebase Console.</li>
                    <li>Click on <strong>"Email/Password"</strong>.</li>
                    <li>Toggle the switch to <strong>"Enabled"</strong> and click <strong>"Save"</strong>.</li>
                  </ol>
                  <a
                    href={`https://console.firebase.google.com/project/${appletConfig.projectId}/authentication/providers`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-2 bg-gradient-to-r from-brand-primary to-indigo-600 hover:from-brand-primary/95 hover:to-indigo-600/95 text-white font-black px-4 py-2 rounded-xl text-[10px] uppercase tracking-wider text-center w-full shadow-md hover:brightness-105 active:scale-95 transition-all text-decoration-none"
                  >
                    👉 Go Enable Email/Password 👈
                  </a>
                </div>
              )}
            </div>
          )}

          <AnimatePresence mode="wait">
            {isLogin ? (
              <motion.div
                key="login"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2 }}
              >
                <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-1 pl-1">Email Address</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2">
                        <Mail className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="Enter your email"
                        required
                        className="w-full bg-slate-50 rounded-xl py-2.5 pl-10 pr-4 font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/50 transition-all placeholder:text-slate-400 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-1 pl-1">Password</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2">
                        <Lock className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        required
                        className="w-full bg-slate-50 rounded-xl py-2.5 pl-10 pr-10 font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/50 transition-all placeholder:text-slate-400 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 p-1"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <button type="button" className="text-[10px] font-black text-brand-primary">Forgot Password?</button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-brand-primary text-white rounded-xl py-3 font-black flex items-center justify-center gap-2 mt-2 active:scale-[0.98] transition-transform shadow-lg shadow-brand-primary/30 disabled:opacity-50"
                  >
                    {isLoading ? 'Signing In...' : 'Sign In'}
                    {!isLoading && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              </motion.div>
            ) : (
              <motion.div
                key="signup"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                <form onSubmit={handleSignupSubmit} className="flex flex-col gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-1 pl-1">Username</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2">
                        <User className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        value={signupName}
                        onChange={(e) => setSignupName(e.target.value)}
                        placeholder="Enter username"
                        required
                        className="w-full bg-slate-50 rounded-xl py-2 pl-10 pr-4 font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/50 transition-all placeholder:text-slate-400 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-1 pl-1">Email Address</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2">
                        <Mail className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type="email"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        placeholder="Enter email address"
                        required
                        className="w-full bg-slate-50 rounded-xl py-2 pl-10 pr-4 font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/50 transition-all placeholder:text-slate-400 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-1 pl-1">Password</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2">
                        <Lock className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="Create a password"
                        required
                        className="w-full bg-slate-50 rounded-xl py-2 pl-10 pr-10 font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/50 transition-all placeholder:text-slate-400 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 p-1"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-1 pl-1">Re-enter Password</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2">
                        <Lock className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={signupConfirmPassword}
                        onChange={(e) => setSignupConfirmPassword(e.target.value)}
                        placeholder="Confirm your password"
                        required
                        className="w-full bg-slate-50 rounded-xl py-2 pl-10 pr-4 font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/50 transition-all placeholder:text-slate-400 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-black tracking-wider text-slate-500 mb-1 pl-1">Referral Code (Optional)</label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2">
                        <User className="w-4 h-4 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        value={signupReferral}
                        onChange={(e) => setSignupReferral(e.target.value)}
                        placeholder="Enter referral code"
                        className="w-full bg-slate-50 rounded-xl py-2 pl-10 pr-4 font-bold text-slate-800 border border-slate-200 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/50 transition-all placeholder:text-slate-400 text-sm uppercase"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-slate-800 text-white rounded-xl py-3 font-black flex items-center justify-center gap-2 mt-2 active:scale-[0.98] transition-transform shadow-lg shadow-slate-800/30 disabled:opacity-50"
                  >
                    {isLoading ? 'Creating Account...' : 'Create Account'}
                    {!isLoading && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
