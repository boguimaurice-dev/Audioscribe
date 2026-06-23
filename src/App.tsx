import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc 
} from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { Transcription } from './types';
import Auth from './components/Auth';
import AudioRecorder from './components/AudioRecorder';
import TranscriptionsList from './components/TranscriptionsList';
import TranscriptionDetail from './components/TranscriptionDetail';
import Notifications from './components/Notifications';
import FileImporter from './components/FileImporter';
import { LogOut, Mic, LayoutGrid, Plus, Globe, Shield, Wifi, WifiOff, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [transcriptions, setTranscriptions] = useState<Transcription[]>([]);
  const [selectedTranscription, setSelectedTranscription] = useState<Transcription | null>(null);
  const [view, setView] = useState<'list' | 'create'>('list');
  const [creationMode, setCreationMode] = useState<'record' | 'import'>('record');
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setTranscriptions([]);
      return;
    }

    const q = query(
      collection(db, 'transcriptions'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: Transcription[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as Transcription);
      });
      setTranscriptions(data);
    });

    return () => unsubscribe();
  }, [user]);

  const saveTranscription = async (content: string, customTitle?: string, stayOnPage = false) => {
    if (!user) return;
    if (!content.trim()) return;

    try {
      const newDoc = {
        userId: user.uid,
        title: customTitle || `Note du ${new Date().toLocaleString()}`,
        content,
        summary: '',
        language: 'fr',
        translations: {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
        status: 'completed',
        isSynced: isOnline
      };
      
      const docRef = await addDoc(collection(db, 'transcriptions'), newDoc);
      
      // Auto-notify
      await addDoc(collection(db, 'notifications'), {
        userId: user.uid,
        message: 'Nouvelle transcription enregistrée avec succès.',
        type: 'success',
        read: false,
        createdAt: Date.now()
      });

      if (!stayOnPage) {
        setView('list');
        setCreationMode('record');
      }
    } catch (err) {
      console.error('Save error', err);
    }
  };

  const deleteTranscription = async (id: string) => {
    await deleteDoc(doc(db, 'transcriptions', id));
    setSelectedTranscription(null);
  };

  const updateTranscription = async (id: string, updates: Partial<Transcription>) => {
    await updateDoc(doc(db, 'transcriptions', id), {
      ...updates,
      updatedAt: Date.now(),
      isSynced: isOnline
    });
  };

  const handleTranscriptionComplete = async (text: string, title?: string, stayOnPage = false) => {
    await saveTranscription(text, title, stayOnPage);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-950">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 border-4 border-brand-primary border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) return <Auth />;

  return (
    <div className="flex h-screen w-full bg-surface-950 text-[#F2F2F2] font-sans overflow-hidden border-8 border-surface-800">
      {/* Sidebar */}
      <aside className="w-64 bg-surface-900 border-r border-surface-600 flex flex-col h-full shrink-0">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center shadow-lg shadow-brand-primary/20">
            <Mic className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold font-display tracking-tight">AudioScribe</h1>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#555] font-bold mb-6 px-2 mt-4">Bibliothèque</div>
          
          <button 
            onClick={() => { setView('list'); setSelectedTranscription(null); }}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm transition-all ${
              view === 'list' && !selectedTranscription ? 'bg-surface-700 text-brand-primary border border-surface-500' : 'text-[#888] hover:bg-surface-800'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Tableau de bord
          </button>

          <button 
            onClick={() => { setView('create'); setSelectedTranscription(null); setCreationMode('record'); }}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm transition-all mb-2 ${
              view === 'create' ? 'bg-surface-700 text-brand-primary border border-surface-500' : 'text-[#888] hover:bg-surface-800'
            }`}
          >
            <Plus className="w-4 h-4" />
            Nouvelle Note
          </button>

          <div className="pt-8 text-[10px] uppercase tracking-[0.2em] text-[#555] font-bold mb-4 px-2">Recents</div>
          <div className="space-y-2">
            {transcriptions.slice(0, 5).map(t => (
              <button
                key={t.id}
                onClick={() => setSelectedTranscription(t)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-left truncate transition-colors ${
                  selectedTranscription?.id === t.id ? 'bg-surface-800 text-brand-primary' : 'text-[#888] hover:bg-surface-800 opacity-70'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${selectedTranscription?.id === t.id ? 'bg-brand-primary' : 'bg-surface-500'}`}></span>
                <span className="truncate">{t.title}</span>
              </button>
            ))}
          </div>
        </nav>

        <div className="p-4 border-t border-surface-600 space-y-4">
          <div className="flex items-center gap-2 text-[11px] text-brand-secondary">
            <span className={`block w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-brand-secondary animate-pulse' : 'bg-red-500'}`}></span>
            {isOnline ? 'Mode Cloud Sécurisé' : 'Mode Hors-ligne Sécurisé'}
          </div>
          
          <div className="flex items-center justify-between">
            <Notifications />
            <button
              onClick={() => signOut(auth)}
              className="p-2 text-gray-500 hover:text-red-400 transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
            <div className="h-8 w-8 rounded-full border border-surface-500 p-0.5">
              <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} alt="Profile" className="rounded-full h-full w-full object-cover" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col bg-surface-950 overflow-hidden relative">
        {/* Header (Dynamic) */}
        <header className="h-20 border-b border-surface-600 flex items-center justify-between px-8 shrink-0">
          <div className="flex gap-8 items-center">
            {selectedTranscription ? (
              <>
                <div className="text-xs text-[#555] uppercase tracking-[0.15em]">Enregistrement: <span className="text-[#CCC] font-mono">{new Date(selectedTranscription.createdAt).toLocaleDateString()}</span></div>
                <div className="text-xs text-[#555] uppercase tracking-[0.15em]">Langue: <span className="text-brand-primary font-bold">FR (Auto)</span></div>
              </>
            ) : view === 'create' ? (
              <div className="flex bg-surface-800 rounded-lg p-1">
                <button 
                  onClick={() => setCreationMode('record')}
                  className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-widest transition-all ${creationMode === 'record' ? 'bg-surface-700 text-brand-primary shadow-sm' : 'text-[#888]'}`}
                >
                  Direct
                </button>
                <button 
                  onClick={() => setCreationMode('import')}
                  className={`px-4 py-1.5 rounded text-[10px] font-bold uppercase tracking-widest transition-all ${creationMode === 'import' ? 'bg-surface-700 text-brand-primary shadow-sm' : 'text-[#888]'}`}
                >
                  Import
                </button>
              </div>
            ) : (
              <div className="text-xs text-[#555] uppercase tracking-[0.15em] font-bold">Flux de travail <span className="text-[#CCC]">Transcriptions</span></div>
            )}
          </div>
          
          <div className="flex gap-3">
            {view !== 'create' && !selectedTranscription && (
              <button 
                onClick={() => setView('create')}
                className="px-6 py-2.5 bg-brand-primary hover:bg-brand-primary/80 rounded text-xs font-bold uppercase tracking-widest transition-all shadow-lg shadow-brand-primary/20"
              >
                Nouvelle Transcription
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <section className="flex-1 overflow-y-auto px-8 py-8">
          <AnimatePresence mode="wait">
            {selectedTranscription ? (
              <motion.div
                key="detail"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <TranscriptionDetail 
                  transcription={selectedTranscription}
                  onBack={() => setSelectedTranscription(null)}
                  onDelete={deleteTranscription}
                  onUpdate={updateTranscription}
                />
              </motion.div>
            ) : view === 'create' ? (
              <motion.div
                key="create"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="max-w-3xl mx-auto"
              >
                <div className="mb-12 border-l-4 border-brand-primary pl-8 py-2">
                  <h2 className="editorial-heading text-4xl mb-2">
                    {creationMode === 'record' ? "Prêt pour l'écoute." : "Capture de fichiers."}
                  </h2>
                  <p className="text-[#555] text-sm uppercase tracking-[0.2em] font-bold">
                    {creationMode === 'record' ? "Appuyez pour capturer la pensée." : "Soumettez vos archives sonores."}
                  </p>
                </div>
                {creationMode === 'record' ? (
                  <AudioRecorder onTranscriptChange={() => {}} onSave={saveTranscription} />
                ) : (
                  <FileImporter onTranscriptionComplete={handleTranscriptionComplete} onCancel={() => setView('list')} />
                )}
              </motion.div>
            ) : (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="mb-12 border-l-4 border-[#333] pl-8 py-2">
                  <h2 className="editorial-heading text-4xl mb-2 italic">Chroniques & Archives</h2>
                  <p className="text-[#555] text-sm uppercase tracking-[0.2em] font-bold">Gérez votre souveraineté numérique.</p>
                </div>

                <div className="grid grid-cols-12 gap-8">
                  <div className="col-span-12 lg:col-span-9">
                    <TranscriptionsList 
                      transcriptions={transcriptions} 
                      onSelect={setSelectedTranscription} 
                    />
                  </div>
                  
                  <div className="col-span-12 lg:col-span-3 space-y-6">
                    <button 
                      onClick={() => { setView('create'); setCreationMode('record'); }}
                      className="w-full bg-brand-primary/10 border border-brand-primary/20 rounded-2xl p-6 text-center group hover:bg-brand-primary transition-all"
                    >
                      <Mic className="w-8 h-8 text-brand-primary mx-auto mb-3 group-hover:text-white" />
                      <span className="block text-brand-primary font-bold uppercase tracking-widest text-xs group-hover:text-white">Dictée Live</span>
                    </button>

                    <button 
                      onClick={() => { setView('create'); setCreationMode('import'); }}
                      className="w-full bg-surface-900 border border-surface-600 rounded-2xl p-6 text-center group hover:bg-surface-800 transition-all"
                    >
                      <Upload className="w-8 h-8 text-[#555] mx-auto mb-3 group-hover:text-brand-primary" />
                      <span className="block text-[#555] font-bold uppercase tracking-widest text-xs group-hover:text-brand-primary">Import Fichier</span>
                    </button>

                    <div className="bg-surface-800 rounded-2xl p-6 border border-surface-600">
                      <h3 className="text-[10px] uppercase font-bold text-brand-primary tracking-[0.2em] mb-6">Moteur IA Actif</h3>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-[#555]">MODÈLE</span>
                          <span className="text-[#CCC] font-mono">GEMINI-1.5-FLASH</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-[#555]">ÉTAT</span>
                          <span className="text-[#00FF88] flex items-center gap-1.5 uppercase font-bold tracking-tighter">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#00FF88] animate-pulse"></span>
                            Opérationnel
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Footer Player Simulation */}
        <footer className="h-20 bg-surface-900 border-t border-surface-600 flex items-center px-8 gap-6 shrink-0">
          <div className="w-10 h-10 flex items-center justify-center bg-surface-700 rounded-full cursor-pointer hover:bg-surface-600 transition-colors text-white">
            <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="m11.596 8.697-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 0 1 0 1.393z"/></svg>
          </div>
          <div className="flex-1 flex flex-col gap-2">
            <div className="flex justify-between text-[10px] font-mono text-[#555]">
              <span>{selectedTranscription ? '01:14' : '--:--'}</span>
              <span>{selectedTranscription ? '04:32' : '--:--'}</span>
            </div>
            <div className="w-full h-1 bg-surface-700 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-brand-primary"
                initial={{ width: 0 }}
                animate={{ width: selectedTranscription ? '28%' : '0%' }}
              />
            </div>
          </div>
          <div className="flex gap-4 items-center">
             <div className="flex flex-col items-end">
                <span className="text-[9px] uppercase tracking-tighter text-[#555]">Audio Scribe AI</span>
                <span className="text-[11px] font-bold text-brand-primary uppercase">Hi-Fi Native</span>
             </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
