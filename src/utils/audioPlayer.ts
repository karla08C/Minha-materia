/**
 * Motor de Áudio do Matéria em Dia:
 * Suporta áudio WAV gerado em estúdio pelo Gemini 3.8 TTS
 * e narração instantânea via Web Speech API em Português (pt-BR) sincronizada linha a linha.
 */

export type PlaybackState = 'idle' | 'playing' | 'paused';

export interface AudioEngineCallbacks {
  onTimeUpdate: (currentTime: number, duration: number, currentLineIndex: number) => void;
  onStateChange: (state: PlaybackState) => void;
  onEnd: () => void;
  onError: (err: string) => void;
}

export class AudioEngine {
  private audioElement: HTMLAudioElement | null = null;
  private state: PlaybackState = 'idle';
  private playbackRate: number = 1.0;
  private currentLineIndex: number = 0;
  private transcriptLines: { id: string; text: string; speaker: string; durationEstimate?: number }[] = [];
  private callbacks: AudioEngineCallbacks;

  private isUsingSpeechSynthesis: boolean = false;
  private speechUtterance: SpeechSynthesisUtterance | null = null;
  private simulatedTimer: any = null;
  private totalSimulatedSeconds: number = 0;
  private currentSimulatedTime: number = 0;

  private analyser: AnalyserNode | null = null;

  constructor(callbacks: AudioEngineCallbacks) {
    this.callbacks = callbacks;
  }

  public setPlaybackRate(rate: number) {
    this.playbackRate = rate;
    if (this.audioElement) {
      this.audioElement.playbackRate = rate;
    }
    if (this.isUsingSpeechSynthesis && this.state === 'playing') {
      this.playSpeechSynthesisLine(this.currentLineIndex);
    }
  }

  public loadWavAudio(base64Wav: string, transcriptLines: any[]) {
    this.stop();
    this.isUsingSpeechSynthesis = false;
    this.transcriptLines = transcriptLines;

    const audioSrc = base64Wav.startsWith('data:')
      ? base64Wav
      : `data:audio/wav;base64,${base64Wav}`;

    this.audioElement = new Audio(audioSrc);
    this.audioElement.playbackRate = this.playbackRate;

    this.audioElement.addEventListener('timeupdate', () => {
      if (!this.audioElement) return;
      const cur = this.audioElement.currentTime;
      const dur = this.audioElement.duration || 1;
      const ratio = cur / dur;
      const lineIdx = Math.min(
        this.transcriptLines.length - 1,
        Math.floor(ratio * this.transcriptLines.length)
      );
      this.currentLineIndex = lineIdx;
      this.callbacks.onTimeUpdate(cur, dur, lineIdx);
    });

    this.audioElement.addEventListener('loadedmetadata', () => {
      if (this.audioElement) {
        this.callbacks.onTimeUpdate(0, this.audioElement.duration || 1, 0);
      }
    });

    this.audioElement.addEventListener('ended', () => {
      this.state = 'idle';
      this.callbacks.onStateChange('idle');
      this.callbacks.onEnd();
    });

    this.audioElement.addEventListener('error', () => {
      this.loadSpeechSynthesis(this.transcriptLines);
    });
  }

  public loadSpeechSynthesis(transcriptLines: any[]) {
    this.stop();
    this.isUsingSpeechSynthesis = true;
    this.transcriptLines = transcriptLines;
    this.currentLineIndex = 0;

    const totalWords = transcriptLines.reduce(
      (acc, l) => acc + (l.text ? l.text.split(/\s+/).length : 0),
      0
    );
    this.totalSimulatedSeconds = Math.max(30, Math.round(totalWords / 2.6));
    this.currentSimulatedTime = 0;
    this.callbacks.onTimeUpdate(0, this.totalSimulatedSeconds, 0);
  }

  public play() {
    if (this.isUsingSpeechSynthesis) {
      this.playSpeechSynthesisLine(this.currentLineIndex);
    } else if (this.audioElement) {
      this.audioElement.play().catch(() => {
        this.loadSpeechSynthesis(this.transcriptLines);
        this.playSpeechSynthesisLine(this.currentLineIndex);
      });
      this.state = 'playing';
      this.callbacks.onStateChange('playing');
    } else if (this.transcriptLines.length > 0) {
      this.loadSpeechSynthesis(this.transcriptLines);
      this.playSpeechSynthesisLine(0);
    }
  }

