import type { JobAgentPort } from './ports/job-agent.port';
import type { Job } from '../domain/job';
import type { Search } from '../domain/search';

export class JobAgentUseCases {
  private readonly jobAgent: JobAgentPort;

  constructor(jobAgent: JobAgentPort) {
    this.jobAgent = jobAgent;
  }

  listSearches(): Promise<Search[]> {
    return this.jobAgent.searches();
  }

  createSearch(title: string, location: string): Promise<Search> {
    return this.jobAgent.create(title.trim(), location.trim());
  }

  runSearch(id: number): Promise<Search> {
    return this.jobAgent.run(id);
  }

  deleteSearch(id: number): Promise<void> {
    return this.jobAgent.remove(id);
  }

  listJobs(searchId: number): Promise<Job[]> {
    return this.jobAgent.jobs(searchId);
  }

  listAllJobs(): Promise<Job[]> {
    return this.jobAgent.jobs();
  }

  setJobApplicationStatus(id: number, applied: boolean): Promise<Job> {
    return this.jobAgent.setJobApplicationStatus(id, applied);
  }

  setJobRejectionStatus(id: number, rejected: boolean): Promise<Job> {
    return this.jobAgent.setJobRejectionStatus(id, rejected);
  }
}
