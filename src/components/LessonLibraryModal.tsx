import React, { useState } from 'react';
import { X, Search, Clock, Check, Trash2, Plus } from 'lucide-react';
import { Lesson } from '../types/lesson';

interface LessonLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  lessons: Lesson[];
  activeLessonId: string;
  onSelectLesson: (lesson: Lesson) => void;
  onDeleteLesson: (id: string) => void;
  onOpenCreate: () => void;
}

const FORMAT_LABELS: Record<string, string> = {
  all: 'Todos',
  podcast: 'Podcast',
  lecture: 'Audiobook',
  'crash-course': 'Express',
  socratic: 'Socrático',
};

export const LessonLibraryModal: React.FC<LessonLibraryModalProps> = ({
  isOpen,
  onClose,
  lessons,
  activeLessonId,
  onSelectLesson,
  onDeleteLesson,
  onOpenCreate,
}) => {
  const [search, setSearch] = useState('');
  const [filterFormat, setFilterFormat] = useState<string>('all');

  if (!isOpen) return null;

  const filtered = lessons.filter((l) => {
    const matchesSearch =
      l.title.toLowerCase().includes(search.toLowerCase()) ||
      l.summary.toLowerCase().includes(search.toLowerCase()) ||
      l.category.toLowerCase().includes(search.toLowerCase());
    const matchesFormat = filterFormat === 'all' || l.format === filterFormat;
    return matchesSearch && matchesFormat;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-card border border-border rounded-3xl shadow-pop p-6 transition-colors my-8 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between pb-4 border-b border-border shrink-0">
          <div>
            <h2 className="font-display text-xl font-extrabold text-foreground">
              Minhas Aulas Salvas
            </h2>
            <p className="text-xs text-muted-foreground">
              Escolha um audiobook para ouvir, revisar flashcards ou continuar seus estudos
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onOpenCreate();
              }}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-primary-foreground bg-primary hover:bg-primary/90 rounded-full shadow-soft transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova Aula</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-3 shrink-0">
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar por matéria ou título..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-muted/60 border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-muted rounded-2xl self-stretch sm:self-auto overflow-x-auto">
            {['all', 'podcast', 'lecture', 'crash-course', 'socratic'].map((fmt) => (
              <button
                key={fmt}
                onClick={() => setFilterFormat(fmt)}
                className={`px-3 py-1 text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  filterFormat === fmt
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {FORMAT_LABELS[fmt]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-4 py-2">
          {filtered.map((item) => {
            const isActive = item.id === activeLessonId;
            return (
              <div
                key={item.id}
                onClick={() => {
                  onSelectLesson(item);
                  onClose();
                }}
                className={`group relative rounded-3xl border p-4 cursor-pointer transition-all flex flex-col justify-between ${
                  isActive
                    ? 'border-primary bg-primary/5 ring-1 ring-primary'
                    : 'border-border hover:border-primary/40 bg-papel hover:shadow-soft'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1.5">
                    <span className="font-bold text-primary">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{FORMAT_LABELS[item.format] || item.format}</span>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="w-3 h-3" />
                      {item.estimatedDuration}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                    {item.title}
                  </h3>

                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-border/70 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="text-[11px] font-semibold">
                    {item.chapters.length} capítulos · {item.flashcards.length} flashcards ·{' '}
                    {item.quiz.length} quiz
                  </span>

                  <div className="flex items-center gap-2">
                    {isActive ? (
                      <span className="flex items-center gap-1 text-primary font-bold text-xs">
                        <Check className="w-3.5 h-3.5" />
                        <span>Aberta</span>
                      </span>
                    ) : (
                      <span className="text-primary font-bold text-xs group-hover:underline">
                        Ouvir →
                      </span>
                    )}

                    {lessons.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteLesson(item.id);
                        }}
                        className="p-1 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted transition-colors cursor-pointer"
                        title="Excluir aula"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