  public pause() {
    if (this.isUsingSpeechSynthesis) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      clearInterval(this.simulatedTimer);
    } else if (this.audioElement) {
      this.audioElement.pause();
    }
    this.state = 'paused';
    this.callbacks.onStateChange('paused');
  }

  public stop() {
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.currentTime = 0;
      this.audioElement = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    clearInterval(this.simulatedTimer);
    this.state = 'idle';
    this.callbacks.onStateChange('idle');
  }

  public seek(seconds: number) {
    if (!this.isUsingSpeechSynthesis && this.audioElement) {
      this.audioElement.currentTime = seconds;
    } else {
      const ratio = this.totalSimulatedSeconds > 0 ? seconds / this.totalSimulatedSeconds : 0;
      const targetIdx = Math.min(
        this.transcriptLines.length - 1,
        Math.max(0, Math.floor(ratio * this.transcriptLines.length))
      );
      this.jumpToLine(targetIdx);
    }
  }

  public jumpToLine(index: number) {
    if (index < 0 || index >= this.transcriptLines.length) return;
    this.currentLineIndex = index;

    if (!this.isUsingSpeechSynthesis && this.audioElement) {
      const dur = this.audioElement.duration || 1;
      const targetTime = (index / this.transcriptLines.length) * dur;
      this.audioElement.currentTime = targetTime;
      if (this.state === 'paused') {
        this.play();
      }
    } else {
      this.currentSimulatedTime = (index / this.transcriptLines.length) * this.totalSimulatedSeconds;
      if (this.state === 'playing') {
        this.playSpeechSynthesisLine(index);
      } else {
        this.callbacks.onTimeUpdate(this.currentSimulatedTime, this.totalSimulatedSeconds, index);
      }
    }
  }

  private playSpeechSynthesisLine(index: number) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.callbacks.onError('Seu navegador não suporta leitura de voz automática.');
      return;
    }

    window.speechSynthesis.cancel();
    clearInterval(this.simulatedTimer);

    if (index >= this.transcriptLines.length) {
      this.state = 'idle';
      this.callbacks.onStateChange('idle');
      this.callbacks.onEnd();
      return;
    }

    this.currentLineIndex = index;
    const line = this.transcriptLines[index];
    const utterance = new SpeechSynthesisUtterance(line.text);
    this.speechUtterance = utterance;
    utterance.lang = 'pt-BR';

    const voices = window.speechSynthesis.getVoices();
    const firstSpeakerName = this.transcriptLines[0]?.speaker || '';
    const isSecondSpeaker = line.speaker !== firstSpeakerName;

    utterance.pitch = isSecondSpeaker ? 1.08 : 0.94;
    utterance.rate = this.playbackRate;

    const ptVoices = voices.filter(
      (v) => v.lang.toLowerCase().startsWith('pt-br') || v.lang.toLowerCase().startsWith('pt')
    );
    if (ptVoices.length > 1) {
      utterance.voice = isSecondSpeaker ? ptVoices[1] : ptVoices[0];
    } else if (ptVoices.length === 1) {
      utterance.voice = ptVoices[0];
    }

    utterance.onstart = () => {
      this.state = 'playing';
      this.callbacks.onStateChange('playing');
    };

    utterance.onend = () => {
      if (this.state === 'playing') {
        this.playSpeechSynthesisLine(index + 1);
      }
    };

    utterance.onerror = () => {
      if (this.state === 'playing' && index + 1 < this.transcriptLines.length) {
        this.playSpeechSynthesisLine(index + 1);
      }
    };

    const startTime = (index / this.transcriptLines.length) * this.totalSimulatedSeconds;
    this.currentSimulatedTime = startTime;
    const startTimestamp = performance.now();

    this.simulatedTimer = setInterval(() => {
      const elapsed = (performance.now() - startTimestamp) / 1000;
      this.currentSimulatedTime = Math.min(
        this.totalSimulatedSeconds,
        startTime + elapsed * this.playbackRate
      );
      this.callbacks.onTimeUpdate(
        this.currentSimulatedTime,
        this.totalSimulatedSeconds,
        this.currentLineIndex
      );
    }, 100);

    window.speechSynthesis.speak(utterance);
  }

  public getAudioFrequencyData(dataArray: any): void {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(dataArray);
      return;
    }

    if (this.state === 'playing') {
      const t = performance.now() * 0.005;
      for (let i = 0; i < dataArray.length; i++) {
        const wave = Math.sin(t + i * 0.22) * 0.5 + Math.cos(t * 1.6 + i * 0.12) * 0.3;
        dataArray[i] = Math.max(24, Math.min(240, Math.floor((wave + 0.85) * 120)));
      }
    } else {
      dataArray.fill(14);
    }
  }

  public getState(): PlaybackState {
    return this.state;
  }

  public isUsingGeminiAudio(): boolean {
    return !this.isUsingSpeechSynthesis && this.audioElement !== null;
  }
}
