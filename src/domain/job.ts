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

export interface JobPage {
  items: Job[];
  total: number | null;
  page: number;
  limit: number;
  totalPages: number | null;
}
