import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Layers,
  HelpCircle,
  MessageSquare,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Send,
  Lightbulb,
  Check,
  Clock,
  Sparkles,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Lesson, Flashcard } from '../types/lesson';

interface StudyDeckProps {
  lesson: Lesson;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onSeekChapter: (seconds: number) => void;
}

export const StudyDeck: React.FC<StudyDeckProps> = ({
  lesson,
  activeTab,
  onSelectTab,
  onSeekChapter,
}) => {
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [masteredCards, setMasteredCards] = useState<Record<string, boolean>>({});

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submittedQuiz, setSubmittedQuiz] = useState(false);

  const [tutorQuestions, setTutorQuestions] = useState<
    Array<{ id: string; sender: 'user' | 'tutor'; text: string }>
  >([]);
  const [inputQuestion, setInputQuestion] = useState('');
  const [isAskingTutor, setIsAskingTutor] = useState(false);

  // Reinicia estados ao trocar de aula
  useEffect(() => {
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setMasteredCards({});
    setSelectedAnswers({});
    setSubmittedQuiz(false);
    setTutorQuestions([
      {
        id: 'init-' + lesson.id,
        sender: 'tutor',
        text: `Oi! Sou seu Tutor IA da aula "${lesson.title}". Ficou com dúvida em algum conceito da apostila? Pergunte abaixo ou clique em uma sugestão!`,
      },
    ]);
  }, [lesson.id, lesson.title]);

  const currentCard: Flashcard | undefined = lesson.flashcards[currentCardIndex];

  const handleNextCard = () => {
    setIsFlipped(false);
    setCurrentCardIndex((prev) => (prev + 1) % Math.max(1, lesson.flashcards.length));
  };

  const handlePrevCard = () => {
    setIsFlipped(false);
    setCurrentCardIndex((prev) =>
      prev === 0 ? Math.max(0, lesson.flashcards.length - 1) : prev - 1
    );
  };

  const handleMarkMastered = (cardId: string, mastered: boolean) => {
    setMasteredCards((prev) => ({ ...prev, [cardId]: mastered }));
    handleNextCard();
  };

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (submittedQuiz) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmitQuiz = () => {
    setSubmittedQuiz(true);
    const correctCount = lesson.quiz.reduce((acc, q) => {
      return selectedAnswers[q.id] === q.correctAnswerIndex ? acc + 1 : acc;
    }, 0);

    if (lesson.quiz.length > 0 && correctCount / lesson.quiz.length >= 0.7) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
    }
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setSubmittedQuiz(false);
  };

  const handleSendTutorQuestion = async (qText?: string) => {
    const questionToSend = qText || inputQuestion.trim();
    if (!questionToSend || isAskingTutor) return;

    setInputQuestion('');
    setTutorQuestions((prev) => [
      ...prev,
      { id: 'user-' + Date.now(), sender: 'user', text: questionToSend },
    ]);
    setIsAskingTutor(true);

    try {
      const response = await fetch('/api/ask-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonTitle: lesson.title,
          lessonSummary: lesson.summary,
          transcript: lesson.transcript,
          question: questionToSend,
        }),
      });
      const data = await response.json();
      setTutorQuestions((prev) => [
        ...prev,
        {
          id: 'tutor-' + Date.now(),
          sender: 'tutor',
          text: data.answer || 'Não consegui buscar a resposta agora.',
        },
      ]);
    } catch {
      setTutorQuestions((prev) => [
        ...prev,
        {
          id: 'tutor-err-' + Date.now(),
          sender: 'tutor',
          text: 'Ops, não consegui conectar com o Tutor agora. Tente de novo em instantes.',
        },
      ]);
    } finally {
      setIsAskingTutor(false);
    }
  };

  const promptSuggestions = [
    'Me explica com uma analogia mais simples?',
    'O que mais costuma cair em prova sobre isso?',
    'Qual pegadinha devo evitar nessa matéria?',
  ];

  return (
    <div className="flex flex-col h-full bg-card border border-border rounded-3xl overflow-hidden shadow-soft transition-colors">
      {/* Navegação das abas */}
      <div className="flex items-center gap-1 p-1.5 border-b border-border bg-muted/50 overflow-x-auto">
        <button
          onClick={() => onSelectTab('overview')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-2xl transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'overview'
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Capítulos</span>
        </button>

        <button
          onClick={() => onSelectTab('flashcards')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-2xl transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'flashcards'
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Flashcards ({lesson.flashcards.length})</span>
        </button>

        <button
          onClick={() => onSelectTab('quiz')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-2xl transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'quiz'
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Quiz ({lesson.quiz.length})</span>
        </button>

        <button
          onClick={() => onSelectTab('tutor')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-2xl transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'tutor'
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Tutor IA</span>
        </button>
      </div>

      {/* Aba 1: Capítulos & Pontos-Chave */}
      {activeTab === 'overview' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <div>
            <h3 className="font-display text-sm font-bold text-foreground mb-3">
              Linha do Tempo da Aula
            </h3>
            <div className="space-y-2.5">
              {lesson.chapters.map((ch, idx) => (
                <div
                  key={ch.id}
                  onClick={() => onSeekChapter(ch.timestampStart)}
                  className="group flex items-start justify-between gap-3 p-3 rounded-2xl border border-border/80 bg-papel hover:border-primary/50 cursor-pointer transition-all"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-xl bg-secondary text-secondary-foreground flex items-center justify-center text-xs font-mono font-bold shrink-0">
                      {idx + 1}
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                        {ch.title}
                      </h4>
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                        {ch.summary}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
                    <Clock className="w-3 h-3" />
                    <span>{ch.durationEstimate}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-foreground mb-3">
              Pontos-Chave sem Academicês
            </h3>
            <div className="space-y-2.5">
              {lesson.keyTakeaways.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl border border-border/70 bg-muted/40"
                >
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{item.title}</span>
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {lesson.discussionPrompts && lesson.discussionPrompts.length > 0 && (
            <div>
              <h3 className="font-display text-sm font-bold text-foreground mb-3">
                Para Fixar na Cabeça
              </h3>
              <div className="space-y-2">
                {lesson.discussionPrompts.map((prompt, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-secondary/50 border border-border/60 text-xs text-foreground"
                  >
                    <p className="italic leading-relaxed">&ldquo;{prompt}&rdquo;</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Aba 2: Flashcards Interativos */}
      {activeTab === 'flashcards' && (
        <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between text-xs font-semibold text-muted-foreground mb-2">
            <span>
              Cartão {currentCardIndex + 1} de {lesson.flashcards.length}
            </span>
            <span>
              {Object.values(masteredCards).filter(Boolean).length} dominados
            </span>
          </div>

          {currentCard && (
            <div
              onClick={() => setIsFlipped(!isFlipped)}
              className="w-full max-w-sm h-64 my-auto cursor-pointer select-none"
            >
              <div
                className={`relative w-full h-full rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 shadow-soft border ${
                  isFlipped
                    ? 'bg-quente text-primary-foreground border-primary/50 shadow-pop'
                    : 'bg-papel text-foreground border-border'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className={isFlipped ? 'opacity-90' : 'text-primary'}>
                    {isFlipped ? 'Resposta' : 'Pergunta'}
                  </span>
                  {currentCard.category && (
                    <span className="text-[11px] opacity-75">{currentCard.category}</span>
                  )}
                </div>

                <div className="flex-1 flex items-center justify-center text-center my-4">
                  <p className="text-base font-bold leading-relaxed">
                    {isFlipped ? currentCard.back : currentCard.front}
                  </p>
                </div>

                <div className="text-center text-[11px] opacity-75 font-semibold">
                  {isFlipped ? 'Clique para voltar à pergunta' : 'Clique no cartão para virar'}
                </div>
              </div>
            </div>
          )}

          <div className="w-full space-y-3 mt-4">
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => handleMarkMastered(currentCard?.id || '', false)}
                className="flex-1 py-2.5 px-3 text-xs font-bold rounded-full border border-border text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                Revisar depois
              </button>

              <button
                onClick={() => handleMarkMastered(currentCard?.id || '', true)}
                className="flex-1 py-2.5 px-3 text-xs font-bold rounded-full bg-accent text-accent-foreground hover:opacity-90 transition-opacity flex items-center justify-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Dominei!</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-xs font-bold">
              <button
                onClick={handlePrevCard}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                ← Anterior
              </button>
              <button
                onClick={() => setIsFlipped(!isFlipped)}
                className="text-primary cursor-pointer"
              >
                Virar cartão
              </button>
              <button
                onClick={handleNextCard}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Próximo →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Aba 3: Quiz Pré-Prova */}
      {activeTab === 'quiz' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Simulado Rápido
              </h3>
              <p className="text-xs text-muted-foreground">
                Teste o que você gravou do audiobook
              </p>
            </div>

            {submittedQuiz && (
              <button
                onClick={handleResetQuiz}
                className="flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-primary cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Refazer</span>
              </button>
            )}
          </div>

          <div className="space-y-5">
            {lesson.quiz.map((q, qIdx) => {
              const selectedIdx = selectedAnswers[q.id];

              return (
                <div
                  key={q.id}
                  className="p-4 rounded-2xl border border-border bg-papel space-y-3"
                >
                  <h4 className="text-xs font-bold text-foreground flex items-start gap-2">
                    <span className="font-mono text-primary font-extrabold">{qIdx + 1}.</span>
                    <span>{q.question}</span>
                  </h4>

                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = selectedIdx === optIdx;
                      const isCorrect = optIdx === q.correctAnswerIndex;

                      let btnStyle =
                        'border-border bg-card hover:bg-muted/70 text-foreground';
                      if (submittedQuiz) {
                        if (isCorrect) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold';
                        } else if (isSelected && !isCorrect) {
                          btnStyle =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                        }
                      } else if (isSelected) {
                        btnStyle =
                          'border-primary bg-primary/10 text-foreground ring-1 ring-primary font-semibold';
                      }

                      return (
                        <button
                          key={optIdx}
                          onClick={() => handleSelectOption(q.id, optIdx)}
                          className={`w-full p-2.5 rounded-xl border text-left text-xs transition-colors flex items-center justify-between cursor-pointer ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {submittedQuiz && isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 ml-2" />
                          )}
                          {submittedQuiz && isSelected && !isCorrect && (
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0 ml-2" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {submittedQuiz && (
                    <div className="mt-2 p-3 rounded-xl bg-secondary/60 border border-border/60 text-xs text-foreground">
                      <span className="font-bold text-primary">Por que é assim: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!submittedQuiz ? (
            <button
              onClick={handleSubmitQuiz}
              disabled={Object.keys(selectedAnswers).length === 0}
              className="w-full py-2.5 px-4 text-xs font-bold rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-pop transition-all disabled:opacity-50 cursor-pointer"
            >
              Corrigir Respostas
            </button>
          ) : (
            <div className="p-4 rounded-2xl bg-secondary/50 border border-border text-center space-y-2">
              <p className="font-display text-base font-bold text-foreground">
                Resultado:{' '}
                {
                  lesson.quiz.filter((q) => selectedAnswers[q.id] === q.correctAnswerIndex)
                    .length
                }{' '}
                de {lesson.quiz.length} acertos
              </p>
              <button
                onClick={handleResetQuiz}
                className="px-5 py-2 text-xs font-bold rounded-full bg-card border border-border text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                Tentar Novamente
              </button>
            </div>
          )}
        </div>
      )}

      {/* Aba 4: Tutor IA da Matéria */}
      {activeTab === 'tutor' && (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {tutorQuestions.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : 'bg-muted text-foreground border border-border/60'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            ))}
            {isAskingTutor && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground italic">
                <Sparkles className="w-3.5 h-3.5 animate-spin text-primary" />
                <span>Tutor pensando em uma analogia clara...</span>
              </div>
            )}
          </div>

          <div className="px-4 py-2 border-t border-border bg-muted/30 overflow-x-auto flex gap-2">
            {promptSuggestions.map((s, idx) => (
              <button
                key={idx}
                onClick={() => handleSendTutorQuestion(s)}
                className="whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-bold text-muted-foreground bg-card border border-border hover:border-primary hover:text-primary transition-colors cursor-pointer"
              >
                {s}
              </button>
            ))}
          </div>

          <div className="p-3 border-t border-border bg-card">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendTutorQuestion();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="Tire sua dúvida sobre essa aula..."
                value={inputQuestion}
                onChange={(e) => setInputQuestion(e.target.value)}
                className="flex-1 px-3.5 py-2 text-xs bg-muted/60 border border-border rounded-full text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="submit"
                disabled={!inputQuestion.trim() || isAskingTutor}
                className="p-2.5 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
