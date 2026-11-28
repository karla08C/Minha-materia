import React, { useEffect, useRef } from 'react';
import { AudioEngine } from '../utils/audioPlayer';

interface WaveformVisualizerProps {
  engine: AudioEngine | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  chapterMarks?: { timestampStart: number; title: string }[];
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  engine,
  isPlaying,
  currentTime,
  duration,
  onSeek,
  chapterMarks = [],
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    const numBars = 72;
    const freqData = new Uint8Array(numBars);

    const render = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      const width = rect ? rect.width - 16 : canvas.width;
      const height = rect ? rect.height - 16 : canvas.height;
      ctx.clearRect(0, 0, width, height);

      if (engine) {
        engine.getAudioFrequencyData(freqData);
      }

      const barWidth = Math.max(2, width / numBars - 2);
      const progressRatio = duration > 0 ? currentTime / duration : 0;
      const activeBarThreshold = Math.floor(progressRatio * numBars);

      for (let i = 0; i < numBars; i++) {
        const x = i * (barWidth + 2);
        let val = freqData[i % freqData.length] / 255;
        if (!isPlaying) {
          val = 0.22 + 0.28 * Math.sin((i / numBars) * Math.PI * 4);
        }

        const minH = 6;
        const maxH = height * 0.84;
        const barHeight = Math.max(minH, val * maxH);
        const y = (height - barHeight) / 2;

        const isPassed = i <= activeBarThreshold;

        if (isPassed) {
          const grad = ctx.createLinearGradient(0, y, 0, y + barHeight);
          grad.addColorStop(0, '#fb923c'); // Warm amber/coral
          grad.addColorStop(1, '#ea580c'); // Vibrant terracotta primary
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = 'rgba(255, 247, 237, 0.35)';
        }

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [engine, isPlaying, currentTime, duration]);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current && canvasRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const w = Math.max(100, rect.width - 16);
        const h = Math.max(40, rect.height - 16);
        canvasRef.current.width = w * window.devicePixelRatio;
        canvasRef.current.height = h * window.devicePixelRatio;
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
        }
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || duration <= 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    onSeek(ratio * duration);
  };

  return (
    <div
      ref={containerRef}
      onClick={handleScrub}
      className="relative w-full h-16 cursor-pointer group rounded-2xl bg-black/30 backdrop-blur-xs p-2 flex items-center overflow-hidden transition-colors hover:bg-black/40"
      title="Clique em qualquer ponto para avançar ou voltar o áudio"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{ width: '100%', height: '100%' }}
      />

      {duration > 0 &&
        chapterMarks.map((ch, idx) => {
          const leftPercent = (ch.timestampStart / duration) * 100;
          if (leftPercent < 2 || leftPercent > 98) return null;
          return (
            <div
              key={idx}
              className="absolute top-0 bottom-0 w-0.5 bg-emerald-300/80 z-10 pointer-events-none"
              style={{ left: `${leftPercent}%` }}
              title={`Capítulo: ${ch.title}`}
            >
              <div className="absolute top-1 -left-1 w-2 h-2 rounded-full bg-emerald-300" />
            </div>
          );
        })}
    </div>
  );
};
