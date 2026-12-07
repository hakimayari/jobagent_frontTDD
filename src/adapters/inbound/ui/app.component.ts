import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription, interval } from 'rxjs';
import { JobAgentUseCases } from '../../../application/job-agent.use-cases';
import type { Job } from '../../../domain/job';
import type { Search } from '../../../domain/search';
import { calculateDashboardStats, type DashboardStats } from './dashboard-stats';
import { toggleExpandedJob } from './job-card-state';
import { isSearchRunComplete } from './search-run-state';

interface PendingSearchRun {
  lastRunAt: string | null;
  observedRunning: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule, DatePipe, DecimalPipe, NgTemplateOutlet],
  templateUrl: './app.component.html',
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly useCases = inject(JobAgentUseCases);
  private poll?: Subscription;
  private readonly pendingRuns = new Map<number, PendingSearchRun>();
  private dashboardStatsCache: {
    searches: Search[];
    jobs: Job[];
    stats: DashboardStats;
  } | null = null;

  title = 'développeur web';
  location = 'Lyon';
  busy = false;
  error = '';
  offersError = '';
  searches: Search[] = [];
  jobs: Job[] = [];
  allJobs: Job[] = [];
  allJobsLoading = false;
  selectedId: number | null = null;
  expandedJobId: number | null = null;
  activeTab: 'search' | 'offers' | 'applied' | 'dashboard' = 'search';
  updatingApplication = new Set<number>();
  updatingRejection = new Set<number>();

  get selected(): Search | undefined {
    return this.searches.find((search) => search.id === this.selectedId);
  }

  get appliedJobs(): Job[] {
    return this.allJobs.filter((job) => job.appliedAt !== null);
  }

  get visibleJobs(): Job[] {
    return this.activeTab === 'applied' ? this.appliedJobs : this.allJobs;
  }

  get dashboardStats(): DashboardStats {
    if (
      !this.dashboardStatsCache
      || this.dashboardStatsCache.searches !== this.searches
      || this.dashboardStatsCache.jobs !== this.allJobs
    ) {
      this.dashboardStatsCache = {
        searches: this.searches,
        jobs: this.allJobs,
        stats: calculateDashboardStats(this.searches, this.allJobs),
      };
    }
    return this.dashboardStatsCache.stats;
  }

  get dashboardStatusRows() {
    return [
      { label: 'À postuler', value: this.dashboardStats.notAppliedOffers, color: '#94a3b8' },
      { label: 'En attente de réponse', value: this.dashboardStats.waitingOffers, color: '#28708b' },
      { label: 'Refusées', value: this.dashboardStats.rejectedOffers, color: '#dc2626' },
    ];
  }

  get maxSearchOffers(): number {
    return Math.max(1, ...this.dashboardStats.bySearch.map((search) => search.totalOffers));
  }

  ngOnInit(): void {
    void this.refresh(true);
    this.poll = interval(4000).subscribe(() => {
      if (this.pendingRuns.size || this.searches.some((search) => search.status === 'running')) {
        void this.refresh().then(() => {
          if (this.activeTab !== 'search') void this.loadAllJobs();
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.poll?.unsubscribe();
  }

  private async refresh(first = false): Promise<void> {
    const wasRunning = this.selected?.status === 'running';
    try {
      this.searches = await this.useCases.listSearches();
      if (first && this.searches.length && this.selectedId === null) {
        this.selectedId = this.searches[0].id;
      }
      if (this.selectedId !== null && !this.searches.some((search) => search.id === this.selectedId)) {
        this.selectedId = this.searches[0]?.id ?? null;
      }
      const completedRuns = new Set<number>();
      for (const [id, pending] of this.pendingRuns) {
        const search = this.searches.find((item) => item.id === id);
        if (search?.status === 'running') pending.observedRunning = true;
        if (isSearchRunComplete(search, pending.lastRunAt, pending.observedRunning)) {
          this.pendingRuns.delete(id);
          completedRuns.add(id);
        }
      }
      const running = this.selected?.status === 'running';
      const selectedPending = this.selectedId !== null && this.pendingRuns.has(this.selectedId);
      const selectedCompleted = this.selectedId !== null && completedRuns.has(this.selectedId);
      if (first || wasRunning || running || selectedPending || selectedCompleted) await this.loadJobs();
    } catch {
      this.error = 'Impossible de joindre le serveur. Vérifiez que le backend est lancé.';
    }
  }

  private async loadJobs(): Promise<void> {
    if (this.selectedId === null) {
      this.jobs = [];
      this.expandedJobId = null;
      return;
    }
    try {
      this.jobs = await this.useCases.listJobs(this.selectedId);
      if (!this.jobs.some((job) => job.id === this.expandedJobId)) this.expandedJobId = null;
    } catch {
      this.error = 'Impossible de charger les offres. Réessayez.';
    }
  }

  async launch(): Promise<void> {
    this.busy = true;
    this.error = '';
    try {
      const search = await this.useCases.createSearch(this.title, this.location);
      this.selectedId = search.id;
      this.trackSearchRun(search.id);
      await this.refresh();
      await this.loadJobs();
    } catch {
      this.error = 'Le lancement a échoué. Réessayez.';
    } finally {
      this.busy = false;
    }
  }

  async rerun(search: Search): Promise<void> {
    this.trackSearchRun(search.id);
    try {
      await this.useCases.runSearch(search.id);
      await this.refresh();
    } catch {
      this.pendingRuns.delete(search.id);
      this.error = 'Le lancement a échoué. Réessayez.';
    }
  }

  isRunning(search: Search): boolean {
    return search.status === 'running' || this.pendingRuns.has(search.id);
  }

  select(id: number): void {
    this.selectedId = id;
    this.expandedJobId = null;
    void this.loadJobs();
  }

  async toggleApplication(job: Job): Promise<void> {
    if (this.updatingApplication.has(job.id)) return;
    this.updatingApplication.add(job.id);
    this.error = '';
    this.offersError = '';
    try {
      const updated = await this.useCases.setJobApplicationStatus(job.id, job.appliedAt === null);
      this.jobs = this.jobs.map((item) => item.id === updated.id ? updated : item);
      this.allJobs = this.allJobs.map((item) => item.id === updated.id ? updated : item);
    } catch {
      const message = 'Impossible de modifier le statut de candidature. Réessayez.';
      if (this.activeTab === 'search') this.error = message;
      else this.offersError = message;
    } finally {
      this.updatingApplication.delete(job.id);
    }
  }

  async toggleRejection(job: Job): Promise<void> {
    if (job.appliedAt === null || this.updatingRejection.has(job.id)) return;
    this.updatingRejection.add(job.id);
    this.offersError = '';
    try {
      const updated = await this.useCases.setJobRejectionStatus(job.id, job.rejectedAt === null);
      this.jobs = this.jobs.map((item) => item.id === updated.id ? updated : item);
      this.allJobs = this.allJobs.map((item) => item.id === updated.id ? updated : item);
    } catch {
      this.offersError = 'Impossible de modifier le statut de refus. Réessayez.';
    } finally {
      this.updatingRejection.delete(job.id);
    }
  }

  selectTab(tab: 'search' | 'offers' | 'applied' | 'dashboard'): void {
    this.activeTab = tab;
    this.expandedJobId = null;
    if (tab !== 'search') void this.loadAllJobs();
  }

  async loadAllJobs(): Promise<void> {
    if (this.allJobsLoading) return;
    this.allJobsLoading = true;
    this.offersError = '';
    try {
      this.allJobs = await this.useCases.listAllJobs();
      if (!this.allJobs.some((job) => job.id === this.expandedJobId)) this.expandedJobId = null;
    } catch {
      this.offersError = 'Impossible de charger toutes les offres. Réessayez.';
    } finally {
      this.allJobsLoading = false;
    }
  }

  async remove(search: Search): Promise<void> {
    if (!confirm(`Supprimer « ${search.title}, ${search.location} » et ses offres ?`)) return;
    try {
      await this.useCases.deleteSearch(search.id);
      this.pendingRuns.delete(search.id);
      await this.refresh(true);
    } catch {
      this.error = 'La suppression a échoué. Réessayez.';
    }
  }

  toggleJob(id: number): void {
    this.expandedJobId = toggleExpandedJob(this.expandedJobId, id);
  }

  isNew(job: Job): boolean {
    return Date.now() - new Date(job.foundAt).getTime() < 24 * 3600 * 1000;
  }

  private trackSearchRun(searchId: number): void {
    const search = this.searches.find((item) => item.id === searchId);
    this.pendingRuns.set(searchId, {
      lastRunAt: search?.lastRunAt ?? null,
      observedRunning: search?.status === 'running',
    });
  }
}
