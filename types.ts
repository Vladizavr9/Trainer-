
export enum WordStatus {
  Learning = 'learning',
  Mastered = 'mastered'
}

export interface Word {
  id: string;
  text: string;
  definition: string;
  example: string;
  synonyms: string[];
  status: WordStatus;
}

export enum PracticeType {
  Definition = 'definition',
  SentenceCompletion = 'sentence_completion',
}

export interface PracticeItem {
  word: Word;
  type: PracticeType;
  question: string;
  answer: string;
}
