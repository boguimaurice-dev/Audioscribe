import React from 'react';
import { Transcription } from '../types';
import { FileText, Clock, ChevronRight, Languages, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  transcriptions: Transcription[];
  onSelect: (t: Transcription) => void;
}

export default function TranscriptionsList({ transcriptions, onSelect }: Props) {
  if (transcriptions.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-surface-900 border border-surface-800 rounded-2xl flex items-center justify-center mx-auto mb-4 text-gray-600">
          <FileText className="w-8 h-8" />
        </div>
        <h3 className="text-gray-300 font-display font-semibold mb-2">Aucune transcription</h3>
        <p className="text-sm text-gray-500">Commencez à enregistrer pour voir vos notes ici.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {transcriptions.map((t, index) => (
        <motion.div
          key={t.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05 }}
          onClick={() => onSelect(t)}
          className="bg-surface-900 border border-surface-600 rounded-2xl p-5 hover:border-brand-primary transition-all cursor-pointer group shadow-lg"
          id={`transcription-card-${t.id}`}
        >
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-surface-700 rounded-lg group-hover:bg-brand-primary/10 group-hover:text-brand-primary transition-colors">
              <FileText className="w-5 h-5" />
            </div>
            <div className="flex gap-2">
              {t.summary && (
                <div className="w-6 h-6 rounded-full bg-brand-primary/20 text-brand-primary flex items-center justify-center" title="Synthèse IA disponible">
                  <Sparkles className="w-3 h-3" />
                </div>
              )}
            </div>
          </div>
          
          <h3 className="text-[#DDD] font-display font-bold mb-2 line-clamp-1">{t.title}</h3>
          <p className="text-xs text-[#888] font-serif italic line-clamp-3 mb-6 leading-relaxed">
            {t.content}
          </p>
          
          <div className="flex items-center justify-between pt-4 border-t border-surface-600">
            <div className="flex items-center gap-1.5 text-[#555] text-[10px] font-mono tracking-tighter uppercase whitespace-nowrap">
              <Clock className="w-3 h-3" />
              {new Date(t.createdAt).toLocaleDateString()}
            </div>
            <span className="text-brand-primary flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest whitespace-nowrap">
              Explorer
              <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
