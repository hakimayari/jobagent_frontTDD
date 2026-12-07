export interface Search {
  id: number;
  title: string;
  location: string;
  status: 'idle' | 'running' | 'error';
  lastRunAt: string | null;
  lastError: string | null;
}
