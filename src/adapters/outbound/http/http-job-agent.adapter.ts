import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { JobAgentPort } from '../../../application/ports/job-agent.port';
import type { Job } from '../../../domain/job';
import type { Search } from '../../../domain/search';

@Injectable()
export class HttpJobAgentAdapter implements JobAgentPort {
  constructor(private readonly http: HttpClient) {}

  searches(): Promise<Search[]> {
    return firstValueFrom(this.http.get<Search[]>('/api/searches'));
  }

  create(title: string, location: string): Promise<Search> {
    return firstValueFrom(this.http.post<Search>('/api/searches', { title, location }));
  }

  run(id: number): Promise<Search> {
    return firstValueFrom(this.http.post<Search>(`/api/searches/${id}/run`, {}));
  }

  remove(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`/api/searches/${id}`));
  }

  jobs(searchId?: number): Promise<Job[]> {
    const request = searchId === undefined
      ? this.http.get<Job[]>('/api/jobs')
      : this.http.get<Job[]>('/api/jobs', { params: { searchId } });
    return firstValueFrom(request);
  }

  setJobApplicationStatus(id: number, applied: boolean): Promise<Job> {
    return firstValueFrom(this.http.patch<Job>(`/api/jobs/${id}/application`, { applied }));
  }

  setJobRejectionStatus(id: number, rejected: boolean): Promise<Job> {
    return firstValueFrom(this.http.patch<Job>(`/api/jobs/${id}/rejection`, { rejected }));
  }
}
