import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { LogIn, Mic } from 'lucide-react';
import { motion } from 'motion/react';

export default function Auth() {
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setError(null);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error('Auth error', err);
      if (err.code === 'auth/popup-blocked') {
        setError('Le navigateur a bloqué la fenêtre de connexion. Veuillez autoriser les popups pour ce site.');
      } else {
        setError('Erreur de connexion. Veuillez réessayer.');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-950 p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-surface-900 border border-surface-600 rounded-[2.5rem] p-12 shadow-2xl relative overflow-hidden text-center"
      >
        {/* Editorial style decor */}
        <div className="absolute top-0 right-0 p-8">
           <span className="text-[10px] font-mono font-bold tracking-widest text-surface-500 uppercase rotate-90 origin-right translate-x-1/2">V1.0 Editorial</span>
        </div>

        <div className="relative z-10">
          <div className="w-24 h-24 bg-brand-primary rounded-[2rem] flex items-center justify-center mx-auto mb-10 shadow-2xl shadow-brand-primary/20 relative">
             <div className="absolute inset-0 border-2 border-white/10 rounded-[2rem] animate-pulse"></div>
            <Mic className="w-12 h-12 text-white" />
          </div>
          
          <h1 className="font-display text-5xl font-black text-white mb-6 tracking-tighter">AudioScribe</h1>
          <p className="text-[#888] font-serif italic text-lg leading-relaxed mb-6">
            L'excellence de la transcription au service de votre productivité.
          </p>

          {error && (
            <p className="text-red-400 text-[10px] font-mono uppercase tracking-widest mb-6 bg-red-400/10 px-4 py-2 rounded border border-red-400/20">
              {error}
            </p>
          )}

          <button
            onClick={signIn}
            className="w-full flex items-center justify-center gap-4 py-5 bg-white text-surface-950 font-bold rounded-2xl hover:bg-[#DDD] transition-all transform hover:-translate-y-1 shadow-2xl active:scale-95"
            id="google-login-btn"
          >
            <LogIn className="w-5 h-5" />
            Commencer avec Google
          </button>
          
          <div className="mt-12 pt-8 border-t border-surface-600 grid grid-cols-2 gap-8">
             <div className="text-left">
                <span className="block text-[9px] font-bold text-[#555] uppercase tracking-widest mb-1">Architecture</span>
                <span className="text-white text-xs font-semibold">Chiffrement E2EE</span>
             </div>
             <div className="text-right">
                <span className="block text-[9px] font-bold text-[#555] uppercase tracking-widest mb-1">Moteur</span>
                <span className="text-brand-primary text-xs font-bold uppercase">IA Native</span>
             </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
