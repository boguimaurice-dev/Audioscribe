import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  onTranscriptChange: (text: string) => void;
  onSave: (text: string) => void;
}

export default function AudioRecorder({ onTranscriptChange, onSave }: Props) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'fr-FR';

      recognitionRef.current.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
        onTranscriptChange(currentTranscript);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        if (event.error === 'not-allowed') {
          setError('Permission micro refusée. Veuillez autoriser le microphone. Conseil: Si vous êtes dans AI Studio, essayez d\'ouvrir l\'application dans un nouvel onglet.');
        } else {
          setError('Erreur microphone: ' + event.error);
        }
        setIsRecording(false);
      };
    } else {
      setError('Web Speech API non supporté.');
    }
  }, []);

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      setTranscript('');
      setError(null);
      try {
        recognitionRef.current?.start();
        setIsRecording(true);
      } catch (err) {
        setError('Échec du démarrage.');
      }
    }
  };

  recognitionRef.current && (recognitionRef.current.onend = () => {
    setIsRecording(false);
  });

  return (
    <div className="bg-surface-900 border border-surface-600 rounded-3xl p-10 shadow-2xl relative overflow-hidden">
      <div className="flex flex-col items-center">
        <div className="relative mb-12">
          <AnimatePresence>
            {isRecording && (
              <>
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: [1, 2, 1], opacity: [0.1, 0.2, 0.1] }}
                  transition={{ duration: 3, repeat: Infinity }}
                  className="absolute inset-0 bg-brand-primary rounded-full blur-3xl -z-10"
                />
                <motion.div
                  initial={{ rotate: 0 }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-[-20px] border border-brand-primary/20 rounded-full border-dashed -z-10"
                />
              </>
            )}
          </AnimatePresence>
          
          <button
            onClick={toggleRecording}
            className={`relative z-10 w-28 h-28 rounded-full flex items-center justify-center transition-all shadow-2xl group ${
              isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-brand-primary hover:scale-105 transition-transform'
            }`}
          >
            {isRecording ? <Square className="w-8 h-8 text-white fill-white" /> : <Mic className="w-12 h-12 text-white" />}
          </button>
        </div>

        {error && (
          <p className="text-red-400 text-xs font-mono uppercase tracking-widest mb-6 bg-red-400/10 px-4 py-2 rounded border border-red-400/20">{error}</p>
        )}

        <div className="w-full space-y-4">
          <div className="flex justify-between items-center px-1">
             <label className="text-[10px] font-bold text-[#555] uppercase tracking-[0.2em]">Capture en temps réel</label>
             {isRecording && <span className="flex items-center gap-1.5 text-[10px] text-brand-secondary font-bold uppercase tracking-tighter"><span className="w-1.5 h-1.5 rounded-full bg-brand-secondary animate-pulse"></span> Écoute active</span>}
          </div>
          <div className="min-h-[200px] w-full bg-surface-950 rounded-2xl p-8 border border-surface-600 text-[#AAA] font-serif italic text-lg leading-relaxed whitespace-pre-wrap transition-all focus-within:border-brand-primary">
            {transcript || (isRecording ? <span className="opacity-30">Analyse de l'onde sonore...</span> : <span className="opacity-30">Votre message apparaîtra ici...</span>)}
          </div>
        </div>

        <button
          onClick={() => onSave(transcript)}
          disabled={!transcript || isRecording}
          className="mt-8 w-full py-4 bg-surface-700 border border-surface-500 rounded-xl flex items-center justify-center gap-3 hover:bg-brand-primary transition-all disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold uppercase tracking-widest text-xs"
        >
          <Save className="w-5 h-5" />
          Finaliser la Note
        </button>
      </div>
    </div>
  );
}
