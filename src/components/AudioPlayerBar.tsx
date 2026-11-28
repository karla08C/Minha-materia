import React, { useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Sparkles,
  Download,
  Volume2,
  Sliders,
  Check,
  Radio,
} from 'lucide-react';
import { Lesson } from '../types/lesson';
import { PlaybackState } from '../utils/audioPlayer';

interface AudioPlayerBarProps {
  lesson: Lesson;
  playbackState: PlaybackState;
  currentTime: number;
  duration: number;
  playbackRate: number;
  isGeneratingAudio: boolean;
  hasGeminiAudio: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onChangeRate: (rate: number) => void;
  onGenerateGeminiAudio: () => void;
  onDownloadAudio: () => void;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  playbackState,
  currentTime,
  duration,
  playbackRate,
  isGeneratingAudio,
  hasGeminiAudio,
  onTogglePlay,
  onSeek,
  onChangeRate,
  onGenerateGeminiAudio,
  onDownloadAudio,
}) => {
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleSkip = (seconds: number) => {
    const newTime = Math.max(0, Math.min(duration, currentTime + seconds));
    onSeek(newTime);
  };

  const rates = [0.75, 1.0, 1.25, 1.5, 2.0];

  return (
    <div className="bg-card border border-border rounded-3xl p-4 shadow-soft transition-colors">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Esquerda: controles de reprodução */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleSkip(-10)}
            aria-label="Voltar 10 segundos"
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer"
            title="Voltar 10 segundos"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={onTogglePlay}
            aria-label={playbackState === 'playing' ? 'Pausar' : 'Ouvir aula'}
            className="w-12 h-12 rounded-full bg-quente hover:opacity-95 active:scale-95 text-primary-foreground flex items-center justify-center shadow-pop transition-all cursor-pointer"
          >
            {playbackState === 'playing' ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5" />
            )}
          </button>

          <button
            onClick={() => handleSkip(10)}
            aria-label="Avançar 10 segundos"
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer"
            title="Avançar 10 segundos"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          <div className="text-xs font-mono tabular-nums text-muted-foreground ml-1">
            <span className="font-bold text-foreground">{formatTime(currentTime)}</span>
            <span className="mx-1">/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Centro: fonte de áudio */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {hasGeminiAudio ? (
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <Radio className="w-3.5 h-3.5 text-primary" />
              <span>Audiobook Estúdio IA (WAV)</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
              <Volume2 className="w-3.5 h-3.5 text-primary" />
              <span>Voz instantânea sincronizada</span>
            </span>
          )}
        </div>

        {/* Direita: velocidade, voz IA e download */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setShowSpeedMenu(!showSpeedMenu)}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-foreground bg-muted hover:bg-muted/80 rounded-xl transition-colors cursor-pointer"
            >
              <Sliders className="w-3 h-3 text-muted-foreground" />
              <span>{playbackRate}x</span>
            </button>

            {showSpeedMenu && (
              <div className="absolute right-0 bottom-full mb-2 w-28 bg-popover border border-border rounded-2xl shadow-soft py-1.5 z-30">
                {rates.map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      onChangeRate(r);
                      setShowSpeedMenu(false);
                    }}
                    className="w-full px-3 py-1.5 text-left text-xs font-semibold text-popover-foreground hover:bg-muted flex items-center justify-between cursor-pointer"
                  >
                    <span>{r}x</span>
                    {playbackRate === r && <Check className="w-3 h-3 text-primary" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {!hasGeminiAudio && (
            <button
              onClick={onGenerateGeminiAudio}
              disabled={isGeneratingAudio}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-primary-foreground bg-primary hover:bg-primary/90 rounded-full shadow-soft transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
              title="Gerar narração realista com voz de estúdio Gemini"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isGeneratingAudio ? 'animate-spin' : ''}`} />
              <span>{isGeneratingAudio ? 'Narrando...' : 'Narrar com Voz IA'}</span>
            </button>
          )}

          {hasGeminiAudio && (
            <button
              onClick={onDownloadAudio}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-accent-foreground bg-accent hover:opacity-90 rounded-full transition-opacity cursor-pointer whitespace-nowrap"
              title="Baixar audiobook em WAV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar WAV</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
