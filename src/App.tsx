import React, { useState, useEffect, useRef } from 'react';
import { SAMPLE_LESSONS } from './data/sampleLessons';
import { Lesson } from './types/lesson';
import { AudioEngine, PlaybackState } from './utils/audioPlayer';
import { LandingPage } from './components/LandingPage';
import { TopBar } from './components/TopBar';
import { WaveformVisualizer } from './components/WaveformVisualizer';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { TranscriptView } from './components/TranscriptView';
import { StudyDeck } from './components/StudyDeck';
import { CreateLessonModal } from './components/CreateLessonModal';
import { LessonLibraryModal } from './components/LessonLibraryModal';
import {
  Sparkles,
  BookOpen,
  Users,
  Clock,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';

const FORMAT_NAMES: Record<string, string> = {
  podcast: 'Podcast (2 vozes)',
  lecture: 'Audiobook Solo',
  'crash-course': 'Resumo Express',
  socratic: 'Diálogo Socrático',
};

export default function App() {
  // Tema claro quente por padrão (fiel à LP original Matéria em Dia)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('materia_em_dia_theme') === 'dark';
    }
    return false;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('materia_em_dia_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('materia_em_dia_theme', 'light');
    }
  }, [darkMode]);

  // Navegação principal: começa SEMPRE na LP original ('landing') e abre o estúdio ('studio') ao gerar/escolher aula
  const [view, setView] = useState<'landing' | 'studio'>('landing');

  const [lessons, setLessons] = useState<Lesson[]>(() => {
    const saved = localStorage.getItem('materia_em_dia_lessons_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.warn('Falha ao carregar aulas salvas:', e);
      }
    }
    return SAMPLE_LESSONS;
  });

  const [activeLessonId, setActiveLessonId] = useState<string>(
    lessons[0]?.id || SAMPLE_LESSONS[0].id
  );

  const activeLesson =
    lessons.find((l) => l.id === activeLessonId) || lessons[0] || SAMPLE_LESSONS[0];

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(180);
  const [activeLineIndex, setActiveLineIndex] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);

  const engineRef = useRef<AudioEngine | null>(null);

  useEffect(() => {
    if (view !== 'studio') {
      if (engineRef.current) {
        engineRef.current.stop();
      }
      return;
    }

    const engine = new AudioEngine({
      onTimeUpdate: (cur, dur, lineIdx) => {
        setCurrentTime(cur);
        setDuration(dur);
        setActiveLineIndex(lineIdx);
      },
      onStateChange: (state) => {
        setPlaybackState(state);
      },
      onEnd: () => {
        setPlaybackState('idle');
        setCurrentTime(0);
        setActiveLineIndex(0);
      },
      onError: (err) => {
        console.warn('Erro no player de áudio:', err);
      },
    });

    engineRef.current = engine;

    if (activeLesson) {
      if (activeLesson.audioUrl) {
        engine.loadWavAudio(activeLesson.audioUrl, activeLesson.transcript);
      } else {
        engine.loadSpeechSynthesis(activeLesson.transcript);
      }
    }

    return () => {
      engine.stop();
    };
  }, [activeLessonId, view]);

  useEffect(() => {
    try {
      localStorage.setItem('materia_em_dia_lessons_v2', JSON.stringify(lessons));
    } catch (e) {
      console.warn('Não foi possível salvar no navegador:', e);
    }
  }, [lessons]);

  useEffect(() => {
    if (view !== 'studio') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playbackState, view]);

  const handleTogglePlay = () => {
    if (!engineRef.current) return;
    if (playbackState === 'playing') {
      engineRef.current.pause();
    } else {
      engineRef.current.play();
    }
  };

  const handleSeek = (time: number) => {
    if (!engineRef.current) return;
    engineRef.current.seek(time);
    setCurrentTime(time);
  };

  const handleLineClick = (index: number) => {
    if (!engineRef.current) return;
    engineRef.current.jumpToLine(index);
    setActiveLineIndex(index);
  };

  const handleSeekChapter = (seconds: number) => {
    handleSeek(seconds);
    if (playbackState !== 'playing') {
      handleTogglePlay();
    }
  };

  const handleChangeRate = (rate: number) => {
    setPlaybackRate(rate);
    if (engineRef.current) {
      engineRef.current.setPlaybackRate(rate);
    }
  };

  const handleOpenLesson = (lesson: Lesson) => {
    setActiveLessonId(lesson.id);
    setActiveTab('overview');
    setView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLessonCreated = (newLesson: Lesson) => {
    setLessons((prev) => [newLesson, ...prev]);
    setActiveLessonId(newLesson.id);
    setActiveTab('overview');
    setView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteLesson = (id: string) => {
    if (lessons.length <= 1) return;
    const remaining = lessons.filter((l) => l.id !== id);
    setLessons(remaining);
    if (activeLessonId === id) {
      setActiveLessonId(remaining[0].id);
    }
  };

  const handleGenerateGeminiAudio = async () => {
    if (isGeneratingAudio) return;
    setIsGeneratingAudio(true);

    try {
      const response = await fetch('/api/synthesize-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: activeLesson.transcript,
          speakers: activeLesson.speakers,
          format: activeLesson.format,
        }),
      });

      const data = await response.json();
      if (data.audioBase64) {
        const fullAudioUrl = `data:audio/wav;base64,${data.audioBase64}`;
        const updated = lessons.map((l) =>
          l.id === activeLesson.id
            ? { ...l, audioUrl: fullAudioUrl, hasGeneratedAiAudio: true }
            : l
        );
        setLessons(updated);

        if (engineRef.current) {
          engineRef.current.loadWavAudio(fullAudioUrl, activeLesson.transcript);
          engineRef.current.play();
        }
      }
    } catch (err: any) {
      console.error('Falha na síntese de voz IA:', err);
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const handleDownloadAudio = () => {
    if (!activeLesson.audioUrl) return;
    const link = document.createElement('a');
    link.href = activeLesson.audioUrl;
    link.download = `${activeLesson.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.wav`;
    link.click();
  };

  return (
    <>
      {view === 'landing' ? (
        <LandingPage
          lessons={lessons}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode(!darkMode)}
          onSelectLesson={handleOpenLesson}
          onLessonGenerated={handleLessonCreated}
          onOpenCreateModal={() => setIsCreateOpen(true)}
          onOpenLibrary={() => setIsLibraryOpen(true)}
        />
      ) : (
        <div className="min-h-screen bg-background text-foreground flex flex-col font-sans transition-colors">
          <TopBar
            onBackToLanding={() => setView('landing')}
            onOpenCreate={() => setIsCreateOpen(true)}
            onOpenLibrary={() => setIsLibraryOpen(true)}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode(!darkMode)}
            lessonTitle={activeLesson.title}
          />

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
            {/* Cabeçalho da Aula */}
            <section className="bg-card border border-border rounded-3xl p-6 shadow-soft transition-colors">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <button
                      onClick={() => setView('landing')}
                      className="inline-flex items-center gap-1 font-bold text-primary hover:underline cursor-pointer mr-1"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Subir outro PDF</span>
                    </button>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-foreground">{activeLesson.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{FORMAT_NAMES[activeLesson.format] || activeLesson.format}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {activeLesson.estimatedDuration}
                    </span>
                  </div>

                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground text-balance">
                    {activeLesson.title}
                  </h1>

                  <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
                    {activeLesson.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    onClick={() => setIsLibraryOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-full border border-border bg-papel text-foreground hover:bg-muted transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Minhas Aulas ({lessons.length})</span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>

                  <button
                    onClick={() => setIsCreateOpen(true)}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-pop transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Nova Aula</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Estúdio de 2 colunas: Player + Transcrição (esq) e Deck de Estudos (dir) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 items-stretch">
              <section className="lg:col-span-7 flex flex-col gap-4">
                <div className="relative rounded-3xl overflow-hidden border border-border bg-stone-900 shadow-pop min-h-[190px] flex flex-col justify-end p-5">
                  {activeLesson.coverImage && (
                    <img
                      src={activeLesson.coverImage}
                      alt={activeLesson.title}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-40 brightness-75"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/90 via-stone-900/60 to-transparent" />

                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between text-xs text-stone-200 font-semibold">
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-amber-300" />
                        <span>
                          Vozes: {activeLesson.speakers.map((s) => s.name).join(' & ')}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-stone-300">
                        Capítulo {(activeLesson.transcript[activeLineIndex]?.chapterIndex || 0) + 1}{' '}
                        de {activeLesson.chapters.length}
                      </span>
                    </div>

                    <WaveformVisualizer
                      engine={engineRef.current}
                      isPlaying={playbackState === 'playing'}
                      currentTime={currentTime}
                      duration={duration}
                      onSeek={handleSeek}
                      chapterMarks={activeLesson.chapters}
                    />
                  </div>
                </div>

                <AudioPlayerBar
                  lesson={activeLesson}
                  playbackState={playbackState}
                  currentTime={currentTime}
                  duration={duration}
                  playbackRate={playbackRate}
                  isGeneratingAudio={isGeneratingAudio}
                  hasGeminiAudio={Boolean(activeLesson.audioUrl)}
                  onTogglePlay={handleTogglePlay}
                  onSeek={handleSeek}
                  onChangeRate={handleChangeRate}
                  onGenerateGeminiAudio={handleGenerateGeminiAudio}
                  onDownloadAudio={handleDownloadAudio}
                />

                <div className="h-[460px]">
                  <TranscriptView
                    transcript={activeLesson.transcript}
                    speakers={activeLesson.speakers}
                    activeLineIndex={activeLineIndex}
                    onLineClick={handleLineClick}
                    lessonTitle={activeLesson.title}
                  />
                </div>
              </section>

              <section className="lg:col-span-5 h-[760px] flex flex-col">
                <StudyDeck
                  lesson={activeLesson}
                  activeTab={activeTab}
                  onSelectTab={setActiveTab}
                  onSeekChapter={handleSeekChapter}
                />
              </section>
            </div>
          </main>

          <footer className="border-t border-border bg-card py-6 px-6 mt-8 transition-colors">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
              <p>Matéria em Dia · Seu PDF da faculdade virando aula leve e audiobook.</p>
              <button
                onClick={() => setView('landing')}
                className="font-bold text-primary hover:underline cursor-pointer"
              >
                Voltar para a página inicial
              </button>
            </div>
          </footer>
        </div>
      )}

      <CreateLessonModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onLessonCreated={handleLessonCreated}
      />

      <LessonLibraryModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        lessons={lessons}
        activeLessonId={activeLesson.id}
        onSelectLesson={handleOpenLesson}
        onDeleteLesson={handleDeleteLesson}
        onOpenCreate={() => setIsCreateOpen(true)}
      />
    </>
  );
}
