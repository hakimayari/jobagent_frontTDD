export interface Job {
  id: number;
  searchId: number;
  searchIds?: number[];
  title: string;
  company: string;
  location?: string;
  contract?: string;
  description?: string;
  url: string;
  foundAt: string;
  appliedAt: string | null;
  rejectedAt: string | null;
}
