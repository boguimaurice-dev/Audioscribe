import React, { useState, useRef } from 'react';
import { Upload, FileAudio, Loader2, X, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  onTranscriptionComplete: (text: string, title?: string, stayOnPage?: boolean) => Promise<void>;
  onCancel: () => void;
}

export default function FileImporter({ onTranscriptionComplete, onCancel }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<{current: number, total: number}>({current: 0, total: 0});
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []) as File[];
    const validFiles: File[] = [];
    let hasTooLarge = false;

    selectedFiles.forEach((file: File) => {
      if (file.size > 20 * 1024 * 1024) {
        hasTooLarge = true;
      } else {
        validFiles.push(file);
      }
    });

    if (hasTooLarge) {
      setError('Certains fichiers sont trop volumineux (max 20Mo)');
    } else {
      setError(null);
    }

    setFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const transcribeFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        try {
          const base64Data = (reader.result as string).split(',')[1];
          const response = await fetch('/api/ai/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioData: base64Data,
              mimeType: file.type || 'audio/mpeg'
            })
          });

          if (!response.ok) {
            const errorText = await response.text();
            let errorMessage = "Erreur serveur";
            try {
              const errorData = JSON.parse(errorText);
              errorMessage = errorData.error || errorMessage;
            } catch {
              errorMessage = `Erreur ${response.status}: ${errorText.slice(0, 100)}`;
            }
            throw new Error(errorMessage);
          }

          const data = await response.json();
          if (data.error) throw new Error(data.error);
          resolve(data.result);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('Erreur de lecture du fichier'));
    });
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setIsUploading(true);
    setError(null);
    setProgress({ current: 0, total: files.length });

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProgress(prev => ({ ...prev, current: i + 1 }));
        
        try {
          const text = await transcribeFile(file);
          // For multi-upload, we stay on page until all are done
          await onTranscriptionComplete(text, file.name, true);
        } catch (err: any) {
          console.error(`Error transcribing ${file.name}:`, err);
          // Continue with others but set error message
          setError(`Erreur sur : ${file.name}`);
        }
      }
      
      // All done, redirect if no fatal error
      if (!error) {
        onCancel(); // Use onCancel to go back to list
      }
    } catch (err: any) {
      setError('Erreur globale: ' + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-surface-900 border border-surface-600 rounded-3xl p-10 shadow-2xl">
      <div className="text-center mb-10">
        <h3 className="text-xl font-bold font-display text-white mb-2">Importation multiple</h3>
        <p className="text-[#555] text-sm uppercase tracking-widest font-bold">Formats supportés: MP3, WAV, M4A</p>
      </div>

      <div 
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-surface-500 rounded-2xl p-8 text-center hover:border-brand-primary transition-colors cursor-pointer group mb-8"
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept="audio/*" 
          multiple
          className="hidden" 
        />
        <div className="w-12 h-12 bg-surface-700 rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
          <Upload className="w-6 h-6 text-brand-primary" />
        </div>
        <p className="text-[#CCC] font-medium mb-1">Ajouter des fichiers audio</p>
        <p className="text-[10px] text-[#555] uppercase tracking-widest">Maximum 20Mo par fichier</p>
      </div>

      <AnimatePresence>
        {files.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar"
          >
            {files.map((f, index) => (
              <motion.div 
                key={`${f.name}-${index}`}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="bg-surface-700 rounded-xl p-4 border border-surface-600 flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-brand-primary/10 rounded-lg flex items-center justify-center text-brand-primary">
                    <FileAudio className="w-4 h-4" />
                  </div>
                  <div className="text-left overflow-hidden">
                    <p className="text-xs font-bold text-white truncate max-w-[150px]">{f.name}</p>
                    <p className="text-[9px] text-[#555] uppercase tracking-tighter">{(f.size / (1024 * 1024)).toFixed(2)} Mo</p>
                  </div>
                </div>
                {!isUploading && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                    className="p-1.5 hover:bg-surface-600 rounded-lg transition-colors text-[#555] hover:text-red-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <p className="mt-6 text-red-400 text-[10px] font-mono uppercase tracking-widest text-center bg-red-400/5 py-2 rounded border border-red-400/10">{error}</p>
      )}

      {isUploading && (
        <div className="mt-8 space-y-2">
          <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-[#555]">
            <span>Traitement des fichiers</span>
            <span>{progress.current} / {progress.total}</span>
          </div>
          <div className="w-full h-1.5 bg-surface-800 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(progress.current / progress.total) * 100}%` }}
              className="h-full bg-brand-primary"
            />
          </div>
        </div>
      )}

      <div className="mt-10 flex gap-4">
        <button
          onClick={onCancel}
          disabled={isUploading}
          className="flex-1 py-4 bg-surface-800 text-[#555] font-bold uppercase tracking-widest text-[10px] rounded-xl hover:bg-surface-700 transition-colors disabled:opacity-30"
        >
          Annuler
        </button>
        <button
          onClick={handleUpload}
          disabled={files.length === 0 || isUploading}
          className="flex-1 py-4 bg-brand-primary text-white font-bold uppercase tracking-widest text-[10px] rounded-xl hover:bg-brand-primary/80 transition-all disabled:opacity-30 flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20"
        >
          {isUploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyse en cours...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Lancer {files.length > 1 ? `${files.length} Transcriptions` : 'la Transcription'}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
