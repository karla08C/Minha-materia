import React, { useState, useEffect, useRef } from 'react';
import { Search, Copy, Check, FileDown, Mic } from 'lucide-react';
import { TranscriptLine, Speaker } from '../types/lesson';

interface TranscriptViewProps {
  transcript: TranscriptLine[];
  speakers: Speaker[];
  activeLineIndex: number;
  onLineClick: (index: number) => void;
  lessonTitle: string;
}

export const TranscriptView: React.FC<TranscriptViewProps> = ({
  transcript,
  speakers,
  activeLineIndex,
  onLineClick,
  lessonTitle,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copied, setCopied] = useState(false);
  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeLineRef.current && containerRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [activeLineIndex]);

  const filteredTranscript = transcript
    .map((line, idx) => ({ ...line, originalIndex: idx }))
    .filter((line) => {
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        line.text.toLowerCase().includes(term) ||
        line.speaker.toLowerCase().includes(term)
      );
    });

  const getSpeakerRole = (name: string) => {
    const found = speakers.find((s) => s.name.toLowerCase() === name.toLowerCase());
    return found ? found.role : 'Apresentador';
  };

  const handleCopyTranscript = () => {
    const fullText = transcript.map((t) => `${t.speaker}: ${t.text}`).join('\n\n');
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    const fullText =
      `${lessonTitle}\nTranscrição da Aula - Matéria em Dia\n${'='.repeat(40)}\n\n` +
      transcript
        .map((t) => `[${t.speaker}] (${getSpeakerRole(t.speaker)})\n${t.text}\n`)
        .join('\n');
    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${lessonTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_transcricao.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full bg-card border border-border rounded-3xl overflow-hidden shadow-soft transition-colors">
      {/* Barra de busca e ações */}
      <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-border bg-muted/40">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar na transcrição..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-card border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyTranscript}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer"
            title="Copiar transcrição"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{copied ? 'Copiado' : 'Copiar'}</span>
          </button>

          <button
            onClick={handleDownloadTxt}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer"
            title="Exportar transcrição (.txt)"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Baixar .txt</span>
          </button>
        </div>
      </div>

      {/* Lista de falas sincronizadas */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4 space-y-2.5"
      >
        {filteredTranscript.length === 0 ? (
          <div className="text-center py-12 text-xs text-muted-foreground">
            Nenhum trecho encontrado para &ldquo;{searchTerm}&rdquo;
          </div>
        ) : (
          filteredTranscript.map((line) => {
            const isActive = line.originalIndex === activeLineIndex;
            const firstSpeaker = transcript[0]?.speaker || '';
            const isSpeaker1 = line.speaker === firstSpeaker;

            return (
              <div
                key={line.id}
                ref={isActive ? activeLineRef : null}
                onClick={() => onLineClick(line.originalIndex)}
                className={`cursor-pointer group transition-all duration-200 rounded-2xl p-3.5 border ${
                  isActive
                    ? 'bg-secondary/60 border-primary/40 shadow-xs'
                    : 'border-transparent hover:bg-muted/60'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold ${
                        isSpeaker1
                          ? 'bg-quente text-primary-foreground'
                          : 'bg-accent text-accent-foreground'
                      }`}
                    >
                      {line.speaker[0]}
                    </span>
                    <span className="font-bold text-foreground">{line.speaker}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[11px] text-muted-foreground">
                      {getSpeakerRole(line.speaker)}
                    </span>
                  </div>

                  {isActive && (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-primary">
                      <Mic className="w-3 h-3 animate-pulse" />
                      <span>Falando agora</span>
                    </span>
                  )}
                </div>

                <p
                  className={`text-sm leading-relaxed transition-colors ${
                    isActive
                      ? 'text-foreground font-semibold'
                      : 'text-foreground/85 group-hover:text-foreground'
                  }`}
                >
                  {line.text}
                </p>

                {line.note && (
                  <p className="mt-1.5 text-[11px] font-semibold text-primary/90">
                    Dica: {line.note}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
