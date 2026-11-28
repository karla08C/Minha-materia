export type LessonFormat = 'podcast' | 'lecture' | 'crash-course' | 'socratic';

export interface Speaker {
  id: string;
  name: string;
  role: string;
  voiceName: string;
  avatarColor?: string;
}

export interface Chapter {
  id: string;
  title: string;
  timestampStart: number; // in seconds
  durationEstimate: string;
  summary: string;
}

export interface TranscriptLine {
  id: string;
  chapterIndex: number;
  speaker: string;
  text: string;
  note?: string;
  audioStartTime?: number;
  audioDuration?: number;
}

export interface KeyTakeaway {
  title: string;
  description: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  category?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  format: LessonFormat;
  targetAudience: string;
  estimatedDuration: string;
  summary: string;
  coverImage: string;
  speakers: Speaker[];
  chapters: Chapter[];
  transcript: TranscriptLine[];
  keyTakeaways: KeyTakeaway[];
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
  discussionPrompts: string[];
  createdAt: string;
  audioUrl?: string; // base64 or blob URL
  hasGeneratedAiAudio?: boolean;
}

export interface GenerateLessonRequest {
  topic?: string;
  sourceText?: string;
  format: LessonFormat;
  targetAudience: string;
  voiceStyle: string;
  durationLevel: 'quick' | 'standard' | 'deep-dive';
  generateAiSpeech?: boolean;
}
