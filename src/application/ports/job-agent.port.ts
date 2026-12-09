import type { Job, JobPage } from '../../domain/job';
import type { DashboardStats } from '../../domain/dashboard-stats';
import type { Search } from '../../domain/search';

export interface JobAgentPort {
  searches(): Promise<Search[]>;
  create(title: string, location: string): Promise<Search>;
  run(id: number): Promise<Search>;
  remove(id: number): Promise<void>;
  jobs(searchId: number): Promise<Job[]>;
  jobsPage(page: number, limit: number, appliedOnly: boolean): Promise<JobPage>;
  dashboardStats(): Promise<DashboardStats>;
  setJobApplicationStatus(id: number, applied: boolean): Promise<Job>;
  setJobRejectionStatus(id: number, rejected: boolean): Promise<Job>;
}
