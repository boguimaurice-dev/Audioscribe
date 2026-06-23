import React, { useState } from 'react';
import { Transcription } from '../types';
import { 
  FileText, 
  Languages, 
  Download, 
  Trash2, 
  ChevronLeft, 
  RefreshCw, 
  Sparkles,
  Check,
  Clipboard,
  Shield
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { motion } from 'motion/react';

interface Props {
  transcription: Transcription;
  onBack: () => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Transcription>) => void;
}

export default function TranscriptionDetail({ transcription, onBack, onDelete, onUpdate }: Props) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedLang, setSelectedLang] = useState('en');
  const [copySuccess, setCopySuccess] = useState(false);

  const processAI = async (action: 'summarize' | 'translate' | 'format') => {
    setIsProcessing(true);
    try {
      const response = await fetch('/api/ai/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          text: transcription.content, 
          action, 
          targetLang: selectedLang 
        }),
      });
      const data = await response.json();
      
      if (action === 'summarize') {
        onUpdate(transcription.id, { summary: data.result });
      } else if (action === 'translate') {
        onUpdate(transcription.id, { 
          translations: { ...transcription.translations, [selectedLang]: data.result } 
        });
      } else if (action === 'format') {
        onUpdate(transcription.id, { content: data.result });
      }
    } catch (error) {
      console.error('AI Processing error:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    const margin = 15;
    const pageWidth = doc.internal.pageSize.getWidth();
    
    doc.setFontSize(22);
    doc.text(transcription.title, margin, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Créé le: ${new Date(transcription.createdAt).toLocaleString()}`, margin, 30);
    
    if (transcription.summary) {
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text('Synthèse IA', margin, 45);
      doc.setFontSize(11);
      const lines = doc.splitTextToSize(transcription.summary, pageWidth - (margin * 2));
      doc.text(lines, margin, 52);
      
      const summaryHeight = (lines.length * 5) + 60;
      doc.setFontSize(14);
      doc.text('Transcription', margin, summaryHeight);
      doc.setFontSize(11);
      const contentLines = doc.splitTextToSize(transcription.content, pageWidth - (margin * 2));
      doc.text(contentLines, margin, summaryHeight + 7);
    } else {
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text('Transcription', margin, 45);
      doc.setFontSize(11);
      const contentLines = doc.splitTextToSize(transcription.content, pageWidth - (margin * 2));
      doc.text(contentLines, margin, 52);
    }
    
    doc.save(`${transcription.title.replace(/\s+/g, '_')}.pdf`);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto py-8">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-[#555] hover:text-brand-primary transition-colors mb-12 group uppercase text-[10px] font-bold tracking-[0.2em]"
      >
        <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Retour à la bibliothèque
      </button>

      <div className="grid grid-cols-12 gap-12">
        {/* Main Content Area */}
        <div className="col-span-12 lg:col-span-8 flex flex-col">
          <div className="mb-12 border-l-4 border-brand-primary pl-8 py-3">
             <h1 className="font-serif text-5xl font-light italic text-[#DDD] leading-tight mb-4 tracking-tight">{transcription.title}</h1>
             <div className="flex items-center gap-6 text-[10px] font-mono text-[#555] uppercase tracking-widest">
                <span>INDEX_V1</span>
                <span>SECURE_ID: {transcription.id.slice(0, 8)}</span>
                <span>DATA_SYNC: TRUE</span>
             </div>
          </div>

          <div className="space-y-12">
            <section>
              <div className="flex justify-between items-center mb-8 border-b border-surface-600 pb-4">
                <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#555]">Transcription Intégrale</h3>
                <div className="flex gap-4">
                   <button 
                    onClick={() => copyToClipboard(transcription.content)}
                    className="p-1 text-gray-500 hover:text-white transition-colors"
                  >
                    {copySuccess ? <Check className="w-4 h-4 text-green-500" /> : <Clipboard className="w-4 h-4" />}
                  </button>
                  <button 
                    onClick={() => onDelete(transcription.id)}
                    className="p-1 text-gray-500 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="editorial-text text-xl leading-relaxed pr-8 whitespace-pre-wrap">
                {transcription.content}
              </div>
            </section>

            {transcription.summary && (
              <section className="bg-surface-900 border border-surface-600 rounded-[2rem] p-10 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-10">
                   <Sparkles className="w-24 h-24 text-brand-primary" />
                </div>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-brand-primary mb-8 flex items-center gap-2">
                  Synthèse Automatisée
                </h3>
                <div className="editorial-text text-lg text-[#CCC] italic whitespace-pre-wrap leading-relaxed relative z-10">
                  {transcription.summary}
                </div>
              </section>
            )}

            {Object.keys(transcription.translations).length > 0 && (
              <section>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#555] mb-8 border-b border-surface-600 pb-4">Traductions Archives</h3>
                <div className="space-y-8">
                  {Object.entries(transcription.translations).map(([lang, text]) => (
                    <div key={lang} className="pl-6 border-l border-surface-500">
                      <span className="text-[9px] uppercase font-bold text-brand-primary tracking-widest mb-3 block">{lang} (TRANS_LANG)</span>
                      <div className="editorial-text text-base italic opacity-80">{text}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>

        {/* Sidebar Actions */}
        <div className="col-span-12 lg:col-span-4 space-y-8">
          <div className="bg-surface-900 rounded-3xl border border-surface-600 p-8 shadow-xl sticky top-8">
            <h3 className="text-[10px] uppercase font-bold text-[#555] tracking-[0.2em] mb-8">Outils d'Édition</h3>
            
            <div className="space-y-4">
              <button
                onClick={() => processAI('summarize')}
                disabled={isProcessing}
                className="w-full flex items-center justify-between p-4 bg-surface-700 hover:bg-surface-600 border border-surface-500 rounded-xl transition-all group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-brand-primary" />
                  <span className="text-xs font-bold uppercase tracking-widest text-[#DDD]">Synthétiser</span>
                </div>
                <div className="p-1 rounded-full bg-surface-800 text-[#555] group-hover:text-white">
                  <RefreshCw className={`w-3 h-3 ${isProcessing ? 'animate-spin' : ''}`} />
                </div>
              </button>

              <div className="space-y-4">
                <div className="flex gap-2">
                  <select 
                    value={selectedLang}
                    onChange={(e) => setSelectedLang(e.target.value)}
                    className="flex-1 bg-surface-700 border border-surface-500 rounded-xl text-[10px] font-bold uppercase p-4 text-[#DDD] focus:border-brand-primary outline-none transition-colors"
                  >
                    <option value="en">Anglais (UK)</option>
                    <option value="es">Espagnol</option>
                    <option value="de">Allemand</option>
                    <option value="it">Italien</option>
                    <option value="pt">Portugais</option>
                    <option value="zh">Chinois</option>
                    <option value="ja">Japonais</option>
                  </select>
                  <button
                    onClick={() => processAI('translate')}
                    disabled={isProcessing}
                    className="p-4 bg-brand-primary text-white rounded-xl hover:bg-brand-primary/80 transition-all disabled:opacity-50 shadow-lg shadow-brand-primary/20"
                  >
                    <Languages className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-[9px] text-center text-[#555] font-mono tracking-tighter uppercase whitespace-nowrap">Traduction Automatique multilingue</p>
              </div>

              <div className="pt-6 border-t border-surface-600">
                <button
                  onClick={exportPDF}
                  className="w-full flex items-center justify-center gap-3 py-5 bg-white text-surface-950 font-black rounded-2xl hover:bg-[#DDD] transition-all uppercase text-[10px] tracking-widest shadow-2xl shadow-white/5"
                >
                  <Download className="w-4 h-4" />
                  Exporter en PDF
                </button>
              </div>

              <div className="pt-4 flex items-center gap-2 justify-center opacity-50">
                 <Shield className="w-3 h-3 text-[#555]" />
                 <span className="text-[8px] font-mono uppercase tracking-[0.2em] text-[#555]">Protocole Sécurisé E2EE</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
