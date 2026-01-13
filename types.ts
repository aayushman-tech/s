
export enum ListCategory {
  LEARN = 'LEARN',
  REVISE = 'REVISE',
  MASTER = 'MASTER'
}

export interface MemorizationItem {
  id: string;
  text: string;
  completed: boolean;
  category: ListCategory;
}

export interface HomeworkItem {
  id: string;
  subject: string;
  task: string;
  dueDate: string;
  completed: boolean;
}

export interface StudyLog {
  date: string;
  subject: string;
  seconds: number;
}

export interface Note {
  id: string;
  content: string;
  timestamp: number;
}

export interface SyncConfig {
  gistId: string;
  token: string;
  enabled: boolean;
  lastSynced?: number;
}

export interface AppState {
  memoItems: MemorizationItem[];
  homework: HomeworkItem[];
  studyLogs: StudyLog[];
  notes: Note[];
  personalGoal: string;
  dailyStudyGoal: number; // in hours
}
