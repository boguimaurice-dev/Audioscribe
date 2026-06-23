export interface Transcription {
  id: string;
  userId: string;
  title: string;
  content: string;
  summary: string;
  language: string;
  translations: Record<string, string>;
  createdAt: number;
  updatedAt: number;
  status: 'processing' | 'completed' | 'error';
  isSynced: boolean;
}

export interface AppNotification {
  id: string;
  userId: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
  read: boolean;
  createdAt: number;
}
