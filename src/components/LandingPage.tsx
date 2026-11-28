import React, { useRef, useState } from 'react';
import {
  GraduationCap,
  WandSparkles,
  Headphones,
  Timer,
  FileUp,
  Sparkles,
  Play,
  BookOpen,
  Clock,
  Moon,
  Sun,
  PenLine,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Lesson, LessonFormat } from '../types/lesson';
import { readUploadedStudyFile, safeParseJson } from '../utils/pdfReader';

interface LandingPageProps {
  lessons: Lesson[];
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSelectLesson: (lesson: Lesson) => void;
  onLessonGenerated: (lesson: Lesson) => void;
  onOpenCreateModal: () => void;
  onOpenLibrary: () => void;
}

const FORMAT_OPTIONS: { id: LessonFormat; label: string }[] = [
  { id: 'podcast', label: 'Podcast (2 vozes)' },
  { id: 'lecture', label: 'Audiobook Solo' },
  { id: 'crash-course', label: 'Resumo Express' },
  { id: 'socratic', label: 'Diálogo Socrático' },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  lessons,
  darkMode,
  onToggleDarkMode,
  onSelectLesson,
  onLessonGenerated,
  onOpenCreateModal,
  onOpenLibrary,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<LessonFormat>('podcast');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMessage, setProgressMessage] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setUploadError(null);
    setIsProcessing(true);

    let timer1: ReturnType<typeof setTimeout> | undefined;
    let timer2: ReturnType<typeof setTimeout> | undefined;

    try {
      const extracted = await readUploadedStudyFile(file, (msg) => {
        setProgressMessage(msg);
      });

      setProgressMessage('Traduzindo o academicês para linguagem leve com analogias...');
      timer1 = setTimeout(() => {
        setProgressMessage('Montando roteiro do audiobook, capítulos, flashcards e quiz...');
      }, 3000);
      timer2 = setTimeout(() => {
        setProgressMessage('Finalizando sua aula leve...');
      }, 7000);

      const response = await fetch('/api/generate-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: extracted.title,
          fileName: extracted.fileName,
          sourceText: extracted.sourceText,
          pdfBase64: extracted.pdfBase64,
          format: selectedFormat,
          targetAudience: 'Aluno de EAD',
          voiceStyle: 'conversational',
          durationLevel: 'standard',
        }),
      });

      const data = await safeParseJson(response);
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Não foi possível gerar a aula a partir do arquivo.');
      }

      onLessonGenerated(data.lesson);
    } catch (err: any) {
      setUploadError(err.message || 'Erro ao processar o PDF. Tente novamente.');
    } finally {
      if (timer1) clearTimeout(timer1);
      if (timer2) clearTimeout(timer2);
      setIsProcessing(false);
      setProgressMessage('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground transition-colors">
      {/* Original LP Header */}
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 pt-8">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-quente shadow-soft">
            <GraduationCap className="size-5 text-primary-foreground" aria-hidden="true" />
          </span>
          <p className="font-display text-xl font-extrabold whitespace-nowrap">Matéria em Dia</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenLibrary}
            className="flex items-center gap-1.5 text-sm font-bold text-muted-foreground hover:text-primary transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="size-4" />
            <span>Minhas Aulas ({lessons.length})</span>
          </button>

          <button
            onClick={onToggleDarkMode}
            aria-label="Alternar tema claro e escuro"
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            {darkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>
      </header>

      {/* Original Hero + PDF Upload Section */}
      <section className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">
              Sua apostila chata vira{' '}
              <span className="inline-block whitespace-nowrap rounded-xl bg-accent text-accent-foreground px-2.5 leading-snug">
                aula leve
              </span>{' '}
              em 1 minuto
            </h1>
            <p className="mt-4 text-lg/relaxed text-muted-foreground">
              Feito para quem estuda a distância e não tem tempo sobrando: suba o PDF da matéria,
              entenda com analogias do dia a dia e ouça tudo como audiobook no ônibus, na academia
              ou lavando a louça.
            </p>
            <ul className="mt-6 space-y-3 text-sm font-semibold">
              <li className="flex items-center gap-2">
                <WandSparkles className="size-4 text-primary shrink-0" aria-hidden="true" />
                <span>Explicação sem academicês</span>
              </li>
              <li className="flex items-center gap-2">
                <Headphones className="size-4 text-primary shrink-0" aria-hidden="true" />
                <span>Audiobook narrado na hora</span>
              </li>
              <li className="flex items-center gap-2">
                <Timer className="size-4 text-primary shrink-0" aria-hidden="true" />
                <span>Flashcards para revisar rápido</span>
              </li>
            </ul>
          </div>

          <img
            src="/assets/images/hero-estudo.jpg"
            alt="Estudante de EAD com fones de ouvido transformando páginas de PDF em áudio"
            width={1024}
            height={768}
            referrerPolicy="no-referrer"
            className="w-full rounded-3xl shadow-pop object-cover"
          />
        </div>

        {/* Original Dropzone Card */}
        <div className="mt-10">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isProcessing) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-3xl border-2 border-dashed p-8 text-center shadow-soft transition-all sm:p-12 ${
              isDragging
                ? 'border-primary bg-secondary/40 scale-[1.01]'
                : 'border-border bg-papel'
            }`}
          >
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-quente shadow-pop">
              {isProcessing ? (
                <Loader2 className="size-8 text-primary-foreground animate-spin" aria-hidden="true" />
              ) : (
                <FileUp className="size-8 text-primary-foreground" aria-hidden="true" />
              )}
            </div>

            <h2 className="mt-5 font-display text-2xl font-bold">
              {isProcessing ? 'Preparando sua aula leve...' : 'Solta o PDF da matéria aqui 👇'}
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {isProcessing
                ? progressMessage
                : 'Apostila, slide, artigo... eu leio tudo e devolvo a aula em linguagem de gente, com analogias, flashcards e audiobook.'}
            </p>

            {/* Seletor sutil de formato de áudio */}
            {!isProcessing && (
              <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-muted/80 p-1 border border-border/70">
                {FORMAT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedFormat(opt.id)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                      selectedFormat === opt.id
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.txt,.md"
              onChange={handleFileChange}
              className="hidden"
            />

            {uploadError && (
              <div className="mx-auto mt-4 max-w-md flex items-center justify-center gap-2 rounded-2xl bg-destructive/10 border border-destructive/30 px-4 py-2.5 text-xs font-semibold text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <div className="mt-6 flex flex-col items-center gap-3">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60 bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98] h-11 rounded-full px-8 text-base font-bold shadow-pop"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="mr-1 size-5 animate-spin" />
                    <span>Gerando aula e audiobook...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-1 size-5" aria-hidden="true" />
                    <span>Escolher meu PDF</span>
                  </>
                )}
              </button>

              {!isProcessing && (
                <button
                  type="button"
                  onClick={onOpenCreateModal}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer mt-1"
                >
                  <PenLine className="size-3.5" />
                  <span>Não está com o PDF agora? Crie por tema ou cole suas anotações</span>
                </button>
              )}

              <p className="text-xs text-muted-foreground">
                PDF de até ~60 páginas • leitura feita no seu navegador
              </p>
            </div>
          </div>
        </div>

        {/* Biblioteca Rápida: Aulas prontas para ouvir no novo Estúdio */}
        <div className="mt-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground">
                Ouça agora no Estúdio de Áudio
              </h2>
              <p className="text-sm text-muted-foreground">
                Clique em uma aula pronta para testar o audiobook com voz IA, transcrição sincronizada, flashcards, quiz e tutor.
              </p>
            </div>
            <button
              onClick={onOpenLibrary}
              className="text-xs font-bold text-primary hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              Ver todas ({lessons.length}) →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {lessons.slice(0, 3).map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onSelectLesson(lesson)}
                className="group text-left rounded-3xl border border-border bg-card p-5 shadow-soft hover:border-primary/50 hover:-translate-y-0.5 transition-all flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                    <span className="font-bold text-primary">{lesson.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="size-3" />
                      {lesson.estimatedDuration}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-foreground group-hover:text-primary transition-colors leading-snug">
                    {lesson.title}
                  </h3>

                  <p className="mt-2 text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                    {lesson.summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-border/70 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground font-semibold">
                    {lesson.flashcards.length} flashcards · {lesson.quiz.length} questões
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-primary">
                    <Play className="size-3.5 fill-current" />
                    <span>Abrir aula</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Original LP Footer */}
      <footer className="mx-auto max-w-5xl px-4 pb-10 text-center text-xs text-muted-foreground">
        Seu PDF é lido no próprio navegador e usado só para gerar a aula.
      </footer>
    </main>
  );
};
